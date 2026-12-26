import { geohashQueryBounds, distanceBetween } from "geofire-common";
import { collection, getDocs, orderBy, query, startAt, endAt } from "firebase/firestore";
import { db } from "./firebase";
import { parseMedicine, type Medicine } from "../lib/medicine";

export type Coords = { lat: number; lng: number };

/** Available, unexpired medicines within radiusM metres, nearest first. */
export async function fetchNearbyMedicines(center: Coords, radiusM: number): Promise<Medicine[]> {
  const bounds = geohashQueryBounds([center.lat, center.lng], radiusM);
  const snaps = await Promise.all(
    bounds.map(([start, end]) =>
      getDocs(query(collection(db, "medicines"), orderBy("geohash"), startAt(start), endAt(end)))
    )
  );

  const now = Date.now();
  const found = new Map<string, Medicine>();
  for (const snap of snaps) {
    snap.forEach((d) => {
      const m = parseMedicine(d.id, d.data());
      if (!m.location || m.status !== "available" || m.expiry.getTime() <= now) return;
      const distM = distanceBetween([center.lat, center.lng], [m.location.lat, m.location.lng]) * 1000;
      if (distM <= radiusM) found.set(m.id, { ...m, distM });
    });
  }
  return [...found.values()].sort((a, b) => (a.distM ?? 0) - (b.distM ?? 0));
}

export function currentPosition(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("This browser can't share your location. Search an address instead."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: +coords.latitude.toFixed(6), lng: +coords.longitude.toFixed(6) }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? "Location is blocked for this site. Allow it in your browser, or search an address."
              : "Couldn't find your location. Try again, or search an address."
          )
        ),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });
}
