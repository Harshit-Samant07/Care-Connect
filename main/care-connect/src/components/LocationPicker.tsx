import { lazy, Suspense, useEffect, useState } from "react";
import { currentPosition, type Coords } from "../lib/geo";
import { errorMessage } from "../lib/errors";
import { searchPlaces, type Place } from "../lib/places";
import { Field, Notice } from "./ui";

const PinMap = lazy(() => import("./PinMap"));

type Props = {
  value: Coords | null;
  /** The name is given when the point came from an address search. */
  onChange: (loc: Coords | null, name?: string) => void;
};

const inRange = (text: string, max: number) => text.trim() !== "" && Math.abs(Number(text)) <= max;

/** Choose a point by address, GPS, map or coordinates. Only ever reports a complete, valid point. */
export default function LocationPicker({ value, onChange }: Props) {
  const [address, setAddress] = useState("");
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [lat, setLat] = useState(value ? String(value.lat) : "");
  const [lng, setLng] = useState(value ? String(value.lng) : "");
  const [busy, setBusy] = useState<"gps" | "search" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Keep the coordinate boxes in step with the pin.
  useEffect(() => {
    if (!value) return;
    setLat((t) => (Number(t) === value.lat && t !== "" ? t : String(value.lat)));
    setLng((t) => (Number(t) === value.lng && t !== "" ? t : String(value.lng)));
  }, [value]);

  function edit(nextLat: string, nextLng: string) {
    setLat(nextLat);
    setLng(nextLng);
    onChange(inRange(nextLat, 90) && inRange(nextLng, 180) ? { lat: Number(nextLat), lng: Number(nextLng) } : null);
  }

  async function run(kind: "gps" | "search", action: () => Promise<void>, fallback: string) {
    if (busy) return;
    setBusy(kind);
    setError(null);
    setPlaces(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e, fallback));
    } finally {
      setBusy(null);
    }
  }

  const search = () => {
    if (address.trim().length < 3) { setError("Type an area, street or landmark first."); return; }
    run("search", async () => setPlaces(await searchPlaces(address)), "Address search didn't work. Tap the map instead.");
  };

  function choose(p: Place) {
    setPlaces(null);
    setAddress(p.name);
    onChange({ lat: p.lat, lng: p.lng }, p.name.split(",").slice(0, 2).join(","));
  }

  const badLat = lat !== "" && !inRange(lat, 90);
  const badLng = lng !== "" && !inRange(lng, 180);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field label="Area, street or landmark">
          <input
            className="input"
            placeholder="Connaught Place, New Delhi"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }}
          />
        </Field>
        <button type="button" onClick={search} disabled={busy !== null} className="btn btn-primary min-h-[46px]">
          {busy === "search" ? "Searching…" : "Search address"}
        </button>
      </div>

      {places && (
        <div role="status">
          {places.length === 0 ? (
            <Notice tone="info">No match. Try a nearby landmark or a shorter address.</Notice>
          ) : (
            <ul className="overflow-hidden rounded-lg border border-line">
              {places.map((p) => (
                <li key={`${p.lat},${p.lng}`} className="border-b border-line last:border-0">
                  <button type="button" className="min-h-[44px] w-full px-3.5 py-2.5 text-left hover:bg-mint" onClick={() => choose(p)}>{p.name}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && <Notice>{error}</Notice>}

      <Suspense fallback={<div className="flex h-72 items-center justify-center rounded-lg bg-mint text-muted md:h-80">Loading map…</div>}>
        <PinMap value={value} onPick={(c) => { setAddress(""); setPlaces(null); onChange(c); }} />
      </Suspense>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">{value ? "Drag the pin or tap the map to adjust it." : "Or tap the map to place a pin."}</p>
        <button
          type="button"
          disabled={busy !== null}
          className="btn btn-quiet w-full sm:w-auto"
          onClick={() => run("gps", async () => { const here = await currentPosition(); setAddress(""); onChange(here); }, "Couldn't find your location. Search an address instead.")}
        >
          {busy === "gps" ? "Finding you…" : "Use my current location"}
        </button>
      </div>

      <details>
        <summary className="link inline-flex min-h-[44px] cursor-pointer items-center">Enter coordinates</summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <Field label="Latitude" error={badLat ? "Between -90 and 90" : undefined}>
            <input className="input" placeholder="28.6139" value={lat} onChange={(e) => edit(e.target.value, lng)} />
          </Field>
          <Field label="Longitude" error={badLng ? "Between -180 and 180" : undefined}>
            <input className="input" placeholder="77.2090" value={lng} onChange={(e) => edit(lat, e.target.value)} />
          </Field>
        </div>
      </details>
    </div>
  );
}
