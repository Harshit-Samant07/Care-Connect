import { distanceBetween } from "geofire-common";
import type { Coords } from "../services/geo";
import type { Medicine } from "./medicine";
import { seekerPrice } from "./price";

/**
 * Sample medicines for showing the site when there are no real donations nearby.
 * They live here, not in the database, and their expiry dates are counted from
 * today, so the demo always works. Link to it with /?demo
 */
export const DEMO_PATH = "/?demo";
export const DEMO_CENTER: Coords = { lat: 28.6315, lng: 77.2167 };
export const DEMO_PLACE = "Connaught Place, New Delhi";

type Sample = Pick<Medicine, "name" | "use" | "mrp" | "quantity" | "condition"> & { days: number; at: [number, number] };

const SAMPLES: Record<string, Sample> = {
  paracetamol: { name: "Paracetamol 650", use: "Fever and pain. Two unopened strips of 15", mrp: 60, quantity: 2, condition: "strip-intact", days: 310, at: [0.004, 0.003] },
  cough: { name: "Cough syrup 100 ml", use: "Dry cough. One sealed bottle", mrp: 120, quantity: 1, condition: "sealed", days: 45, at: [-0.009, 0.006] },
  metformin: { name: "Metformin 500", use: "Type 2 diabetes. One box of 30 tablets", mrp: 90, quantity: 1, condition: "unopened", days: 200, at: [0.012, -0.011] },
  bandage: { name: "Crepe bandage", use: "First aid for sprains. Still in its wrapper", mrp: 210, quantity: 3, condition: "sealed", days: 700, at: [-0.021, -0.014] },
  amoxicillin: { name: "Amoxicillin 500", use: "Antibiotic, needs a prescription. One strip of 10", mrp: 110, quantity: 1, condition: "strip-intact", days: 24, at: [0.03, 0.022] },
  insulin: { name: "Insulin cartridge 3 ml", use: "Diabetes. Kept in the fridge since purchase", mrp: 640, quantity: 2, condition: "sealed", days: 150, at: [0.06, 0.05] },
};

const PREFIX = "sample-";
const DAY = 24 * 60 * 60 * 1000;

function build([key, s]: [string, Sample], now: Date): Medicine {
  const location = { lat: DEMO_CENTER.lat + s.at[0], lng: DEMO_CENTER.lng + s.at[1] };
  return {
    id: PREFIX + key,
    ownerId: "",
    name: s.name,
    use: s.use,
    mrp: s.mrp,
    priceForSeeker: seekerPrice(s.mrp),
    quantity: s.quantity,
    condition: s.condition,
    expiry: new Date(now.getTime() + s.days * DAY),
    location,
    status: "available",
    distM: distanceBetween([DEMO_CENTER.lat, DEMO_CENTER.lng], [location.lat, location.lng]) * 1000,
  };
}

export const isSample = (id: string) => id.startsWith(PREFIX);

export const sampleMedicines = (radiusKm: number, now = new Date()) =>
  Object.entries(SAMPLES)
    .map((entry) => build(entry, now))
    .filter((m) => m.distM! <= radiusKm * 1000)
    .sort((a, b) => a.distM! - b.distM!);

export function sampleMedicine(id: string, now = new Date()): Medicine | null {
  const key = id.slice(PREFIX.length);
  return Object.hasOwn(SAMPLES, key) ? build([key, SAMPLES[key]], now) : null;
}
