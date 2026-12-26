import { deleteField, doc, getDoc, writeBatch } from "firebase/firestore";
import { geohashForLocation } from "geofire-common";
import { blurred } from "../lib/pins";
import type { Medicine } from "../lib/medicine";
import { db } from "./firebase";
import type { Coords } from "./geo";

/**
 * Listings are public, so the donor's email is kept beside each one in a document
 * that only the donor, the person holding the reservation and the admin can read.
 */
export const donorRef = (medicineId: string) => doc(db, "medicines", medicineId, "private", "donor");

/** The only location ever saved: the pickup point to within about 200 metres. */
export function publicLocation(at: Coords) {
  const location = blurred(at);
  return { location, geohash: geohashForLocation([location.lat, location.lng]) };
}

/** The donor's email. Fails unless this person holds the reservation or owns the listing. */
export async function donorEmailFor(m: Pick<Medicine, "id" | "ownerEmail">): Promise<string | undefined> {
  const snap = await getDoc(donorRef(m.id));
  return (snap.data()?.email as string | undefined) || m.ownerEmail;
}

/** Listings made before this kept the email and exact location in public. Move them. */
export async function makePrivate(m: Medicine, email: string) {
  const batch = writeBatch(db);
  batch.set(donorRef(m.id), { email });
  batch.update(doc(db, "medicines", m.id), {
    ownerEmail: deleteField(),
    ...(m.location ? publicLocation(m.location) : {}),
  });
  await batch.commit();
}

/** Deleting a listing doesn't delete what is stored under it, so remove both. */
export async function deleteListing(id: string) {
  const batch = writeBatch(db);
  batch.delete(donorRef(id));
  batch.delete(doc(db, "medicines", id));
  await batch.commit();
}
