import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { errorMessage } from "../lib/errors";
import { currentPosition, type Coords } from "../services/geo";
import { searchPlaces, type Place } from "../services/places";
import { Field, Notice } from "./ui";

type Props = {
  label: string;
  /** The name is only given for an address, not for the current location. */
  onChoose: (at: Coords, name?: string) => void;
};

/** Find a point by typing an address or using the current location. */
export default function PlaceSearch({ label, onChoose }: Props) {
  const [address, setAddress] = useState("");
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [busy, setBusy] = useState<"gps" | "search" | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  function search() {
    if (address.trim().length < 3) { setError("Type an area, street or landmark first."); return; }
    run("search", async () => setPlaces(await searchPlaces(address)), "Address search didn't work. Try again in a moment.");
  }

  function choose(p: Place) {
    setPlaces(null);
    setAddress(p.name);
    onChoose({ lat: p.lat, lng: p.lng }, p.name.split(",").slice(0, 2).join(","));
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field label={label}>
          <input
            className="input"
            placeholder="Area, street or landmark"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }}
          />
        </Field>
        <button type="button" onClick={search} disabled={busy !== null} className="btn btn-primary min-h-[48px]">
          {busy === "search" ? "Searching…" : "Search"}
        </button>
      </div>

      {places && (
        <div role="status">
          {places.length === 0 ? (
            <Notice tone="info">No match. Try a nearby landmark or a shorter address.</Notice>
          ) : (
            <ul className="overflow-hidden rounded-xl border border-line bg-white">
              {places.map((p) => (
                <li key={`${p.lat},${p.lng}`} className="border-b border-line last:border-0">
                  <button type="button" className="min-h-[46px] w-full px-3.5 py-2.5 text-left hover:bg-tint" onClick={() => choose(p)}>{p.name}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && <Notice>{error}</Notice>}

      <button
        type="button"
        disabled={busy !== null}
        className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-brand hover:underline disabled:opacity-50"
        onClick={() => run("gps", async () => { const here = await currentPosition(); setAddress(""); onChoose(here); }, "Couldn't find your location. Search an address instead.")}
      >
        <LocateFixed aria-hidden="true" className="h-5 w-5" />
        {busy === "gps" ? "Finding you…" : "Use my current location"}
      </button>
    </div>
  );
}
