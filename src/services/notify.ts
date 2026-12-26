import { emailConfig } from "../lib/config";
import { dateTime } from "../lib/format";
import type { Medicine } from "../lib/medicine";
import { report } from "./report";
import { reservationDeadline } from "../lib/upkeep";

type Taker = { email?: string | null; displayName?: string | null };

/** The values the EmailJS template can use. The wording itself lives in the template. */
export const donorEmail = (m: Pick<Medicine, "name">, to: string, taker: Taker, site: string, now = new Date()) => ({
  to_email: to,
  medicine: m.name,
  taker_name: taker.displayName?.slice(0, 80) || "Someone",
  taker_email: taker.email ?? "",
  held_until: dateTime(reservationDeadline(now)),
  link: `${site}/dashboard`,
});

/** Tells the donor their medicine was reserved. Resolves to whether it was sent. */
export async function emailDonor(m: Medicine, to: string | undefined, taker: Taker): Promise<boolean> {
  const { serviceId, templateId, publicKey } = emailConfig;
  if (!serviceId || !templateId || !publicKey || !to) return false;
  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: donorEmail(m, to, taker, window.location.origin),
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`EmailJS refused the email (${res.status})`);
    return true;
  } catch (e) {
    report(e);
    return false;
  }
}
