import { Rocket } from "lucide-react";
import WeaponIcon from "./WeaponIcon";
import { garageArt } from "../assets/garageArt";
const SHIPS = [
  { id: "explorer",     name: "סייר",     cost: 0, damage: 1, weapon: "ירי מפוזר" },
  { id: "falcon",       name: "בז",       cost: 100, damage: 1, weapon: "ירי מהיר" },
  { id: "titan",        name: "טיטאן",        cost: 250, damage: 2, weapon: "פצצת טיטאן" },
  { id: "lightning",    name: "ברק",     cost: 500, damage: 2, weapon: "שרשרת ברקים" },
  { id: "orbiter",      name: "מגן החלל",      cost: 1000, damage: 2, weapon: "מגן מסלולי" },
  { id: "lunar-x",      name: "לונאר",      cost: 1500, damage: 2, weapon: "טילי ירח" },
  { id: "mars-runner",  name: "סייר מאדים",  cost: 1500, damage: 3, weapon: "גל אש" },
  { id: "nova",         name: "להבה",         cost: 3000, damage: 3, weapon: "פיצוץ להבה" },
  { id: "galaxy-rider", name: "רוכב הגלקסיה", cost: 6000, damage: 3, weapon: "האטת זמן" },
  { id: "cosmic-king",  name: "מלך החלל",  cost: 12000, damage: 4, weapon: "סופרנובה" },
];

export default function Garage({
  selectedShip,
  setSelectedShip,
  gameData,
  setGameData,
  notify = () => {},
  storagePrefix = "",
  shipPrices,
}: {
  selectedShip: string;
  setSelectedShip: (ship: string) => void;
  gameData: any;
  setGameData: any;
  notify?: (message: string) => void;
  // Main app: original unprefixed keys and prices. Standalone battle page:
  // prefixed keys and its own recalibrated prices.
  storagePrefix?: string;
  shipPrices?: number[];
}) {
  const key = (name: string) => `${storagePrefix}${name}`;
  const ships = shipPrices
    ? SHIPS.map((ship, i) => ({ ...ship, cost: shipPrices[i] ?? ship.cost }))
    : SHIPS;
  const coins = Number(localStorage.getItem(key("coins")) || 0);

  let ownedShips: string[] = ["explorer"];
  try {
    const parsed = JSON.parse(
      localStorage.getItem(key("ownedShips")) || '["explorer"]'
    );
    if (Array.isArray(parsed)) ownedShips = parsed;
  } catch {
    ownedShips = ["explorer"];
  }

  const activeShip = selectedShip;

  // Ships must be bought in order: only the next ship can be purchased.
  const nextShipIndex = ships.findIndex((ship) => !ownedShips.includes(ship.id));

  function buyOrSelect(ship: (typeof ships)[0]) {
    if (ownedShips.includes(ship.id)) {
      localStorage.setItem(key("selectedShip"), ship.id);
      localStorage.setItem(key("ship"), ship.name);
      setSelectedShip(ship.id);
      return;
    }

    if (ships.indexOf(ship) !== nextShipIndex) {
      notify(`קודם צריך לקנות את ${ships[nextShipIndex].name}`);
      return;
    }

    if (coins < ship.cost) {
      notify("אין מספיק מטבעות");
      return;
    }

    const updatedShips = [...ownedShips, ship.id];

    localStorage.setItem(
      key("ownedShips"),
      JSON.stringify(updatedShips)
    );

    localStorage.setItem(
      key("coins"),
      String(coins - ship.cost)
    );

    setGameData({
  ...gameData,
  coins: coins - ship.cost,
    });

    localStorage.setItem(key("selectedShip"), ship.id);
    localStorage.setItem(key("ship"), ship.name);
    setSelectedShip(ship.id);

    notify(`רכשת את ${ship.name}!`);

  }

  return (
    <div className="card">
      <h3><Rocket size={21} color="#fb923c" style={{verticalAlign:"-4px"}} /> מוסך החלליות</h3>

      <div className="garageScroller">

      {ships.map((ship, index) => (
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
            <WeaponIcon shipId={ship.id} /> {ship.weapon}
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
      ? `קודם ${ships[nextShipIndex].name}`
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

