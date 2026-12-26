/** Settings read from .env. See .env.example for what each one is. */
const env = import.meta.env;

const required = {
  VITE_FB_API_KEY: env.VITE_FB_API_KEY as string | undefined,
  VITE_FB_AUTH_DOMAIN: env.VITE_FB_AUTH_DOMAIN as string | undefined,
  VITE_FB_PROJECT_ID: env.VITE_FB_PROJECT_ID as string | undefined,
};

export const missingFirebaseKeys = Object.entries(required)
  .filter(([, value]) => !value)
  .map(([key]) => key);

export const firebaseConfig = {
  apiKey: required.VITE_FB_API_KEY,
  authDomain: required.VITE_FB_AUTH_DOMAIN,
  projectId: required.VITE_FB_PROJECT_ID,
};

export const cloudinaryConfig = {
  cloudName: env.VITE_CLOUD_NAME as string | undefined,
  preset: env.VITE_CLOUD_PRESET as string | undefined,
};

/** Email alerts and error tracking are optional: each stays off until its keys are set. */
export const emailConfig = {
  serviceId: env.VITE_EMAILJS_SERVICE_ID as string | undefined,
  templateId: env.VITE_EMAILJS_TEMPLATE_ID as string | undefined,
  publicKey: env.VITE_EMAILJS_PUBLIC_KEY as string | undefined,
};
export const sentryDsn = env.VITE_SENTRY_DSN as string | undefined;

/** Must match isAdmin() in firestore.rules. */
export const ADMIN_UID = "pAnsBC5scjfxZvUHFDpBmyfhopj2";
