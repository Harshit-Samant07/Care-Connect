import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Field, Notice } from "../components/ui";
import { isWebUrl } from "../lib/accountForm";
import { ADMIN_UID } from "../lib/config";
import { errorMessage } from "../lib/errors";
import { useAuth } from "../state/auth";

export default function Profile() {
  const { user, deleteAccount, logout } = useAuth();
  const nav = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;
  const approved = user.role === "ngo";
  const ngo = user.ngo;

  async function remove(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDeleting(true);
    try {
      await deleteAccount(password);
      nav("/", { replace: true });
    } catch (err) {
      setError(
        (err as { code?: string })?.code === "auth/invalid-credential"
          ? "That password isn't right."
          : errorMessage(err, "Couldn't delete your account. Try again.")
      );
      setDeleting(false);
    }
  }

  const facts: [string, string | undefined | null][] = [
    ["Email", user.email],
    ["Account type", approved ? "Approved NGO" : ngo ? "Seeker, NGO approval pending" : user.role === "seeker" ? "Donor and seeker" : user.role],
    ["What you pay", approved ? "Nothing, medicines are free for you" : "30% of the printed price"],
  ];

  return (
    <div className="page max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-coral-tint text-2xl font-bold text-coral-dark">{(user.displayName || user.email || "?")[0].toUpperCase()}</span>
        <h1 className="min-w-0 [overflow-wrap:anywhere]">{user.displayName || "Your profile"}</h1>
      </div>

      <dl className="panel space-y-4">
        {facts.map(([k, v]) => (
          <div key={k} className="sm:grid sm:grid-cols-[180px_1fr]"><dt className="text-muted">{k}</dt><dd className="font-semibold [overflow-wrap:anywhere]">{v || "Not given"}</dd></div>
        ))}
      </dl>

      {/* The top bar has these on wider screens. */}
      <div className="flex flex-wrap gap-3 md:hidden">
        {user.uid === ADMIN_UID && <Link to="/admin" className="btn btn-primary flex-1">NGO approvals</Link>}
        <button className="btn btn-quiet flex-1" onClick={async () => { await logout(); nav("/"); }}>Log out</button>
      </div>

      {ngo && (
        <section className="panel">
          <h2>Organisation</h2>
          {!approved && <div className="mt-4"><Notice tone="info">An admin still needs to approve your organisation. You'll pay the seeker price until then.</Notice></div>}
          <dl className="mt-5 space-y-4">
            {([["Name", ngo.orgName], ["Registration number", ngo.regNo], ["Address", ngo.address], ["Contact", ngo.contact]] as const).filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="sm:grid sm:grid-cols-[180px_1fr]"><dt className="text-muted">{k}</dt><dd className="font-semibold [overflow-wrap:anywhere]">{v}</dd></div>
            ))}
            {ngo.website && (
              <div className="sm:grid sm:grid-cols-[180px_1fr]">
                <dt className="text-muted">Website</dt>
                <dd className="[overflow-wrap:anywhere]">{isWebUrl(ngo.website) ? <a className="link" href={ngo.website} target="_blank" rel="noreferrer">{ngo.website}</a> : ngo.website}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      <section className="panel">
        <h2>Delete account</h2>
        <p className="mt-2 text-muted">This removes your profile and every medicine you've listed, and releases anything you've reserved. It can't be undone.</p>
        {!confirming ? (
          <button className="btn btn-quiet mt-5" onClick={() => setConfirming(true)}>Delete my account</button>
        ) : (
          <form onSubmit={remove} className="mt-5 space-y-4">
            {user.usesPassword
              ? <Field label="Enter your password to confirm"><input type="password" className="input" autoComplete="current-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
              : <p>Google will ask you to confirm it's you.</p>}
            {error && <Notice>{error}</Notice>}
            <div className="flex flex-wrap gap-3">
              <button className="btn btn-danger" disabled={deleting}>{deleting ? "Deleting…" : "Delete permanently"}</button>
              <button type="button" className="btn btn-quiet" disabled={deleting} onClick={() => { setConfirming(false); setPassword(""); setError(null); }}>Keep my account</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
