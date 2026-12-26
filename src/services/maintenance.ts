import { collection, doc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { ADMIN_UID } from "../lib/config";
import { parseMedicine, toDate, upkeepFor, type Medicine } from "../lib/medicine";
import { releaseMedicine } from "./reservations";

/**
 * Marks expired listings and releases reservations older than 24 hours.
 * scripts/cleanup does this every hour. This is the backup for when that job is
 * late or not set up: each signed-in person tidies the listings the security
 * rules let them change, and the admin tidies everything.
 */
export async function runMaintenance(uid: string) {
  const isAdmin = uid === ADMIN_UID;
  const medicines = collection(db, "medicines");
  const [owned, taken] = await Promise.all([
    getDocs(isAdmin ? medicines : query(medicines, where("ownerId", "==", uid))),
    getDocs(query(medicines, where("reservedBy", "==", uid))),
  ]);

  const mine = owned.docs.map((d) => parseMedicine(d.id, d.data()));
  await fillReservedAt(mine, uid, isAdmin);

  const jobs: Promise<void>[] = [];
  const handled = new Set<string>();
  for (const m of mine) {
    handled.add(m.id);
    const action = upkeepFor(m);
    if (action === "expire") {
      jobs.push(updateDoc(doc(db, "medicines", m.id), { status: "expired", reservedBy: null }));
    } else if (action === "release") {
      jobs.push(releaseMedicine(m.id));
    }
  }
  for (const d of taken.docs) {
    if (handled.has(d.id)) continue;
    if (upkeepFor(parseMedicine(d.id, d.data())) === "release") jobs.push(releaseMedicine(d.id));
  }
  await Promise.allSettled(jobs);
}

/** Older listings didn't store reservedAt; take it from the reservation record. */
async function fillReservedAt(list: Medicine[], uid: string, isAdmin: boolean) {
  const undated = list.filter((m) => m.status === "reserved" && !m.reservedAt);
  if (undated.length === 0) return;
  const reservations = collection(db, "reservations");
  const snap = await getDocs(isAdmin ? reservations : query(reservations, where("donorId", "==", uid)));
  for (const m of undated) {
    for (const r of snap.docs) {
      const data = r.data();
      const at = toDate(data.createdAt);
      if (data.medicineId === m.id && data.takerId === m.reservedBy && at && (!m.reservedAt || at > m.reservedAt)) {
        m.reservedAt = at;
      }
    }
  }
}
