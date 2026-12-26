import { cloneElement, useId, useState, type ReactElement, type ReactNode } from "react";
import { timeLeft, shortDate } from "../lib/format";
import type { MedicineStatus } from "../lib/medicine";

/** Drawings for medicines without a photo, chosen by words in the name. */
const DRAWINGS: [RegExp, string, ReactElement][] = [
  [/syrup|bottle|suspension|drops/i, "bg-coral-tint", (
    <>
      <path d="M48 34h24v8c0 4 12 8 12 18v42a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6V60c0-10 12-14 12-18z" fill="#ffb3a1" />
      <rect x="45" y="16" width="30" height="19" rx="4" fill="#ff6b4a" />
      <rect x="36" y="66" width="48" height="26" fill="#fff" />
    </>
  )],
  [/insulin|injection|vial|vaccine/i, "bg-tint", (
    <>
      <rect x="40" y="18" width="40" height="17" rx="4" fill="#1746d1" />
      <path d="M46 35h28v6c0 5 8 6 8 14v45a7 7 0 0 1-7 7H45a7 7 0 0 1-7-7V55c0-8 8-9 8-14z" fill="#c2d0fb" />
      <rect x="38" y="62" width="44" height="24" fill="#fff" />
    </>
  )],
  [/bandage|gauze|dressing|cotton/i, "bg-amber-tint", (
    <>
      <path d="M58 88h46v14H58z" fill="#f6cf8a" />
      <circle cx="56" cy="62" r="40" fill="#f6cf8a" />
      <circle cx="56" cy="62" r="27" fill="none" stroke="#fff" strokeWidth="4" />
      <circle cx="56" cy="62" r="13" fill="#fff" />
    </>
  )],
];
const STRIP = (
  <g transform="rotate(-14 60 60)">
    <rect x="30" y="14" width="60" height="92" rx="7" fill="#c2d0fb" />
    {[28, 50, 72, 94].map((y) => [47, 73].map((x) => <circle key={`${x}${y}`} cx={x} cy={y - 1} r="8" fill="#fff" />))}
  </g>
);

/** The pack photo, or a drawing when there isn't one. */
export function MedicinePhoto({ src, name, className = "" }: { src?: string; name: string; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (src && src !== failedSrc) {
    return <img src={src} alt={`Pack of ${name}`} className={`object-cover ${className}`} onError={() => setFailedSrc(src)} />;
  }
  const [, background, drawing] = DRAWINGS.find(([words]) => words.test(name)) ?? [null, "bg-tint", STRIP];
  return (
    <svg viewBox="-8 -8 136 136" role="img" aria-label="No photo" preserveAspectRatio="xMidYMid meet" className={`${background} ${className}`}>{drawing}</svg>
  );
}

export function Notice({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const look = { error: "bg-red-tint text-red", success: "bg-leaf-tint text-leaf", info: "bg-amber-tint text-amber" }[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-[15px] ${look}`}>{children}</div>;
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
  available: ["Available", "bg-leaf-tint text-leaf"],
  reserved: ["Reserved", "bg-amber-tint text-amber"],
  handed_over: ["Handed over", "bg-mist text-muted"],
  expired: ["Expired", "bg-red-tint text-red"],
};
export function Status({ value }: { value: MedicineStatus }) {
  const [label, look] = STATUS[value] ?? [value, "bg-mist text-muted"];
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-1 text-sm font-semibold ${look}`}>{label}</span>;
}
