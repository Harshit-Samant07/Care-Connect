// Shared by the site and scripts/cleanup, which runs this file directly in Node.
// Keep it free of imports.

export type MedicineStatus = "available" | "reserved" | "handed_over" | "expired";

export const RESERVATION_HOURS = 24;

export const reservationDeadline = (reservedAt: Date) =>
  new Date(reservedAt.getTime() + RESERVATION_HOURS * 60 * 60 * 1000);

/** What upkeep, if any, a listing needs right now. */
export function upkeepFor(
  m: { status: MedicineStatus; expiry: Date; reservedAt?: Date },
  now = new Date()
): "expire" | "release" | null {
  if (m.status !== "available" && m.status !== "reserved") return null;
  if (m.expiry <= now) return "expire";
  if (m.status === "reserved" && m.reservedAt && reservationDeadline(m.reservedAt) <= now) return "release";
  return null;
}
