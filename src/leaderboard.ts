import { STANDALONE_PREFIX } from "./standaloneBattle";

// Leaderboard for the standalone battle version.
//
// Yair chose a shared leaderboard for everyone. This first adapted version
// ships with a local store so the game can be played and checked before any
// server exists. The UI talks only to the LeaderboardStore interface, so
// connecting a shared server later (for example a free Supabase table with
// row-level security: public read, public insert of name/score/stage, no
// update/delete) means writing one more store implementation and swapping
// the export at the bottom. No accounts or keys are needed for this stage.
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
export const PLAYER_NAME_KEY = `${STANDALONE_PREFIX}playerName`;
const MAX_ENTRIES = 20;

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

class LocalLeaderboardStore implements LeaderboardStore {
  async list(): Promise<ScoreEntry[]> {
    try {
      const raw = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || "[]");
      return sortEntries(Array.isArray(raw) ? raw : []);
    } catch {
      return [];
    }
  }

  async submit(entry: ScoreEntry): Promise<ScoreEntry[]> {
    const entries = sortEntries([...(await this.list()), entry]);
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
    return entries;
  }
}

// Swap this for a server-backed store when the shared leaderboard is connected.
export const leaderboardStore: LeaderboardStore = new LocalLeaderboardStore();
export const LEADERBOARD_IS_SHARED = false;
