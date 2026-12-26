import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import { missingFirebaseKeys, sentryDsn } from "./lib/config";
import { report } from "./services/report";
import SetupNeeded from "./pages/SetupNeeded";

if (sentryDsn) import("./services/sentry").then((s) => s.start(sentryDsn!)).catch(report);

const root = ReactDOM.createRoot(document.getElementById("root")!);

// Firebase throws while loading if its keys are missing, which used to leave a
// blank page. Only load the app once we know they are there.
if (missingFirebaseKeys.length > 0) {
  root.render(<SetupNeeded missing={missingFirebaseKeys} />);
} else {
  import("./app/Root").then(({ default: Root }) =>
    root.render(
      <React.StrictMode>
        <Root />
      </React.StrictMode>
    )
  );
}
