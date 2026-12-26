import { lazy, Suspense, useEffect, useState } from "react";
import type { Coords } from "../services/geo";
import PlaceSearch from "./PlaceSearch";
import { Field } from "./ui";

const PinMap = lazy(() => import("./PinMap"));

type Props = {
  value: Coords | null;
  /** The name is given when the point came from an address search. */
  onChange: (loc: Coords | null, name?: string) => void;
};

const inRange = (text: string, max: number) => text.trim() !== "" && Math.abs(Number(text)) <= max;

/** Choose a point by address, GPS, map or coordinates. Only ever reports a complete, valid point. */
export default function LocationPicker({ value, onChange }: Props) {
  const [lat, setLat] = useState(value ? String(value.lat) : "");
  const [lng, setLng] = useState(value ? String(value.lng) : "");
  const [taps, setTaps] = useState(0);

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

  const badLat = lat !== "" && !inRange(lat, 90);
  const badLng = lng !== "" && !inRange(lng, 180);

  return (
    <div className="space-y-4">
      {/* Moving the pin by hand clears the address, which no longer describes it. */}
      <PlaceSearch key={taps} label="Address" onChoose={onChange} />

      <Suspense fallback={<div className="flex h-72 items-center justify-center rounded-xl bg-mist text-muted md:h-80">Loading map…</div>}>
        <PinMap value={value} onPick={(c) => { setTaps((n) => n + 1); onChange(c); }} />
      </Suspense>
      <p className="text-muted">{value ? "Drag the pin or tap the map to adjust it." : "Or tap the map to place a pin."}</p>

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
