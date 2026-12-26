import { breadcrumbsIntegration, captureException, init } from "@sentry/react";
import { sendReportsTo } from "./report";

const withoutQuery = (url: unknown) => (typeof url === "string" ? url.split(/[?#]/)[0] : url);

/**
 * Crashes only: no tracing or session replay. What people search for, where they
 * are and who they are is private here, so everything Sentry would otherwise
 * collect about that is turned off.
 */
export function start(dsn: string) {
  init({
    dsn,
    environment: import.meta.env.MODE,
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    integrations: (defaults) => [
      ...defaults.filter((i) => i.name !== "Console" && i.name !== "Breadcrumbs"),
      breadcrumbsIntegration({ dom: false }),
    ],
    beforeBreadcrumb(crumb) {
      if (crumb.data) {
        for (const key of ["url", "from", "to"]) if (key in crumb.data) crumb.data[key] = withoutQuery(crumb.data[key]);
      }
      return crumb;
    },
  });
  sendReportsTo(captureException);
}
