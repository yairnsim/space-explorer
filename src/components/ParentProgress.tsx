import { ChartLine, Flame } from "lucide-react";
import { doseArt } from "../assets/doseArt";
import { loadHistory, todayKey } from "../missionHistory";

function fmt(totalSeconds: number) {
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

export default function ParentProgress() {
  const history = loadHistory();
  const streak = Number(localStorage.getItem("streak") || 0);
  const best = Number(localStorage.getItem("bestTime") || 0);

  if (history.length === 0) {
    return (
      <div style={{ marginTop: 18 }}>
        <h3><ChartLine size={21} color="#4ade80" style={{verticalAlign:"-4px"}} /> התקדמות המשימה היומית</h3>
        <div style={{ fontSize: 13, opacity: 0.9 }}>
          ההיסטוריה תתחיל להיאסף מהמשימה הבאה שתושלם. אחרי כמה
          ימים יופיע כאן גרף של זמני המשימה.
        </div>
      </div>
    );
  }

  const weekAgo = todayKey(new Date(Date.now() - 6 * 86400000));
  const week = history.filter((r) => r.date >= weekAgo);
  const weekAvg = week.length
    ? Math.round(week.reduce((sum, r) => sum + r.seconds, 0) / week.length)
    : 0;

  // Chart of the last 30 records, oldest to newest.
  const points = history.slice(-30);
  const maxSec = Math.max(...points.map((r) => r.seconds), 1);
  const minSec = Math.min(...points.map((r) => r.seconds), 0);
  const span = Math.max(maxSec - minSec, 1);
  const coords = points.map((r, i) => {
    const x = points.length === 1 ? 180 : 20 + (i * 320) / (points.length - 1);
    const y = 20 + ((r.seconds - minSec) / span) * 90;
    return `${x},${y}`;
  });

  const recent = [...history].reverse().slice(0, 7);

  return (
    <div style={{ marginTop: 18 }}>
      <h3><ChartLine size={21} color="#4ade80" style={{verticalAlign:"-4px"}} /> התקדמות המשימה היומית</h3>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 8,
          textAlign: "center",
          marginBottom: 12,
        }}
      >
        <div style={{ background: "#ffffff14", borderRadius: 12, padding: 10 }}>
          <div style={{ fontSize: 22, fontWeight: 800 }}><Flame size={20} color="#fb923c" style={{verticalAlign:"-3px"}} /> {streak}</div>
          <div style={{ fontSize: 11, opacity: 0.85 }}>ימי רצף</div>
        </div>
        <div style={{ background: "#ffffff14", borderRadius: 12, padding: 10 }}>
          <div style={{ fontSize: 22, fontWeight: 800 }}>
            {weekAvg ? fmt(weekAvg) : "—"}
          </div>
          <div style={{ fontSize: 11, opacity: 0.85 }}>ממוצע השבוע</div>
        </div>
        <div style={{ background: "#ffffff14", borderRadius: 12, padding: 10 }}>
          <div style={{ fontSize: 22, fontWeight: 800 }}>
            {best ? fmt(best) : "—"}
          </div>
          <div style={{ fontSize: 11, opacity: 0.85 }}>שיא אישי</div>
        </div>
      </div>

      <svg
        viewBox="0 0 360 130"
        style={{ width: "100%", background: "#ffffff10", borderRadius: 12 }}
      >
        <polyline
          points={coords.join(" ")}
          fill="none"
          stroke="#4ade80"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {points.map((_, i) => {
          const [x, y] = coords[i].split(",");
          return <circle key={i} cx={x} cy={y} r="4" fill="#fbbf24" />;
        })}
      </svg>
      <div style={{ fontSize: 12, textAlign: "center", opacity: 0.85 }}>
        זמן המשימה ב־{points.length} המשימות האחרונות
      </div>

      <div style={{ marginTop: 12, fontSize: 13, lineHeight: 1.9 }}>
        {recent.map((r, i) => (
          <div key={i}>
            {r.date} · {r.time} · {fmt(r.seconds)} · {doseArt[r.doseIcon] ? <img src={doseArt[r.doseIcon]} alt={r.doseLabel} style={{ width: 20, height: 20, objectFit: "contain", verticalAlign: "-5px" }} /> : null}{" "}
            {r.doseLabel} ×{r.doseCount}
          </div>
        ))}
      </div>
    </div>
  );
}
