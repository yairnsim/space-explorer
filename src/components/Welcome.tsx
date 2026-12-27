import { Rocket } from "lucide-react";

export default function Welcome({
  onParentSetup,
  onSkip,
}: {
  onParentSetup: () => void;
  onSkip: () => void;
}) {
  return (
    <div className="card" style={{ textAlign: "center" }}>
      <Rocket size={52} color="#f97316" />
      <h1 style={{ margin: "6px 0 2px" }}>סייר החלל</h1>
      <p style={{ opacity: 0.85, marginTop: 0 }}>
        המנה היומית הופכת למסע בין כוכבים
      </p>
      <div
        style={{
          textAlign: "right",
          background: "rgba(255,255,255,.08)",
          borderRadius: 12,
          padding: "12px 14px",
          lineHeight: 1.9,
        }}
      >
        <div><b>1.</b> ההורה מגדיר את המנה: אלרגן או תרופה, וכמה</div>
        <div><b>2.</b> הילד מסמן כל מנה במשימה היומית ומרוויח מטבעות</div>
        <div><b>3.</b> עם המטבעות קונים חלליות, מנצחים בוסים ומגיעים לממלכת החלל</div>
      </div>
      <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
        <button className="startBtn" onClick={onParentSetup}>
          הגדרת מנה להורה
        </button>
        <button
          onClick={onSkip}
          style={{
            background: "transparent",
            color: "inherit",
            border: "1px solid rgba(255,255,255,.4)",
            borderRadius: 12,
            padding: 11,
            font: "inherit",
          }}
        >
          דלג, התחל לשחק
        </button>
      </div>
      <p style={{ opacity: 0.6, fontSize: 11, marginTop: 12 }}>
        המשחק הוא כלי עידוד בלבד ואינו ייעוץ רפואי. כל המידע נשמר במכשיר בלבד.
      </p>
    </div>
  );
}
