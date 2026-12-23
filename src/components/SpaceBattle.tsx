import { useEffect, useRef, useState } from "react";

type Enemy = { x: number; y: number; alive: boolean };
type Shot = { x: number; y: number };
type Game = {
  x: number; enemies: Enemy[]; shots: Shot[]; score: number; lives: number;
  elapsed: number; spawn: number; fire: number; last: number; active: boolean; paused: boolean;
};

const WIDTH = 360;
const HEIGHT = 480;
const SHIPS: Record<string, string> = {
  explorer: "01_Explorer.png", falcon: "02_Falcon.png", titan: "03_Titan.png",
  lightning: "04_Lightning.png", orbiter: "05_Orbiter.png", "lunar-x": "06_Lunar_X.png",
  "mars-runner": "07_Mars_Runner.png", nova: "08_Nova.png",
  "galaxy-rider": "09_Galaxy_Rider.png", "cosmic-king": "10_Cosmic_King.png",
};

export default function SpaceBattle({ selectedShip = "explorer" }: { selectedShip?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game>({ x: WIDTH / 2, enemies: [], shots: [], score: 0, lives: 3, elapsed: 0, spawn: 0, fire: 0, last: 0, active: false, paused: false });
  const inputRef = useRef({ left: false, right: false, shoot: false });
  const [status, setStatus] = useState<"ready" | "playing" | "paused" | "over">("ready");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const shipImage = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = `/ships_icons/${SHIPS[selectedShip.toLowerCase()] ?? SHIPS.explorer}`;
    shipImage.current = img;
  }, [selectedShip]);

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
        if (inputRef.current.left) g.x -= 220 * dt;
        if (inputRef.current.right) g.x += 220 * dt;
        g.x = Math.max(28, Math.min(WIDTH - 28, g.x));
        g.spawn += dt; g.fire += dt;
        if (g.spawn >= Math.max(0.35, 1.25 - difficulty * 0.09)) {
          g.enemies.push({ x: 22 + Math.random() * (WIDTH - 44), y: -25, alive: true }); g.spawn = 0;
        }
        if (inputRef.current.shoot && g.fire >= 0.23) { g.shots.push({ x: g.x, y: HEIGHT - 85 }); g.fire = 0; }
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
  }, []);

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
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); inputRef.current[key] = true; },
    onPointerUp: () => { inputRef.current[key] = false; },
    onPointerCancel: () => { inputRef.current[key] = false; },
    onLostPointerCapture: () => { inputRef.current[key] = false; },
  });
  const controlStyle: React.CSSProperties = { border: 0, borderRadius: 14, padding: "15px 18px", color: "white", background: "#2563eb", fontSize: 20, fontWeight: 700, touchAction: "none", userSelect: "none" };
  return (
    <section className="card" dir="rtl">
      <h2>🎮 Space Battle</h2>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10, fontWeight: 700 }}>
        <span>🏆 {score}</span><span>שלב {wave}</span><span>{"❤️".repeat(Math.max(0, lives))}</span>
      </div>
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-label="זירת קרב חלל" style={{ width: "100%", height: "auto", display: "block", borderRadius: 16, border: "1px solid #40618a" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 12 }}>
        <div style={{ display: "flex", gap: 8 }}><button type="button" style={controlStyle} {...bind("right")} aria-label="ימינה">➡️</button><button type="button" style={controlStyle} {...bind("left")} aria-label="שמאלה">⬅️</button></div>
        <button type="button" style={{ ...controlStyle, background: "#e76f21", flex: 1 }} {...bind("shoot")}>🔫 ירי</button>
      </div>
      <p style={{ fontSize: 13, opacity: 0.8, textAlign: "center" }}>לחיצה ממושכת לתנועה ולירי. במחשב: חצים ומקש רווח.</p>
      {status === "ready" || status === "over" ? <button type="button" className="startBtn" onClick={start}>{status === "over" ? "🔄 משחק חדש" : "🚀 התחל משחק"}</button> : <button type="button" className="pauseBtn" onClick={togglePause}>{status === "paused" ? "▶️ המשך" : "⏸️ עצור"}</button>}
    </section>
  );
}
