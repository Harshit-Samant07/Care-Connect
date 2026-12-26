import type { Coords } from "./geo";

export type Place = Coords & { name: string };

const cache = new Map<string, Place[]>();
let nextAllowed = 0;

/**
 * Finds addresses in India with OpenStreetMap's Nominatim. Its rules: at most one request
 * a second, no search-as-you-type, don't repeat searches, and credit
 * OpenStreetMap. Only call this when someone presses Search.
 * https://operations.osmfoundation.org/policies/nominatim/
 */
export async function searchPlaces(text: string): Promise<Place[]> {
  const q = text.trim().replace(/\s+/g, " ");
  const key = q.toLowerCase();
  const known = cache.get(key);
  if (known) return known;

  const wait = nextAllowed - Date.now();
  nextAllowed = Math.max(Date.now(), nextAllowed) + 1100;
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));

  let res: Response;
  try {
    res = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: "jsonv2", limit: "5", countrycodes: "in" })}`, {
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new Error("Couldn't reach the address search. Try again, or tap the map.");
  }
  if (!res.ok) throw new Error("Address search isn't available right now. Tap the map instead.");
  const rows = (await res.json()) as { lat: string; lon: string; display_name: string }[];
  const places = rows.map((r) => ({ lat: +(+r.lat).toFixed(6), lng: +(+r.lon).toFixed(6), name: r.display_name }));
  cache.set(key, places);
  return places;
}
