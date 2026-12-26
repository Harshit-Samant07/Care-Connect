import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { conditionLabel, distance, rupees, timeLeft } from "../lib/format";
import type { Medicine } from "../lib/medicine";
import { MedicinePhoto } from "./ui";

type Props = {
  m: Pick<Medicine, "name" | "use" | "mrp" | "expiry" | "condition" | "quantity" | "photoUrl" | "distM">;
  price: number;
  /** Left out for a preview, which has no page yet. */
  to?: string;
  action?: ReactNode;
  selected?: boolean;
};

export default function MedicineCard({ m, price, to, action, selected }: Props) {
  const left = timeLeft(m.expiry);
  return (
    <article className={`grid grid-cols-[96px_minmax(0,1fr)] gap-4 rounded-2xl border bg-white p-3 transition-colors sm:grid-cols-[132px_minmax(0,1fr)] sm:p-4 ${selected ? "border-brand ring-2 ring-brand/25" : "border-line"}`}>
      <MedicinePhoto src={m.photoUrl} name={m.name} className="h-24 w-24 rounded-xl sm:h-[132px] sm:w-[132px]" />
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg leading-snug [overflow-wrap:anywhere]">{to ? <Link to={to} className="hover:underline">{m.name}</Link> : m.name}</h3>
          {m.distM !== undefined && <span className="shrink-0 pt-0.5 text-[15px] text-muted">{distance(m.distM)}</span>}
        </div>
        <p className="mt-0.5 line-clamp-2 text-[15px] text-muted [overflow-wrap:anywhere]">{m.use}</p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className={left.soon ? "rounded bg-amber-tint px-1.5 py-0.5 font-semibold text-amber" : "font-semibold text-ink"}>{left.label}</span>
          <span className="whitespace-nowrap">{conditionLabel(m.condition)}, qty {m.quantity}</span>
        </p>
        <div className="mt-auto hidden items-end justify-between gap-3 pt-3 sm:flex"><Price price={price} mrp={m.mrp} />{action}</div>
      </div>
      <div className="col-span-2 flex items-center justify-between gap-3 sm:hidden"><Price price={price} mrp={m.mrp} />{action}</div>
    </article>
  );
}

function Price({ price, mrp }: { price: number; mrp: number }) {
  return (
    <p>
      <span className="text-xl font-bold">{rupees(price)}</span>{" "}
      <span className="whitespace-nowrap text-sm text-muted">MRP ₹{mrp.toLocaleString("en-IN")}</span>
    </p>
  );
}
