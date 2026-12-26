import { cloneElement, useId, useState, type ReactElement, type ReactNode } from "react";
import { timeLeft, shortDate } from "../lib/format";
import type { MedicineStatus } from "../lib/medicine";

/** The pack photo, or a drawn blister strip when there isn't one. */
export function MedicinePhoto({ src, name, className = "" }: { src?: string; name: string; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (src && src !== failedSrc) {
    return <img src={src} alt={`Pack of ${name}`} className={`object-cover ${className}`} onError={() => setFailedSrc(src)} />;
  }
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label="No photo" preserveAspectRatio="xMidYMid meet" className={`bg-mint ${className}`}>
      <g transform="rotate(-14 60 60)">
        <rect x="30" y="14" width="60" height="92" rx="7" fill="#c3d6cd" />
        {[28, 50, 72, 94].map((y) => [47, 73].map((x) => <circle key={`${x}${y}`} cx={x} cy={y - 1} r="8" fill="#fff" />))}
      </g>
    </svg>
  );
}

export function Notice({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const look = { error: "bg-red-tint text-red", success: "bg-mint text-green", info: "bg-amber-tint text-amber" }[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg px-4 py-3 text-[15px] ${look}`}>{children}</div>;
}

type ControlProps = { id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string };

/** A labelled control with its hint and error tied to it for screen readers. */
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactElement<ControlProps> }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {cloneElement(children, { id, "aria-invalid": !!error, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? "text-red" : "text-muted"}`}>{note}</p>}
    </div>
  );
}

export function Expiry({ date }: { date: Date }) {
  const { label, soon } = timeLeft(date);
  return (
    <span>
      <span className={`font-semibold ${soon ? "rounded bg-amber-tint px-1.5 py-0.5 text-amber" : ""}`}>{label}</span>
      <span className="block text-sm text-muted">{shortDate(date)}</span>
    </span>
  );
}

const STATUS: Record<MedicineStatus, [string, string]> = {
  available: ["Available", "bg-mint text-green"],
  reserved: ["Reserved", "bg-amber-tint text-amber"],
  handed_over: ["Handed over", "bg-paper text-muted"],
  expired: ["Expired", "bg-red-tint text-red"],
};
export function Status({ value }: { value: MedicineStatus }) {
  const [label, look] = STATUS[value] ?? [value, "bg-paper text-muted"];
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-1 text-sm font-semibold ${look}`}>{label}</span>;
}
