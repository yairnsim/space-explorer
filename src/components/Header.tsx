import { Coins, Flame, Star, Timer } from "lucide-react";
import { spriteArt } from "../assets/spriteArt";

type HeaderProps = {
  xp: number;
  coins: number;
  streak: number;
  selectedShip: string;
  missionSeconds?: number | null;
};

function getLevel(xp: number) {
  if (xp < 100) return 1;
  if (xp < 250) return 2;
  if (xp < 500) return 3;
  if (xp < 1000) return 4;
  if (xp < 2000) return 5;
  if (xp < 4000) return 6;
  if (xp < 8000) return 7;
  if (xp < 16000) return 8;
  if (xp < 32000) return 9;
  if (xp < 50000) return 10;
  if (xp < 75000) return 11;

  return 12;
}

function getNextLevelXp(xp: number) {
  if (xp < 100) return 100;
  if (xp < 250) return 250;
  if (xp < 500) return 500;
  if (xp < 1000) return 1000;
  if (xp < 2000) return 2000;
  if (xp < 4000) return 4000;
  if (xp < 8000) return 8000;
  if (xp < 16000) return 16000;
  if (xp < 32000) return 32000;
  if (xp < 50000) return 50000;
  if (xp < 75000) return 75000;

  return 100000;
}

function getLevelStartXp(xp: number) {
  if (xp < 100) return 0;
  if (xp < 250) return 100;
  if (xp < 500) return 250;
  if (xp < 1000) return 500;
  if (xp < 2000) return 1000;
  if (xp < 4000) return 2000;
  if (xp < 8000) return 4000;
  if (xp < 16000) return 8000;
  if (xp < 32000) return 16000;
  if (xp < 50000) return 32000;
  if (xp < 75000) return 50000;

  return 75000;
}


export default function Header({
  xp,
  coins,
  streak,
  selectedShip,
  missionSeconds,
}: HeaderProps) {
 
  const shipIcon = spriteArt[selectedShip] || spriteArt.explorer;
  const level = getLevel(xp);
  const nextLevelXp = getNextLevelXp(xp);
  const levelStartXp = getLevelStartXp(xp);
  const progress = Math.min(
    ((xp - levelStartXp) / (nextLevelXp - levelStartXp)) * 100,
    100
  );

  return (
    <div className="card">
      <div className="ship">
        <img
          src={shipIcon}
          alt={selectedShip}
          className="headerShip"/></div>
      <h1>סייר החלל</h1>
      <div><Flame size={17} color="#fb923c" style={{verticalAlign:"-3px"}} /> רצף {streak} ימים</div>
      {missionSeconds !== null && missionSeconds !== undefined && (
        <div>
          <Timer size={17} style={{verticalAlign:"-3px"}} /> משימה רצה:{" "}
          <span className="ltrNum" dir="ltr">{String(Math.floor(missionSeconds / 60)).padStart(2, "0")}:{String(missionSeconds % 60).padStart(2, "0")}</span>
        </div>
      )}
      <div><Star size={17} color="#fbbf24" fill="#fbbf24" style={{verticalAlign:"-3px"}} /> רמה {level}</div>
      <div><Coins size={17} color="#fbbf24" style={{verticalAlign:"-3px"}} /> {coins}</div>
      <div className="xp"><span className="ltrNum" dir="ltr">XP {xp}</span></div>

      <div style={{ marginTop: "12px" }}>
        <div>התקדמות לרמה הבאה</div>
        <div style={{ height: "12px", background: "#28466f", borderRadius: "20px", overflow: "hidden", marginTop: "6px" }}>
          <div style={{ width: `${progress}%`, height: "100%", background: "linear-gradient(90deg,#3dff91,#ffcf33)" }} />
        </div>
        <div style={{ marginTop: "6px", fontSize: "14px" }}>
          <span className="ltrNum" dir="ltr">{xp} / {nextLevelXp} XP</span>
        </div>
      </div>
    </div>
  );
}
