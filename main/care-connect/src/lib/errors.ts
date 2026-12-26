import { report } from "./report";

const MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "That email and password don't match an account.",
  "auth/wrong-password": "That email and password don't match an account.",
  "auth/user-not-found": "That email and password don't match an account.",
  "auth/email-already-in-use": "An account already uses this email. Log in instead.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/network-request-failed": "No connection. Check your internet and try again.",
  "auth/weak-password": "Choose a password with at least 6 characters.",
  "permission-denied": "You don't have permission to do that.",
  unavailable: "Can't reach the server. Check your internet and try again.",
};

/** Things people run into normally. Anything else with a code is worth looking into. */
const isExpected = (code: string) => code in MESSAGES && code !== "permission-denied";

/** Turns an error into words for the page, and reports it if it looks like a fault. */
export function errorMessage(e: unknown, fallback: string): string {
  const { code, message } = (e ?? {}) as { code?: string; message?: string };
  if (code) {
    if (!isExpected(code)) report(e);
    return MESSAGES[code] ?? fallback;
  }
  return message || fallback;
}
