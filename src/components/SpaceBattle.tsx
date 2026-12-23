import { useEffect, useRef, useState } from "react";

type Enemy = { x: number; y: number; alive: boolean; hp: number; speed: number; kind: "normal" | "fast" | "tank" };
type Shot = { x: number; y: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number };
type Game = {
  x: number; enemies: Enemy[]; shots: Shot[]; particles: Particle[]; score: number; lives: number;
  wave: number; spawned: number; quota: number; between: number;
  spawn: number; fire: number; last: number; active: boolean; paused: boolean;
  shake: number; hurtFlash: number; invulnerable: number;
};

function explode(g: Game, x: number, y: number, color: string) {
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 60 + Math.random() * 140;
    g.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0.45 + Math.random() * 0.3, color, size: 2 + Math.random() * 3,
    });
  }
}

// Each wave sends more enemies, faster, and closer together.
function waveQuota(wave: number) {
  return 8 + (wave - 1) * 4;
}
function waveSpawnInterval(wave: number) {
  return Math.max(0.35, 1.15 - (wave - 1) * 0.09);
}
function waveEnemySpeed(wave: number) {
  return 55 + (wave - 1) * 9;
}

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
  const gameRef = useRef<Game>({ x: WIDTH / 2, enemies: [], shots: [], score: 0, lives: 3, wave: 1, spawned: 0, quota: waveQuota(1), between: 0, spawn: 0, fire: 0, last: 0, active: false, paused: false, particles: [], shake: 0, hurtFlash: 0, invulnerable: 0 });
  const inputRef = useRef({ left: false, right: false, shoot: false });
  const [status, setStatus] = useState<"ready" | "playing" | "paused" | "over">("ready");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [enemiesLeft, setEnemiesLeft] = useState(waveQuota(1));
  const [bestScore, setBestScore] = useState(() => Number(localStorage.getItem("battleBestScore") || 0));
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
      ctx.save();
      if (g.shake > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
      ctx.fillStyle = "#08152f";
      ctx.fillRect(-12, -12, WIDTH + 24, HEIGHT + 24);
      ctx.fillStyle = "#d4e8ff";
      for (let i = 0; i < 55; i++) ctx.fillRect((i * 79 + 13) % WIDTH, (i * 137 + 29) % HEIGHT, 2, 2);
      const img = shipImage.current;
      const blinking = g.invulnerable > 0 && Math.floor(g.invulnerable * 10) % 2 === 0;
      if (!blinking) {
        if (img?.complete && img.naturalWidth > 0) ctx.drawImage(img, g.x - 27, HEIGHT - 72, 54, 54);
        else { ctx.font = "42px sans-serif"; ctx.textAlign = "center"; ctx.fillText("🚀", g.x, HEIGHT - 29); }
      }
      ctx.textAlign = "center";
      for (const enemy of g.enemies) {
        ctx.font = enemy.kind === "tank" ? "40px sans-serif" : enemy.kind === "fast" ? "24px sans-serif" : "30px sans-serif";
        ctx.fillText(enemy.kind === "tank" ? "👹" : enemy.kind === "fast" ? "🛸" : "👾", enemy.x, enemy.y);
      }
      ctx.fillStyle = "#6ff7ff";
      for (const shot of g.shots) ctx.fillRect(shot.x - 3, shot.y, 6, 16);
      for (const p of g.particles) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      if (g.hurtFlash > 0) {
        ctx.fillStyle = `rgba(239,68,68,${Math.min(0.35, g.hurtFlash)})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
      ctx.textAlign = "center";
      if (g.active && g.between > 0) {
        ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 170, WIDTH, 92);
        ctx.fillStyle = "white"; ctx.font = "bold 25px sans-serif";
        ctx.fillText(`⭐ שלב ${g.wave}`, WIDTH / 2, 215);
        ctx.font = "16px sans-serif";
        ctx.fillText(`${g.quota} אויבים בדרך!`, WIDTH / 2, 243);
      } else if (!g.active || g.paused) {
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
        if (inputRef.current.left) g.x -= moveSpeed * dt;
        if (inputRef.current.right) g.x += moveSpeed * dt;
        g.x = Math.max(28, Math.min(WIDTH - 28, g.x));
        g.spawn += dt; g.fire += dt;
        if (g.between > 0) {
          g.between -= dt;
        } else if (g.spawned < g.quota && g.spawn >= waveSpawnInterval(g.wave)) {
          const roll = Math.random();
          const kind = g.wave >= 5 && roll < 0.12 ? "tank" : g.wave >= 3 && roll < 0.3 ? "fast" : "normal";
          const baseSpeed = waveEnemySpeed(g.wave);
          g.enemies.push({
            x: 22 + Math.random() * (WIDTH - 44), y: -25, alive: true, kind,
            hp: kind === "tank" ? 3 : 1,
            speed: kind === "fast" ? baseSpeed * 1.7 : kind === "tank" ? baseSpeed * 0.6 : baseSpeed,
          });
          g.spawned += 1; g.spawn = 0;
          setEnemiesLeft(g.quota - g.spawned + g.enemies.length);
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
        g.shake = Math.max(0, g.shake - dt);
        g.hurtFlash = Math.max(0, g.hurtFlash - dt * 1.4);
        g.invulnerable = Math.max(0, g.invulnerable - dt);
        for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
        g.particles = g.particles.filter(p => p.life > 0);
        for (const enemy of g.enemies) enemy.y += enemy.speed * dt;
        for (const shot of g.shots) shot.y -= 390 * dt;
        for (const enemy of g.enemies) {
          if (!enemy.alive) continue;
          for (const shot of g.shots) {
            if (Math.abs(enemy.x - shot.x) < 20 && Math.abs(enemy.y - shot.y) < 22) {
              shot.y = -100; enemy.hp -= 1;
              if (enemy.hp <= 0) {
                enemy.alive = false;
                explode(g, enemy.x, enemy.y - 12, enemy.kind === "tank" ? "#fb923c" : enemy.kind === "fast" ? "#c4b5fd" : "#6ff7ff");
                g.score += enemy.kind === "tank" ? 300 : enemy.kind === "fast" ? 150 : 100;
                setScore(g.score);
              } else {
                explode(g, enemy.x, enemy.y - 12, "#facc15");
              }
              break;
            }
          }
          if (enemy.alive && enemy.y > HEIGHT - 35 && Math.abs(enemy.x - g.x) < 35) {
            enemy.alive = false;
            explode(g, g.x, HEIGHT - 55, "#ef4444");
            if (g.invulnerable <= 0) {
              g.lives -= 1; setLives(g.lives);
              g.shake = 0.35; g.hurtFlash = 0.35; g.invulnerable = 1.2;
            }
          } else if (enemy.alive && enemy.y > HEIGHT + 15) { enemy.alive = false; }
        }
        g.enemies = g.enemies.filter(e => e.alive);
        g.shots = g.shots.filter(s => s.y > -20);
        setEnemiesLeft(g.quota - g.spawned + g.enemies.length);
        if (g.lives <= 0) {
          g.active = false; setStatus("over"); inputRef.current = { left: false, right: false, shoot: false };
          if (g.score > Number(localStorage.getItem("battleBestScore") || 0)) {
            localStorage.setItem("battleBestScore", String(g.score));
            setBestScore(g.score);
          }
        }
        else if (g.between <= 0 && g.spawned >= g.quota && g.enemies.length === 0) {
          // Wave cleared: next wave has more enemies. Every 3rd wave grants a life (max 5).
          g.wave += 1; g.spawned = 0; g.quota = waveQuota(g.wave); g.between = 2.2; g.spawn = 0;
          if (g.wave % 3 === 1 && g.lives < 5) { g.lives += 1; setLives(g.lives); }
          setWave(g.wave); setEnemiesLeft(g.quota);
        }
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
    gameRef.current = { x: WIDTH / 2, enemies: [], shots: [], score: 0, lives: 3, wave: 1, spawned: 0, quota: waveQuota(1), between: 2.2, spawn: 0, fire: 0, last: performance.now(), active: true, paused: false, particles: [], shake: 0, hurtFlash: 0, invulnerable: 0 };
    inputRef.current = { left: false, right: false, shoot: false };
    setScore(0); setLives(3); setWave(1); setEnemiesLeft(waveQuota(1)); setStatus("playing");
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
        <span>🏆 {score} · שיא {Math.max(bestScore, score)}</span><span>שלב {wave} · 👾 {enemiesLeft}</span><span>{"❤️".repeat(Math.max(0, lives))}</span>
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