import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import {
  LEADERBOARD_IS_SHARED,
  PLAYER_NAME_KEY,
  leaderboardStore,
  type ScoreEntry,
} from "../leaderboard";

export type PendingScore = { score: number; stage: number };

export default function Leaderboard({
  pendingScore,
  onSubmitted,
  notify = () => {},
}: {
  pendingScore: PendingScore | null;
  onSubmitted: () => void;
  notify?: (message: string) => void;
}) {
  const [entries, setEntries] = useState<ScoreEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState(
    () => localStorage.getItem(PLAYER_NAME_KEY) || ""
  );

  useEffect(() => {
    let cancelled = false;
    leaderboardStore.list().then((list) => {
      if (!cancelled) {
        setEntries(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pendingScore]);

  async function submit() {
    if (!pendingScore || submitting) return;
    setSubmitting(true);
    const cleanName = name.trim().slice(0, 20) || "שחקן";
    localStorage.setItem(PLAYER_NAME_KEY, cleanName);
    const list = await leaderboardStore.submit({
      name: cleanName,
      score: pendingScore.score,
      stage: pendingScore.stage,
      date: new Date().toISOString().slice(0, 10),
    });
    setEntries(list);
    setSubmitting(false);
    onSubmitted();
    notify("השיא נוסף לטבלה");
  }

  return (
    <section className="card" dir="rtl">
      <h2>
        <Trophy size={22} color="#fbbf24" style={{ verticalAlign: "-4px" }} />{" "}
        טבלת שיאים
      </h2>
      {pendingScore && pendingScore.score > 0 && (
        <div className="leaderboardSubmit">
          <div>
            סיימת עם <span className="ltrNum" dir="ltr">{pendingScore.score}</span>{" "}
            נקודות, שלב {pendingScore.stage}. רוצה להיכנס לטבלה?
          </div>
          <div className="leaderboardSubmitRow">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="השם שלך"
              maxLength={20}
              aria-label="השם שלך"
            />
            <button
              type="button"
              className="startBtn"
              onClick={submit}
              disabled={submitting}
            >
              {submitting ? "שולח..." : "הוסף שיא"}
            </button>
          </div>
        </div>
      )}
      {loading && entries.length === 0 ? (
        <p>טוען שיאים...</p>
      ) : entries.length === 0 ? (
        <p>עדיין אין שיאים. שחק משחק ראשון וקבע את השיא.</p>
      ) : (
        <table className="leaderboardTable">
          <thead>
            <tr>
              <th>מקום</th>
              <th>שם</th>
              <th>ניקוד</th>
              <th>שלב</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, i) => (
              <tr key={`${entry.name}-${entry.score}-${entry.date}-${i}`}>
                <td>{i + 1}</td>
                <td>{entry.name}</td>
                <td>
                  <span className="ltrNum" dir="ltr">{entry.score}</span>
                </td>
                <td>{entry.stage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {LEADERBOARD_IS_SHARED && (
        <p className="leaderboardNote">
          טבלה משותפת לכולם. בלי חיבור לאינטרנט יוצגו השיאים שבמכשיר,
          ושיא חדש יישלח לטבלה כשהחיבור יחזור.
        </p>
      )}
    </section>
  );
}
