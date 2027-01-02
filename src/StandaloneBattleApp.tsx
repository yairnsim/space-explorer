import { useCallback, useEffect, useRef, useState } from "react";
import { Coins, Gamepad2, Rocket, Trophy } from "lucide-react";
import SpaceBattle from "./components/SpaceBattle";
import Garage from "./components/Garage";
import Leaderboard, { type PendingScore } from "./components/Leaderboard";
import { GameToast } from "./components/GameDialog";
import {
  STANDALONE_PREFIX,
  STANDALONE_SHIP_PRICES,
} from "./standaloneBattle";
import "./styles/app.css";

// Standalone spaceship-battle game (battle.html): just the battle, with its
// own progression. No daily mission, no parent screen. All storage keys
// carry STANDALONE_PREFIX, so nothing here touches the main app's progress.
type View = "battle" | "garage" | "leaderboard";

export default function StandaloneBattleApp() {
  const key = (name: string) => `${STANDALONE_PREFIX}${name}`;
  const [view, setView] = useState<View>("battle");
  const [coins, setCoins] = useState(
    () => Number(localStorage.getItem(key("coins")) || 0)
  );
  const [selectedShip, setSelectedShip] = useState(
    () => localStorage.getItem(key("selectedShip")) || "explorer"
  );
  const [battleStatus, setBattleStatus] = useState<
    "ready" | "playing" | "paused" | "over"
  >("ready");
  const [pendingScore, setPendingScore] = useState<PendingScore | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3200);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const inRun = battleStatus === "playing" || battleStatus === "paused";

  const handleRunEnd = useCallback((score: number, stage: number) => {
    if (score > 0) setPendingScore({ score, stage });
  }, []);

  const tabs: { id: View; label: string; icon: React.ReactNode }[] = [
    {
      id: "battle",
      label: "קרב",
      icon: <Gamepad2 size={19} color="#c084fc" style={{ verticalAlign: "-3px" }} />,
    },
    {
      id: "garage",
      label: "מוסך",
      icon: <Rocket size={19} color="#fb923c" style={{ verticalAlign: "-3px" }} />,
    },
    {
      id: "leaderboard",
      label: "שיאים",
      icon: <Trophy size={19} color="#fbbf24" style={{ verticalAlign: "-3px" }} />,
    },
  ];

  return (
    <div className="app" dir="rtl">
      <div className="container">
        <header className="standaloneHeader card">
          <h1>קרב החלליות</h1>
          <div className="standaloneCoins">
            <Coins size={20} color="#fbbf24" style={{ verticalAlign: "-4px" }} />{" "}
            <span className="ltrNum" dir="ltr">{coins}</span> מטבעות
          </div>
          <p className="standaloneIntro">
            עשרה שלבים, עשר חלליות ובוס בסוף כל שלב. המטבעות באים מהקרב
            עצמו: מעבר שלב, גלים וניקוד. קונים חלליות לפי הסדר, והבוס
            האחרון ניתן לניצחון רק עם מלך החלל.
          </p>
        </header>

        <nav className="standaloneNav" aria-label="ניווט">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              disabled={tab.id !== "battle" && inRun}
              className={view === tab.id ? "standaloneTab active" : "standaloneTab"}
              onClick={() => setView(tab.id)}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </nav>
        {inRun && view === "battle" && (
          <p className="standaloneHint">
            המוסך וטבלת השיאים ייפתחו בסוף המשחק.
          </p>
        )}

        {/* Battle stays mounted so a run is never lost by switching views. */}
        <div style={{ display: view === "battle" ? "block" : "none" }}>
          <SpaceBattle
            selectedShip={selectedShip}
            storagePrefix={STANDALONE_PREFIX}
            standaloneEconomy
            onCoinsChange={setCoins}
            onRunEnd={handleRunEnd}
            onStatusChange={setBattleStatus}
          />
          {pendingScore && battleStatus === "over" && (
            <Leaderboard
              pendingScore={pendingScore}
              onSubmitted={() => setPendingScore(null)}
              notify={notify}
            />
          )}
        </div>

        {view === "garage" && (
          <Garage
            selectedShip={selectedShip}
            setSelectedShip={setSelectedShip}
            gameData={{ coins }}
            setGameData={(data: { coins: number }) => setCoins(data.coins)}
            notify={notify}
            storagePrefix={STANDALONE_PREFIX}
            shipPrices={STANDALONE_SHIP_PRICES}
          />
        )}

        {view === "leaderboard" && (
          <Leaderboard
            pendingScore={pendingScore}
            onSubmitted={() => setPendingScore(null)}
            notify={notify}
          />
        )}
      </div>
      {toast && <GameToast message={toast} />}
    </div>
  );
}
