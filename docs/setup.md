# Setup

How the project is set up. Everything here has a free plan.

## Firebase and Cloudinary (needed)

1. Create a project at https://console.firebase.google.com and add a web app
2. Switch on Authentication > Sign-in method > Email/Password
3. Create a Firestore database
4. In Cloudinary, add an *unsigned* upload preset under Settings > Upload
5. Copy `.env.example` to `.env` and fill in the first five values
6. Put your own project ID in `.firebaserc`, and your own user ID as the admin in
   both `firestore.rules` and `src/lib/config.ts`. You'll find your user ID in
   Authentication > Users after you sign up

Only put the values named in `.env.example` in `.env`. They are built into the
site and visible to visitors, so secret keys must never go there.

## Google sign-in

Authentication > Sign-in method > Add new provider > Google. Until then the
button says it isn't available.

## Put it online

1. `npx firebase-tools login`
2. `npm run deploy`

The second command builds the site, stops if the Firebase settings are missing,
and publishes the site and the database rules. Deploy again after changing
`.env` or `firestore.rules`.

## Donor privacy

Listings are public, so they never hold the donor's email or exact pickup point.
The email is saved at `medicines/{id}/private/donor`, which only the donor, the
person holding the reservation and the admin can read. Locations are rounded to
about 200 metres before they are saved, and photos are redrawn to remove hidden
details such as where they were taken.

Listings made before this change are fixed the first time their donor or the
admin opens the site while logged in, after `npm run deploy`.

## Map and address search

Works without an account. Maps and addresses come from OpenStreetMap, whose
[rules](https://operations.osmfoundation.org/policies/nominatim/) allow one
address search a second across the whole site and no search-as-you-type. That
suits a small site; a busy one needs a paid provider (`src/services/places.ts`).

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
(`src/services/sentry.ts`).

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
