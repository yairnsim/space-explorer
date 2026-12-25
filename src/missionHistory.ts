export type MissionRecord = {
  date: string; // YYYY-MM-DD local
  time: string; // HH:MM local
  seconds: number;
  doseCount: number;
  doseLabel: string;
  doseIcon: string;
};

export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function loadHistory(): MissionRecord[] {
  try {
    const raw = JSON.parse(localStorage.getItem("missionHistory") || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function recordMission(seconds: number, doseCount: number, doseLabel: string, doseIcon: string) {
  const now = new Date();
  const history = loadHistory();
  history.push({
    date: todayKey(now),
    time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    seconds,
    doseCount,
    doseLabel,
    doseIcon,
  });
  localStorage.setItem("missionHistory", JSON.stringify(history.slice(-365)));
}

export function missionsToday(): number {
  const today = todayKey();
  return loadHistory().filter((r) => r.date === today).length;
}

export function dailyMissionLimit(): number {
  const n = Number(localStorage.getItem("dailyMissionLimit") || 1);
  return Math.min(5, Math.max(1, n || 1));
}
