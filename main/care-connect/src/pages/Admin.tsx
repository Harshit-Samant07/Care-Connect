import { useEffect, useState } from "react";
import { collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { Notice } from "../components/ui";
import { isWebUrl, type NGOInfo } from "../lib/accountForm";
import { db } from "../lib/firebase";
import { errorMessage } from "../lib/errors";

type Account = { id: string; email?: string; displayName?: string; name?: string; role?: string; ngo?: Partial<NGOInfo> };

const nameOf = (u: Account) => u.name?.trim() || u.displayName?.trim() || u.email?.split("@")[0] || "No name";

function Person({ u, busy, onRole }: { u: Account; busy: boolean; onRole: (role: "ngo" | "seeker") => void }) {
  const n = u.ngo;
  return (
    <li className="flex flex-wrap items-start gap-4 border-b border-line p-5 last:border-0 md:px-6">
      <div className="min-w-[220px] flex-1 [overflow-wrap:anywhere]">
        <h3 className="text-lg">{n?.orgName || nameOf(u)}</h3>
        <p className="text-muted">{n?.orgName ? `${nameOf(u)}, ` : ""}{u.email}</p>
        {n && (
          <dl className="mt-3 space-y-1 text-[15px]">
            <div><dt className="inline text-muted">Registration: </dt><dd className="inline">{n.regNo || "Not given"}</dd></div>
            <div><dt className="inline text-muted">Address: </dt><dd className="inline">{n.address || "Not given"}</dd></div>
            {n.contact && <div><dt className="inline text-muted">Contact: </dt><dd className="inline">{n.contact}</dd></div>}
            {n.website && <div><dt className="inline text-muted">Website: </dt><dd className="inline">{isWebUrl(n.website) ? <a className="link" href={n.website} target="_blank" rel="noreferrer">{n.website}</a> : n.website}</dd></div>}
          </dl>
        )}
      </div>
      {u.role === "ngo" ? (
        <button className="btn btn-quiet" disabled={busy} onClick={() => onRole("seeker")}>Remove approval</button>
      ) : n?.orgName ? (
        <button className="btn btn-primary" disabled={busy} onClick={() => onRole("ngo")}>Approve NGO</button>
      ) : null}
    </li>
  );
}

export default function Admin() {
  const [users, setUsers] = useState<Account[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDocs(collection(db, "users"))
      .then((s) => setUsers(s.docs.map((d) => ({ ...(d.data() as Omit<Account, "id">), id: d.id }))))
      .catch((e) => { setError(errorMessage(e, "Couldn't load accounts.")); setUsers([]); });
  }, []);

  async function setRole(id: string, role: "ngo" | "seeker") {
    setBusy(id);
    setError(null);
    try {
      await updateDoc(doc(db, "users", id), { role });
      setUsers((prev) => prev && prev.map((u) => (u.id === id ? { ...u, role } : u)));
    } catch (e) {
      setError(errorMessage(e, "Couldn't change this account. Try again."));
    } finally {
      setBusy(null);
    }
  }

  if (!users) return <p className="page-note" role="status">Loading accounts…</p>;

  const groups: [string, Account[], string][] = [
    ["Waiting for approval", users.filter((u) => u.role !== "ngo" && u.ngo?.orgName), "No organisations are waiting."],
    ["Approved NGOs", users.filter((u) => u.role === "ngo"), "No NGOs approved yet."],
    ["Everyone else", users.filter((u) => u.role !== "ngo" && !u.ngo?.orgName), "No other accounts."],
  ];

  return (
    <div className="page max-w-4xl space-y-10">
      <h1>NGO approvals</h1>
      {error && <Notice>{error}</Notice>}
      {groups.map(([title, list, empty]) => (
        <section key={title}>
          <h2>{title} ({list.length})</h2>
          {list.length === 0
            ? <p className="mt-3 text-muted">{empty}</p>
            : <ul className="mt-4 rounded-xl bg-white">{list.map((u) => <Person key={u.id} u={u} busy={busy === u.id} onRole={(r) => setRole(u.id, r)} />)}</ul>}
        </section>
      ))}
    </div>
  );
}
