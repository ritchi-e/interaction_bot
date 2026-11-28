const KEY = "phonwa_credits";
const DEFAULT_CREDITS = 500;

export function readCredits(): number {
  if (typeof window === "undefined") return DEFAULT_CREDITS;
  const raw = localStorage.getItem(KEY);
  if (raw == null) return DEFAULT_CREDITS;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : DEFAULT_CREDITS;
}

export function writeCredits(value: number) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, String(Math.max(0, Math.round(value))));
  window.dispatchEvent(new Event("phonwa-credits"));
}

export function addCredits(amount: number) {
  writeCredits(readCredits() + amount);
}

export function formatCredits(value: number) {
  return value.toLocaleString("en-IN");
}
