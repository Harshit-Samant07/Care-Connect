import { useEffect, useState } from "react";
import type { Medicine } from "../lib/medicine";
import { donorEmailFor } from "../services/contact";
import { report } from "../services/report";

/** A link to email the donor. Only for the person who has reserved the medicine. */
export default function EmailDonor({ m, showAddress }: { m: Medicine; showAddress?: boolean }) {
  const { id, ownerEmail } = m;
  const [email, setEmail] = useState<string | null | undefined>(undefined); // undefined = loading

  useEffect(() => {
    let stale = false;
    donorEmailFor({ id, ownerEmail })
      .then((e) => { if (!stale) setEmail(e ?? null); })
      .catch((e) => { report(e); if (!stale) setEmail(null); });
    return () => { stale = true; };
  }, [id, ownerEmail]);

  if (email === undefined) return <p className="text-muted" role="status">Getting the donor's email…</p>;
  if (email === null) return <p className="text-muted">Couldn't get the donor's email. Reload the page to try again.</p>;
  return (
    <a href={`mailto:${email}?subject=${encodeURIComponent(`Pickup for ${m.name}`)}`} className={`btn btn-primary [overflow-wrap:anywhere] ${showAddress ? "w-full" : ""}`}>
      {showAddress ? `Email ${email}` : "Email donor"}
    </a>
  );
}
