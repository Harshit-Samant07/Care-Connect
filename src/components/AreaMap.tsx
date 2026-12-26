import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Coords } from "../services/geo";
import { blurred } from "../lib/pins";
import type { Pin } from "../lib/pins";

type Props = {
  pins: Pin[];
  /** Where the search is centred, shown as a dot. */
  center?: Coords | null;
  selected?: string | null;
  onSelect?: (pin: Pin) => void;
  label: string;
  className?: string;
};

const dot = L.divIcon({
  className: "",
  iconSize: [20, 20],
  html: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="#ff6b4a" stroke="#fff" stroke-width="3"/></svg>',
});

/** A map of price pins. Pickup points are only shown roughly. */
export default function AreaMap({ pins, center, selected, onSelect, label, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const layer = useRef<L.LayerGroup>(null);
  const drawn = useRef<{ pin: Pin; body: HTMLElement; marker: L.Marker }[]>([]);
  const fit = useRef(() => {});
  const select = useRef(onSelect);
  useEffect(() => { select.current = onSelect; });

  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false, zoomControl: false }).setView([22.5, 79], 4);
    L.control.zoom({ position: "bottomright" }).addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    // The map starts out hidden on phones, where it has no size to fit to.
    let hidden = box.current!.clientWidth === 0;
    const watch = new ResizeObserver(([e]) => {
      m.invalidateSize();
      if (hidden && e.contentRect.width > 0) { hidden = false; fit.current(); }
    });
    watch.observe(box.current!);
    return () => { watch.disconnect(); m.remove(); map.current = null; layer.current = null; };
  }, []);

  // Callers pass fresh arrays on every render, so compare what they contain.
  const key = JSON.stringify([pins, center]);

  useEffect(() => {
    const [list, middle] = JSON.parse(key) as [Pin[], Coords | null];
    fit.current = () => {
      const points = [...list.map((p) => blurred(p.at)), ...(middle ? [middle] : [])].map((p) => L.latLng(p.lat, p.lng));
      if (points.length) map.current?.fitBounds(L.latLngBounds(points), { padding: [56, 56], maxZoom: 14, animate: false });
    };
    fit.current();
  }, [key]);

  useEffect(() => {
    const [list, middle] = JSON.parse(key) as [Pin[], Coords | null];
    const group = layer.current;
    if (!group) return;
    group.clearLayers();
    drawn.current = [];
    if (middle) L.marker([middle.lat, middle.lng], { icon: dot, interactive: false, keyboard: false }).addTo(group);
    for (const pin of list) {
      const body = document.createElement("span");
      body.className = "price-pin";
      body.textContent = pin.text;
      const at = blurred(pin.at);
      const marker = L.marker([at.lat, at.lng], {
        icon: L.divIcon({ className: "price-marker", iconSize: [0, 0], html: body }),
        title: pin.title,
        interactive: !!select.current,
        keyboard: !!select.current,
      }).addTo(group);
      drawn.current.push({ pin, body, marker });
      const choose = () => select.current?.(pin);
      marker.on("click", choose);
      marker.on("keypress", (e) => { if ((e as L.LeafletKeyboardEvent).originalEvent.key === "Enter") choose(); });
    }
  }, [key]);

  // Restyle the pins in place: redrawing them would drop keyboard focus.
  useEffect(() => {
    for (const { pin, body, marker } of drawn.current) {
      const on = !!selected && pin.ids.includes(selected);
      body.classList.toggle("is-on", on);
      marker.setZIndexOffset(on ? 1000 : 0);
    }
  }, [key, selected]);

  return <div ref={box} role="region" aria-label={label} className={`isolate bg-mist ${className}`} />;
}
