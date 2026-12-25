import { CheckCircle2, Lock, Orbit, Rocket } from "lucide-react";
import { useEffect, useState } from "react";
import type { GameData } from "../App";
import Confetti from "react-confetti";
import { planetArt } from "../assets/planetArt";

type Planet = {
  name: string;
  art: string;
  unlockAt: number;
  xpBonus: number;
  coinBonus: number;
};

const planets: Planet[] = [
  { name: "כדור הארץ", art: "earth", unlockAt: 0, xpBonus: 0, coinBonus: 0 },
  { name: "מאדים", art: "mars", unlockAt: 7, xpBonus: 100, coinBonus: 200 },
  { name: "צדק", art: "jupiter", unlockAt: 14, xpBonus: 100, coinBonus: 200 },
  { name: "שבתאי", art: "saturn", unlockAt: 21, xpBonus: 150, coinBonus: 300 },
  { name: "גלקסיית X", art: "galaxy-x", unlockAt: 28, xpBonus: 200, coinBonus: 400 },
  { name: "גלקסיית הקריסטל", art: "galaxy-prime", unlockAt: 35, xpBonus: 300, coinBonus: 500 },
  { name: "בסיס הירח", art: "moon", unlockAt: 50, xpBonus: 400, coinBonus: 600 },
  { name: "שביט הקרח", art: "comet", unlockAt: 75, xpBonus: 500, coinBonus: 700 },
  { name: "תחנת החלל", art: "station", unlockAt: 100, xpBonus: 700, coinBonus: 900 },
  { name: "שער נפטון", art: "neptune", unlockAt: 150, xpBonus: 1000, coinBonus: 1200 },
  { name: "אנדרומדה", art: "andromeda", unlockAt: 200, xpBonus: 1500, coinBonus: 1500 },
  { name: "ממלכת החלל", art: "kingdom", unlockAt: 300, xpBonus: 2500, coinBonus: 2500 },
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
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {planets.map(p => {
          const unlocked = missions >= p.unlockAt;
          return (
            <div key={p.name} style={{ textAlign: "center", opacity: unlocked ? 1 : 0.45 }}>
              <img
                src={planetArt[p.art]}
                alt={p.name}
                style={{ width: 64, height: 64, objectFit: "contain", filter: unlocked ? "none" : "grayscale(80%)" }}
              />
              <div style={{ fontSize: 12, fontWeight: 700 }}>
                {unlocked
                  ? <CheckCircle2 size={13} color="#4ade80" style={{verticalAlign:"-2px"}} />
                  : <Lock size={13} style={{verticalAlign:"-2px"}} />} {p.name}
              </div>
              {!unlocked && <div style={{ fontSize: 11, opacity: 0.8 }}>{p.unlockAt} משימות</div>}
            </div>
          );
        })}
      </div>
      {nextPlanet && (
        <div className="result"><Rocket size={16} color="#fb923c" style={{verticalAlign:"-3px"}} /> עוד {nextPlanet.unlockAt - missions} משימות לפתיחת {nextPlanet.name}</div>
      )}
    </div>
  );
}
