import { collection, doc, runTransaction, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import { parseMedicine } from "../lib/medicine";
import { donorEmailFor } from "./contact";
import { emailDonor } from "./notify";
import { report } from "./report";
import { priceFor } from "../lib/price";

type Taker = { uid: string; email?: string | null; displayName?: string | null; role?: string };

/**
 * Reserve a medicine. The listing and the reservation record are written
 * together, so two people can't both get the same medicine. Resolves to whether
 * the donor was emailed; a failed email never undoes the reservation.
 */
export async function reserveMedicine(id: string, taker: Taker): Promise<boolean> {
  const medRef = doc(db, "medicines", id);
  const medicine = await runTransaction(db, async (tx) => {
    const snap = await tx.get(medRef);
    if (!snap.exists()) throw new Error("This medicine is no longer listed.");
    const m = parseMedicine(snap.id, snap.data());
    if (m.ownerId === taker.uid) throw new Error("This is your own donation.");
    if (m.status !== "available") throw new Error("Someone else has just reserved this medicine.");
    if (m.expiry.getTime() <= Date.now()) throw new Error("This medicine has expired.");

    tx.update(medRef, { status: "reserved", reservedBy: taker.uid, reservedAt: serverTimestamp() });
    tx.set(doc(collection(db, "reservations")), {
      medicineId: id,
      donorId: m.ownerId,
      takerId: taker.uid,
      takerEmail: taker.email ?? "",
      takerName: taker.displayName ?? "",
      roleOfTaker: taker.role ?? "seeker",
      priceForTaker: priceFor(m, taker.role),
      createdAt: serverTimestamp(),
      status: "active",
    });
    return m;
  });
  // Only readable now that the reservation is saved.
  const to = await donorEmailFor(medicine).catch((e) => { report(e); return undefined; });
  return emailDonor(medicine, to, taker);
}

/** Put a reserved medicine back on the list. */
export const releaseMedicine = (id: string) =>
  updateDoc(doc(db, "medicines", id), { status: "available", reservedBy: null, reservedAt: null });

export const markHandedOver = (id: string) =>
  updateDoc(doc(db, "medicines", id), {
    status: "handed_over",
    reservedBy: null,
    handedOverAt: serverTimestamp(),
  });
