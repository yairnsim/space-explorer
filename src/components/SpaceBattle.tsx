import { useEffect, useRef, useState } from "react";

type Enemy = { x: number; y: number; alive: boolean };
type Shot = { x: number; y: number };
type Game = {
  x: number; enemies: Enemy[]; shots: Shot[]; score: number; lives: number;
  elapsed: number; spawn: number; fire: number; last: number; active: boolean; paused: boolean;
};

const WIDTH = 360;
const HEIGHT = 480;

const SHIPS = [
  { id: "explorer", name: "Explorer", image: "01_Explorer.png" },
  { id: "falcon", name: "Falcon", image: "02_Falcon.png" },
  { id: "titan", name: "Titan", image: "03_Titan.png" },
  { id: "lightning", name: "Lightning", image: "04_Lightning.png" },
  { id: "orbiter", name: "Orbiter", image: "05_Orbiter.png" },
  { id: "lunar-x", name: "Lunar X", image: "06_Lunar_X.png" },
  { id: "mars-runner", name: "Mars Runner", image: "07_Mars_Runner.png" },
  { id: "nova", name: "Nova", image: "08_Nova.png" },
  { id: "galaxy-rider", name: "Galaxy Rider", image: "09_Galaxy_Rider.png" },
  { id: "cosmic-king", name: "Cosmic King", image: "10_Cosmic_King.png" },
];

export default function SpaceBattle({ selectedShip = "explorer" }: { selectedShip?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game>({ x: WIDTH / 2, enemies: [], shots: [], score: 0, lives: 3, elapsed: 0, spawn: 0, fire: 0, last: 0, active: false, paused: false });
  const inputRef = useRef({ left: false, right: false, shoot: false });
  const [status, setStatus] = useState<"ready" | "playing" | "paused" | "over">("ready");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const shipImage = useRef<HTMLImageElement | null>(null);

  const shipIndex = Math.max(0, SHIPS.findIndex(s => s.id === selectedShip.toLowerCase()));
  const ship = SHIPS[shipIndex];
  const moveSpeed = 220 + shipIndex * 15;
  const fireRate = 0.23 - shipIndex * 0.01;
  const shotCount = shipIndex >= 8 ? 3 : shipIndex >= 5 ? 2 : 1;

  useEffect(() => {
    const img = new Image();
    img.src = `/ships_icons/${ship.image}`;
    shipImage.current = img;
  }, [ship.image]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;

    const draw = () => {
      const g = gameRef.current;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = "#08152f";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = "#d4e8ff";
      for (let i = 0; i < 55; i++) ctx.fillRect((i * 79 + 13) % WIDTH, (i * 137 + 29) % HEIGHT, 2, 2);
      const img = shipImage.current;
      if (img?.complete && img.naturalWidth > 0) ctx.drawImage(img, g.x - 27, HEIGHT - 72, 54, 54);
      else { ctx.font = "42px sans-serif"; ctx.textAlign = "center"; ctx.fillText("🚀", g.x, HEIGHT - 29); }
      ctx.font = "30px sans-serif";
      ctx.textAlign = "center";
      for (const enemy of g.enemies) ctx.fillText("👾", enemy.x, enemy.y);
      ctx.fillStyle = "#6ff7ff";
      for (const shot of g.shots) ctx.fillRect(shot.x - 3, shot.y, 6, 16);
      if (!g.active || g.paused) {
        ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 170, WIDTH, 92);
        ctx.fillStyle = "white"; ctx.font = "bold 25px sans-serif";
        ctx.fillText(g.lives <= 0 ? "GAME OVER" : g.paused ? "⏸ PAUSED" : "SPACE BATTLE", WIDTH / 2, 223);
      }
    };

    const tick = (now: number) => {
      const g = gameRef.current;
      const dt = Math.min((now - (g.last || now)) / 1000, 0.05);
      g.last = now;
      if (g.active && !g.paused) {
        g.elapsed += dt;
        const difficulty = 1 + Math.floor(g.elapsed / 25);
        if (inputRef.current.left) g.x -= moveSpeed * dt;
        if (inputRef.current.right) g.x += moveSpeed * dt;
        g.x = Math.max(28, Math.min(WIDTH - 28, g.x));
        g.spawn += dt; g.fire += dt;
        if (g.spawn >= Math.max(0.35, 1.25 - difficulty * 0.09)) {
          g.enemies.push({ x: 22 + Math.random() * (WIDTH - 44), y: -25, alive: true }); g.spawn = 0;
        }
        if (inputRef.current.shoot && g.fire >= fireRate) {
          if (shotCount === 1) g.shots.push({ x: g.x, y: HEIGHT - 85 });
          if (shotCount === 2) {
            g.shots.push({ x: g.x - 12, y: HEIGHT - 85 }, { x: g.x + 12, y: HEIGHT - 85 });
          }
          if (shotCount === 3) {
            g.shots.push({ x: g.x - 18, y: HEIGHT - 85 }, { x: g.x, y: HEIGHT - 85 }, { x: g.x + 18, y: HEIGHT - 85 });
          }
          g.fire = 0;
        }
        for (const enemy of g.enemies) enemy.y += (48 + difficulty * 12) * dt;
        for (const shot of g.shots) shot.y -= 390 * dt;
        for (const enemy of g.enemies) {
          if (!enemy.alive) continue;
          for (const shot of g.shots) {
            if (Math.abs(enemy.x - shot.x) < 20 && Math.abs(enemy.y - shot.y) < 22) {
              enemy.alive = false; shot.y = -100; g.score += 100; setScore(g.score); break;
            }
          }
          if (enemy.alive && enemy.y > HEIGHT - 35 && Math.abs(enemy.x - g.x) < 35) {
            enemy.alive = false; g.lives -= 1; setLives(g.lives);
          } else if (enemy.alive && enemy.y > HEIGHT + 15) { enemy.alive = false; g.lives -= 1; setLives(g.lives); }
        }
        g.enemies = g.enemies.filter(e => e.alive);
        g.shots = g.shots.filter(s => s.y > -20);
        setWave(old => old === difficulty ? old : difficulty);
        if (g.lives <= 0) { g.active = false; setStatus("over"); inputRef.current = { left: false, right: false, shoot: false }; }
      }
      draw(); frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    const keyDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") inputRef.current.left = true;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") inputRef.current.right = true;
      if (e.key === " ") inputRef.current.shoot = true;
    };
    const keyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") inputRef.current.left = false;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") inputRef.current.right = false;
      if (e.key === " ") inputRef.current.shoot = false;
    };
    window.addEventListener("keydown", keyDown); window.addEventListener("keyup", keyUp);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp); };
  }, [moveSpeed, fireRate, shotCount]);

  const start = () => {
    gameRef.current = { x: WIDTH / 2, enemies: [], shots: [], score: 0, lives: 3, elapsed: 0, spawn: 0, fire: 0, last: performance.now(), active: true, paused: false };
    inputRef.current = { left: false, right: false, shoot: false };
    setScore(0); setLives(3); setWave(1); setStatus("playing");
  };
  const togglePause = () => {
    const g = gameRef.current;
    if (!g.active) return;
    g.paused = !g.paused; g.last = performance.now();
    inputRef.current = { left: false, right: false, shoot: false };
    setStatus(g.paused ? "paused" : "playing");
  };
  const bind = (key: "left" | "right" | "shoot") => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); inputRef.current[key] = true;
    },
    onPointerUp: () => { inputRef.current[key] = false; },
    onPointerCancel: () => { inputRef.current[key] = false; },
    onLostPointerCapture: () => { inputRef.current[key] = false; },
    onContextMenu: (e: React.MouseEvent<HTMLButtonElement>) => e.preventDefault(),
  });

  const controlStyle: React.CSSProperties = {
    width: 68, height: 68, flexShrink: 0, padding: 0,
    border: "2px solid #38bdf8", borderRadius: "50%",
    color: "white", background: "linear-gradient(145deg, #1e3a8a, #0b1738)",
    fontSize: 28, fontWeight: 700, cursor: "pointer",
    boxShadow: "0 0 14px rgba(56,189,248,0.4)",
    touchAction: "none", userSelect: "none",
    WebkitUserSelect: "none", WebkitTouchCallout: "none",
    WebkitTapHighlightColor: "transparent",
  };
  const shootStyle: React.CSSProperties = {
    ...controlStyle, width: 82, height: 82,
    background: "linear-gradient(145deg, #8b5cf6, #5b21b6)",
    border: "3px solid #c4b5fd",
    boxShadow: "0 0 18px rgba(139,92,246,0.5)",
    fontSize: 38, display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1,
  };

  return (
    <section className="card" dir="rtl">
      <h2>🎮 Space Battle</h2>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10, fontWeight: 700 }}>
        <span>🏆 {score}</span><span>שלב {wave}</span><span>{"❤️".repeat(Math.max(0, lives))}</span>
      </div>
      <div style={{ fontSize: 12, textAlign: "center", marginBottom: 8, opacity: 0.85 }}>
        🚀 {ship.name} | ⚡ מהירות {moveSpeed} | 🔫 {shotCount === 1 ? "ירייה אחת" : shotCount === 2 ? "ירייה כפולה" : "ירייה משולשת"}
      </div>
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-label="זירת קרב חלל" style={{ width: "100%", height: "auto", display: "block", borderRadius: 16, border: "1px solid #40618a" }} />
      <div dir="rtl" style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        gap: 8, marginTop: 12, padding: "12px 8px", borderRadius: 20,
        background: "#0b1026", touchAction: "none", userSelect: "none",
        WebkitUserSelect: "none", WebkitTouchCallout: "none"
      }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" style={controlStyle} {...bind("right")} aria-label="ימינה">▶</button>
          <button type="button" style={controlStyle} {...bind("left")} aria-label="שמאלה">◀</button>
        </div>
        <button type="button" style={shootStyle} {...bind("shoot")} aria-label="ירי">✦</button>
      </div>
      <p style={{ fontSize: 13, opacity: 0.8, textAlign: "center" }}>לחיצה ממושכת לתנועה ולירי. במחשב: חצים ומקש רווח.</p>
      {status === "ready" || status === "over" ? <button type="button" className="startBtn" onClick={start}>{status === "over" ? "🔄 משחק חדש" : "🚀 התחל משחק"}</button> : <button type="button" className="pauseBtn" onClick={togglePause}>{status === "paused" ? "▶️ המשך" : "⏸️ עצור"}</button>}
    </section>
  );
}