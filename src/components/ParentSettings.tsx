import { KeyRound, Target, Users } from "lucide-react";
import { useState } from "react";
import ParentProgress from "./ParentProgress";
import { doseArt } from "../assets/doseArt";
import {
  ALLERGENS,
  MEDICINES,
  loadDoseSettings,
  parentPin,
  saveDoseSettings,
  setParentPin,
  type DoseSettings,
} from "../doseSettings";

export default function ParentSettings({
  onSave,
}: {
  onSave: (settings: DoseSettings) => void;
}) {
  const [settings, setSettings] = useState<DoseSettings>(loadDoseSettings);
  const [saved, setSaved] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [pinMessage, setPinMessage] = useState("");

  const unitButton = (icon: string, label: string) => {
    const active = settings.label === label;
    return (
      <button
        key={label}
        type="button"
        onClick={() => {
          setSettings({ ...settings, icon, label });
          setSaved(false);
        }}
        style={{
          padding: "9px 2px",
          borderRadius: 11,
          cursor: "pointer",
          fontSize: 20,
          color: "#fff",
          border: `2px solid ${active ? "#fbbf24" : "#ffffff33"}`,
          background: active ? "#fbbf2433" : "#ffffff10",
        }}
      >
        <img src={doseArt[icon]} alt={label} style={{ width: 44, height: 44, objectFit: "contain" }} />
        <div style={{ fontSize: 11 }}>{label}</div>
      </button>
    );
  };

  return (
    <div style={{ textAlign: "right" }}>
      <h3><Users size={21} style={{verticalAlign:"-4px"}} /> מסך הורים</h3>

      <label style={{ fontSize: 14, fontWeight: 700 }}>
        שם הילד (אופציונלי)
      </label>
      <input
        value={settings.childName}
        placeholder="למשל: נועם"
        onChange={(e) => {
          setSettings({ ...settings, childName: e.target.value });
          setSaved(false);
        }}
        style={{
          width: "100%",
          boxSizing: "border-box",
          margin: "6px 0 14px",
          padding: 10,
          borderRadius: 10,
          border: "1px solid #ffffff44",
          background: "#ffffff14",
          color: "#fff",
          fontSize: 16,
        }}
      />

      <div style={{ fontSize: 14, fontWeight: 700 }}>
        אלרגנים — מנת חשיפה יומית
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 6,
          margin: "8px 0 12px",
        }}
      >
        {ALLERGENS.map((a) => unitButton(a.icon, a.label))}
      </div>

      <div style={{ fontSize: 14, fontWeight: 700 }}>
        או תרופה קבועה
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 6,
          margin: "8px 0 14px",
        }}
      >
        {MEDICINES.map((m) => unitButton(m.icon, m.label))}
      </div>

      <div style={{ fontSize: 14, fontWeight: 700 }}>
        כמה יחידות ביום?
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          margin: "8px 0 16px",
        }}
      >
        <button
          type="button"
          onClick={() => {
            setSettings({
              ...settings,
              count: Math.max(1, settings.count - 1),
            });
            setSaved(false);
          }}
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "none",
            fontSize: 24,
            fontWeight: 800,
            background: "#ffffff22",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          −
        </button>
        <div
          style={{
            fontSize: 34,
            fontWeight: 800,
            minWidth: 44,
            textAlign: "center",
          }}
        >
          {settings.count}
        </div>
        <button
          type="button"
          onClick={() => {
            setSettings({
              ...settings,
              count: Math.min(10, settings.count + 1),
            });
            setSaved(false);
          }}
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "none",
            fontSize: 24,
            fontWeight: 800,
            background: "#ffffff22",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          +
        </button>
      </div>

      <div style={{ fontSize: 14, fontWeight: 700 }}>
        כמה פעמים ביום אפשר לעשות את המשימה?
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          margin: "8px 0 16px",
        }}
      >
        <button
          type="button"
          onClick={() => {
            setSettings({
              ...settings,
              dailyLimit: Math.max(1, settings.dailyLimit - 1),
            });
            setSaved(false);
          }}
          style={{
            width: 44, height: 44, borderRadius: "50%", border: "none",
            fontSize: 24, fontWeight: 800, background: "#ffffff22",
            color: "#fff", cursor: "pointer",
          }}
        >
          −
        </button>
        <div style={{ fontSize: 34, fontWeight: 800, minWidth: 44, textAlign: "center" }}>
          {settings.dailyLimit}
        </div>
        <button
          type="button"
          onClick={() => {
            setSettings({
              ...settings,
              dailyLimit: Math.min(5, settings.dailyLimit + 1),
            });
            setSaved(false);
          }}
          style={{
            width: 44, height: 44, borderRadius: "50%", border: "none",
            fontSize: 24, fontWeight: 800, background: "#ffffff22",
            color: "#fff", cursor: "pointer",
          }}
        >
          +
        </button>
      </div>
      <div style={{ fontSize: 12, opacity: 0.85, textAlign: "center", marginTop: -8, marginBottom: 14 }}>
        אחרי {settings.dailyLimit === 1 ? "פעם אחת" : `${settings.dailyLimit} פעמים`} המשימה תיחסם עד מחר
      </div>

      <div
        style={{
          background: "#ffffff14",
          border: "1px solid #ffffff33",
          borderRadius: 14,
          padding: 12,
          textAlign: "center",
        }}
      >
        <div style={{ fontWeight: 800, marginBottom: 8 }}>
          <Target size={18} color="#fb923c" style={{verticalAlign:"-3px"}} /> המשימה היומית
          {settings.childName.trim()
            ? ` של ${settings.childName.trim()}`
            : ""}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          {Array.from({ length: settings.count }).map((_, i) => (
            <div
              key={i}
              style={{
                width: 46,
                height: 46,
                borderRadius: 12,
                background: "#ffffff18",
                border: "2px dashed #ffffff55",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
              }}
            >
              <img src={doseArt[settings.icon]} alt={settings.label} style={{ width: 38, height: 38, objectFit: "contain" }} />
            </div>
          ))}
        </div>
        <div style={{ fontSize: 13, opacity: 0.9, marginTop: 8 }}>
          מסמנים כל יחידת {settings.label} עד שמסיימים את כל
          ה־{settings.count}
        </div>
      </div>

      <button
        type="button"
        className="startBtn"
        onClick={() => {
          saveDoseSettings(settings);
          onSave(settings);
          setSaved(true);
        }}
      >
        שמור הגדרות מנה
      </button>

      {saved && (
        <div style={{ textAlign: "center", marginTop: 8 }}>
          נשמר! {settings.count} × {settings.label} ביום
        </div>
      )}

      <ParentProgress />

      <div style={{ marginTop: 18 }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>
          <KeyRound size={18} style={{verticalAlign:"-3px"}} /> קוד הורים אישי
        </div>
        <div style={{ fontSize: 12, opacity: 0.85, margin: "4px 0 8px" }}>
          {localStorage.getItem("parentPin")
            ? "הקוד האישי פעיל. אפשר להחליף אותו כאן."
            : "עדיין לא הוגדר קוד אישי, וקוד ברירת המחדל פעיל. מומלץ לקבוע קוד משלך."}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={newPin}
            inputMode="numeric"
            maxLength={4}
            placeholder="קוד חדש, 4 ספרות"
            onChange={(e) =>
              setNewPin(e.target.value.replace(/\D/g, ""))
            }
            style={{
              flex: 1,
              boxSizing: "border-box",
              padding: 10,
              borderRadius: 10,
              border: "1px solid #ffffff44",
              background: "#ffffff14",
              color: "#fff",
              fontSize: 16,
              textAlign: "center",
              letterSpacing: 4,
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (newPin.length !== 4) {
                setPinMessage("הקוד חייב להיות 4 ספרות");
                return;
              }
              if (newPin === parentPin()) {
                setPinMessage("זה כבר הקוד הנוכחי");
                return;
              }
              setParentPin(newPin);
              setNewPin("");
              setPinMessage("הקוד האישי נשמר");
            }}
            style={{
              padding: "10px 16px",
              borderRadius: 10,
              border: "none",
              background: "#f59e0b",
              color: "#fff",
              fontSize: 15,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            קבע קוד
          </button>
        </div>
        {pinMessage && (
          <div style={{ textAlign: "center", marginTop: 8 }}>
            {pinMessage}
          </div>
        )}
      </div>

      <div
        style={{
          fontSize: 11,
          opacity: 0.7,
          textAlign: "center",
          marginTop: 10,
        }}
      >
        המשחק הוא כלי עזר למוטיבציה ואינו מחליף הנחיות רפואיות.
        כל המידע נשמר על המכשיר בלבד.
      </div>
    </div>
  );
}
