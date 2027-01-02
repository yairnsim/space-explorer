import { STANDALONE_PREFIX } from "./standaloneBattle";

// Leaderboard for the standalone battle version.
//
// Yair chose a shared leaderboard for everyone. It lives in a Supabase
// table (public.leaderboard: name, score, stage, created_at) with
// row-level security: anyone may read and add a score, nobody may update
// or delete. The publishable key below is public by design and is meant
// to ship in the site code; it grants only what the RLS policies allow.
//
// If the network fails, scores fall back to this device: the last shared
// table we saw is cached locally, and a score that could not be sent is
// kept in a pending queue and uploaded the next time the table loads
// successfully.
export type ScoreEntry = {
  name: string;
  score: number;
  stage: number;
  date: string; // ISO date of the run
};

export interface LeaderboardStore {
  list(): Promise<ScoreEntry[]>;
  submit(entry: ScoreEntry): Promise<ScoreEntry[]>;
}

const LEADERBOARD_KEY = `${STANDALONE_PREFIX}leaderboard`;
const PENDING_KEY = `${STANDALONE_PREFIX}leaderboardPending`;
export const PLAYER_NAME_KEY = `${STANDALONE_PREFIX}playerName`;
const MAX_ENTRIES = 20;

const SUPABASE_URL = "https://zydrlqutkygomvvrhpqx.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_gxNCnl400sSUzsDIpRYKJQ_9I_wMkjZ";
const LEADERBOARD_ENDPOINT = `${SUPABASE_URL}/rest/v1/leaderboard`;

function sortEntries(entries: ScoreEntry[]): ScoreEntry[] {
  return [...entries]
    .filter(
      (e) =>
        typeof e?.name === "string" &&
        Number.isFinite(e?.score) &&
        Number.isFinite(e?.stage)
    )
    .sort((a, b) => b.score - a.score || b.stage - a.stage)
    .slice(0, MAX_ENTRIES);
}

function readLocal(key: string): ScoreEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "[]");
    return sortEntries(Array.isArray(raw) ? raw : []);
  } catch {
    return [];
  }
}

function writeLocal(key: string, entries: ScoreEntry[]) {
  try {
    localStorage.setItem(key, JSON.stringify(entries));
  } catch {
    // Storage full or blocked: the shared table is still the source.
  }
}

async function supabaseFetch(path: string, init?: RequestInit) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch(`${LEADERBOARD_ENDPOINT}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
  } finally {
    window.clearTimeout(timer);
  }
}

type LeaderboardRow = {
  name: string;
  score: number;
  stage: number;
  created_at: string;
};

async function fetchShared(): Promise<ScoreEntry[]> {
  const response = await supabaseFetch(
    "?select=name,score,stage,created_at&order=score.desc,stage.desc&limit=20"
  );
  if (!response.ok) throw new Error(`leaderboard read ${response.status}`);
  const rows = (await response.json()) as LeaderboardRow[];
  if (!Array.isArray(rows)) throw new Error("leaderboard read: bad shape");
  return sortEntries(
    rows.map((row) => ({
      name: row.name,
      score: row.score,
      stage: row.stage,
      date: String(row.created_at || "").slice(0, 10),
    }))
  );
}

async function postShared(entry: ScoreEntry): Promise<void> {
  const response = await supabaseFetch("", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      name: entry.name.slice(0, 20),
      score: Math.max(0, Math.floor(entry.score)),
      stage: Math.min(10, Math.max(1, Math.floor(entry.stage))),
    }),
  });
  if (!response.ok) throw new Error(`leaderboard insert ${response.status}`);
}

class SupabaseLeaderboardStore implements LeaderboardStore {
  async list(): Promise<ScoreEntry[]> {
    try {
      // Upload anything that was queued while offline, then read fresh.
      const pending = readLocal(PENDING_KEY);
      if (pending.length > 0) {
        const stillPending: ScoreEntry[] = [];
        for (const entry of pending) {
          try {
            await postShared(entry);
          } catch {
            stillPending.push(entry);
          }
        }
        writeLocal(PENDING_KEY, stillPending);
      }
      const entries = await fetchShared();
      writeLocal(LEADERBOARD_KEY, entries);
      return sortEntries([...entries, ...readLocal(PENDING_KEY)]);
    } catch {
      // Offline or server trouble: show what this device has.
      return sortEntries([...readLocal(LEADERBOARD_KEY), ...readLocal(PENDING_KEY)]);
    }
  }

  async submit(entry: ScoreEntry): Promise<ScoreEntry[]> {
    try {
      await postShared(entry);
      return await this.list();
    } catch {
      const pending = sortEntries([...readLocal(PENDING_KEY), entry]);
      writeLocal(PENDING_KEY, pending);
      return sortEntries([...readLocal(LEADERBOARD_KEY), ...pending]);
    }
  }
}

export const leaderboardStore: LeaderboardStore =
  new SupabaseLeaderboardStore();
export const LEADERBOARD_IS_SHARED = true;
