import { Download, Gamepad2, Home, Rocket, Settings, Trash2, Trophy, Upload, Users } from "lucide-react";
import { useEffect, useState } from "react";
import Achievements from "./components/Achievements";
import Header from "./components/Header";
import MissionCard from "./components/MissionCard";
import PlanetMap from "./components/PlanetMap";
import Garage from "./components/Garage";
import TreasureBox from "./components/TreasureBox";
import SpaceBattle from "./components/SpaceBattle";
import ParentSettings from "./components/ParentSettings";
import { isParentPin } from "./doseSettings";
import "./styles/app.css";

export type GameData = {
  xp:number;
  coins:number;
  missions:number;
  streak:number;
  treasureReady:boolean;
  treasureOpened:boolean;
};

export default function App(){
 const [gameData,setGameData]=useState<GameData>({
  xp:Number(localStorage.getItem("xp")||0),
  coins:Number(localStorage.getItem("coins")||0),
  missions:Number(localStorage.getItem("missions")||0),
  streak:Number(localStorage.getItem("streak")||0),
  treasureReady:localStorage.getItem("treasureReady")==="true",
  treasureOpened:localStorage.getItem("treasureOpened")==="true"
 });
 const [selectedShip, setSelectedShip] = useState(
  localStorage.getItem("selectedShip") || "explorer"
  );
 const [screen, setScreen] = useState("home");
 const [missionSeconds, setMissionSeconds] = useState<number | null>(null);
 const [parentUnlocked, setParentUnlocked] = useState(false);
 const [, setDoseVersion] = useState(0);

 // Keep the mission timer visible on every screen while a mission is running.
 useEffect(() => {
  const update = () => {
   if (localStorage.getItem("missionRunning") !== "true") {
    setMissionSeconds(null);
    return;
   }
   const startedAt = Number(localStorage.getItem("missionStartedAt") || Date.now());
   const before = Number(localStorage.getItem("missionElapsedBeforePause") || 0);
   setMissionSeconds(Math.floor(before + (Date.now() - startedAt) / 1000));
  };
  update();
  const i = setInterval(update, 500);
  document.addEventListener("visibilitychange", update);
  return () => {
   clearInterval(i);
   document.removeEventListener("visibilitychange", update);
  };
 }, []);
 const SHIP_COSTS: Record<string, number> = {
  explorer: 0,
  falcon: 100,
  titan: 250,
  lightning: 500,
  orbiter: 1000,
  "lunar-x": 1500,
  "mars-runner": 2500,
  nova: 5000,
  "galaxy-rider": 10000,
  "cosmic-king": 25000,
};

const ownedShips = JSON.parse(
  localStorage.getItem("ownedShips") ||
    '["explorer"]'
);

const validOwnedShips = ownedShips.filter(
  (id: string) =>
    Object.keys(SHIP_COSTS).includes(id)
);

const spentOnShips = validOwnedShips.reduce(
  (sum: number, shipId: string) =>
    sum + SHIP_COSTS[shipId],
  0
);

const lifetimeCoins =
  gameData.coins + spentOnShips;
return (
  <div className="app" dir="rtl">
    <div className="container">
      <Header
        xp={gameData.xp}
        coins={gameData.coins}
        streak={gameData.streak}
        selectedShip={selectedShip}
        missionSeconds={missionSeconds}
      />

      {screen === "home" && (
        <>
          <MissionCard
            gameData={gameData}
            setGameData={setGameData}
          />

          <PlanetMap
            gameData={gameData}
            setGameData={setGameData}
          />

          <TreasureBox
            gameData={gameData}
            setGameData={setGameData}
          />
        </>
      )}

{screen === "garage" && (
  <Garage
    selectedShip={selectedShip}
    setSelectedShip={setSelectedShip}
    gameData={gameData}
    setGameData={setGameData}
  />
)}

      {screen === "battle" && (
        <SpaceBattle
          selectedShip={selectedShip}
          gameData={gameData}
          setGameData={setGameData}
        />
      )}

      {screen === "achievements" && (
<Achievements
  streak={gameData.streak}
  shipsOwned={validOwnedShips.length}
  lifetimeCoins={lifetimeCoins}
  xp={gameData.xp}
/>
      )}

      {screen === "settings" && (
        <div className="card">
          <h2><Settings size={22} style={{verticalAlign:"-4px"}} /> הגדרות</h2>

          <p>גרסה 1.0</p>

          {parentUnlocked ? (
            <ParentSettings
              onSave={() => setDoseVersion((v) => v + 1)}
            />
          ) : (
            <button
              className="startBtn"
              onClick={() => {
                // First entry, before a personal code exists: open
                // directly so the parent can set one. The developer
                // code stays hidden and is never asked for.
                if (!localStorage.getItem("parentPin")) {
                  setParentUnlocked(true);
                  return;
                }
                const pin = prompt("הכנס קוד הורים");
                if (!isParentPin(pin)) {
                  alert("קוד שגוי");
                  return;
                }
                setParentUnlocked(true);
              }}
            >
              <Users size={20} style={{verticalAlign:"-4px"}} /> מסך הורים — הגדרת מנה יומית
            </button>
          )}

<div
  dir="ltr"
  style={{
    opacity: 0.8,
    fontSize: "14px",
    marginTop: "20px",
    textAlign: "center",
  }}
>
<div>Developed by Yaya</div>
<div>Yaya 2026</div>

</div>
          <button
  className="startBtn"
  onClick={() => {
const saveData = { ...localStorage };

    navigator.clipboard.writeText(
      JSON.stringify(saveData)
    );

    alert("קוד השמירה הועתק ללוח");
  }}
>
  <Upload size={18} style={{verticalAlign:"-3px"}} /> ייצא שמירה
</button>

<button
  className="pauseBtn"
  onClick={() => {
    const pin = prompt(
      "הכנס קוד מפתח"
    );

    if (!isParentPin(pin)) {
      alert("קוד שגוי");
      return;
    }

    const saveCode = prompt(
      "הדבק כאן את קוד השמירה"
    );

    if (!saveCode) return;

    try {
      const saveData = JSON.parse(saveCode);

      Object.entries(saveData).forEach(
        ([key, value]) => {
          localStorage.setItem(
            key,
            String(value)
          );
        }
      );

      alert("השמירה שוחזרה בהצלחה");

      location.reload();
    } catch {
      alert("קוד שמירה לא תקין");
    }
  }}
>
  <Download size={18} style={{verticalAlign:"-3px"}} /> ייבא שמירה
</button>

          <button
            className="settingsBtn"
            onClick={() => {
                const pin = prompt(
  "הכנס קוד מפתח"
);

if (!isParentPin(pin)) {
  alert("קוד שגוי");
  return;
}
              if (
                confirm(
                  "למחוק את כל ההתקדמות?"
                )
              ) {
                localStorage.clear();
                location.reload();
              }
            }}
          >
            <Trash2 size={18} style={{verticalAlign:"-3px"}} /> איפוס כל ההתקדמות
          </button>
        </div>
      )}

      <div className="bottomNav">
<button
  className={
    screen === "home"
      ? "activeNav"
      : ""
  }
  onClick={() => setScreen("home")}
>
  <div><Home size={26} /></div>
  <div>בית</div>
</button>

<button
  className={
    screen === "garage"
      ? "activeNav"
      : ""
  }
  onClick={() => setScreen("garage")}
>
  <div><Rocket size={26} /></div>
  <div>מוסך</div>
</button>

<button
  className={
    screen === "battle"
      ? "activeNav"
      : ""
  }
  onClick={() => setScreen("battle")}
>
  <div><Gamepad2 size={26} /></div>
  <div>משחק</div>
</button>

<button
  className={
    screen === "achievements"
      ? "activeNav"
      : ""
  }
  onClick={() =>
    setScreen("achievements")
  }
>
  <div><Trophy size={26} /></div>
  <div>הישגים</div>
</button>

<button
  className={
    screen === "settings"
      ? "activeNav"
      : ""
  }
  onClick={() =>
    setScreen("settings")
  }
>
  <div><Settings size={26} /></div>
  <div>הגדרות</div>
</button>
      </div>
    </div>
  </div>
);
}
