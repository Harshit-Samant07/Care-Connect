/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where,
} from "firebase/firestore";
import { Navigate, useLocation } from "react-router-dom";
import { auth, db } from "../services/firebase";
import { profileFields, type NGOInfo } from "../lib/accountForm";
import { ADMIN_UID } from "../lib/config";
import { report } from "../services/report";
import { deleteListing } from "../services/contact";
import { releaseMedicine } from "../services/reservations";

type CCUser = {
  uid: string;
  email?: string | null;
  displayName?: string | null;
  role: "donor" | "ngo" | "seeker" | "admin";
  ngo?: NGOInfo;
  usesPassword: boolean;
};

type AuthCtx = {
  user: CCUser | null | undefined; // undefined = still checking
  signup: (p: { email: string; password: string; name: string; ngo?: NGOInfo }) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

/** Reads the profile, creating it or filling blanks if needed. */
async function loadUser(fb: User): Promise<CCUser> {
  const base: CCUser = {
    uid: fb.uid,
    email: fb.email,
    displayName: fb.displayName,
    role: "seeker",
    usesPassword: fb.providerData.some((p) => p.providerId === "password"),
  };
  try {
    const ref = doc(db, "users", fb.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { ...profileFields(fb.displayName ?? "", fb.email ?? ""), createdAt: serverTimestamp() });
      return base;
    }
    const data = snap.data();
    const blanks: Record<string, string> = {};
    if (!data.name && fb.displayName) blanks.name = fb.displayName;
    if (!data.displayName && fb.displayName) blanks.displayName = fb.displayName;
    if (!data.email && fb.email) blanks.email = fb.email;
    if (Object.keys(blanks).length) await setDoc(ref, blanks, { merge: true });
    return { ...base, role: data.role ?? "seeker", ngo: data.ngo as NGOInfo | undefined };
  } catch (e) {
    // They are signed in even if the profile can't be read; don't leave the app stuck loading.
    report(e);
    return base;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CCUser | null | undefined>(undefined);
  // While signing up, signup() sets the user itself once the profile is saved.
  const signingUp = useRef(false);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (fb) => {
        if (signingUp.current) return;
        if (!fb) {
          setUser(null);
          return;
        }
        const next = await loadUser(fb);
        if (auth.currentUser?.uid === fb.uid) setUser(next);
      }),
    []
  );

  const value = useMemo<AuthCtx>(
    () => ({
      user,
      async signup({ email, password, name, ngo }) {
        signingUp.current = true;
        try {
          const { user: fb } = await createUserWithEmailAndPassword(auth, email, password);
          try {
            await updateProfile(fb, { displayName: name });
            await setDoc(doc(db, "users", fb.uid), { ...profileFields(name, email, ngo), createdAt: serverTimestamp() });
          } catch (e) {
            // Don't leave a half-made account that blocks a second try.
            await deleteUser(fb).catch(() => {});
            throw e;
          }
          setUser(await loadUser(fb));
        } finally {
          signingUp.current = false;
        }
      },
      async login(email, password) {
        await signInWithEmailAndPassword(auth, email, password);
      },
      // New Google accounts get their profile from loadUser, as seekers.
      async loginWithGoogle() {
        const google = new GoogleAuthProvider();
        google.setCustomParameters({ prompt: "select_account" });
        await signInWithPopup(auth, google);
      },
      async resetPassword(email) {
        try {
          await sendPasswordResetEmail(auth, email, { url: `${window.location.origin}/login` });
        } catch (e) {
          // Don't reveal which emails have accounts.
          if ((e as { code?: string })?.code !== "auth/user-not-found") throw e;
        }
      },
      async logout() {
        await signOut(auth);
      },
      async deleteAccount(password) {
        const fb = auth.currentUser;
        if (!fb) throw new Error("You're not signed in.");
        // Confirm identity first: once the login is gone, nothing else can be cleaned up.
        if (user?.usesPassword) {
          await reauthenticateWithCredential(fb, EmailAuthProvider.credential(fb.email ?? "", password));
        } else {
          await reauthenticateWithPopup(fb, new GoogleAuthProvider());
        }
        const medicines = collection(db, "medicines");
        const [owned, taken] = await Promise.all([
          getDocs(query(medicines, where("ownerId", "==", fb.uid))),
          getDocs(query(medicines, where("reservedBy", "==", fb.uid))),
        ]);
        await Promise.all([
          ...taken.docs.filter((d) => d.data().status === "reserved").map((d) => releaseMedicine(d.id)),
          ...owned.docs.map((d) => deleteListing(d.id)),
        ]);
        await deleteDoc(doc(db, "users", fb.uid));
        await deleteUser(fb);
      },
    }),
    [user]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}

/** Pages that need a login, or the admin account. */
export function Protected({ children, admin }: { children: React.ReactNode; admin?: boolean }) {
  const { user } = useAuth();
  const loc = useLocation();
  const wasIn = useRef(false);
  useEffect(() => { if (user) wasIn.current = true; }, [user]);
  if (user === undefined) return <p className="page-note" role="status">Checking your login…</p>;
  // Logging out or deleting the account from here goes home, not to the login page.
  if (user === null && wasIn.current) return <Navigate to="/" replace />;
  if (user === null) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (admin && user.uid !== ADMIN_UID) return <p className="page-note">Only the Care Connect admin can open this page.</p>;
  return <>{children}</>;
}
