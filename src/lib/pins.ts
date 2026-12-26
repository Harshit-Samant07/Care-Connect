import type { Medicine } from "./medicine";

type Point = { lat: number; lng: number };
export type Pin = { ids: string[]; at: Point; text: string; title: string };

const GRID = 0.002; // about 200 m
const snap = (n: number) => +(Math.round(n / GRID) * GRID).toFixed(3);

/** Pickup points are often homes, so the map only shows roughly where they are. */
export const blurred = (p: Point): Point => ({ lat: snap(p.lat), lng: snap(p.lng) });

/** One pin per spot: medicines from the same place would otherwise hide each other. */
export function toPins(items: Medicine[], price: (m: Medicine) => string): Pin[] {
  const spots = new Map<string, Medicine[]>();
  for (const m of items) {
    if (!m.location) continue;
    const { lat, lng } = blurred(m.location);
    const key = `${lat},${lng}`;
    spots.set(key, [...(spots.get(key) ?? []), m]);
  }
  return [...spots.values()].map((list) => ({
    ids: list.map((m) => m.id),
    at: blurred(list[0].location!),
    text: list.length === 1 ? price(list[0]) : `${list.length} medicines`,
    title: list.map((m) => m.name).join(", "),
  }));
}
