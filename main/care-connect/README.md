# Care Connect

Find unused, sealed medicine donated by people nearby, or list your own.
React, TypeScript, Vite, Tailwind and Firebase.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in (Firebase and Cloudinary)
3. `npm run dev`, then open http://localhost:3000

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run lint` | Lint |
| `npm run build` | Type-check and build to `dist` |

## Demo

Open `/?demo` to show the site with sample medicines around Connaught Place, New
Delhi. They are built into the site (`src/lib/demo.ts`), so they never expire,
need no login and never touch the database.

## Put it online

Uses Firebase Hosting on the free plan. Run these from the top folder of the
repository, with `.env` filled in:

1. `npx firebase-tools login`
2. `npx firebase-tools deploy --only hosting,firestore:rules`

The second command builds the site first, and stops if the Firebase settings are
missing. Always keep the `--only` part: the repository also has a Data Connect
folder the site doesn't use, and a plain `deploy` would try to publish it.

Your settings are built into the site, so deploy again after changing `.env`.

## Security rules

They live in `firestore.rules` at the top of the repository. Changes only take
effect once deployed: `firebase deploy --only firestore:rules`.

The admin's user ID is set in both `firestore.rules` and `src/lib/config.ts`.

## Map and address search

Works without an account. Maps and addresses come from OpenStreetMap, whose
[rules](https://operations.osmfoundation.org/policies/nominatim/) allow one
address search a second across the whole site and no search-as-you-type. That
suits a small site; a busy one needs a paid provider (`src/lib/places.ts`).

## Email alerts (optional)

Emails the donor when someone reserves their medicine. Free for 200 emails a month.

1. Create an account at https://www.emailjs.com and add an email service
2. Create a template. Set **To Email** to `{{to_email}}` and **Reply To** to
   `{{taker_email}}`, with this text:

   > Subject: {{medicine}} has been reserved
   >
   > {{taker_name}} reserved {{medicine}} until {{held_until}}.
   > Reply to this email to agree a time and place to meet.
   > See your medicines: {{link}}

3. Put the service ID, template ID and public key in `.env`

The public key is visible in the browser, so someone could use it to send this
template and use up the monthly limit. Restricting it to your own domain needs a
paid EmailJS plan. Never put the EmailJS *private* key in `.env`.

## Error tracking (optional)

Create a React project at https://sentry.io and put its DSN in `.env` as
`VITE_SENTRY_DSN`. Names, emails, searches and locations are not sent
(`src/lib/sentry.ts`).

## Hourly clean-up

A reservation lasts 24 hours. `.github/workflows/cleanup.yml` releases old ones
and marks expired medicine every hour.

1. Firebase console > Project settings > Service accounts > Generate new private key
2. GitHub repository > Settings > Secrets and variables > Actions > New
   repository secret, named `FIREBASE_SERVICE_ACCOUNT`. Paste the whole file
3. Delete the downloaded file. It gives full access to your database, so never
   commit it or put it in `.env`
4. Actions tab > Tidy listings > Run workflow. The first box makes it a dry run
   that changes nothing

GitHub only runs schedules from the default branch, can start them late, and
stops them after 60 days without repository activity. As a backup, the site also
tidies up when the donor, the person who reserved, or the admin opens it.
