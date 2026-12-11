# Nightreel (netflix-clone)

> A full-stack streaming-catalogue app: browse movies and shows, search, watch trailers, and keep a personal **My List**.
> Rebuilt in 2026 from a 2022 [Eduonix](https://www.eduonix.com/certificate/f8b441b205) capstone project.

[![CI](https://github.com/brandon-martins/nightreel/actions/workflows/ci.yml/badge.svg)](https://github.com/brandon-martins/nightreel/actions/workflows/ci.yml)

**Live demo:** [nightreel.brandonmartins.co.za](https://nightreel.brandonmartins.co.za/) · No sign-up needed: press **Continue as guest**.

|                                                 |                                                   |
| ----------------------------------------------- | ------------------------------------------------- |
| ![Home](docs/screenshots/home-desktop.webp)     | ![Details](docs/screenshots/details-desktop.webp) |
| ![Search](docs/screenshots/search-desktop.webp) | ![My List](docs/screenshots/my-list-desktop.webp) |

<p align="center">
  <img src="docs/screenshots/home-phone.webp" alt="Home on a phone" width="240" />
	<img src="docs/screenshots/details-phone.webp" alt="Details on a phone" width="240" />
</p>

_Screenshots are from the live site. Posters and artwork come from TMDB._

## What this demonstrates

- **Full-stack TypeScript** in an npm-workspaces monorepo: a React (Vite) client and an Express API.
- **A server-side proxy to the TMDB API**, so no API key ever reaches the browser, with responses cached (in MongoDB when deployed).
- **Secure accounts**: scrypt password hashing, signed `HttpOnly` cookie sessions, rate limiting, cross-site request protection, and identical responses for unknown emails and wrong passwords.
- **Per-visitor guest accounts** that expire after 7 days, so a recruiter can try everything without signing up.
- **Quality you can check**: unit, component and integration tests, an end-to-end browser test, axe accessibility checks on every screen, a colour-contrast test, and CI on every push.
- **Accessible, responsive UI** with Tailwind CSS: native modal dialog, keyboard navigation, skip link, reduced-motion support.

## Features

| Feature       | Details                                                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Hero banner   | A random featured title with **Play** and **My List** buttons                                                                          |
| Content rows  | Themed rows with snap scrolling, scroll arrows and arrow-key navigation                                                                |
| Title details | Native modal over the page, cast, genres, runtime and an embedded trailer that loads only on request. Every title has a shareable link |
| Search        | Debounced, URL-synced (`/search?q=…`), with empty, no-result and error states                                                          |
| Accounts      | Register, sign in, sign out                                                                                                            |
| Guest login   | One click, no sign-up, expires after 7 days                                                                                            |
| My List       | Add or remove with instant (optimistic) updates that roll back on failure                                                              |
| Everywhere    | Loading skeletons, empty states, error states with **Retry**                                                                           |

## Architecture

```mermaid
flowchart LR
  B["Browser<br/>React + Vite + Tailwind"] -- "/api/*" --> A["Express API<br/>(Vercel function)"]
  A -- "Bearer token" --> T[("TMDB API")]
  A --> M[("MongoDB Atlas<br/>users · My List · TMDB cache")]
```

### Key decisions

- **Vite instead of Create React App**, which is no longer maintained, and **TypeScript** on both sides.
- **A server-side proxy** keeps the TMDB token out of the browser and lets the server normalise and cache responses.
- **MongoDB for accounts, lists and the cache**, behind small interfaces, so tests and mock mode use in-memory versions.
- **One Vercel project** serves the client and the API on one address, so the session cookie stays same-site.
- **scrypt from Node itself** for passwords, with no native module to build.

Every decision, with its reasons, is in the [decisions log](./spec.md#18-decisions-log).

## Tech stack

| Layer   | Choices                                                                    |
| ------- | -------------------------------------------------------------------------- |
| Client  | React 19, Vite, Tailwind CSS 4, React Router, TanStack Query, Vitest + RTL |
| Server  | Node 26, Express 5, MongoDB (Mongoose), Zod, Helmet, rate limiting         |
| Tooling | TypeScript, ESLint, Prettier, GitHub Actions                               |
| Hosting | Vercel (client and API in one project), MongoDB Atlas                      |

## Getting started

Prerequisites: Node 26 (see `.nvmrc`) and npm. For live data you also need a free [TMDB](https://www.themoviedb.org/) API key and a MongoDB Atlas connection string.

```bash
npm install
cp server/.env.example server/.env   # ships with USE_MOCK_DATA=true
npm run dev                          # client on :5173, API on :4000
```

Open http://localhost:5173 and press **Continue as guest**.

### Mock data vs live data

With `USE_MOCK_DATA=true` (the default in `.env.example`) the API serves a built-in sample catalogue and keeps accounts and lists in memory, so no TMDB key or database is needed. Accounts reset whenever the server restarts.

For live data, set `USE_MOCK_DATA=false` and provide:

| Variable                 | What it is                                                   |
| ------------------------ | ------------------------------------------------------------ |
| `TMDB_READ_ACCESS_TOKEN` | TMDB "API Read Access Token" (sent as a Bearer header)       |
| `MONGODB_URI`            | MongoDB Atlas connection string, including the database name |
| `JWT_SECRET`             | Long random string, 16+ characters                           |
| `CLIENT_ORIGIN`          | The site's address, for example `http://localhost:5173`      |

Try the API:

```bash
curl localhost:4000/api/health
curl localhost:4000/api/titles/featured
curl localhost:4000/api/titles/rows/trending
curl "localhost:4000/api/titles/search?q=harbor"
```

Accounts and My List (cookie-based, so keep the cookie jar between calls; 1110 is a title in the sample catalogue):

```bash
curl -c jar.txt -X POST localhost:4000/api/auth/guest
curl -b jar.txt localhost:4000/api/auth/me
curl -b jar.txt -X POST -H "Content-Type: application/json" -d '{"tmdbId":1110,"mediaType":"movie"}' localhost:4000/api/my-list
curl -b jar.txt localhost:4000/api/my-list
```

PowerShell has its own `curl` alias, so use `curl.exe` there.

## Scripts

| Command               | What it does                          |
| --------------------- | ------------------------------------- |
| `npm run dev`         | Run client and server together        |
| `npm run build`       | Build server then client              |
| `npm run lint`        | ESLint across the repo                |
| `npm run typecheck`   | TypeScript checks for both workspaces |
| `npm test`            | Unit and component tests              |
| `npm run format`      | Prettier                              |
| `npm run test:e2e`    | Playwright smoke test (see below)     |
| `npm run screenshots` | Regenerate `docs/screenshots`         |

The end-to-end test builds the client and starts the API in mock-data mode, so it needs no keys or database. The first time, install the browser with `npx playwright install chromium`. It starts its own servers on ports 4000 and 4173 and does not reuse running ones, so stop `npm run dev` first if a port is busy.

## Quality

- **Tests:** 94 server and 89 client tests, plus an end-to-end test that signs in as a guest, saves a title from the dialog, checks Escape returns focus, and finds it on My List.
- **Regression tests for the original project's bugs:** the banner can never pick index `-1`, and every TMDB URL is checked for being well-formed.
- **Accessibility:** automated axe checks on every screen and the dialog, and a test that reads the colour tokens and enforces WCAG AA contrast. A manual screen-reader pass has not been done yet.
- **Security headers:** a Content-Security-Policy and related headers are set in [`vercel.json`](./vercel.json). On the live site, posters and trailers load and the browser console shows no policy violations.
- **Lighthouse** (11 December 2026, [live site](https://nightreel.brandonmartins.co.za/), three runs each in a private window, keeping the result that repeated):

  | Device  | Performance | Accessibility | Best practices | SEO |
  | ------- | ----------: | ------------: | -------------: | --: |
  | Desktop |          74 |           100 |            100 | 100 |
  | Mobile  |          61 |           100 |            100 | 100 |

  Performance was measured on a slow laptop, so treat it as a lower bound: blocking time (350 ms desktop, 1.76 s mobile) is mostly CPU. The page is a single-page app, so the first poster is only requested after the script has run and the API has answered; that is the main cost on the largest-paint metric.

- **Verified live:** guest sign-in, saving to My List (documents appear in MongoDB Atlas), live TMDB data and trailer playback.
- **Not yet verified:** guest accounts expiring after 7 days on a real database, other browsers than Chrome, and a manual screen-reader pass.

## Deployment

One Vercel project (client as static files, API as a serverless function) plus a free MongoDB Atlas cluster. Step by step in [`docs/deployment.md`](./docs/deployment.md).

## Screenshots

The published images are WebP, to keep the repository small (about 30 to 100 KB each). `npm run screenshots` writes PNGs to `docs/screenshots`, from the local app with sample data, or from the live site with real artwork:

```bash
npm run screenshots
npx cross-env BASE_URL=https://nightreel.brandonmartins.co.za npm run screenshots
```

Convert the result to WebP (for example with [Squoosh](https://squoosh.app), quality about 80) and delete the PNGs before committing.

## Project structure

```
client/   React + Vite + Tailwind app
server/   Express API (routes, services, repositories, models)
api/      Vercel serverless entry point
e2e/      Playwright tests and the screenshot script
docs/     Features, deployment guide, screenshots
spec.md   Full project specification
```

## Documentation

- [`spec.md`](./spec.md): full specification and decisions log
- [`docs/features.md`](./docs/features.md): product features
- [`docs/deployment.md`](./docs/deployment.md): deploying to Vercel and MongoDB Atlas
- [`CONTRIBUTING.md`](./CONTRIBUTING.md): workflow, checks and code style

## Origin

This began as a 2022 [Eduonix](https://www.eduonix.com/certificate/f8b441b205) capstone: a Create React App that rendered TMDB rows, with several bugs that stopped it working and an API key committed to the code. This version is a full rebuild with a backend, accounts, tests and deployment. The audit of the original is in [`spec.md`](./spec.md).

## Notes

- TypeScript is pinned to 6.0.x because `typescript-eslint` does not yet support TypeScript 7. Revisit when it does.
- Educational portfolio project. Not affiliated with or endorsed by Netflix.
- <a href="https://www.themoviedb.org/"><img src="client/public/tmdb-logo.svg" alt="TMDB" width="120"></a><br>This product uses the TMDB API but is not endorsed or certified by TMDB.

## License

MIT
