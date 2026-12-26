export const rupees = (n: number) => (n === 0 ? "Free" : `₹${n.toLocaleString("en-IN")}`);

export const shortDate = (d: Date) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const dateTime = (d: Date) =>
  d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export const distance = (metres: number) =>
  metres < 1000 ? `${Math.max(10, Math.round(metres / 10) * 10)} m` : `${(metres / 1000).toFixed(1)} km`;

const DAY = 24 * 60 * 60 * 1000;

export function timeLeft(expiry: Date, now = new Date()): { label: string; soon: boolean } {
  const days = Math.ceil((expiry.getTime() - now.getTime()) / DAY);
  if (days <= 0) return { label: "Expired", soon: true };
  if (days < 60) return { label: `${days} ${days === 1 ? "day" : "days"} left`, soon: true };
  return { label: `${Math.floor(days / 30)} months left`, soon: false };
}

const CONDITIONS: Record<string, string> = {
  sealed: "Sealed pack",
  unopened: "Unopened box",
  "strip-intact": "Strip intact",
};
export const conditionLabel = (c: string) => CONDITIONS[c] ?? (c.replace(/-/g, " ") || "Not stated");
export const conditionOptions = Object.entries(CONDITIONS);
