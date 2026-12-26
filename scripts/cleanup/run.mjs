import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { cleanUp } from "./cleanup.mjs";

const key = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!key) {
  console.error("FIREBASE_SERVICE_ACCOUNT is not set. See the README for how to add it.");
  process.exit(1);
}

let account;
try {
  account = JSON.parse(key);
} catch {
  // Don't print the parse error: it can quote part of the key.
  console.error("FIREBASE_SERVICE_ACCOUNT isn't valid JSON. Paste the whole key file.");
  process.exit(1);
}

initializeApp({ credential: cert(account) });
const dryRun = process.env.DRY_RUN === "true";
const { expired, released, skipped, failed } = await cleanUp(getFirestore(), { dryRun });
console.log(`${dryRun ? "Dry run, nothing changed. " : ""}Expired ${expired}, released ${released}, skipped ${skipped}, failed ${failed}.`);
if (failed) process.exit(1);
