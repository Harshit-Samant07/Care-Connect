// Runs before every deploy. Without these settings the live site would only show
// the "needs its Firebase settings" page.
import { loadEnv } from "vite";

const env = loadEnv("production", import.meta.dirname, "VITE_");
const missing = (keys) => keys.filter((key) => !env[key]);

const needed = missing(["VITE_FB_API_KEY", "VITE_FB_AUTH_DOMAIN", "VITE_FB_PROJECT_ID"]);
if (needed.length) {
  console.error(`Not deploying: add ${needed.join(", ")} to main/care-connect/.env first.`);
  process.exit(1);
}
const photos = missing(["VITE_CLOUD_NAME", "VITE_CLOUD_PRESET"]);
if (photos.length) console.warn(`Warning: ${photos.join(" and ")} not set, so nobody can list a medicine.`);
