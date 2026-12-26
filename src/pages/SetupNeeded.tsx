import { LogoMark } from "../components/Logo";

export default function SetupNeeded({ missing }: { missing: string[] }) {
  return (
    <main className="shell max-w-2xl py-16">
      <LogoMark className="mb-6 h-14 w-14" />
      <h1>Care Connect needs its Firebase settings</h1>
      <p className="mt-4 text-muted">
        Copy <code>.env.example</code> to <code>.env</code>, fill in the values below, then restart the dev server.
      </p>
      <ul className="panel mt-8 space-y-2">
        {missing.map((key) => <li key={key}><code>{key}</code></li>)}
      </ul>
      <p className="mt-6 text-muted">You'll find them in the Firebase console under Project settings, Your apps.</p>
    </main>
  );
}
