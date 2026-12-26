import { upkeepFor } from "../../main/care-connect/src/lib/upkeep.ts";

const DAY = 24 * 60 * 60 * 1000;
// Only look back this far for expired listings, so old ones aren't re-read every
// hour. They are already hidden from search, and the site's own upkeep catches strays.
const LOOK_BACK_DAYS = 7;
const CHANGED_MEANWHILE = [5, 9]; // Firestore: not found, failed precondition

const toDate = (v) => v?.toDate?.() ?? (v ? new Date(v) : undefined);

/** Expires out-of-date listings and releases reservations older than 24 hours. */
export async function cleanUp(db, { now = new Date(), dryRun = false } = {}) {
  const medicines = db.collection("medicines");
  const [reserved, pastExpiry] = await Promise.all([
    medicines.where("status", "==", "reserved").get(),
    medicines.where("expiry", ">", new Date(now.getTime() - LOOK_BACK_DAYS * DAY)).where("expiry", "<=", now).get(),
  ]);

  const result = { expired: 0, released: 0, skipped: 0, failed: 0 };
  const docs = new Map([...reserved.docs, ...pastExpiry.docs].map((d) => [d.id, d]));
  for (const doc of docs.values()) {
    try {
      const data = doc.data();
      const reservedAt = toDate(data.reservedAt) ?? (data.status === "reserved" ? await loggedAt(db, doc.id, data.reservedBy) : undefined);
      const action = upkeepFor({ status: data.status, expiry: toDate(data.expiry) ?? new Date(0), reservedAt }, now);
      if (!action) continue;
      if (!dryRun) {
        // Refuse the write if someone changed the listing since we read it.
        await doc.ref.update(
          { status: action === "expire" ? "expired" : "available", reservedBy: null, reservedAt: null },
          { lastUpdateTime: doc.updateTime }
        );
      }
      result[action === "expire" ? "expired" : "released"]++;
    } catch (e) {
      if (CHANGED_MEANWHILE.includes(e?.code)) result.skipped++;
      else {
        result.failed++;
        console.error(`Could not tidy ${doc.id}: ${e?.message}`);
      }
    }
  }
  return result;
}

/** Older listings didn't store reservedAt; use the reservation record. */
async function loggedAt(db, medicineId, takerId) {
  const log = await db.collection("reservations").where("medicineId", "==", medicineId).get();
  const times = log.docs.map((d) => d.data()).filter((r) => r.takerId === takerId).map((r) => toDate(r.createdAt)).filter(Boolean);
  return times.sort((a, b) => b - a)[0];
}
