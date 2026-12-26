import { report } from "../services/report";

const MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "That email and password don't match an account.",
  "auth/wrong-password": "That email and password don't match an account.",
  "auth/user-not-found": "That email and password don't match an account.",
  "auth/email-already-in-use": "An account already uses this email. Log in instead.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/network-request-failed": "No connection. Check your internet and try again.",
  "auth/weak-password": "Choose a password with at least 6 characters.",
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups for this site and try again.",
  "auth/operation-not-allowed": "This way of signing in isn't switched on yet. Use your email and password.",
  "permission-denied": "You don't have permission to do that.",
  unavailable: "Can't reach the server. Check your internet and try again.",
};

/** Things people run into normally. Anything else with a code is worth looking into. */
const isExpected = (code: string) => code in MESSAGES && !["permission-denied", "auth/operation-not-allowed"].includes(code);

/** Turns an error into words for the page, and reports it if it looks like a fault. */
export function errorMessage(e: unknown, fallback: string): string {
  const { code, message } = (e ?? {}) as { code?: string; message?: string };
  if (code) {
    if (!isExpected(code)) report(e);
    return MESSAGES[code] ?? fallback;
  }
  return message || fallback;
}
