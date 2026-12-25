export type DoseSettings = {
  count: number;
  icon: string;
  label: string;
  childName: string;
};

export const ALLERGENS: { icon: string; label: string }[] = [
  { icon: "🥜", label: "בוטנים" },
  { icon: "🥛", label: "חלב" },
  { icon: "🌰", label: "אגוזי לוז" },
  { icon: "🌰", label: "אגוז מלך" },
  { icon: "🥜", label: "קשיו" },
  { icon: "🫒", label: "פיסטוק" },
  { icon: "🌰", label: "שקדים" },
  { icon: "🫘", label: "שומשום" },
  { icon: "🥚", label: "ביצה" },
  { icon: "🫛", label: "סויה" },
  { icon: "🌾", label: "חיטה" },
  { icon: "🐟", label: "דגים" },
];

export const MEDICINES: { icon: string; label: string }[] = [
  { icon: "💊", label: "כדור" },
  { icon: "💧", label: "טיפות" },
  { icon: "🥄", label: "כפית" },
  { icon: "⭐", label: "אחר" },
];

// Defaults keep the original game exactly as it was: 3 peanuts.
export function loadDoseSettings(): DoseSettings {
  const count = Number(localStorage.getItem("doseCount") || 3);
  return {
    count: Math.min(10, Math.max(1, count || 3)),
    icon: localStorage.getItem("doseIcon") || "🥜",
    label: localStorage.getItem("doseLabel") || "בוטנים",
    childName: localStorage.getItem("childName") || "",
  };
}

export function saveDoseSettings(settings: DoseSettings) {
  localStorage.setItem("doseCount", String(settings.count));
  localStorage.setItem("doseIcon", settings.icon);
  localStorage.setItem("doseLabel", settings.label);
  localStorage.setItem("childName", settings.childName);
}

// Parent PIN: personal code set by the parent, stored only on the device.
// The developer code below always works as well, in every case.
export const DEVELOPER_PIN = "2026";

export function parentPin(): string {
  return localStorage.getItem("parentPin") || DEVELOPER_PIN;
}

export function isParentPin(pin: string | null): boolean {
  return pin === DEVELOPER_PIN || pin === parentPin();
}

export function setParentPin(pin: string) {
  localStorage.setItem("parentPin", pin);
}
