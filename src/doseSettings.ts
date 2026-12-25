export type DoseSettings = {
  count: number;
  icon: string;
  label: string;
  childName: string;
  dailyLimit: number;
};

export const ALLERGENS: { icon: string; label: string }[] = [
  { icon: "peanuts", label: "בוטנים" },
  { icon: "milk", label: "חלב" },
  { icon: "hazelnut", label: "אגוזי לוז" },
  { icon: "walnut", label: "אגוז מלך" },
  { icon: "cashew", label: "קשיו" },
  { icon: "pistachio", label: "פיסטוק" },
  { icon: "almond", label: "שקדים" },
  { icon: "sesame", label: "שומשום" },
  { icon: "egg", label: "ביצה" },
  { icon: "soy", label: "סויה" },
  { icon: "wheat", label: "חיטה" },
  { icon: "fish", label: "דגים" },
];

export const MEDICINES: { icon: string; label: string }[] = [
  { icon: "pill", label: "כדור" },
  { icon: "drops", label: "טיפות" },
  { icon: "spoon", label: "כפית" },
  { icon: "other", label: "אחר" },
];

// icon is an art key into doseArt. Defaults: 3 peanuts, as before.
export function loadDoseSettings(): DoseSettings {
  const count = Number(localStorage.getItem("doseCount") || 3);
  return {
    count: Math.min(10, Math.max(1, count || 3)),
    // Older saves stored an emoji; map by label to the new art key.
    icon: (() => {
      const label = localStorage.getItem("doseLabel") || "בוטנים";
      const found = [...ALLERGENS, ...MEDICINES].find((a) => a.label === label);
      return found ? found.icon : "peanuts";
    })(),
    label: localStorage.getItem("doseLabel") || "בוטנים",
    childName: localStorage.getItem("childName") || "",
    dailyLimit: Math.min(
      5,
      Math.max(1, Number(localStorage.getItem("dailyMissionLimit") || 1) || 1)
    ),
  };
}

export function saveDoseSettings(settings: DoseSettings) {
  localStorage.setItem("doseCount", String(settings.count));
  localStorage.setItem("doseIcon", settings.icon);
  localStorage.setItem("doseLabel", settings.label);
  localStorage.setItem("childName", settings.childName);
  localStorage.setItem("dailyMissionLimit", String(settings.dailyLimit));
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
