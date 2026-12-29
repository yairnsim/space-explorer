import { CheckCircle2, Coins, Gift, Rocket, Star, Timer, Trophy } from "lucide-react";
import { sounds } from "../sounds";
import { useEffect, useState } from "react";
import Confetti from "react-confetti";
import type { GameData } from "../App";
import { loadDoseSettings } from "../doseSettings";
import { doseArt } from "../assets/doseArt";
import GameDialog from "./GameDialog";
import {
  dailyMissionLimit,
  missionsToday,
  recordMission,
  todayKey,
} from "../missionHistory";

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(
    totalSeconds / 60
  );

  const seconds =
    totalSeconds % 60;

  return `${String(minutes).padStart(
    2,
    "0"
  )}:${String(seconds).padStart(
    2,
    "0"
  )}`;
}

type ResultData = {
  isRecord: boolean;
  time: string;
  xp: number;
  coins: number;
};

export default function MissionCard({
  gameData,
  setGameData,
}: {
  gameData: GameData;
  setGameData: any;
}) {
  const dose = loadDoseSettings();
  const [checks, setChecks] = useState<boolean[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("missionChecks") || "[]"
      );
      const count = loadDoseSettings().count;
      return Array.from({ length: count }, (_, i) => !!saved[i]);
    } catch {
      return Array.from(
        { length: loadDoseSettings().count },
        () => false
      );
    }
  });

  // The timer is based on a saved start timestamp, so it keeps counting
  // while the app is in the background or on another screen.
  const [seconds, setSeconds] = useState(() =>
    Math.floor(
      Number(localStorage.getItem("missionElapsedBeforePause") || 0) +
        (localStorage.getItem("missionRunning") === "true"
          ? (Date.now() -
              Number(localStorage.getItem("missionStartedAt") || Date.now())) /
            1000
          : 0)
    )
  );

  const [running, setRunning] = useState(
    () => localStorage.getItem("missionRunning") === "true"
  );

  const [confetti, setConfetti] =
    useState(false);

  const [result, setResult] =
    useState<ResultData | null>(null);

  const [confirmCancel, setConfirmCancel] = useState(false);

  // Cancel the current mission only: reset timer and checks, back to
  // before-start. Progress, coins, streak, history and any treasure
  // box are untouched. Not available after completion (result set).
  const cancelMission = () => {
    if (result) return;
    localStorage.setItem("missionRunning", "false");
    localStorage.removeItem("missionStartedAt");
    localStorage.removeItem("missionElapsedBeforePause");
    localStorage.removeItem("missionChecks");
    setRunning(false);
    setSeconds(0);
    setChecks(Array.from({ length: dose.count }, () => false));
  };

  useEffect(() => {
    if (!running) return;

    const update = () => {
      const startedAt = Number(
        localStorage.getItem("missionStartedAt") || Date.now()
      );
      const before = Number(
        localStorage.getItem("missionElapsedBeforePause") || 0
      );
      setSeconds(Math.floor(before + (Date.now() - startedAt) / 1000));
    };

    update();
    const i = setInterval(update, 250);
    document.addEventListener("visibilitychange", update);

    return () => {
      clearInterval(i);
      document.removeEventListener("visibilitychange", update);
    };
  }, [running]);

  const completed =
    checks.filter(Boolean).length;

  useEffect(() => {
    if (completed !== dose.count || !running)
      return;

    setRunning(false);
    localStorage.setItem("missionRunning", "false");
    localStorage.removeItem("missionStartedAt");
    localStorage.removeItem("missionElapsedBeforePause");
    localStorage.removeItem("missionChecks");
    localStorage.setItem("treasureReady", "true");
    localStorage.setItem("treasureOpened", "false");
    localStorage.removeItem("treasureReward");

    const previousBest = Number(
      localStorage.getItem("bestTime") || 0
    );

    const isRecord =
      previousBest === 0 ||
      seconds < previousBest;

    if (isRecord) sounds.record(); else sounds.missionDone();

    if (isRecord) {
      localStorage.setItem(
        "bestTime",
        String(seconds)
      );

      setConfetti(true);

      setTimeout(() => {
        setConfetti(false);
      }, 4000);
    }

    const xpReward = isRecord
      ? 75
      : 50;

    const coinReward = isRecord
      ? 80
      : 30;

    const xp =
      gameData.xp + xpReward;

    const coins =
      gameData.coins + coinReward;

    const missions =
      gameData.missions + 1;

    // Real day-based streak: grows once per day, continues from
    // yesterday, and keeps the existing streak as its starting point.
    const today = todayKey();
    const yesterday = todayKey(new Date(Date.now() - 86400000));
    const lastMissionDate = localStorage.getItem("lastMissionDate");
    const streak =
      lastMissionDate === today
        ? gameData.streak
        : lastMissionDate === yesterday || !lastMissionDate
          ? gameData.streak + 1
          : 1;
    localStorage.setItem("lastMissionDate", today);
    recordMission(seconds, dose.count, dose.label, dose.icon);

    localStorage.setItem(
      "xp",
      String(xp)
    );

    localStorage.setItem(
      "coins",
      String(coins)
    );

    localStorage.setItem(
      "missions",
      String(missions)
    );

    localStorage.setItem(
      "streak",
    String(streak)
    );

    localStorage.setItem(
      "bestTime",
      String(
        isRecord
          ? seconds
          : previousBest
      )
    );

    setGameData({
      ...gameData,
      xp,
      coins,
      missions,
      streak,
      treasureReady: true,
      treasureOpened: false,
    });

    setResult({
      isRecord,
      time: `${String(
        Math.floor(seconds / 60)
      ).padStart(2, "0")}:${String(
        seconds % 60
      ).padStart(2, "0")}`,
      xp: xpReward,
      coins: coinReward,
    });
  }, [completed]);

  return (
    <div className="card">
      {confetti && (
        <Confetti recycle={false} />
      )}

      <h2>
        <Rocket size={24} color="#fb923c" style={{verticalAlign:"-4px"}} /> משימת היום
        {dose.childName.trim()
          ? ` של ${dose.childName.trim()}`
          : ""}
      </h2>

      <div className="timer" dir="ltr">
        {String(
          Math.floor(seconds / 60)
        ).padStart(2, "0")}
        :
        {String(
          seconds % 60
        ).padStart(2, "0")}
      </div>

      <div>
        <Trophy size={17} color="#fbbf24" style={{verticalAlign:"-3px"}} /> שיא אישי:
        {" "}
        <span className="ltrNum" dir="ltr">{formatTime(
           Number(
             localStorage.getItem(
               "bestTime"
             ) || 0
           )
        )}</span>
      </div>

      {checks.map((_, i) => (
        <label
          key={i}
          className="fuel" style={{ opacity: running ? 1 : 0.55 }}
        >
          <input
            type="checkbox"
            disabled={!running}
            checked={checks[i]}
            onChange={() => {
              const n = [...checks];

              n[i] = !n[i];

              if (n[i]) sounds.check(); else sounds.uncheck();
              setChecks(n);
              localStorage.setItem(
                "missionChecks",
                JSON.stringify(n)
              );
            }}
          />

          <img src={doseArt[dose.icon]} alt={dose.label} style={{ width: 34, height: 34, objectFit: "contain", verticalAlign: "-10px" }} /> {dose.label} {i + 1}
        </label>
      ))}

      <div className="progress">
        <div
          className="bar"
          style={{
            width: `${
              (completed / dose.count) * 100
            }%`,
          }}
        />
      </div>

      {running || (seconds > 0 && !result) ? null : missionsToday() >= dailyMissionLimit() ? (
        <div className="result">
          <h3><CheckCircle2 size={20} color="#4ade80" style={{verticalAlign:"-4px"}} /> המשימה היומית הושלמה!</h3>
          <div>נתראה מחר למשימה הבאה</div>
        </div>
      ) : (
      <button
        className="startBtn"
        onClick={() => {
          setResult(null);

          setChecks(
            Array.from({ length: dose.count }, () => false)
          );

          setSeconds(0);

          localStorage.setItem("missionStartedAt", String(Date.now()));
          localStorage.setItem("missionElapsedBeforePause", "0");
          localStorage.setItem("missionRunning", "true");
          localStorage.setItem(
            "missionChecks",
            JSON.stringify(Array.from({ length: dose.count }, () => false))
          );
          setRunning(true);
        }}
      >
        <Rocket size={20} style={{verticalAlign:"-4px"}} /> התחל משימה
      </button>
      )}

        {seconds > 0 && !result && (
        <button
    className="pauseBtn"
    onClick={() => {
      if (running) {
        localStorage.setItem("missionElapsedBeforePause", String(seconds));
        localStorage.setItem("missionRunning", "false");
        localStorage.removeItem("missionStartedAt");
        setRunning(false);
      } else {
        localStorage.setItem("missionStartedAt", String(Date.now()));
        localStorage.setItem("missionRunning", "true");
        setRunning(true);
      }
    }}
  >
        {running
         ? "עצור"
         : "המשך"}
       </button>
)}

      {(running || (seconds > 0 && !result)) && !result && (
        <button
          className="cancelBtn"
          onClick={() => setConfirmCancel(true)}
        >
          ביטול משימה
        </button>
      )}

      {confirmCancel && (
        <GameDialog
          dialog={{
            kind: "confirm",
            title: "ביטול משימה",
            message: "לבטל את המשימה הנוכחית? הטיימר והסימונים יתאפסו, וההתקדמות, המטבעות והרצף לא ייפגעו.",
            confirmLabel: "כן, בטל משימה",
            onConfirm: cancelMission,
          }}
          onClose={() => setConfirmCancel(false)}
        />
      )}

      {result && (
        <div className="result">
          <h3>
            {result.isRecord
              ? "שיא אישי חדש!"
              : "כל הכבוד!"}
          </h3>

          <div>
            <Timer size={16} style={{verticalAlign:"-3px"}} /> זמן: <span className="ltrNum" dir="ltr">{result.time}</span>
          </div>

          <div>
            <Star size={16} color="#fbbf24" fill="#fbbf24" style={{verticalAlign:"-3px"}} /> <span className="ltrNum" dir="ltr">+{result.xp} XP</span>
          </div>

          <div>
            <Coins size={16} color="#fbbf24" style={{verticalAlign:"-3px"}} /> <span className="ltrNum" dir="ltr">+{result.coins}</span> מטבעות
          </div>

          <div>
            <Gift size={16} color="#fb7185" style={{verticalAlign:"-3px"}} /> תיבה מוכנה לפתיחה
          </div>
        </div>
      )}
    </div>
  );
}