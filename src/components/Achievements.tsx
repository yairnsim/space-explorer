import { CheckCircle2, Coins, Gamepad2, Lock, Rocket, Star, Trophy } from "lucide-react";
export default function Achievements({
  streak,
  shipsOwned,
  lifetimeCoins,
  xp,
}: {
  streak: number;
  shipsOwned: number;
  lifetimeCoins: number;
  xp: number;
}) {
  const missionAchievements = [
  {
    title: "משימה ראשונה",
    unlocked: streak >= 1,
    progress: `${Math.min(streak, 1)} / 1`,
  },
  {
    title: "10 משימות",
    unlocked: streak >= 10,
    progress: `${Math.min(streak, 10)} / 10`,
  },
  {
    title: "25 משימות",
    unlocked: streak >= 25,
    progress: `${Math.min(streak, 25)} / 25`,
  },
  {
    title: "50 משימות",
    unlocked: streak >= 50,
    progress: `${Math.min(streak, 50)} / 50`,
  },
  {
    title: "100 משימות",
    unlocked: streak >= 100,
    progress: `${Math.min(streak, 100)} / 100`,
  },
  {
    title: "250 משימות",
    unlocked: streak >= 250,
    progress: `${Math.min(streak, 250)} / 250`,
  },
];

  const shipAchievements = [
    {
      title: "חללית ראשונה",
      unlocked: shipsOwned >= 1,
      progress: `${Math.min(shipsOwned, 1)} / 1`,
    },
    {
      title: "5 חלליות",
      unlocked: shipsOwned >= 5,
      progress: `${Math.min(shipsOwned, 5)} / 5`,
    },
    {
      title: "כל החלליות",
      unlocked: shipsOwned >= 10,
      progress: `${Math.min(shipsOwned, 10)} / 10`,
    },
  ];

const coinAchievements = [
  {
    title: "100 מטבעות",
    unlocked: lifetimeCoins >= 100,
    progress: `${Math.min(lifetimeCoins, 100)} / 100`,
  },
  {
    title: "1000 מטבעות",
    unlocked: lifetimeCoins >= 1000,
    progress: `${Math.min(lifetimeCoins, 1000)} / 1000`,
  },
  {
    title: "5000 מטבעות",
    unlocked: lifetimeCoins >= 5000,
    progress: `${Math.min(lifetimeCoins, 5000)} / 5000`,
  },
  {
    title: "10000 מטבעות",
    unlocked: lifetimeCoins >= 10000,
    progress: `${Math.min(lifetimeCoins, 10000)} / 10000`,
  },
  {
    title: "25000 מטבעות",
    unlocked: lifetimeCoins >= 25000,
    progress: `${Math.min(lifetimeCoins, 25000)} / 25000`,
  },
  {
    title: "50000 מטבעות",
    unlocked: lifetimeCoins >= 50000,
    progress: `${Math.min(lifetimeCoins, 50000)} / 50000`,
  },
];

const level =
  xp < 100 ? 1 :
  xp < 250 ? 2 :
  xp < 500 ? 3 :
  xp < 1000 ? 4 :
  xp < 2000 ? 5 :
  xp < 4000 ? 6 :
  xp < 8000 ? 7 :
  xp < 16000 ? 8 :
  xp < 32000 ? 9 :
  xp < 50000 ? 10 :
  xp < 75000 ? 11 :
  12;

const levelAchievements = [
  {
    title: "רמה 2",
    unlocked: level >= 2,
    progress: `${Math.min(level, 2)} / 2`,
  },
  {
    title: "רמה 5",
    unlocked: level >= 5,
    progress: `${Math.min(level, 5)} / 5`,
  },
  {
    title: "רמה 7",
    unlocked: level >= 7,
    progress: `${Math.min(level, 7)} / 7`,
  },
  {
    title: "רמה 10",
    unlocked: level >= 10,
    progress: `${Math.min(level, 10)} / 10`,
  },
  {
    title: "רמה 11",
    unlocked: level >= 11,
    progress: `${Math.min(level, 11)} / 11`,
  },
  {
    title: "רמה 12",
    unlocked: level >= 12,
    progress: `${Math.min(level, 12)} / 12`,
  },
];

  const battleBestStage = Number(localStorage.getItem("battleBestStage") || 0);
  const battleBossWins = Number(localStorage.getItem("battleBossWins") || 0);
  const battleEnemiesKilled = Number(localStorage.getItem("battleEnemiesKilled") || 0);
  const battleBestScore = Number(localStorage.getItem("battleBestScore") || 0);
  const gameCompleted = localStorage.getItem("gameCompleted") === "true";

  const battleAchievements = [
    { title: "100 אויבים בקרב", unlocked: battleEnemiesKilled >= 100, progress: `${Math.min(battleEnemiesKilled, 100)} / 100` },
    { title: "500 אויבים בקרב", unlocked: battleEnemiesKilled >= 500, progress: `${Math.min(battleEnemiesKilled, 500)} / 500` },
    { title: "1000 אויבים בקרב", unlocked: battleEnemiesKilled >= 1000, progress: `${Math.min(battleEnemiesKilled, 1000)} / 1000` },
    { title: "בוס ראשון", unlocked: battleBossWins >= 1, progress: `${Math.min(battleBossWins, 1)} / 1` },
    { title: "10 ניצחונות על בוסים", unlocked: battleBossWins >= 10, progress: `${Math.min(battleBossWins, 10)} / 10` },
    { title: "להגיע לשלב 5", unlocked: battleBestStage >= 5, progress: `${Math.min(battleBestStage, 5)} / 5` },
    { title: "להגיע לשלב 8", unlocked: battleBestStage >= 8, progress: `${Math.min(battleBestStage, 8)} / 8` },
    { title: "שיא 10,000 בקרב", unlocked: battleBestScore >= 10000, progress: `${Math.min(battleBestScore, 10000).toLocaleString()} / 10,000` },
    { title: "שיא 25,000 בקרב", unlocked: battleBestScore >= 25000, progress: `${Math.min(battleBestScore, 25000).toLocaleString()} / 25,000` },
    { title: "לנצח את הבוס האחרון ולסיים את המשחק", unlocked: gameCompleted, progress: gameCompleted ? "1 / 1" : "0 / 1" },
  ];

  return (
    <div className="card">
      <h2><Trophy size={22} color="#fbbf24" style={{verticalAlign:"-4px"}} /> הישגים</h2>

      <div className="achievementScroller">

        <div className="achievementPage">
          <h3><Rocket size={19} color="#fb923c" style={{verticalAlign:"-3px"}} /> משימות</h3>

          {missionAchievements.map((achievement) => (
            <div
              key={achievement.title}
              className="achievementItem"
            >
              <div>
                {achievement.unlocked ? <CheckCircle2 size={16} color="#4ade80" style={{verticalAlign:"-3px"}} /> : <Lock size={16} style={{verticalAlign:"-3px"}} />}{" "}
                {achievement.title}
              </div>

              <div className="achievementProgress ltrNum" dir="ltr">
                {achievement.progress}
              </div>
            </div>
          ))}
        </div>

        <div className="achievementPage">
          <h3><Rocket size={19} color="#38bdf8" style={{verticalAlign:"-3px"}} /> חלליות</h3>

          {shipAchievements.map((achievement) => (
            <div
              key={achievement.title}
              className="achievementItem"
            >
              <div>
                {achievement.unlocked ? <CheckCircle2 size={16} color="#4ade80" style={{verticalAlign:"-3px"}} /> : <Lock size={16} style={{verticalAlign:"-3px"}} />}{" "}
                {achievement.title}
              </div>

              <div className="achievementProgress ltrNum" dir="ltr">
                {achievement.progress}
              </div>
            </div>
          ))}
        </div>

        <div className="achievementPage">
  <h3><Coins size={19} color="#fbbf24" style={{verticalAlign:"-3px"}} /> מטבעות</h3>

  {coinAchievements.map((achievement) => (
    <div
      key={achievement.title}
      className="achievementItem"
    >
      <div>
        {achievement.unlocked
          ? <CheckCircle2 size={16} color="#4ade80" style={{verticalAlign:"-3px"}} />
          : <Lock size={16} style={{verticalAlign:"-3px"}} />}{" "}
        {achievement.title}
      </div>

      <div className="achievementProgress ltrNum" dir="ltr">
        {achievement.progress}
      </div>
    </div>
  ))}
</div>

<div className="achievementPage">
  <h3><Star size={19} color="#fbbf24" fill="#fbbf24" style={{verticalAlign:"-3px"}} /> רמות</h3>

  {levelAchievements.map((achievement) => (
    <div
      key={achievement.title}
      className="achievementItem"
    >
      <div>
        {achievement.unlocked ? <CheckCircle2 size={16} color="#4ade80" style={{verticalAlign:"-3px"}} /> : <Lock size={16} style={{verticalAlign:"-3px"}} />}{" "}
        {achievement.title}
      </div>

      <div className="achievementProgress ltrNum" dir="ltr">
        {achievement.progress}
      </div>
    </div>
  ))}
</div>

<div className="achievementPage">
  <h3><Gamepad2 size={19} color="#c084fc" style={{verticalAlign:"-3px"}} /> קרב החלל</h3>

  {battleAchievements.map((achievement) => (
    <div
      key={achievement.title}
      className="achievementItem"
    >
      <div>
        {achievement.unlocked ? <CheckCircle2 size={16} color="#4ade80" style={{verticalAlign:"-3px"}} /> : <Lock size={16} style={{verticalAlign:"-3px"}} />}{" "}
        {achievement.title}
      </div>

      <div className="achievementProgress ltrNum" dir="ltr">
        {achievement.progress}
      </div>
    </div>
  ))}
</div>

      </div>
    </div>
  );
}