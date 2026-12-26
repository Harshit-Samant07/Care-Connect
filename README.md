<img src="public/logo.svg" alt="" width="72">

# Care Connect

Find unused, sealed medicine donated by people nearby, or list your own.

**[Open the site](https://care-connect-2c4d6.web.app)** or **[try the demo](https://care-connect-2c4d6.web.app/?demo)**, which uses sample medicines and needs no login.

![Search results beside a map with a price on each pin](docs/desktop.jpg)

## What it does

- **Search nearby:** by medicine, use and distance, with results beside a map
- **Reserve:** a medicine is held for 24 hours, then goes back on the list if nobody collects it
- **Donate:** add a photo, expiry date and pickup point, with a preview as you type
- **Fair prices:** seekers pay the donor 30% of the printed price. Approved NGOs pay nothing
- **NGO approval:** an admin checks registration details before an NGO gets free medicine
- **Sign in** with Google or email

<img src="docs/phone.jpg" alt="The map on a phone, with the chosen medicine below it" width="280">

## Built with

| | |
| --- | --- |
| Site | React 19, TypeScript, Vite, Tailwind CSS |
| Accounts and data | Firebase Authentication, Cloud Firestore, Firebase Hosting |
| Photos | Cloudinary |
| Maps and address search | Leaflet, OpenStreetMap, Nominatim |
| Optional | EmailJS for email alerts, Sentry for error tracking |
| Tests | Vitest |

## Run it

You need Node.js 24 or newer.

```
git clone https://github.com/Harshit-Samant07/Care-Connect.git
cd Care-Connect
npm install
```

Copy `.env.example` to `.env` and fill in the first five values
([where to find them](docs/setup.md)). Then run `npm run dev` and open
http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the site on your computer |
| `npm test` | Unit tests |
| `npm run lint` | Lint |
| `npm run build` | Type-check and build to `dist` |
| `npm run deploy` | Publish the site and the database rules |

[docs/setup.md](docs/setup.md) also covers Google sign-in, hosting, email alerts,
error tracking and the hourly clean-up.

## Folders

| Folder | What's in it |
| --- | --- |
| `src/app` | Page layout, menus and routes |
| `src/pages` | One file per page |
| `src/components` | Parts shared between pages |
| `src/services` | Anything that talks to the outside: Firebase, Cloudinary, maps, email, error tracking |
| `src/lib` | Plain logic such as prices, expiry and search, with its tests |
| `src/state` | Who is logged in |
| `public` | Logo and icons |
| `scripts/cleanup` | The hourly clean-up job |
| `docs` | Setup guide and screenshots |

Who can read and change what is set in `firestore.rules`.

## Safety

Care Connect only introduces donors and seekers. Always check the seal and expiry
date, and ask a doctor or pharmacist before taking any medicine.

## License

© 2025-2026 Harshit Samant. All rights reserved. You're welcome to read the code,
but please don't reuse it without permission. See [LICENSE](LICENSE).

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
