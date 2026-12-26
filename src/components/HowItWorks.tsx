import { Link } from "react-router-dom";
import { rupees } from "../lib/format";
import { seekerPrice } from "../lib/price";
import { MedicinePhoto } from "./ui";

const EXAMPLE_MRP = 640;

const STEPS = [
  ["Reserve it", "The medicine is held for you for 24 hours. Nobody else can take it. After that it goes back on the list."],
  ["Email the donor", "You see their address as soon as you reserve. Agree on a time and a public place to meet."],
  ["Check it, then pay", "Look at the seal and the expiry date before you hand over any money."],
];

const QUESTIONS = [
  ["What can I donate?", "Sealed packs, unopened boxes and strips with every blister intact, all before their expiry date. Packs with more than 30 days left are the most useful."],
  ["Who sees my location?", "Your own location is only used to search, and isn't saved to your account. When you donate, we only save the pickup point to within about 200 metres. You can choose somewhere public instead of your home."],
  ["Who sees my email?", "When you donate, only the person who reserves your medicine can see it, so they can arrange pickup. When you reserve something, the donor can see yours."],
  ["What if nobody collects?", "The reservation ends after 24 hours and other people can reserve the medicine again."],
];

/** Explains the service. Shown under the home page search, and on its own page. */
export default function HowItWorks({ donations }: { donations?: number }) {
  return (
    <>
      <section className="shell grid gap-8 py-14 md:grid-cols-[0.8fr_1.2fr] md:gap-16 md:py-20" aria-labelledby="after">
        <h2 id="after" className="md:text-4xl">What happens after you find one</h2>
        <ol className="divide-y divide-line">
          {STEPS.map(([title, text]) => (
            <li key={title} className="py-5 first:pt-0 last:pb-0">
              <h3 className="text-lg">{title}</h3>
              <p className="mt-1 max-w-lg text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-brand text-white" aria-labelledby="price">
        <div className="shell grid items-center gap-10 py-14 md:grid-cols-2 md:gap-16 md:py-20">
          <div>
            <h2 id="price" className="md:text-4xl">You pay 30% of the printed price</h2>
            <p className="mt-4 max-w-md text-lg text-white/90">It goes straight to the donor at pickup. Care Connect doesn't take a share or handle the money.</p>
          </div>
          <dl className="divide-y divide-white/25 text-lg">
            <div className="flex items-baseline justify-between gap-4 py-4"><dt>A pack with a printed price of</dt><dd className="text-2xl font-semibold line-through decoration-2">₹{EXAMPLE_MRP}</dd></div>
            <div className="flex items-baseline justify-between gap-4 py-4"><dt className="font-semibold">You pay</dt><dd className="text-5xl font-bold tracking-tight">{rupees(seekerPrice(EXAMPLE_MRP))}</dd></div>
            <div className="flex items-baseline justify-between gap-4 py-4"><dt>An approved NGO pays</dt><dd className="text-2xl font-semibold">Nothing</dd></div>
          </dl>
        </div>
      </section>

      <section className="shell grid items-center gap-8 py-14 md:grid-cols-[1fr_1.2fr] md:gap-16 md:py-20" aria-labelledby="donate">
        <MedicinePhoto name="medicine" className="h-56 w-full rounded-3xl md:h-80" />
        <div>
          <h2 id="donate" className="md:text-4xl">Have medicine you won't use?</h2>
          <p className="mt-4 max-w-lg text-lg text-muted">Take a photo, add the expiry date and set a pickup point. You'll see who reserved it and can mark it as handed over.</p>
          <Link to="/add-medicine" className="btn btn-primary mt-6">Donate medicine</Link>
          {!!donations && <p className="mt-5 text-muted">{donations} {donations === 1 ? "medicine" : "medicines"} listed so far</p>}
        </div>
      </section>

      <section className="bg-coral-tint" aria-labelledby="ngo">
        <div className="shell flex flex-col gap-5 py-12 md:flex-row md:items-center md:justify-between md:gap-12 md:py-14">
          <div>
            <h2 id="ngo">Collecting for an NGO or student club?</h2>
            <p className="mt-2 max-w-2xl text-lg">Sign up with your registration details. Once an admin approves them, every medicine is free for you.</p>
          </div>
          <Link to="/login" state={{ join: true }} className="btn btn-outline shrink-0">Register your group</Link>
        </div>
      </section>

      <section className="shell grid gap-8 py-14 md:grid-cols-[0.8fr_1.2fr] md:gap-16 md:py-20" aria-labelledby="questions">
        <h2 id="questions" className="md:text-4xl">Good to know</h2>
        <div className="divide-y divide-line">
          {QUESTIONS.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {q}
                <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5 shrink-0 text-brand transition-transform group-open:rotate-45"><path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
              </summary>
              <p className="max-w-xl pb-5 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
