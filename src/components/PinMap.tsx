import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Coords } from "../services/geo";

const INDIA: L.LatLngTuple = [22.5, 79];

// Leaflet's own marker images don't survive bundling, so draw the pin.
const pin = L.divIcon({
  className: "",
  iconSize: [36, 46],
  iconAnchor: [18, 45],
  html: '<svg width="36" height="46" viewBox="0 0 36 46" aria-hidden="true"><path d="M18 45C18 45 34 28 34 17a16 16 0 1 0-32 0c0 11 16 28 16 28Z" fill="#1746d1" stroke="#fff" stroke-width="2"/><circle cx="18" cy="17" r="6" fill="#fff"/></svg>',
});

const round = (p: L.LatLng): Coords => {
  const { lat, lng } = p.wrap();
  return { lat: +lat.toFixed(6), lng: +lng.toFixed(6) };
};

/** A map with one pin. Tap to place it, or drag it. */
export default function PinMap({ value, onPick }: { value: Coords | null; onPick: (c: Coords) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const marker = useRef<L.Marker>(null);
  const pick = useRef(onPick);
  useEffect(() => { pick.current = onPick; });

  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false }).setView(INDIA, 4);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    m.on("click", (e) => pick.current(round(e.latlng)));
    map.current = m;
    return () => { m.remove(); map.current = null; marker.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!value) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    const at: L.LatLngTuple = [value.lat, value.lng];
    if (marker.current) marker.current.setLatLng(at);
    else {
      marker.current = L.marker(at, { icon: pin, draggable: true, title: "Drag to adjust", alt: "Chosen point" })
        .on("dragend", (e) => pick.current(round((e.target as L.Marker).getLatLng())))
        .addTo(m);
    }
    m.setView(at, Math.max(m.getZoom(), 15), { animate: false });
  }, [value]);

  return <div ref={box} role="region" aria-label="Map. Tap to place the pin" className="isolate h-72 w-full rounded-lg md:h-80" />;
}
