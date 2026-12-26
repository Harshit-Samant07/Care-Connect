import { useEffect } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from "react-router-dom";
import { HeartHandshake, LogIn, Pill, Search, UserRound } from "lucide-react";
import { Logo } from "../components/Logo";
import { ADMIN_UID } from "../lib/config";
import { runMaintenance } from "../services/maintenance";
import { report } from "../services/report";
import { useAuth } from "../state/auth";

const HOUR = 60 * 60 * 1000;

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const uid = user?.uid;
  const email = user?.email;

  useEffect(() => {
    if (!uid) return;
    const tidy = () => runMaintenance(uid, email).catch(report);
    tidy();
    const timer = window.setInterval(tidy, HOUR);
    return () => window.clearInterval(timer);
  }, [uid, email]);

  const main = [
    { to: "/", label: "Find", long: "Find medicine", Icon: Search },
    { to: "/add-medicine", label: "Donate", long: "Donate", Icon: HeartHandshake },
    ...(user
      ? [
          { to: "/dashboard", label: "My medicines", long: "My medicines", Icon: Pill },
          { to: "/profile", label: "Profile", long: "Profile", Icon: UserRound },
        ]
      : []),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-header w-full max-w-[1440px] items-center gap-6 px-4 sm:px-6">
          <Link to="/" className="flex rounded-lg"><Logo /></Link>
          <nav aria-label="Main" className="ml-auto hidden items-center gap-1 md:flex">
            {main.map(({ to, long }) => <TopLink key={to} to={to}>{long}</TopLink>)}
            {uid === ADMIN_UID && <TopLink to="/admin">Admin</TopLink>}
          </nav>
          {user === null && <Link to="/login" className="btn btn-primary ml-auto min-h-[44px] md:ml-0">Log in</Link>}
          {user && (
            <button className="btn btn-quiet hidden min-h-[44px] md:inline-flex" onClick={async () => { await logout(); nav("/"); }}>Log out</button>
          )}
        </div>
      </header>

      <main id="main" className="flex-1"><Outlet /></main>

      <footer className="border-t border-line bg-mist pb-tabbar md:pb-0">
        <div className="shell flex flex-col gap-4 py-8 text-[15px] text-muted md:flex-row md:justify-between">
          <p className="max-w-xl">Care Connect introduces donors and seekers. Always check the seal and expiry date, and ask a doctor or pharmacist before taking any medicine.</p>
          <p className="flex shrink-0 gap-6"><Link to="/how-it-works" className="link">How it works</Link><span>© {new Date().getFullYear()} Care Connect</span></p>
        </div>
      </footer>

      <nav aria-label="Menu" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="flex">
          {[...main, ...(user === null ? [{ to: "/login", label: "Log in", Icon: LogIn }] : [])].map(({ to, label, Icon }) => (
            <li key={to} className="flex-1">
              <NavLink to={to} end className={({ isActive }) => `flex h-tabbar flex-col items-center justify-center gap-1 text-[13px] font-medium ${isActive ? "text-brand" : "text-muted"}`}>
                <Icon aria-hidden="true" className="h-[22px] w-[22px]" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {/* Every freshly opened page has the key "default", which would share one scroll position. */}
      <ScrollRestoration getKey={(l) => (l.key === "default" ? l.pathname + l.search : l.key)} />
    </div>
  );
}

function TopLink({ to, children }: { to: string; children: string }) {
  return (
    <NavLink to={to} end className={({ isActive }) => `flex min-h-[44px] items-center rounded-xl px-3.5 text-[15px] font-medium hover:bg-mist ${isActive ? "text-brand" : ""}`}>
      {children}
    </NavLink>
  );
}
