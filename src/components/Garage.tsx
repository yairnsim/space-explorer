import { Rocket } from "lucide-react";
import { garageArt } from "../assets/garageArt";
const SHIPS = [
  { id: "explorer",     image: "/ships/01_Explorer.png",     name:  "Explorer",     cost: 0, damage: 1, weapon: "ירי מפוזר", weaponIcon: "🌀" },
  { id: "falcon",       image: "/ships/02_Falcon.png",       name:  "Falcon",       cost: 100, damage: 1, weapon: "ירי מהיר", weaponIcon: "⚡" },
  { id: "titan",        image: "/ships/03_Titan.png",        name:  "Titan",        cost: 250, damage: 2, weapon: "פצצת טיטאן", weaponIcon: "💣" },
  { id: "lightning",    image: "/ships/04_Lightning.png",    name: "Lightning",     cost: 500, damage: 2, weapon: "שרשרת ברקים", weaponIcon: "🌩️" },
  { id: "orbiter",      image: "/ships/05_Orbiter.png",      name:  "Orbiter",      cost: 1000, damage: 2, weapon: "מגן מסלולי", weaponIcon: "🛡️" },
  { id: "lunar-x",      image: "/ships/06_Lunar_X.png",      name:  "Lunar_X",      cost: 1500, damage: 2, weapon: "טילי ירח", weaponIcon: "🌙" },
  { id: "mars-runner",  image: "/ships/07_Mars_Runner.png",  name:  "Mars_Runner",  cost: 1500, damage: 3, weapon: "גל אש", weaponIcon: "🔥" },
  { id: "nova",         image: "/ships/08_Nova.png",         name:  "Nova",         cost: 3000, damage: 3, weapon: "פיצוץ נובה", weaponIcon: "💜" },
  { id: "galaxy-rider", image: "/ships/09_Galaxy_Rider.png", name:  "Galaxy_Rider", cost: 6000, damage: 3, weapon: "האטת זמן", weaponIcon: "⏳" },
  { id: "cosmic-king",  image: "/ships/10_Cosmic_King.png",  name:  "Cosmic_King",  cost: 12000, damage: 4, weapon: "סופרנובה", weaponIcon: "👑" },
];

export default function Garage({
  selectedShip,
  setSelectedShip,
  gameData,
  setGameData,
}: {
  selectedShip: string;
  setSelectedShip: (ship: string) => void;
  gameData: any;
  setGameData: any;
}) {
  const coins = Number(localStorage.getItem("coins") || 0);

  const ownedShips = JSON.parse(
    localStorage.getItem("ownedShips") || '["explorer"]'
  );

  const activeShip = selectedShip;

  // Ships must be bought in order: only the next ship can be purchased.
  const nextShipIndex = SHIPS.findIndex((ship) => !ownedShips.includes(ship.id));

  function buyOrSelect(ship: (typeof SHIPS)[0]) {
    if (ownedShips.includes(ship.id)) {
      localStorage.setItem("selectedShip", ship.id);
      localStorage.setItem("ship", ship.name);
      setSelectedShip(ship.id);
      return;
    }

    if (SHIPS.indexOf(ship) !== nextShipIndex) {
      alert(`קודם צריך לקנות את ${SHIPS[nextShipIndex].name}`);
      return;
    }

    if (coins < ship.cost) {
      alert("אין מספיק מטבעות");
      return;
    }

    const updatedShips = [...ownedShips, ship.id];

    localStorage.setItem(
      "ownedShips",
      JSON.stringify(updatedShips)
    );

    localStorage.setItem(
      "coins",
      String(coins - ship.cost)
    );

    setGameData({
  ...gameData,
  coins: coins - ship.cost,
    });

    localStorage.setItem("selectedShip", ship.id);
    localStorage.setItem("ship", ship.name);
    setSelectedShip(ship.id);

    alert(`רכשת את ${ship.name}`);

  }

  return (
    <div className="card">
      <h3><Rocket size={21} color="#fb923c" style={{verticalAlign:"-4px"}} /> מוסך החלליות</h3>

      <div className="garageScroller">

      {SHIPS.map((ship, index) => (
        <div
          key={ship.id}
          className="garageItem"
        >

          <img
            src={garageArt[ship.id]}
            alt={ship.name}
            className="shipImage"
          />
          <div style={{ fontSize: 12, textAlign: "center", marginBottom: 6 }}>
            {ship.name}
            <br />
            נזק {ship.damage} · מומלץ לשלב {index + 1}
            <br />
            {ship.weaponIcon} {ship.weapon}
          </div>

{ownedShips.includes(ship.id) ? (
  <button
    className={
      activeShip === ship.id
        ? "garageBtn active"
        : "garageBtn select"
    }
    onClick={() => buyOrSelect(ship)}
  >
    {activeShip === ship.id
      ? "פעילה"
      : "בחר"}
  </button>
) : (
  <button
    className={
      index === nextShipIndex && coins >= ship.cost
        ? "garageBtn buy"
        : "garageBtn locked"
    }
    onClick={() => buyOrSelect(ship)}
  >
    {index !== nextShipIndex
      ? `קודם ${SHIPS[nextShipIndex].name}`
      : coins >= ship.cost
        ? ship.cost + " מטבעות"
        : ship.cost + " מטבעות"}
  </button>
          )}
        </div>
      ))}
    </div>
    </div>
  );
}

