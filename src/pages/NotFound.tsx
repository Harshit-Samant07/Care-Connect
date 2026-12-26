import { useEffect } from "react";
import { Link, useRouteError } from "react-router-dom";
import { report } from "../services/report";

export function NotFound() {
  return (
    <div className="page-note">
      <h1 className="text-ink">Page not found</h1>
      <p className="mt-3">The link may be old or mistyped.</p>
      <Link to="/" className="btn btn-primary mt-6">Find medicine</Link>
    </div>
  );
}

export function AppError() {
  // The router catches page crashes itself, so they have to be reported from here.
  const error = useRouteError();
  useEffect(() => report(error), [error]);

  return (
    <div className="page-note">
      <h1 className="text-ink">Something went wrong</h1>
      <p className="mt-3">Reload the page to try again.</p>
      <button onClick={() => window.location.reload()} className="btn btn-primary mt-6">Reload</button>
    </div>
  );
}
