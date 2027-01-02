import { useCallback, useEffect, useRef, useState } from "react";
import type { GameData } from "../App";
import { spriteArt } from "../assets/spriteArt";
import { enemyArt } from "../assets/enemyArt";
import { Crown, Gamepad2, Heart, Lock, Rocket, Trophy, Volume2, VolumeX } from "lucide-react";
import WeaponIcon from "./WeaponIcon";

const enemyImages: Record<string, HTMLImageElement> = {};
function enemyImage(key: string) {
  if (!enemyImages[key]) {
    const img = new Image();
    img.src = enemyArt[key];
    enemyImages[key] = img;
  }
  return enemyImages[key];
}
import { sounds, isMuted, setMuted, setSoundStorageKey } from "../sounds";
import {
  STANDALONE_COIN_BONUS_VALUE,
  STANDALONE_FIRST_CLEAR_BONUS,
  STANDALONE_REPEAT_BOSS_COINS_PER_STAGE,
  STANDALONE_SCORE_POINTS_PER_COIN,
  STANDALONE_WAVE_COINS_PER_STAGE,
} from "../standaloneBattle";

type Enemy = { x: number; y: number; alive: boolean; hp: number; speed: number; kind: "normal" | "fast" | "tank"; phase: number; shoot: number };
type EnemyShot = { x: number; y: number; vx: number };
type Boss = { x: number; y: number; hp: number; maxHp: number; dir: number; shoot: number };
type Shot = { x: number; y: number; vx?: number };
type Missile = { x: number; y: number; vx: number; vy: number; dead?: boolean };
type Effect = { kind: "ring" | "flash" | "bolt" | "wave" | "bomb" | "nova" | "fireball"; x: number; y: number; x2?: number; y2?: number; t: number; max: number; color: string };
type Bonus = { x: number; y: number; kind: "heart" | "triple" | "shield" | "coins" };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number };
type Game = {
  x: number; enemies: Enemy[]; shots: Shot[]; enemyShots: EnemyShot[]; particles: Particle[]; score: number; lives: number;
  stage: number; wave: number; spawned: number; between: number; boss: Boss | null; time: number;
  spawn: number; fire: number; last: number; active: boolean; paused: boolean;
  shake: number; hurtFlash: number; invulnerable: number;
  charge: number; specialQueued: boolean; missiles: Missile[];
  spreadUntil: number; rapidUntil: number; shieldUntil: number; slowUntil: number;
  bonuses: Bonus[]; tripleUntil: number; effects: Effect[]; scoreCoinsAwarded: number;
};

function explode(g: Game, x: number, y: number, color: string, count = 16) {
  for (let i = 0; i < count; i++) {
    const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 60 + Math.random() * 140;
    g.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0.45 + Math.random() * 0.3, color, size: 2 + Math.random() * 3,
    });
  }
}

// A stage has 10 waves; waves 1-9 are enemy waves and wave 10 is a boss.
// Waves get a little harder inside a stage, and stages get harder overall.
function waveQuota(stage: number, wave: number) {
  return 4 + wave + stage;
}
function waveSpawnInterval(stage: number, wave: number) {
  return Math.max(0.35, 0.9 - (stage - 1) * 0.1 - (wave - 1) * 0.04);
}
function waveEnemySpeed(stage: number, wave: number) {
  return 58 + (stage - 1) * 12 + (wave - 1) * 5;
}
// Boss strength is tuned per stage so each spaceship can push a bit further.
// The final boss regenerates faster than any ship except Cosmic King can
// damage it, so finishing the game requires the last spaceship.
const BOSS_HP = [30, 50, 80, 110, 150, 220, 340, 380, 600, 900];
const BOSS_REGEN = [0, 0, 2, 3, 4, 6, 12, 14, 28, 65];
const FIRST_CLEAR_BONUS = [30, 50, 80, 120, 180, 250, 500, 1000, 2000, 5000];
const MAX_STAGE = 10;
function bossHp(stage: number) {
  return BOSS_HP[Math.min(stage, MAX_STAGE) - 1];
}
function bossRegen(stage: number) {
  return BOSS_REGEN[Math.min(stage, MAX_STAGE) - 1];
}

const WIDTH = 360;
const HEIGHT = 480;

const SHIPS = [
  { id: "explorer", name: "סייר", damage: 1, color: "#38bdf8", weapon: "ירי מפוזר" },
  { id: "falcon", name: "בז", damage: 1, color: "#60a5fa", weapon: "ירי מהיר" },
  { id: "titan", name: "טיטאן", damage: 2, color: "#facc15", weapon: "פצצת טיטאן" },
  { id: "lightning", name: "ברק", damage: 2, color: "#fb7185", weapon: "שרשרת ברקים" },
  { id: "orbiter", name: "מגן החלל", damage: 2, color: "#22d3ee", weapon: "מגן מסלולי" },
  { id: "lunar-x", name: "לונאר", damage: 2, color: "#4ade80", weapon: "טילי ירח" },
  { id: "mars-runner", name: "סייר מאדים", damage: 3, color: "#fb923c", weapon: "גל אש" },
  { id: "nova", name: "להבה", damage: 3, color: "#c084fc", weapon: "פיצוץ להבה" },
  { id: "galaxy-rider", name: "רוכב הגלקסיה", damage: 3, color: "#a5f3fc", weapon: "האטת זמן" },
  { id: "cosmic-king", name: "מלך החלל", damage: 4, color: "#fbbf24", weapon: "סופרנובה" },
];

export default function SpaceBattle({
  selectedShip = "explorer",
  gameData,
  setGameData,
  storagePrefix = "",
  standaloneEconomy = false,
  onCoinsChange,
  onRunEnd,
  onStatusChange,
}: {
  selectedShip?: string;
  gameData?: GameData;
  setGameData?: (data: GameData) => void;
  // The main app uses its original unprefixed keys. The standalone battle
  // page passes a prefix so its progress is stored completely separately.
  storagePrefix?: string;
  // Standalone version: coins come from the battle itself (see
  // standaloneBattle.ts for the calibration).
  standaloneEconomy?: boolean;
  onCoinsChange?: (coins: number) => void;
  onRunEnd?: (score: number, stage: number) => void;
  onStatusChange?: (status: "ready" | "playing" | "paused" | "over") => void;
}) {
  const key = useCallback((name: string) => `${storagePrefix}${name}`, [storagePrefix]);
  setSoundStorageKey(key("soundMuted"));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game>({ x: WIDTH / 2, enemies: [], shots: [], enemyShots: [], score: 0, lives: 3, stage: 1, wave: 1, spawned: 0, between: 0, boss: null, time: 0, spawn: 0, fire: 0, last: 0, active: false, paused: false, particles: [], shake: 0, hurtFlash: 0, invulnerable: 0, charge: 0, specialQueued: false, missiles: [], spreadUntil: 0, rapidUntil: 0, shieldUntil: 0, slowUntil: 0, bonuses: [], tripleUntil: 0, effects: [], scoreCoinsAwarded: 0 });
  const inputRef = useRef<{ left: boolean; right: boolean; shoot: boolean; dragX: number | null }>({ left: false, right: false, shoot: false, dragX: null });
  const [status, setStatus] = useState<"ready" | "playing" | "paused" | "over">("ready");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [stage, setStage] = useState(1);
  const [wave, setWave] = useState(1);
  const [bestScore, setBestScore] = useState(() => Number(localStorage.getItem(key("battleBestScore")) || 0));
  const [unlockedStage, setUnlockedStage] = useState(() =>
    Math.min(MAX_STAGE, Math.max(1, Number(localStorage.getItem(key("battleUnlockedStage")) || 1)))
  );
  const [selectedStage, setSelectedStage] = useState(() =>
    Math.min(MAX_STAGE, Math.max(1, Number(localStorage.getItem(key("battleUnlockedStage")) || 1)))
  );
  const [awardMessage, setAwardMessage] = useState("");
  const [charge, setCharge] = useState(0);
  const [muted, setMutedState] = useState(isMuted());
  const shipImage = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  const shipIndex = Math.max(0, SHIPS.findIndex(s => s.id === selectedShip.toLowerCase()));
  const ship = SHIPS[shipIndex];
  const moveSpeed = 220 + shipIndex * 15;
  const fireRate = 0.23 - shipIndex * 0.01;
  const shotCount = shipIndex >= 8 ? 3 : shipIndex >= 5 ? 2 : 1;
  const damage = ship.damage;

  useEffect(() => {
    const img = new Image();
    img.src = spriteArt[ship.id];
    shipImage.current = img;
  }, [ship.id]);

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
        if (img?.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, g.x - 34, HEIGHT - 84, 68, 68);
        }
        if (g.shieldUntil > g.time) {
          ctx.strokeStyle = ship.color; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(g.x, HEIGHT - 50, 44, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.textAlign = "center";
      for (const enemy of g.enemies) {
        // Proportional sizes: fast smallest, tank clearly bigger.
        const w = enemy.kind === "tank" ? 76 : enemy.kind === "fast" ? 48 : 52;
        const img = enemyImage(
          enemy.kind === "tank" ? "enemy-tank" : enemy.kind === "fast" ? "enemy-fast" : "enemy-normal"
        );
        if (img.complete && img.naturalWidth > 0) {
          const h = (img.naturalHeight / img.naturalWidth) * w;
          ctx.drawImage(img, enemy.x - w / 2, enemy.y - h / 2, w, h);
        }
      }
      if (g.boss) {
        // Boss is clearly the biggest thing on screen.
        const bossImg = enemyImage("boss");
        if (bossImg.complete && bossImg.naturalWidth > 0) {
          const bw = 170;
          const bh = (bossImg.naturalHeight / bossImg.naturalWidth) * bw;
          ctx.drawImage(bossImg, g.boss.x - bw / 2, g.boss.y - bh / 2, bw, bh);
        }
        ctx.fillStyle = "#334155"; ctx.fillRect(40, 14, WIDTH - 80, 12);
        ctx.fillStyle = "#ef4444"; ctx.fillRect(40, 14, (WIDTH - 80) * Math.max(0, g.boss.hp / g.boss.maxHp), 12);
        ctx.fillStyle = "white"; ctx.font = "bold 12px sans-serif";
        ctx.fillText(`בוס שלב ${g.stage}`, WIDTH / 2, 44);
      }
      const shotWidth = 3 + damage * 2;
      ctx.shadowColor = ship.color; ctx.shadowBlur = 12;
      ctx.fillStyle = ship.color;
      for (const shot of g.shots) {
        ctx.beginPath();
        ctx.roundRect(shot.x - shotWidth / 2, shot.y, shotWidth, 18, shotWidth / 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.roundRect(shot.x - 1.5, shot.y + 2, 3, 10, 2);
        ctx.fill();
        ctx.fillStyle = ship.color;
      }
      for (const missile of g.missiles) {
        // Crescent moon missile with a glowing trail.
        ctx.shadowColor = "#fde68a"; ctx.shadowBlur = 16;
        ctx.fillStyle = "#fde68a";
        ctx.beginPath(); ctx.arc(missile.x, missile.y, 11, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#08152f";
        ctx.beginPath(); ctx.arc(missile.x + 6, missile.y - 3, 9, 0, Math.PI * 2); ctx.fill();
      }
      for (const bonus of g.bonuses) {
        const img = enemyImage(
          bonus.kind === "heart" ? "bonus-heart" : bonus.kind === "triple" ? "bonus-shots" : bonus.kind === "shield" ? "bonus-shield" : "bonus-coins"
        );
        if (img.complete && img.naturalWidth > 0) {
          const w = 44;
          const h = (img.naturalHeight / img.naturalWidth) * w;
          ctx.drawImage(img, bonus.x - w / 2, bonus.y - h / 2, w, h);
        }
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#f87171";
      for (const shot of g.enemyShots) { ctx.beginPath(); ctx.arc(shot.x, shot.y, 5, 0, Math.PI * 2); ctx.fill(); }
      for (const p of g.particles) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const e of g.effects) {
        const k = 1 - e.t / e.max;
        if (e.kind === "ring") {
          ctx.globalAlpha = k; ctx.strokeStyle = e.color; ctx.lineWidth = 6 * k + 1;
          ctx.shadowColor = e.color; ctx.shadowBlur = 18;
          ctx.beginPath(); ctx.arc(e.x, e.y, 20 + (1 - k) * 330, 0, Math.PI * 2); ctx.stroke();
        } else if (e.kind === "flash") {
          ctx.globalAlpha = k * 0.55; ctx.fillStyle = e.color;
          ctx.beginPath(); ctx.arc(e.x, e.y, 60 + (1 - k) * 260, 0, Math.PI * 2); ctx.fill();
        } else if (e.kind === "bolt") {
          ctx.globalAlpha = k; ctx.strokeStyle = e.color; ctx.lineWidth = 3;
          ctx.shadowColor = e.color; ctx.shadowBlur = 14;
          ctx.beginPath(); ctx.moveTo(e.x, e.y);
          const steps = 6;
          for (let i = 1; i < steps; i++) {
            const f = i / steps;
            ctx.lineTo(e.x + ((e.x2 ?? e.x) - e.x) * f + (Math.random() - 0.5) * 26,
                       e.y + ((e.y2 ?? e.y) - e.y) * f);
          }
          ctx.lineTo(e.x2 ?? e.x, e.y2 ?? e.y); ctx.stroke();
        } else if (e.kind === "bomb") {
          // A bomb arcs up from the ship and bursts in the middle.
          const f = 1 - k;
          if (f < 0.55) {
            const bx = e.x + ((e.x2 ?? e.x) - e.x) * (f / 0.55);
            const by = e.y + ((e.y2 ?? e.y) - e.y) * (f / 0.55) - Math.sin((f / 0.55) * Math.PI) * 40;
            ctx.fillStyle = "#1f2937"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#f97316";
            ctx.beginPath(); ctx.moveTo(bx, by - 13); ctx.quadraticCurveTo(bx + 8, by - 24, bx + 14, by - 20); ctx.stroke();
            ctx.fillStyle = "#fde68a";
            ctx.beginPath(); ctx.arc(bx + 15, by - 20, 3 + Math.random() * 2, 0, Math.PI * 2); ctx.fill();
          } else {
            const bf = (f - 0.55) / 0.45;
            ctx.globalAlpha = 1 - bf;
            ctx.fillStyle = "#f97316";
            ctx.beginPath(); ctx.arc(e.x2 ?? e.x, e.y2 ?? e.y, 30 + bf * 190, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#fde68a";
            ctx.beginPath(); ctx.arc(e.x2 ?? e.x, e.y2 ?? e.y, 18 + bf * 120, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(e.x2 ?? e.x, e.y2 ?? e.y, 40 + bf * 260, 0, Math.PI * 2); ctx.stroke();
          }
        } else if (e.kind === "nova") {
          // Supernova: a star bursts with rays and rings.
          const f = 1 - k;
          ctx.globalAlpha = 1 - f * 0.7;
          ctx.save();
          ctx.translate(e.x, e.y);
          ctx.rotate(f * 0.8);
          ctx.shadowColor = e.color; ctx.shadowBlur = 30;
          ctx.fillStyle = e.color;
          for (let i = 0; i < 12; i++) {
            ctx.rotate(Math.PI / 6);
            const len = (i % 2 === 0 ? 190 : 120) * Math.min(1, f * 2.2);
            ctx.beginPath();
            ctx.moveTo(0, -7); ctx.lineTo(len, 0); ctx.lineTo(0, 7);
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();
          ctx.shadowBlur = 0;
          ctx.globalAlpha = 1 - f;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(e.x, e.y, 26 + f * 60, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = e.color; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.arc(e.x, e.y, 30 + f * 300, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(e.x, e.y, 10 + f * 210, 0, Math.PI * 2); ctx.stroke();
        } else if (e.kind === "fireball") {
          const f = 1 - k;
          const bx = e.x + ((e.x2 ?? e.x) - e.x) * f;
          const by = e.y + ((e.y2 ?? e.y) - e.y) * f;
          ctx.shadowColor = "#f97316"; ctx.shadowBlur = 20;
          ctx.fillStyle = "#f97316";
          ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fde68a";
          ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
        } else if (e.kind === "wave") {
          const wy = e.y - (1 - k) * HEIGHT;
          ctx.globalAlpha = k;
          // Flame tongues rising across the whole width.
          for (let fx2 = 0; fx2 < WIDTH; fx2 += 26) {
            const flicker = Math.sin(g.time * 22 + fx2 * 0.7) * 14 + Math.random() * 10;
            const fh = 74 + flicker;
            const grad = ctx.createLinearGradient(0, wy + 60, 0, wy + 60 - fh);
            grad.addColorStop(0, "rgba(220,38,38,0.9)");
            grad.addColorStop(0.55, "rgba(249,115,22,0.95)");
            grad.addColorStop(1, "rgba(253,224,71,0.95)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(fx2, wy + 60);
            ctx.quadraticCurveTo(fx2 + 4, wy + 60 - fh * 0.6, fx2 + 13, wy + 60 - fh);
            ctx.quadraticCurveTo(fx2 + 22, wy + 60 - fh * 0.6, fx2 + 26, wy + 60);
            ctx.closePath(); ctx.fill();
          }
          ctx.fillStyle = "rgba(249,115,22,0.55)";
          ctx.fillRect(0, wy + 58, WIDTH, 34);
        }
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      ctx.restore();
      if (g.hurtFlash > 0) {
        ctx.fillStyle = `rgba(239,68,68,${Math.min(0.35, g.hurtFlash)})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
      ctx.textAlign = "center";
      if (g.active && g.between > 0) {
        ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 170, WIDTH, 92);
        ctx.fillStyle = "white"; ctx.font = "bold 25px sans-serif";
        ctx.fillText(g.wave === 10 ? "גל 10 — בוס!" : `שלב ${g.stage} · גל \u2066${g.wave}/10\u2069`, WIDTH / 2, 215);
        ctx.font = "16px sans-serif";
        ctx.fillText(g.wave === 10 ? "התכונן!" : `${waveQuota(g.stage, g.wave)} אויבים בדרך!`, WIDTH / 2, 243);
      } else if (!g.active || g.paused) {
        ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 170, WIDTH, 92);
        ctx.fillStyle = "white"; ctx.font = "bold 25px sans-serif";
        ctx.fillText(g.lives <= 0 ? "המשחק נגמר" : g.paused ? "בהפסקה" : "קרב החלל", WIDTH / 2, 223);
      }
    };

    const addCoins = (amount: number) => {
      if (amount <= 0) return;
      const newCoins = Number(localStorage.getItem(key("coins")) || 0) + amount;
      localStorage.setItem(key("coins"), String(newCoins));
      if (gameData && setGameData) setGameData({ ...gameData, coins: newCoins });
      onCoinsChange?.(newCoins);
    };
    // Standalone economy: 1 coin per 100 points, awarded as the score grows
    // so a long run pays along the way, not only at game over.
    const awardScoreCoins = (g: Game) => {
      if (!standaloneEconomy) return;
      const target = Math.floor(g.score / STANDALONE_SCORE_POINTS_PER_COIN);
      if (target > g.scoreCoinsAwarded) {
        addCoins(target - g.scoreCoinsAwarded);
        g.scoreCoinsAwarded = target;
      }
    };

    const tick = (now: number) => {
      const g = gameRef.current;
      const dt = Math.min((now - (g.last || now)) / 1000, 0.05);
      g.last = now;
      if (g.active && !g.paused) {
        if (inputRef.current.left) g.x -= moveSpeed * dt;
        if (inputRef.current.right) g.x += moveSpeed * dt;
        if (inputRef.current.dragX !== null) {
          // Dragging: the ship chases the finger. Ship speed sets how
          // fast it catches up, so better ships feel sharper.
          const follow = 1 - Math.exp(-(moveSpeed / 45) * dt);
          g.x += (inputRef.current.dragX - g.x) * follow;
        }
        g.x = Math.max(28, Math.min(WIDTH - 28, g.x));
        g.spawn += dt; g.fire += dt; g.time += dt;
        const slowed = g.slowUntil > g.time;
        if (g.specialQueued) {
          g.specialQueued = false;
          const killEnemies = (list: typeof g.enemies) => {
            for (const enemy of list) {
              if (!enemy.alive) continue;
              enemy.alive = false;
              explode(g, enemy.x, enemy.y - 12, ship.color);
              g.score += enemy.kind === "tank" ? 300 : enemy.kind === "fast" ? 150 : 100;
              localStorage.setItem(key("battleEnemiesKilled"), String(Number(localStorage.getItem(key("battleEnemiesKilled")) || 0) + 1));
            }
            setScore(g.score);
          };
          const damageBoss = (amount: number) => {
            if (!g.boss) return;
            g.boss.hp -= amount;
            explode(g, g.boss.x, g.boss.y, ship.color, 30);
            if (g.boss.hp <= 0) {
              // Let the regular hit handling finish the boss so rewards run once.
              g.boss.hp = damage;
              g.shots.push({ x: g.boss.x, y: g.boss.y });
            }
          };
          const ring = (color: string) => g.effects.push({ kind: "ring", x: g.x, y: HEIGHT - 60, t: 0.7, max: 0.7, color });
          const flash = (color: string) => g.effects.push({ kind: "flash", x: WIDTH / 2, y: HEIGHT / 2 - 60, t: 0.5, max: 0.5, color });
          if (shipIndex === 0) { g.spreadUntil = g.time + 6; ring(ship.color); }
          else if (shipIndex === 1) { g.rapidUntil = g.time + 6; ring(ship.color); }
          else if (shipIndex === 2) { g.effects.push({ kind: "bomb", x: g.x, y: HEIGHT - 80, x2: WIDTH / 2, y2: 190, t: 0.9, max: 0.9, color: "#facc15" }); killEnemies(g.enemies); damageBoss(40); g.shake = 0.4; }
          else if (shipIndex === 3) {
            const targets = [...g.enemies].filter((e) => e.alive).slice(0, 5);
            for (const t of targets) g.effects.push({ kind: "bolt", x: g.x, y: HEIGHT - 80, x2: t.x, y2: t.y, t: 0.45, max: 0.45, color: "#fde68a" });
            if (g.boss) g.effects.push({ kind: "bolt", x: g.x, y: HEIGHT - 80, x2: g.boss.x, y2: g.boss.y, t: 0.45, max: 0.45, color: "#fde68a" });
            killEnemies(targets);
            damageBoss(50);
          } else if (shipIndex === 4) { g.shieldUntil = g.time + 8; ring(ship.color); }
          else if (shipIndex === 5) {
            for (let i = 0; i < 6; i++) {
              const angle = -Math.PI / 2 + (i - 2.5) * 0.35;
              g.missiles.push({ x: g.x, y: HEIGHT - 85, vx: Math.cos(angle) * 260, vy: Math.sin(angle) * 260 });
            }
          } else if (shipIndex === 6) {
            g.effects.push({ kind: "wave", x: 0, y: HEIGHT, t: 0.8, max: 0.8, color: "#f97316" });
            killEnemies(g.enemies); damageBoss(70);
          }
          else if (shipIndex === 7) {
            for (const enemy of g.enemies) enemy.hp -= 5;
            killEnemies(g.enemies.filter((e) => e.hp <= 0));
            g.slowUntil = g.time + 4;
            for (const t of g.enemies.filter((e) => e.alive))
              g.effects.push({ kind: "fireball", x: g.x, y: HEIGHT - 80, x2: t.x, y2: t.y, t: 0.45, max: 0.45, color: "#c084fc" });
            if (g.boss) g.effects.push({ kind: "fireball", x: g.x, y: HEIGHT - 80, x2: g.boss.x, y2: g.boss.y, t: 0.45, max: 0.45, color: "#c084fc" });
            ring("#c084fc");
            damageBoss(90);
            g.shake = 0.4;
          } else if (shipIndex === 8) { g.slowUntil = g.time + 6; ring("#a5f3fc"); flash("#a5f3fc"); }
          else if (shipIndex === 9) {
            g.effects.push({ kind: "nova", x: WIDTH / 2, y: 200, t: 1.1, max: 1.1, color: "#fbbf24" });
            killEnemies(g.enemies);
            g.shieldUntil = g.time + 4;
            damageBoss(180);
            g.shake = 0.6;
          }
          sounds.special();
          setAwardMessage(`${ship.weapon}!`);
        }
        if (g.between > 0) {
          g.between -= dt;
          if (g.between <= 0 && g.wave === 10 && !g.boss) {
            g.boss = { x: WIDTH / 2, y: 95, hp: bossHp(g.stage), maxHp: bossHp(g.stage), dir: 1, shoot: 1.2 };
          }
        } else if (g.wave < 10 && g.spawned < waveQuota(g.stage, g.wave) && g.spawn >= waveSpawnInterval(g.stage, g.wave)) {
          const roll = Math.random();
          const kind = g.stage >= 2 && roll < 0.15 ? "tank" : (g.stage >= 2 || g.wave >= 4) && roll < 0.35 ? "fast" : "normal";
          const baseSpeed = waveEnemySpeed(g.stage, g.wave);
          g.enemies.push({
            x: 22 + Math.random() * (WIDTH - 44), y: -25, alive: true, kind,
            hp: kind === "tank" ? 3 : 1,
            speed: kind === "fast" ? baseSpeed * 1.7 : kind === "tank" ? baseSpeed * 0.6 : baseSpeed,
            phase: Math.random() * Math.PI * 2, shoot: 1 + Math.random() * 2,
          });
          g.spawned += 1; g.spawn = 0;
        }
        const currentFireRate = g.rapidUntil > g.time ? fireRate / 2 : fireRate;
        if (g.fire >= currentFireRate) { // auto fire
          if (g.spreadUntil > g.time) {
            for (const vx of [-160, -80, 0, 80, 160]) {
              g.shots.push({ x: g.x, y: HEIGHT - 85, vx });
            }
          } else {
            const effectiveShots = g.tripleUntil > g.time ? shotCount + 1 : shotCount;
            const offsets =
              effectiveShots === 1 ? [0]
              : effectiveShots === 2 ? [-12, 12]
              : effectiveShots === 3 ? [-18, 0, 18]
              : [-27, -9, 9, 27];
            for (const dx of offsets) g.shots.push({ x: g.x + dx, y: HEIGHT - 85 });
          }
          g.fire = 0;
          sounds.shoot();
        }
        g.shake = Math.max(0, g.shake - dt);
        g.hurtFlash = Math.max(0, g.hurtFlash - dt * 1.4);
        g.invulnerable = Math.max(0, g.invulnerable - dt);
        if (g.shieldUntil > g.time) g.invulnerable = Math.max(g.invulnerable, 0.1);
        for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
        g.particles = g.particles.filter(p => p.life > 0);
        for (const e of g.effects) e.t -= dt;
        g.effects = g.effects.filter(e => e.t > 0);
        for (const m of g.missiles) g.particles.push({ x: m.x, y: m.y + 8, vx: (Math.random() - 0.5) * 30, vy: 60, life: 0.35, color: "#fde68a", size: 2.5 });
        for (const enemy of g.enemies) {
          enemy.y += enemy.speed * dt * (slowed ? 0.35 : 1);
          if (enemy.kind === "fast") enemy.x += Math.sin(g.time * 4 + enemy.phase) * 70 * dt;
          enemy.x = Math.max(20, Math.min(WIDTH - 20, enemy.x));
          if (g.stage >= 2 && enemy.y > 0 && enemy.y < HEIGHT - 160) {
            enemy.shoot -= dt;
            if (enemy.shoot <= 0) {
              g.enemyShots.push({ x: enemy.x, y: enemy.y + 14, vx: 0 });
              enemy.shoot = Math.max(1.1, 2.8 - g.stage * 0.25) + Math.random() * 1.4;
            }
          }
        }
        if (g.boss) {
          const boss = g.boss;
          boss.hp = Math.min(boss.maxHp, boss.hp + bossRegen(g.stage) * dt);
          boss.x += boss.dir * (55 + g.stage * 12) * dt;
          if (boss.x < 55 || boss.x > WIDTH - 55) boss.dir *= -1;
          boss.y = 95 + Math.sin(g.time * 1.6) * 16;
          boss.shoot -= dt;
          if (boss.shoot <= 0) {
            const spread = g.stage >= 2 ? [-70, 0, 70] : [0];
            for (const vx of spread) g.enemyShots.push({ x: boss.x, y: boss.y + 42, vx });
            boss.shoot = Math.max(0.6, 1.5 - g.stage * 0.15);
          }
        }
        for (const shot of g.shots) { shot.y -= 390 * dt; shot.x += (shot.vx || 0) * dt; }
        for (const missile of g.missiles) {
          let target: (typeof g.enemies)[number] | null = null;
          let bestDistance = Infinity;
          for (const enemy of g.enemies) {
            if (!enemy.alive) continue;
            const distance = (enemy.x - missile.x) ** 2 + (enemy.y - missile.y) ** 2;
            if (distance < bestDistance) { bestDistance = distance; target = enemy; }
          }
          if (target) {
            const angle = Math.atan2(target.y - missile.y, target.x - missile.x);
            missile.vx += Math.cos(angle) * 900 * dt;
            missile.vy += Math.sin(angle) * 900 * dt;
          } else if (g.boss) {
            const angle = Math.atan2(g.boss.y - missile.y, g.boss.x - missile.x);
            missile.vx += Math.cos(angle) * 900 * dt;
            missile.vy += Math.sin(angle) * 900 * dt;
          }
          const missileSpeed = Math.hypot(missile.vx, missile.vy) || 1;
          if (missileSpeed > 380) { missile.vx *= 380 / missileSpeed; missile.vy *= 380 / missileSpeed; }
          missile.x += missile.vx * dt;
          missile.y += missile.vy * dt;
          for (const enemy of g.enemies) {
            if (enemy.alive && Math.abs(enemy.x - missile.x) < 22 && Math.abs(enemy.y - missile.y) < 24) {
              missile.dead = true;
              enemy.hp -= 6;
              if (enemy.hp <= 0) {
                enemy.alive = false;
                explode(g, enemy.x, enemy.y - 12, ship.color);
                g.score += enemy.kind === "tank" ? 300 : enemy.kind === "fast" ? 150 : 100;
                setScore(g.score);
                g.charge = Math.min(100, g.charge + 6);
                setCharge(g.charge);
                localStorage.setItem(key("battleEnemiesKilled"), String(Number(localStorage.getItem(key("battleEnemiesKilled")) || 0) + 1));
              }
              break;
            }
          }
          if (!missile.dead && g.boss && Math.abs(missile.x - g.boss.x) < 46 && Math.abs(missile.y - g.boss.y) < 44) {
            missile.dead = true;
            g.boss.hp -= 6;
            explode(g, missile.x, g.boss.y + 30, ship.color, 8);
            if (g.boss.hp <= 0) {
              g.boss.hp = damage;
              g.shots.push({ x: g.boss.x, y: g.boss.y });
            }
          }
        }
        g.missiles = g.missiles.filter((m) => !m.dead && m.y > -30 && m.x > -30 && m.x < WIDTH + 30);
        for (const shot of g.enemyShots) {
          shot.y += 215 * dt * (slowed ? 0.4 : 1); shot.x += shot.vx * dt * (slowed ? 0.4 : 1);
          if (Math.abs(shot.x - g.x) < 24 && shot.y > HEIGHT - 78 && shot.y < HEIGHT - 30) {
            shot.y = HEIGHT + 50;
            explode(g, g.x, HEIGHT - 55, "#ef4444");
            if (g.invulnerable <= 0) {
              g.lives -= 1; setLives(g.lives); sounds.hurt();
              g.shake = 0.35; g.hurtFlash = 0.35; g.invulnerable = 1.2;
            }
          }
        }
        g.enemyShots = g.enemyShots.filter(shot => shot.y < HEIGHT + 20);
        for (const enemy of g.enemies) {
          if (!enemy.alive) continue;
          for (const shot of g.shots) {
            if (Math.abs(enemy.x - shot.x) < 20 && Math.abs(enemy.y - shot.y) < 22) {
              shot.y = -100; enemy.hp -= damage;
              if (enemy.hp <= 0) {
                enemy.alive = false;
                explode(g, enemy.x, enemy.y - 12, enemy.kind === "tank" ? "#fb923c" : enemy.kind === "fast" ? "#c4b5fd" : "#6ff7ff");
                g.score += enemy.kind === "tank" ? 300 : enemy.kind === "fast" ? 150 : 100;
                localStorage.setItem(key("battleEnemiesKilled"), String(Number(localStorage.getItem(key("battleEnemiesKilled")) || 0) + 1));
                g.charge = Math.min(100, g.charge + 6);
                setCharge(g.charge);
                setScore(g.score);
                sounds.explosion();
                if (Math.random() < 0.12) {
                  const kinds: Bonus["kind"][] = ["heart", "triple", "shield", "coins"];
                  g.bonuses.push({
                    x: enemy.x, y: enemy.y,
                    kind: kinds[Math.floor(Math.random() * kinds.length)],
                  });
                }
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
              g.lives -= 1; setLives(g.lives); sounds.hurt();
              g.shake = 0.35; g.hurtFlash = 0.35; g.invulnerable = 1.2;
            }
          } else if (enemy.alive && enemy.y > HEIGHT + 15) { enemy.alive = false; }
        }
        if (g.boss) {
          for (const shot of g.shots) {
            if (Math.abs(shot.x - g.boss.x) < 46 && Math.abs(shot.y - g.boss.y) < 44) {
              shot.y = -100; g.boss.hp -= damage;
              explode(g, shot.x, g.boss.y + 30, "#facc15", 5);
              if (g.boss.hp <= 0) {
                explode(g, g.boss.x, g.boss.y, "#fb923c", 60);
                g.shake = 0.5;
                g.score += 1500 + g.stage * 500; setScore(g.score);
                g.boss = null; g.enemyShots = [];
                sounds.bossWin();
                const clearedStage = g.stage;
                let cleared: number[];
                try { cleared = JSON.parse(localStorage.getItem(key("battleClearedStages")) || "[]"); } catch { cleared = []; }
                const firstClear = !cleared.includes(clearedStage);
                if (firstClear) {
                  cleared.push(clearedStage);
                  localStorage.setItem(key("battleClearedStages"), JSON.stringify(cleared));
                }
                const coinAward = firstClear
                  ? (standaloneEconomy
                      ? STANDALONE_FIRST_CLEAR_BONUS[clearedStage - 1]
                      : FIRST_CLEAR_BONUS[clearedStage - 1])
                  : standaloneEconomy
                    ? clearedStage * STANDALONE_REPEAT_BOSS_COINS_PER_STAGE
                    : clearedStage * 2;
                addCoins(coinAward);
                awardScoreCoins(g);
                localStorage.setItem(key("battleBossWins"), String(Number(localStorage.getItem(key("battleBossWins")) || 0) + 1));
                const bestStage = Math.max(clearedStage, Number(localStorage.getItem(key("battleBestStage")) || 0));
                localStorage.setItem(key("battleBestStage"), String(bestStage));
                const nextUnlocked = Math.min(MAX_STAGE, Math.max(clearedStage + 1, Number(localStorage.getItem(key("battleUnlockedStage")) || 1)));
                localStorage.setItem(key("battleUnlockedStage"), String(nextUnlocked));
                setUnlockedStage(nextUnlocked);
                if (clearedStage >= MAX_STAGE) {
                  localStorage.setItem(key("gameCompleted"), "true");
                  setAwardMessage(`ניצחת את הבוס האחרון וסיימת את המשחק! +${coinAward} מטבעות`);
                  g.active = false; setStatus("over");
                  inputRef.current = { left: false, right: false, shoot: false, dragX: null };
                  if (g.score > Number(localStorage.getItem(key("battleBestScore")) || 0)) {
                    localStorage.setItem(key("battleBestScore"), String(g.score));
                    setBestScore(g.score);
                  }
                  onRunEnd?.(g.score, clearedStage);
                } else {
                  setAwardMessage(firstClear
                    ? `עברת את שלב ${clearedStage} לראשונה! +${coinAward} מטבעות`
                    : `ניצחת את הבוס של שלב ${clearedStage}! +${coinAward} מטבעות`);
                  g.stage += 1; g.wave = 1; g.spawned = 0; g.between = 1.6; g.spawn = 0;
                  if (g.lives < 5) { g.lives += 1; setLives(g.lives); }
                  setStage(g.stage); setWave(g.wave);
                }
              }
              break;
            }
          }
        }
        for (const bonus of g.bonuses) {
          bonus.y += 110 * dt;
          if (Math.abs(bonus.x - g.x) < 38 && bonus.y > HEIGHT - 95 && bonus.y < HEIGHT - 15) {
            bonus.y = HEIGHT + 100;
            sounds.pickup();
            if (bonus.kind === "heart") {
              if (g.lives < 5) { g.lives += 1; setLives(g.lives); }
              setAwardMessage("לב נוסף!");
            } else if (bonus.kind === "triple") {
              g.tripleUntil = g.time + 10;
              setAwardMessage(`ירייה נוספת ל־10 שניות! עכשיו ${shotCount + 1} יריות`);
            } else if (bonus.kind === "shield") {
              g.shieldUntil = g.time + 6;
              setAwardMessage("מגן ל־6 שניות!");
            } else {
              const coinValue = standaloneEconomy ? STANDALONE_COIN_BONUS_VALUE : 5;
              addCoins(coinValue);
              sounds.coin();
              setAwardMessage(`+${coinValue} מטבעות!`);
            }
          }
        }
        g.bonuses = g.bonuses.filter((b) => b.y < HEIGHT + 30);
        g.enemies = g.enemies.filter(e => e.alive);
        g.shots = g.shots.filter(s => s.y > -20);
        if (g.lives <= 0) {
          g.active = false; setStatus("over"); inputRef.current = { left: false, right: false, shoot: false, dragX: null };
          awardScoreCoins(g);
          if (g.score > Number(localStorage.getItem(key("battleBestScore")) || 0)) {
            localStorage.setItem(key("battleBestScore"), String(g.score));
            setBestScore(g.score);
          }
          onRunEnd?.(g.score, g.stage);
        }
        else if (g.between <= 0 && g.wave < 10 && g.spawned >= waveQuota(g.stage, g.wave) && g.enemies.length === 0) {
          if (standaloneEconomy) {
            addCoins(g.stage * STANDALONE_WAVE_COINS_PER_STAGE);
            awardScoreCoins(g);
          }
          g.wave += 1; g.spawned = 0; g.between = 1.6; g.spawn = 0; g.enemyShots = [];
          setWave(g.wave);
        }
      }
      draw(); frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    const keyDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") inputRef.current.left = true;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") inputRef.current.right = true;
      
      // Special weapon: Space, when the charge is full.
      if (e.key === " " &&
        !e.repeat
      ) {
        const g = gameRef.current;
        if (g.active && !g.paused && g.charge >= 100) {
          g.charge = 0;
          setCharge(0);
          g.specialQueued = true;
        }
      }
    };
    const keyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") inputRef.current.left = false;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") inputRef.current.right = false;
      
    };
    window.addEventListener("keydown", keyDown); window.addEventListener("keyup", keyUp);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp); };
  }, [moveSpeed, fireRate, shotCount, damage, ship, shipIndex, gameData, setGameData, key, standaloneEconomy, onCoinsChange, onRunEnd]);

  const start = () => {
    gameRef.current = { x: WIDTH / 2, enemies: [], shots: [], enemyShots: [], score: 0, lives: 3, stage: selectedStage, wave: 1, spawned: 0, between: 1.6, boss: null, time: 0, spawn: 0, fire: 0, last: performance.now(), active: true, paused: false, particles: [], shake: 0, hurtFlash: 0, invulnerable: 0, charge: 0, specialQueued: false, missiles: [], spreadUntil: 0, rapidUntil: 0, shieldUntil: 0, slowUntil: 0, bonuses: [], tripleUntil: 0, effects: [], scoreCoinsAwarded: 0 };
    inputRef.current = { left: false, right: false, shoot: false, dragX: null };
    setScore(0); setLives(3); setStage(selectedStage); setWave(1); setAwardMessage(""); setCharge(0); setStatus("playing");
  };
  const togglePause = () => {
    const g = gameRef.current;
    if (!g.active) return;
    g.paused = !g.paused; g.last = performance.now();
    inputRef.current = { left: false, right: false, shoot: false, dragX: null };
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
    width: 72, height: 72, flexShrink: 0, padding: 0,
    border: "3px solid #38bdf8", borderRadius: "50%",
    color: "#bae6fd",
    background:
      "radial-gradient(circle at 35% 30%, #3b82f6 0%, #1e3a8a 45%, #0b1738 100%)",
    fontSize: 30, fontWeight: 900, cursor: "pointer",
    boxShadow:
      "0 6px 0 #0c2a5e, 0 10px 18px rgba(0,0,0,.55), inset 0 2px 6px rgba(255,255,255,.45), 0 0 16px rgba(56,189,248,.45)",
    textShadow: "0 2px 4px rgba(0,0,0,.6)",
    touchAction: "none", userSelect: "none",
    WebkitUserSelect: "none", WebkitTouchCallout: "none",
    WebkitTapHighlightColor: "transparent",
  };

  return (
    <section className="card" dir="rtl">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center", marginBottom: 8 }}>
        {Array.from({ length: MAX_STAGE }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            disabled={n > unlockedStage || status === "playing" || status === "paused"}
            onClick={() => { setSelectedStage(n); setStage(n); }}
            style={{
              minWidth: 44, padding: "8px 6px", borderRadius: 10, fontWeight: 700,
              border: selectedStage === n ? "2px solid #38bdf8" : "1px solid #40618a",
              background: n > unlockedStage ? "#1e293b" : selectedStage === n ? "#1e3a8a" : "#0b1738",
              color: n > unlockedStage ? "#64748b" : "white",
            }}
          >
            {n > unlockedStage ? <><Lock size={13} style={{verticalAlign:"-2px"}} /> {n}</> : n === MAX_STAGE ? <><Crown size={14} color="#fbbf24" style={{verticalAlign:"-2px"}} /> {n}</> : n}
          </button>
        ))}
      </div>
      <h2><Gamepad2 size={22} color="#c084fc" style={{verticalAlign:"-4px"}} /> קרב החלל</h2>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10, fontWeight: 700 }}>
        <span><Trophy size={17} color="#fbbf24" style={{verticalAlign:"-3px"}} /> {score} · שיא {Math.max(bestScore, score)}</span><span>שלב {stage} · גל <span className="ltrNum" dir="ltr">{wave}/10</span></span><span>{Array.from({length: Math.max(0, lives)}).map((_, i) => <Heart key={i} size={17} color="#f87171" fill="#f87171" style={{verticalAlign:"-3px"}} />)}</span>
        <button
          type="button"
          aria-label={muted ? "הפעל צלילים" : "השתק צלילים"}
          onClick={() => { setMuted(!muted); setMutedState(!muted); }}
          style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", padding: 0 }}
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>
      {status !== "playing" && status !== "paused" && (
      <>
      <div style={{ fontSize: 12, textAlign: "center", marginBottom: 8, opacity: 0.85 }}>
        <Rocket size={15} color="#fb923c" style={{verticalAlign:"-2px"}} /> {ship.name} | מהירות {moveSpeed} | {shotCount === 1 ? "ירייה אחת" : shotCount === 2 ? "ירייה כפולה" : "ירייה משולשת"} | נזק {damage} | {ship.weapon}
      </div>
      <div style={{ fontSize: 11, textAlign: "center", marginBottom: 8, opacity: 0.65 }}>
        במחשב: חצים או A/D לזוז, רווח לנשק מיוחד
      </div>
      </>
      )}
      {awardMessage && (
        <div style={{ textAlign: "center", fontWeight: 700, marginBottom: 8 }}>{awardMessage}</div>
      )}
      <div style={{ height: 14, background: "#1e293b", borderRadius: 999, overflow: "hidden", marginBottom: 8 }}>
        <div style={{ height: "100%", width: `${charge}%`, background: ship.color, transition: "width .15s" }} />
      </div>
      <canvas
        ref={canvasRef} width={WIDTH} height={HEIGHT} aria-label="זירת קרב חלל"
        style={{ width: "100%", height: "auto", display: "block", borderRadius: 16, border: "1px solid #40618a", touchAction: "pan-y" }}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          inputRef.current.dragX = ((e.clientX - rect.left) / rect.width) * WIDTH;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (inputRef.current.dragX === null) return;
          const rect = e.currentTarget.getBoundingClientRect();
          inputRef.current.dragX = ((e.clientX - rect.left) / rect.width) * WIDTH;
        }}
        onPointerUp={() => { inputRef.current.dragX = null; }}
        onPointerCancel={() => { inputRef.current.dragX = null; }}
      />
      <div dir="rtl" style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        gap: 8, marginTop: 12, padding: "12px 8px", borderRadius: 20,
        background: "#0b1026", touchAction: "none", userSelect: "none",
        WebkitUserSelect: "none", WebkitTouchCallout: "none"
      }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" style={controlStyle} {...bind("right")} aria-label="ימינה">➤</button>
          <button type="button" style={controlStyle} {...bind("left")} aria-label="שמאלה"><span style={{ display: "inline-block", transform: "scaleX(-1)" }}>➤</span></button>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            type="button"
            aria-label={ship.weapon}
            disabled={charge < 100 || status !== "playing"}
            onClick={() => {
              const g = gameRef.current;
              if (g.charge >= 100) {
                g.charge = 0;
                setCharge(0);
                g.specialQueued = true;
              }
            }}
            style={{
              ...controlStyle, width: 64, height: 64, fontSize: 28,
              border: `3px solid ${ship.color}`,
              background: "#0b1738",
              opacity: charge >= 100 ? 1 : 0.4,
            }}
          >
            <WeaponIcon shipId={ship.id} size={30} color={ship.color} />
          </button>
        </div>
      </div>
      <p style={{ fontSize: 13, opacity: 0.8, textAlign: "center" }}>הירי אוטומטי. גרור באצבע על הזירה או השתמש בחצים. במחשב: חצים לזוז, רווח לנשק מיוחד.</p>
      {status === "ready" || status === "over" ? <button type="button" className="startBtn" onClick={start}>{status === "over" ? "משחק חדש" : "התחל משחק"}</button> : <button type="button" className="pauseBtn" onClick={togglePause}>{status === "paused" ? "המשך" : "עצור"}</button>}
    </section>
  );
}