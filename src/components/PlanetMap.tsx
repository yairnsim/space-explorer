import { CheckCircle2, Lock, Orbit, Rocket } from "lucide-react";
import { useEffect, useState } from "react";
import type { GameData } from "../App";
import Confetti from "react-confetti";

type Planet = {
  name: string;
  unlockAt: number;
  xpBonus: number;
  coinBonus: number;
};

const planets: Planet[] = [
  { name: "🌍 Earth", unlockAt: 0, xpBonus: 0, coinBonus: 0 },

  { name: "🔴 Mars", unlockAt: 7, xpBonus: 100, coinBonus: 200 },

  { name: "🟠 Jupiter", unlockAt: 14, xpBonus: 100, coinBonus: 200 },

  { name: "🪐 Saturn", unlockAt: 21, xpBonus: 150, coinBonus: 300 },

  { name: "✨ Galaxy X", unlockAt: 28, xpBonus: 200, coinBonus: 400 },

  { name: "⭐ Galaxy Prime", unlockAt: 35, xpBonus: 300, coinBonus: 500 },

  { name: "🌙 Moon Base", unlockAt: 50, xpBonus: 400, coinBonus: 600 },

  { name: "☄️ Titan Station", unlockAt: 75, xpBonus: 500, coinBonus: 700 },

  { name: "🛰️ Neptune Gate", unlockAt: 100, xpBonus: 700, coinBonus: 900 },

  { name: "🌌 Andromeda", unlockAt: 150, xpBonus: 1000, coinBonus: 1200 },

  { name: "🚀 Orion Sector", unlockAt: 200, xpBonus: 1500, coinBonus: 1500 },

  { name: "👑 Cosmic Kingdom", unlockAt: 300, xpBonus: 2500, coinBonus: 2500 },
];

export default function PlanetMap({
  gameData,
  setGameData,
}: {
  gameData?: GameData;
  setGameData?: (data: GameData) => void;
}) {
  const missions =
    gameData?.missions ?? Number(localStorage.getItem("missions") || 0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unlocked = planets.find(p => p.unlockAt > 0 && p.unlockAt === missions);
    if (!unlocked) return;

    const rewardKey = `planet-${unlocked.unlockAt}`;
    if (localStorage.getItem(rewardKey)) return;

    const xp =
      (gameData?.xp ?? Number(localStorage.getItem("xp") || 0)) +
      unlocked.xpBonus;
    const coins =
      (gameData?.coins ?? Number(localStorage.getItem("coins") || 0)) +
      unlocked.coinBonus;

    localStorage.setItem("xp", String(xp));
    localStorage.setItem("coins", String(coins));
    localStorage.setItem(rewardKey, "true");
    if (gameData && setGameData) setGameData({ ...gameData, xp, coins });

    setMessage(`${unlocked.name} נפתח! +${unlocked.xpBonus} XP +${unlocked.coinBonus} מטבעות`);
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 5000);
  }, [missions, gameData, setGameData]);

  const nextPlanet = planets.find(p => missions < p.unlockAt);

  return (
    <div className="card">
      {showConfetti && <Confetti recycle={false} />}
      <h3><Orbit size={21} color="#a5f3fc" style={{verticalAlign:"-4px"}} /> מסע הכוכבים</h3>
      {message && <div className="result">{message}</div>}
      {planets.map(p => (
        <div key={p.name}>{missions >= p.unlockAt ? <CheckCircle2 size={16} color="#4ade80" style={{verticalAlign:"-3px"}} /> : <Lock size={16} style={{verticalAlign:"-3px"}} />} {p.name}</div>
      ))}
      {nextPlanet && (
        <div className="result"><Rocket size={16} color="#fb923c" style={{verticalAlign:"-3px"}} /> עוד {nextPlanet.unlockAt - missions} משימות לפתיחת {nextPlanet.name}</div>
      )}
    </div>
  );
}
