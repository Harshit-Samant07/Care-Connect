type Sender = (error: unknown) => void;
let send: Sender | undefined;
let waiting: unknown[] = [];

/** Record a fault. It always goes to the console, and to Sentry when that is set up. */
export function report(error: unknown) {
  console.error(error);
  if (send) send(error);
  else waiting = [...waiting, error].slice(-10); // Sentry may still be loading
}

export function sendReportsTo(sender: Sender) {
  send = sender;
  waiting.forEach(sender);
  waiting = [];
}
