import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import EmailDonor from "../components/EmailDonor";
import { MedicinePhoto, Notice, Status } from "../components/ui";
import { db } from "../services/firebase";
import { errorMessage } from "../lib/errors";
import { dateTime, rupees, shortDate } from "../lib/format";
import { parseMedicine, reservationDeadline, toDate, type Medicine, type MedicineStatus } from "../lib/medicine";
import { report } from "../services/report";
import { priceFor } from "../lib/price";
import { markHandedOver, releaseMedicine } from "../services/reservations";
import { useAuth } from "../state/auth";

type Taker = { displayName?: string; email?: string; at: number };

const GROUPS: [MedicineStatus, string][] = [
  ["reserved", "Waiting for pickup"],
  ["available", "Available"],
  ["handed_over", "Handed over"],
  ["expired", "Expired"],
];

const heldUntil = (m: Medicine) => (m.reservedAt ? ` until ${dateTime(reservationDeadline(m.reservedAt))}` : "");

function Row({ m, detail, children }: { m: Medicine; detail: ReactNode; children?: ReactNode }) {
  return (
    <li className="grid grid-cols-[72px_1fr] gap-4 rounded-2xl border border-line p-4 md:grid-cols-[72px_1fr_auto] md:items-center md:p-5">
      <MedicinePhoto src={m.photoUrl} name={m.name} className="h-[72px] w-[72px] rounded-xl" />
      <div className="min-w-0">
        <h3 className="text-lg leading-snug [overflow-wrap:anywhere]"><Link to={`/item/${m.id}`} className="hover:underline">{m.name}</Link></h3>
        <div className="mt-1 text-muted [overflow-wrap:anywhere]">{detail}</div>
      </div>
      {children && <div className="col-span-2 flex flex-wrap gap-3 md:col-span-1">{children}</div>}
    </li>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const uid = user?.uid;
  const listed = (useLocation().state as { listed?: string } | null)?.listed;
  const [items, setItems] = useState<Medicine[] | null>(null);
  const [held, setHeld] = useState<Medicine[] | null>(null);
  const [takers, setTakers] = useState<Record<string, Taker>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    const medicines = collection(db, "medicines");
    const fail = (e: unknown) => {
      setError(errorMessage(e, "Couldn't load your medicines."));
      setItems((v) => v ?? []);
      setHeld((v) => v ?? []);
    };
    const stopOwned = onSnapshot(query(medicines, where("ownerId", "==", uid)), (s) => setItems(s.docs.map((d) => parseMedicine(d.id, d.data()))), fail);
    const stopHeld = onSnapshot(
      query(medicines, where("reservedBy", "==", uid)),
      (s) => setHeld(s.docs.map((d) => parseMedicine(d.id, d.data())).filter((m) => m.status === "reserved")),
      fail
    );
    return () => { stopOwned(); stopHeld(); };
  }, [uid]);

  // Who reserved what comes from the reservation records: other people's profiles are private.
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      query(collection(db, "reservations"), where("donorId", "==", uid)),
      (s) => {
        const latest: Record<string, Taker> = {};
        for (const r of s.docs) {
          const { medicineId, takerId, takerName, takerEmail, createdAt } = r.data();
          const key = `${medicineId} ${takerId}`;
          const at = toDate(createdAt)?.getTime() ?? Date.now();
          if (!latest[key] || at > latest[key].at) latest[key] = { displayName: takerName, email: takerEmail, at };
        }
        setTakers(latest);
      },
      report
    );
  }, [uid]);

  async function run(id: string, question: string, action: (id: string) => Promise<void>) {
    if (!window.confirm(question)) return;
    setBusy(id);
    setError(null);
    try {
      await action(id);
    } catch (e) {
      setError(errorMessage(e, "That didn't work. Try again."));
    } finally {
      setBusy(null);
    }
  }

  if (!items || !held) return <p className="page-note" role="status">Loading your medicines…</p>;

  return (
    <div className="page space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1>My medicines</h1>
        <Link to="/add-medicine" className="btn btn-primary">Donate medicine</Link>
      </div>
      {listed && <Notice tone="success">{listed} is listed. People nearby can reserve it now.</Notice>}
      {error && <Notice>{error}</Notice>}

      {held.length > 0 && (
        <section>
          <h2>Reserved by you</h2>
          <ul className="mt-4 space-y-3">
            {held.map((m) => (
              <Row key={m.id} m={m} detail={<>Held for you{heldUntil(m)}. Pay {rupees(priceFor(m, user?.role))} at pickup.</>}>
                <EmailDonor m={m} />
                <button className="btn btn-quiet" disabled={busy === m.id} onClick={() => run(m.id, "Cancel this reservation? Other people will be able to reserve it.", releaseMedicine)}>Cancel</button>
              </Row>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Your donations</h2>
        {items.length === 0 ? (
          <div className="panel mt-4"><p>You haven't donated anything yet. <Link className="link" to="/add-medicine">List your first medicine</Link></p></div>
        ) : (
          <>
            <p className="mt-2 text-muted">
              {GROUPS.map(([s, label]) => [items.filter((m) => m.status === s).length, label.toLowerCase()] as const)
                .filter(([n]) => n > 0).map(([n, label]) => `${n} ${label}`).join(", ")}
            </p>
            <ul className="mt-4 space-y-3">
              {GROUPS.flatMap(([s]) => items.filter((m) => m.status === s)).map((m) => {
                const taker = takers[`${m.id} ${m.reservedBy}`];
                const open = m.status === "available" || m.status === "reserved";
                return (
                  <Row
                    key={m.id}
                    m={m}
                    detail={
                      <>
                        <Status value={m.status} />
                        <p className="mt-1.5">
                          {m.status === "reserved"
                            ? <>Held for {taker?.displayName || "someone"}{taker?.email && <> (<a className="link" href={`mailto:${taker.email}`}>{taker.email}</a>)</>}{heldUntil(m)}</>
                            : <>Quantity {m.quantity}, {m.status === "expired" ? "expired" : "expires"} {shortDate(m.expiry)}</>}
                        </p>
                      </>
                    }
                  >
                    {open && (
                      <button className={`btn ${m.status === "reserved" ? "btn-primary" : "btn-quiet"}`} disabled={busy === m.id} onClick={() => run(m.id, `Mark ${m.name} as handed over? This can't be undone here.`, markHandedOver)}>
                        Mark handed over
                      </button>
                    )}
                  </Row>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
