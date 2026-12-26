import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { collection, getCountFromServer, query, where } from "firebase/firestore";
import LocationPicker from "../components/LocationPicker";
import { Expiry, MedicinePhoto, Notice } from "../components/ui";
import { DEMO_PATH, DEMO_PLACE, sampleMedicines } from "../lib/demo";
import { db } from "../lib/firebase";
import { errorMessage } from "../lib/errors";
import { conditionLabel, distance, rupees } from "../lib/format";
import { currentPosition, fetchNearbyMedicines, type Coords } from "../lib/geo";
import { FILTERS, matchesSearch, type Medicine } from "../lib/medicine";
import { priceFor } from "../lib/price";
import { reserveMedicine } from "../lib/reservations";
import { useAuth } from "../state/auth";

const RANGES = [2, 5, 10, 20, 50];

// Kept while the tab is open, so going back from a medicine restores the search.
const last = { center: null as Coords | null, place: "", radiusKm: 10, term: "", filters: [] as string[] };

export default function Browse() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const demo = params.has("demo");
  const [center, setCenter] = useState(last.center);
  const [place, setPlace] = useState(last.place);
  const [radiusKm, setRadiusKm] = useState(last.radiusKm);
  const [term, setTerm] = useState(last.term);
  const [filters, setFilters] = useState(last.filters);
  const [found, setFound] = useState<Medicine[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [manual, setManual] = useState(false);
  const [reserving, setReserving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [stats, setStats] = useState<{ donations?: number; ngos?: number }>({});

  useEffect(() => {
    Object.assign(last, { center, place, radiusKm, term, filters });
  }, [center, place, radiusKm, term, filters]);

  // Use the location straight away if it has already been allowed; otherwise wait to be asked.
  useEffect(() => {
    if (last.center || demo) return;
    navigator.permissions?.query({ name: "geolocation" })
      .then((p) => (p.state === "granted" ? currentPosition() : null))
      .then((pos) => pos && setCenter((c) => c ?? pos))
      .catch(() => {});
  }, [demo]);

  useEffect(() => {
    if (!center || demo) return;
    let stale = false;
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(async () => {
      try {
        const found = await fetchNearbyMedicines(center, radiusKm * 1000);
        if (!stale) setFound(found);
      } catch (e) {
        if (!stale) setError(errorMessage(e, "Couldn't load medicines. Try again."));
      } finally {
        if (!stale) setLoading(false);
      }
    }, 250);
    return () => { stale = true; window.clearTimeout(timer); };
  }, [center, radiusKm, attempt, demo]);

  const uid = user?.uid;
  useEffect(() => {
    getCountFromServer(collection(db, "medicines"))
      .then((s) => setStats((prev) => ({ ...prev, donations: s.data().count })))
      .catch(() => {});
    // Only signed-in people may read the users collection.
    if (uid) {
      getCountFromServer(query(collection(db, "users"), where("role", "==", "ngo")))
        .then((s) => setStats((prev) => ({ ...prev, ngos: s.data().count })))
        .catch(() => {});
    }
  }, [uid]);

  /** Choosing a real place leaves the demo. */
  function goTo(c: Coords, name = "") {
    setCenter(c);
    setPlace(name);
    if (demo) setParams({}, { replace: true });
  }

  async function locate() {
    setLocating(true);
    setError(null);
    try {
      goTo(await currentPosition());
    } catch (e) {
      setError(errorMessage(e, "Couldn't find your location."));
      setManual(true);
    } finally {
      setLocating(false);
    }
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

  const items = demo ? sampleMedicines(radiusKm) : found;
  const located = demo || !!center;
  const shown = (items ?? []).filter((m) => matchesSearch(m, term, filters));
  const wider = RANGES.find((r) => r > radiusKm);
  const facts = [
    stats.donations ? `${stats.donations} ${stats.donations === 1 ? "donation" : "donations"} listed so far` : "",
    stats.ngos ? `${stats.ngos} approved ${stats.ngos === 1 ? "NGO" : "NGOs"}` : "",
  ].filter(Boolean);

  return (
    <>
      <section className="bg-green text-white">
        <div className="shell py-10 md:py-14">
          <h1 className="max-w-3xl md:text-5xl">Find sealed medicine donated near you</h1>
          <p className="mt-4 max-w-xl text-lg text-white/90">
            Reserve it here, then collect it from the donor for 30% of the printed price or less.
          </p>

          <div className="mt-8 grid gap-4 rounded-xl bg-white p-4 text-ink md:grid-cols-[1fr_auto_auto] md:items-end md:p-5">
            <div>
              <label htmlFor="search" className="label">Medicine or use</label>
              <input id="search" type="search" className="input" placeholder="Paracetamol, insulin, cough…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </div>
            <div>
              <label htmlFor="radius" className="label">Within</label>
              <select id="radius" className="input md:w-32" value={radiusKm} onChange={(e) => setRadiusKm(+e.target.value)}>
                {RANGES.map((r) => <option key={r} value={r}>{r} km</option>)}
              </select>
            </div>
            <button onClick={locate} disabled={locating} className={`btn min-h-[46px] ${center ? "btn-quiet" : "btn-primary"}`}>
              {locating ? "Finding you…" : center ? "Update my location" : "Use my location"}
            </button>
          </div>
          <button className="mt-3 min-h-[44px] text-left text-[15px] font-medium underline underline-offset-4" aria-expanded={manual} onClick={() => setManual(!manual)}>
            {manual ? "Hide map" : located ? `Searching around ${demo ? DEMO_PLACE : place || "the point you set"}. Change` : "Search an address or use the map"}
          </button>
          {manual && (
            <div className="mt-2 rounded-xl bg-white p-5 text-ink">
              <LocationPicker value={center} onChange={(c, name) => { if (c) goTo(c, name); }} />
            </div>
          )}
        </div>
      </section>

      <section className="shell py-8 md:py-10" aria-label="Medicines near you">
        <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-2">
          {Object.keys(FILTERS).map((f) => (
            <button
              key={f}
              className="chip"
              aria-pressed={filters.includes(f)}
              onClick={() => setFilters((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]))}
            >
              {f}
            </button>
          ))}
        </div>

        {demo && (
          <div className="mt-6">
            <Notice tone="info">
              <strong>This is a demo.</strong> These medicines are samples, so you can look around and try a reservation.{" "}
              <Link to="/" className="font-semibold underline underline-offset-4">Leave the demo</Link>
            </Notice>
          </div>
        )}

        {error && (
          <div className="mt-6">
            <Notice>
              {error}{" "}
              {center && !reserving && <button className="font-semibold underline" onClick={() => setAttempt((n) => n + 1)}>Refresh the list</button>}
            </Notice>
          </div>
        )}

        <p role="status" className="mt-8 text-lg font-semibold">
          {!located
            ? "Set your location to see what's nearby"
            : loading && !items
              ? "Looking for medicines near you…"
              : items && `${shown.length} ${demo ? "sample " : ""}${shown.length === 1 ? "medicine" : "medicines"} within ${radiusKm} km`}
        </p>

        {!located && (
          <>
            <p className="mt-2 max-w-xl text-muted">We only use your location to find donations close to you. It isn't saved to your account.</p>
            <Link to={DEMO_PATH} className="btn btn-quiet mt-4">See a demo</Link>
          </>
        )}

        {located && items && shown.length === 0 && !loading && !error && (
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

        {shown.length > 0 && (
          <ul className={`mt-4 overflow-hidden rounded-xl bg-white transition-opacity ${loading && !demo ? "opacity-60" : ""}`}>
            {shown.map((m) => {
              const own = uid === m.ownerId;
              return (
                <li key={m.id} className="grid grid-cols-[80px_1fr] gap-x-4 gap-y-4 border-b border-line p-4 last:border-0 md:grid-cols-[88px_minmax(0,1fr)_84px_128px_96px_112px] md:items-center md:gap-x-6 md:px-6">
                  <MedicinePhoto src={m.photoUrl} name={m.name} className="h-20 w-20 rounded-lg md:h-[88px] md:w-[88px]" />
                  <div className="min-w-0">
                    <h3 className="text-lg leading-snug [overflow-wrap:anywhere]">
                      <Link to={`/item/${m.id}`} className="hover:underline">{m.name}</Link>
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-muted">{m.use}</p>
                    <p className="mt-1 text-sm text-muted">{conditionLabel(m.condition)}, quantity {m.quantity}</p>
                  </div>
                  <dl className="col-span-2 grid grid-cols-[1fr_1.5fr_1fr] gap-3 md:col-span-3 md:grid-cols-[84px_128px_96px] md:gap-6">
                    <div><dt className="text-sm text-muted">Distance</dt><dd className="font-semibold">{distance(m.distM ?? 0)}</dd></div>
                    <div><dt className="text-sm text-muted">Expiry</dt><dd><Expiry date={m.expiry} /></dd></div>
                    <div>
                      <dt className="text-sm text-muted">Your price</dt>
                      <dd><span className="text-lg font-semibold">{rupees(priceFor(m, user?.role))}</span><span className="block text-sm text-muted">MRP ₹{m.mrp.toLocaleString("en-IN")}</span></dd>
                    </div>
                  </dl>
                  {demo ? (
                    <Link to={`/item/${m.id}`} className="btn btn-primary col-span-2 px-3 md:col-span-1" aria-label={`Try ${m.name}`}>Try it</Link>
                  ) : own ? (
                    <Link to="/dashboard" className="btn btn-quiet col-span-2 px-3 md:col-span-1">Your listing</Link>
                  ) : (
                    <button className="btn btn-primary col-span-2 px-3 md:col-span-1" disabled={reserving !== null} onClick={() => reserve(m)} aria-label={`Reserve ${m.name}`}>
                      {reserving === m.id ? "Reserving…" : "Reserve"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="bg-mint">
        <div className="shell grid gap-10 py-12 md:grid-cols-[1.4fr_1fr] md:gap-16 md:py-16">
          <div>
            <h2>What happens after you reserve</h2>
            <dl className="mt-6 space-y-5">
              <div><dt className="font-semibold">It's held for you for 24 hours</dt><dd className="mt-1 text-muted">Nobody else can take it. After that it goes back on the list.</dd></div>
              <div><dt className="font-semibold">You email the donor</dt><dd className="mt-1 text-muted">Agree on a time and place to meet.</dd></div>
              <div><dt className="font-semibold">You check it before you pay</dt><dd className="mt-1 text-muted">Look at the seal and the expiry date. Approved NGOs collect for free.</dd></div>
            </dl>
          </div>
          <div>
            <h2>Have medicine you won't use?</h2>
            <p className="mt-3 text-muted">List sealed packs with a photo and a pickup point. Packs with more than 30 days left are the most useful.</p>
            <Link to="/add-medicine" className="btn btn-primary mt-6">Donate medicine</Link>
            {facts.length > 0 && <p className="mt-6 font-semibold text-green">{facts.join(", ")}</p>}
          </div>
        </div>
      </section>
    </>
  );
}
