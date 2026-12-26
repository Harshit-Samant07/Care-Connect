import { useEffect } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from "react-router-dom";
import { useAuth } from "./state/auth";
import { runMaintenance } from "./lib/maintenance";
import { ADMIN_UID } from "./lib/config";
import { report } from "./lib/report";

const HOUR = 60 * 60 * 1000;

export default function App() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    const tidy = () => runMaintenance(uid).catch(report);
    tidy();
    const timer = window.setInterval(tidy, HOUR);
    return () => window.clearInterval(timer);
  }, [uid]);

  const links = [
    ["/", "Find medicine"],
    ["/add-medicine", "Donate"],
    ...(user ? [["/dashboard", "My medicines"], ["/profile", "Profile"]] : []),
    ...(uid === ADMIN_UID ? [["/admin", "Admin"]] : []),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-white focus:p-3">Skip to content</a>
      <header className="bg-white">
        <div className="shell flex flex-wrap items-center gap-x-6 pt-2 md:py-2">
          <Link to="/" className="py-2 text-xl font-bold text-green">Care Connect</Link>
          <div className="ml-auto md:order-last md:ml-0">
            {user === null && <Link to="/login" className="btn btn-primary">Log in</Link>}
            {user && (
              <button className="btn btn-quiet" onClick={async () => { await logout(); nav("/"); }}>Log out</button>
            )}
          </div>
          <nav aria-label="Main" className="-mx-2 flex w-[calc(100%+1rem)] flex-wrap md:mx-0 md:ml-auto md:w-auto">
            {links.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center rounded-lg px-2 text-[15px] font-medium md:px-3 hover:bg-mint ${
                    isActive ? "text-green underline decoration-2 underline-offset-8" : ""
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1"><Outlet /></main>

      <footer className="bg-green-dark text-white">
        <div className="shell flex flex-col gap-2 py-8 text-[15px] sm:flex-row sm:justify-between">
          <p className="max-w-lg">Care Connect introduces donors and seekers. Always check the seal and expiry date, and ask a doctor or pharmacist before taking any medicine.</p>
          <p>© {new Date().getFullYear()} Care Connect</p>
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
