import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { collection, getCountFromServer } from "firebase/firestore";
import { List, Map as MapIcon, MapPin } from "lucide-react";
import HowItWorks from "../components/HowItWorks";
import LocationPicker from "../components/LocationPicker";
import MedicineCard from "../components/MedicineCard";
import PlaceSearch from "../components/PlaceSearch";
import { Notice } from "../components/ui";
import { DEMO_CENTER, DEMO_PATH, DEMO_PLACE, sampleMedicines } from "../lib/demo";
import { errorMessage } from "../lib/errors";
import { rupees } from "../lib/format";
import { FILTERS, matchesSearch, type Medicine } from "../lib/medicine";
import { toPins, type Pin } from "../lib/pins";
import { priceFor } from "../lib/price";
import { db } from "../services/firebase";
import { currentPosition, fetchNearbyMedicines, type Coords } from "../services/geo";
import { reserveMedicine } from "../services/reservations";
import { useAuth } from "../state/auth";

const AreaMap = lazy(() => import("../components/AreaMap"));

const RANGES = [2, 5, 10, 20, 50];

// Kept while the tab is open, so going back from a medicine restores the search.
const last = { center: null as Coords | null, place: "", radiusKm: 10, term: "", filters: [] as string[] };

const mapLoading = <div className="flex h-full items-center justify-center bg-mist text-muted">Loading map…</div>;

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const demo = params.has("demo");
  const [center, setCenter] = useState(last.center);
  const [place, setPlace] = useState(last.place);

  useEffect(() => { Object.assign(last, { center, place }); }, [center, place]);

  // Use the location straight away if it has already been allowed; otherwise wait to be asked.
  useEffect(() => {
    if (last.center || demo) return;
    navigator.permissions?.query({ name: "geolocation" })
      .then((p) => (p.state === "granted" ? currentPosition() : null))
      .then((pos) => pos && setCenter((c) => c ?? pos))
      .catch(() => {});
  }, [demo]);

  /** Choosing a real place leaves the demo. */
  function goTo(c: Coords, name = "") {
    setCenter(c);
    setPlace(name);
    if (demo) setParams({}, { replace: true });
  }

  if (demo) return <Results key="demo" demo center={DEMO_CENTER} place={DEMO_PLACE} onMove={goTo} />;
  if (center) return <Results key="real" center={center} place={place} onMove={goTo} />;
  return <Home onChoose={goTo} />;
}

function Home({ onChoose }: { onChoose: (c: Coords, name?: string) => void }) {
  const nav = useNavigate();
  const [donations, setDonations] = useState<number>();
  const pins = useMemo(() => toPins(sampleMedicines(5), (m) => rupees(priceFor(m))), []);

  useEffect(() => {
    getCountFromServer(collection(db, "medicines")).then((s) => setDonations(s.data().count)).catch(() => {});
  }, []);

  return (
    <>
      <section className="mx-auto grid w-full max-w-[1440px] lg:min-h-[600px] lg:grid-cols-2">
        <div className="flex flex-col justify-center px-4 py-10 sm:px-6 lg:py-16 lg:pr-14 xl:pl-[calc(100%-552px)]">
          <h1 className="text-4xl md:text-6xl md:leading-[1.05]">Find sealed medicine near you</h1>
          <p className="mt-5 max-w-lg text-lg text-muted">Donated by people nearby. Reserve it here and collect it for 30% of the printed price or less.</p>
          <div className="mt-8 max-w-xl"><PlaceSearch label="Where are you?" onChoose={onChoose} /></div>
        </div>
        <div className="relative flex h-[420px] flex-col-reverse lg:h-auto">
          <Suspense fallback={mapLoading}>
            <AreaMap className="min-h-0 w-full flex-1" pins={pins} onSelect={(p) => nav(`/item/${p.ids[0]}`)} label="Map of sample medicines in New Delhi" />
          </Suspense>
          <div className="flex items-center justify-between gap-4 border-t border-line bg-white px-4 py-1 sm:absolute sm:left-4 sm:top-4 sm:rounded-xl sm:border-0 sm:shadow-md">
            <p className="text-[15px]">Sample medicines in New Delhi</p>
            <Link to={DEMO_PATH} className="link inline-flex min-h-[44px] items-center">See a demo</Link>
          </div>
        </div>
      </section>
      <HowItWorks donations={donations} />
    </>
  );
}

type ResultsProps = { demo?: boolean; center: Coords; place: string; onMove: (c: Coords, name?: string) => void };

function Results({ demo = false, center, place, onMove }: ResultsProps) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [radiusKm, setRadiusKm] = useState(last.radiusKm);
  const [term, setTerm] = useState(last.term);
  const [filters, setFilters] = useState(last.filters);
  const [found, setFound] = useState<Medicine[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [moving, setMoving] = useState(false);
  const [view, setView] = useState<"list" | "map">("list"); // phones show one at a time
  const [selected, setSelected] = useState<string | null>(null);
  const [reserving, setReserving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const cards = useRef(new Map<string, HTMLLIElement>());

  useEffect(() => { Object.assign(last, { radiusKm, term, filters }); }, [radiusKm, term, filters]);

  useEffect(() => {
    if (demo) return;
    let stale = false;
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(async () => {
      try {
        const next = await fetchNearbyMedicines(center, radiusKm * 1000);
        if (!stale) setFound(next);
      } catch (e) {
        if (!stale) setError(errorMessage(e, "Couldn't load medicines. Try again."));
      } finally {
        if (!stale) setLoading(false);
      }
    }, 250);
    return () => { stale = true; window.clearTimeout(timer); };
  }, [center, radiusKm, attempt, demo]);

  const items = useMemo(() => (demo ? sampleMedicines(radiusKm) : found), [demo, radiusKm, found]);
  const shown = useMemo(() => (items ?? []).filter((m) => matchesSearch(m, term, filters)), [items, term, filters]);
  const pins = useMemo(() => toPins(shown, (m) => rupees(priceFor(m, user?.role))), [shown, user?.role]);
  const wider = RANGES.find((r) => r > radiusKm);
  const picked = pins.find((p) => selected && p.ids.includes(selected));

  function select(pin: Pin) {
    setSelected(pin.ids[0]);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cards.current.get(pin.ids[0])?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }

  async function reserve(m: Medicine) {
    if (!user) { nav("/login", { state: { from: `/item/${m.id}` } }); return; }
    setReserving(m.id);
    setError(null);
    try {
      const emailed = await reserveMedicine(m.id, user);
      nav(`/item/${m.id}`, { state: { emailed } });
    } catch (e) {
      setError(errorMessage(e, "Couldn't reserve this medicine. Try again."));
      setReserving(null);
    }
  }

  const card = (m: Medicine) => (
    <MedicineCard
      m={m}
      price={priceFor(m, user?.role)}
      to={`/item/${m.id}`}
      selected={!!picked?.ids.includes(m.id)}
      action={
        demo ? (
          <Link to={`/item/${m.id}`} className="btn btn-primary" aria-label={`Try ${m.name}`}>Try it</Link>
        ) : user?.uid === m.ownerId ? (
          <Link to="/dashboard" className="btn btn-quiet">Your listing</Link>
        ) : (
          <button className="btn btn-primary" disabled={reserving !== null} onClick={() => reserve(m)} aria-label={`Reserve ${m.name}`}>
            {reserving === m.id ? "Reserving…" : "Reserve"}
          </button>
        )
      }
    />
  );

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section className="px-4 pb-24 pt-5 sm:px-6 lg:pb-10" aria-label="Medicines near you">
        <h1 className="sr-only">Medicines near you</h1>
        <button className="flex min-h-[44px] max-w-full items-center gap-2 text-left" aria-expanded={moving} onClick={() => setMoving(!moving)}>
          <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-coral" />
          <span className="truncate font-semibold">{place || "Around the point you set"}</span>
          <span className="link shrink-0">{moving ? "Close" : "Change"}</span>
        </button>
        {moving && (
          <div className="panel mb-4 mt-2">
            <LocationPicker value={demo ? null : center} onChange={(c, name) => { if (c) onMove(c, name); }} />
          </div>
        )}

        <div className="mt-2 grid grid-cols-[1fr_auto] gap-3">
          <input type="search" aria-label="Medicine or use" className="input" placeholder="Paracetamol, insulin, cough…" value={term} onChange={(e) => setTerm(e.target.value)} />
          <select aria-label="Distance" className="input w-auto pr-10" value={radiusKm} onChange={(e) => setRadiusKm(+e.target.value)}>
            {RANGES.map((r) => <option key={r} value={r}>{r} km</option>)}
          </select>
        </div>
        <div role="group" aria-label="Filter by type" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {Object.keys(FILTERS).map((f) => (
            <button key={f} className="chip" aria-pressed={filters.includes(f)} onClick={() => setFilters((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]))}>{f}</button>
          ))}
        </div>

        {demo && (
          <div className="mt-4">
            <Notice tone="info">
              <strong>This is a demo.</strong> These medicines are samples, so you can look around and try a reservation.{" "}
              <Link to="/" className="font-semibold underline underline-offset-4">Leave the demo</Link>
            </Notice>
          </div>
        )}
        {error && (
          <div className="mt-4">
            <Notice>{error}{" "}{!reserving && <button className="font-semibold underline" onClick={() => setAttempt((n) => n + 1)}>Refresh the list</button>}</Notice>
          </div>
        )}

        <p role="status" className="mt-5 font-semibold">
          {loading && !items ? "Looking for medicines near you…" : items && `${shown.length} ${demo ? "sample " : ""}${shown.length === 1 ? "medicine" : "medicines"} within ${radiusKm} km`}
        </p>

        {items && shown.length === 0 && !loading && !error && (
          <div className="panel mt-4">
            <p>
              {items.length > 0
                ? `None of the ${items.length} nearby ${items.length === 1 ? "medicine matches" : "medicines match"} your search.`
                : "Nothing has been donated in this area yet."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {items.length > 0 && <button className="btn btn-primary" onClick={() => { setTerm(""); setFilters([]); }}>Clear search</button>}
              {wider && <button className="btn btn-quiet" onClick={() => setRadiusKm(wider)}>Search within {wider} km</button>}
              {items.length === 0 && <Link to={DEMO_PATH} className="btn btn-quiet">See a demo</Link>}
            </div>
          </div>
        )}

        <ul className={`mt-3 space-y-3 transition-opacity ${loading ? "opacity-60" : ""} ${view === "map" ? "hidden lg:block" : ""}`}>
          {shown.map((m) => (
            <li
              key={m.id}
              className="scroll-mb-6 scroll-mt-24"
              ref={(el) => { if (el) cards.current.set(m.id, el); else cards.current.delete(m.id); }}
              onMouseEnter={() => setSelected(m.id)}
              onFocus={() => setSelected(m.id)}
            >
              {card(m)}
            </li>
          ))}
        </ul>
      </section>

      <div className={`${view === "map" ? "block" : "hidden"} -order-1 lg:sticky lg:top-header lg:order-none lg:block lg:h-[calc(100dvh-64px)]`}>
        <div className="h-[48vh] lg:h-full">
          <Suspense fallback={mapLoading}>
            <AreaMap className="h-full w-full" pins={pins} center={center} selected={selected} onSelect={select} label="Map of medicines near you" />
          </Suspense>
        </div>
        {picked && (
          <ul className="space-y-3 px-4 pt-4 sm:px-6 lg:hidden">{shown.filter((m) => picked.ids.includes(m.id)).map((m) => <li key={m.id}>{card(m)}</li>)}</ul>
        )}
      </div>

      {shown.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-20 flex justify-center md:bottom-6 lg:hidden">
          <button className="btn pointer-events-auto bg-ink text-white shadow-lg" onClick={() => { setView(view === "map" ? "list" : "map"); window.scrollTo(0, 0); }}>
            {view === "map" ? <List aria-hidden="true" className="h-5 w-5" /> : <MapIcon aria-hidden="true" className="h-5 w-5" />}
            {view === "map" ? "Show list" : "Show map"}
          </button>
        </div>
      )}
    </div>
  );
}
