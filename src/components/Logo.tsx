/** Two C's closing into a capsule. The same drawing as public/logo.svg. */
export function LogoMark({ className = "h-9 w-9", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <svg viewBox="4 4 56 56" aria-hidden="true" className={className}>
      <g transform="rotate(-45 32 32)" fill="none" strokeWidth="10">
        <path d="M27 18H20a14 14 0 0 0 0 28h14" stroke={onDark ? "#fff" : "#1746d1"} />
        <path d="M37 46h7a14 14 0 0 0 0-28H30" stroke={onDark ? "#ff8a6e" : "#ff6b4a"} />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="text-xl font-bold tracking-tight">Care Connect</span>
    </span>
  );
}
