import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { Expiry, MedicinePhoto, Notice, Status } from "../components/ui";
import { DEMO_PATH, isSample, sampleMedicine } from "../lib/demo";
import { db } from "../services/firebase";
import { errorMessage } from "../lib/errors";
import { conditionLabel, dateTime, rupees } from "../lib/format";
import { parseMedicine, reservationDeadline, type Medicine } from "../lib/medicine";
import { toPins } from "../lib/pins";
import { priceFor } from "../lib/price";
import { releaseMedicine, reserveMedicine } from "../services/reservations";
import { useAuth } from "../state/auth";

const AreaMap = lazy(() => import("../components/AreaMap"));

export default function ItemDetails() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const sample = isSample(id);
  const [tried, setTried] = useState<Date | null>(null); // a pretend reservation of a sample
  const [item, setItem] = useState<Medicine | null | undefined>(undefined); // undefined = loading
  const cameEmailed = (useLocation().state as { emailed?: boolean } | null)?.emailed ?? false;
  const [emailed, setEmailed] = useState(cameEmailed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sample) { setItem(sampleMedicine(id)); return; }
    setItem(undefined);
    return onSnapshot(
      doc(db, "medicines", id),
      (snap) => setItem(snap.exists() ? parseMedicine(snap.id, snap.data()) : null),
      (e) => { setError(errorMessage(e, "Couldn't load this medicine.")); setItem(null); }
    );
  }, [id, sample]);

  async function run(action: () => Promise<void>, fallback: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e, fallback));
    } finally {
      setBusy(false);
    }
  }

  if (item === undefined) return <p className="page-note" role="status">Loading medicine…</p>;
  if (item === null) {
    return (
      <div className="page-note">
        <h1 className="text-ink">{error ? "Couldn't open this medicine" : "This medicine is no longer listed"}</h1>
        {error && <p className="mt-3">{error}</p>}
        <Link to="/" className="btn btn-primary mt-6">Find medicine</Link>
      </div>
    );
  }

  const expired = item.expiry.getTime() <= Date.now();
  const status = tried ? "reserved" : expired && item.status === "available" ? "expired" : item.status;
  const mine = !!user && item.ownerId === user.uid;
  const held = !!user && item.status === "reserved" && item.reservedBy === user.uid;
  const price = priceFor(item, user?.role);
  const mail = `mailto:${item.ownerEmail}?subject=${encodeURIComponent(`Pickup for ${item.name}`)}`;

  return (
    <div className="page">
      <Link to={sample ? DEMO_PATH : "/"} className="link inline-flex min-h-[44px] items-center">Back to medicines</Link>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start lg:gap-12">
        <MedicinePhoto src={item.photoUrl} name={item.name} className="h-72 w-full rounded-3xl md:h-[460px]" />
        <div>
          <Status value={status} />
          <h1 className="mt-3 [overflow-wrap:anywhere]">{item.name}</h1>
          <p className="mt-3 text-lg text-muted">{item.use}</p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5">
            <div><dt className="text-sm text-muted">Expiry</dt><dd><Expiry date={item.expiry} /></dd></div>
            <div><dt className="text-sm text-muted">Quantity</dt><dd className="font-semibold">{item.quantity}</dd></div>
            <div><dt className="text-sm text-muted">Condition</dt><dd className="font-semibold">{conditionLabel(item.condition)}</dd></div>
            <div><dt className="text-sm text-muted">Printed price (MRP)</dt><dd className="font-semibold">₹{item.mrp.toLocaleString("en-IN")}</dd></div>
          </dl>

          <div className="panel mt-7 space-y-4">
            <p>
              <span className="text-4xl font-bold tracking-tight">{rupees(price)}</span>{" "}
              <span className="text-muted">{user?.role === "ngo" ? "for approved NGOs" : "to pay the donor at pickup"}</span>
            </p>
            {error && <Notice>{error}</Notice>}

            {sample ? (
              tried ? (
                <>
                  <Notice tone="success">
                    <strong>Reserved for you until {dateTime(reservationDeadline(tried))}.</strong> On a real listing, the donor's email appears here so you can arrange pickup.
                  </Notice>
                  <button className="btn btn-quiet w-full" onClick={() => setTried(null)}>Cancel reservation</button>
                </>
              ) : (
                <button className="btn btn-primary w-full" onClick={() => setTried(new Date())}>Try reserving</button>
              )
            ) : held ? (
              <>
                <Notice tone="success">
                  <strong>Reserved for you{item.reservedAt ? ` until ${dateTime(reservationDeadline(item.reservedAt))}` : ""}.</strong>{" "}
                  {emailed ? "We've told the donor by email. Write to them to agree a time and place." : "Email the donor to arrange pickup."}
                </Notice>
                {item.ownerEmail && <a href={mail} className="btn btn-primary w-full [overflow-wrap:anywhere]">Email {item.ownerEmail}</a>}
                <button className="btn btn-quiet w-full" disabled={busy} onClick={() => run(() => releaseMedicine(item.id), "Couldn't cancel. Try again.")}>
                  {busy ? "Cancelling…" : "Cancel reservation"}
                </button>
              </>
            ) : mine ? (
              <Link to="/dashboard" className="btn btn-quiet w-full">Manage your listing</Link>
            ) : status !== "available" ? (
              <p className="text-muted">This medicine can't be reserved right now.</p>
            ) : user ? (
              <button className="btn btn-primary w-full" disabled={busy} onClick={() => run(async () => setEmailed(await reserveMedicine(item.id, user)), "Couldn't reserve this medicine. Try again.")}>
                {busy ? "Reserving…" : "Reserve for 24 hours"}
              </button>
            ) : (
              <Link to="/login" state={{ from: `/item/${item.id}` }} className="btn btn-primary w-full">Log in to reserve</Link>
            )}
            {sample && <p className="text-sm font-semibold text-amber">This is a sample, so nothing is really reserved.</p>}
            <p className="text-sm text-muted">Check the seal and expiry date when you meet. Care Connect only introduces donors and seekers.</p>
          </div>
        </div>
      </div>

      {item.location && (
        <section className="mt-10 md:mt-14">
          <h2>Pickup area</h2>
          <p className="mt-1 text-muted">Roughly where it is. The donor will tell you the exact place.</p>
          <Suspense fallback={<div className="mt-4 h-72 rounded-2xl bg-mist" />}>
            <AreaMap className="mt-4 h-72 w-full rounded-2xl" pins={toPins([item], () => rupees(price))} label="Map of the pickup area" />
          </Suspense>
        </section>
      )}
    </div>
  );
}
