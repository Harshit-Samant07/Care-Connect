import { Timestamp } from "firebase/firestore";
import type { MedicineStatus } from "./upkeep";

export { reservationDeadline, upkeepFor, type MedicineStatus } from "./upkeep";

export type Medicine = {
  id: string;
  ownerId: string;
  /** Only on listings made before emails were kept private. See services/contact.ts. */
  ownerEmail?: string;
  name: string;
  use: string;
  mrp: number;
  priceForSeeker?: number;
  expiry: Date;
  quantity: number;
  condition: string;
  photoUrl?: string;
  location?: { lat: number; lng: number };
  status: MedicineStatus;
  reservedBy?: string;
  reservedAt?: Date;
  distM?: number;
};

/** Accepts a Firestore Timestamp, a Date, or a date string. */
export function toDate(value: unknown): Date | undefined {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date;
  }
  return undefined;
}

export function parseMedicine(id: string, d: Record<string, unknown>): Medicine {
  return {
    id,
    ownerId: String(d.ownerId ?? ""),
    ownerEmail: (d.ownerEmail as string) || undefined,
    name: (d.name as string) || "Unnamed medicine",
    use: (d.use as string) || "",
    mrp: Number(d.mrp ?? 0),
    priceForSeeker: d.priceForSeeker as number | undefined,
    expiry: toDate(d.expiry) ?? new Date(0),
    quantity: Number(d.quantity ?? 0),
    condition: (d.condition as string) || "",
    photoUrl: (d.photoUrl as string) || undefined,
    location: d.location as Medicine["location"],
    status: (d.status as MedicineStatus) || "available",
    reservedBy: (d.reservedBy as string) || undefined,
    reservedAt: toDate(d.reservedAt),
  };
}

export const FILTERS: Record<string, string[]> = {
  "Pain killer": ["pain", "paracetamol", "ibuprofen"],
  "Cough syrup": ["cough", "syrup"],
  Antibiotic: ["antibiotic", "amox", "cipro"],
  Diabetes: ["diabetes", "insulin", "metformin"],
  "Cold & flu": ["cold", "flu", "fever"],
  "First aid": ["first aid", "bandage", "ointment"],
};

export function matchesSearch(
  m: Pick<Medicine, "name" | "use">,
  term: string,
  filters: string[]
): boolean {
  const haystack = `${m.name} ${m.use}`.toLowerCase();
  if (!haystack.includes(term.trim().toLowerCase())) return false;
  if (filters.length === 0) return true;
  return filters.some((f) => (FILTERS[f] ?? [f.toLowerCase()]).some((word) => haystack.includes(word)));
}
