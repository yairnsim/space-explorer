import { CheckCircle2, Gift, Lock, Sparkles } from "lucide-react";
import { sounds } from "../sounds";
import Confetti from "react-confetti";
import { useState, useEffect } from "react";
import type { GameData } from "../App";

const rewards = [
  { label: "20 מטבעות", xp: 0, coins: 20 },
  { label: "50 מטבעות", xp: 0, coins: 50 },
  { label: "100 מטבעות", xp: 0, coins: 100 },
  { label: "50 XP", xp: 50, coins: 0 },
];

export default function TreasureBox({
  gameData,
  setGameData,
}: {
  gameData: GameData;
  setGameData: any;
}) {
  const [reward, setReward] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem("treasureReward") || "null");
    } catch {
      return null;
    }
  });
  const [confetti, setConfetti] = useState(false);

  useEffect(() => {
    if (!gameData.treasureOpened) {
      setReward(null);
    }
  }, [gameData.treasureOpened]);

  function openBox() {
    const r = rewards[Math.floor(Math.random() * rewards.length)];

    setReward(r);
    sounds.treasure();
    setConfetti(true);

    setTimeout(() => {
      setConfetti(false);
    }, 4000);

    const newXp =
        gameData.xp + r.xp;

    const newCoins =
        gameData.coins + r.coins;

    localStorage.setItem(
        "xp",
        String(newXp)
    );

    localStorage.setItem(
        "coins",
        String(newCoins)
    );

    localStorage.setItem("treasureReady", "false");
    localStorage.setItem("treasureOpened", "true");
    localStorage.setItem("treasureReward", JSON.stringify(r));

    setGameData({
      ...gameData,
      xp: newXp,
      coins: newCoins,
      treasureReady: false,
      treasureOpened: true,
    });
  }

  return (
    <div className="card">
      {confetti && <Confetti recycle={false} />}

      <h3><Gift size={21} color="#fb7185" style={{verticalAlign:"-4px"}} /> תיבת אוצר</h3>

      {gameData.treasureOpened && reward ? (
        <div className="result">
          <h3><Sparkles size={21} color="#fbbf24" style={{verticalAlign:"-4px"}} /> זכית!</h3>
          <div>{reward.label}</div>
          <div style={{ marginTop: "10px" }}>
            <CheckCircle2 size={17} color="#4ade80" style={{verticalAlign:"-3px"}} /> התיבה של היום נפתחה
          </div>
        </div>
      ) : !gameData.treasureReady ? (
        <div className="result"><Lock size={17} style={{verticalAlign:"-3px"}} /> התיבה נעולה</div>
      ) : (
        <button className="treasureBtn" onClick={openBox}>
          <Gift size={19} style={{verticalAlign:"-4px"}} /> פתח תיבה
        </button>
      )}
    </div>
  );
}
