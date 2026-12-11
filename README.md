# Nightreel (netflix-clone)

> A full-stack streaming-catalogue app: browse movies and shows, search, watch trailers, and keep a personal **My List**.
> Rebuilt in 2026 from a 2022 [Eduonix](https://www.eduonix.com/certificate/f8b441b205) capstone project.

**Live demo:** _coming soon_ · **Status:** server foundation and home page complete (M0 to M2), accounts and details in progress

![Status](https://img.shields.io/badge/status-in%20development-orange)

## What this demonstrates

- Full-stack TypeScript: React (Vite) client and Express API in an npm-workspaces monorepo
- A server-side proxy to the TMDB API so no API key ever reaches the browser
- Secure authentication (scrypt, signed cookie sessions), per-visitor auto-expiring guest accounts, and a personal My List
- Tests, linting, type checking and CI on every push
- Responsive, accessible UI built with Tailwind CSS

## Tech stack

| Layer   | Choices                                                                    |
| ------- | -------------------------------------------------------------------------- |
| Client  | React 19, Vite, Tailwind CSS 4, React Router, TanStack Query, Vitest + RTL |
| Server  | Node 26, Express 5, MongoDB (Mongoose), Zod, Helmet, rate limiting         |
| Tooling | TypeScript, ESLint, Prettier, GitHub Actions                               |
| Hosting | Vercel (client and server), MongoDB Atlas                                  |

## Getting started

Prerequisites: Node 26 (see `.nvmrc`) and npm. For live data you also need a free [TMDB](https://www.themoviedb.org/) API key and a MongoDB Atlas connection string.

```bash
npm install
cp server/.env.example server/.env   # ships with USE_MOCK_DATA=true
npm run dev                          # client on :5173, API on :4000
```

### Mock data vs live data

With `USE_MOCK_DATA=true` (the default in `.env.example`) the API serves a built-in sample catalogue, so no TMDB key or database is needed. For live data, set `USE_MOCK_DATA=false` and provide `TMDB_READ_ACCESS_TOKEN`, `MONGODB_URI` and `JWT_SECRET`.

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

## Project structure

```
client/   React + Vite + Tailwind app
server/   Express API
docs/     Product features and (later) screenshots
spec.md   Full project specification
```

## Documentation

- [`spec.md`](./spec.md): full specification and decisions log
- [`docs/features.md`](./docs/features.md): product features

## Notes

- TypeScript is pinned to 6.0.x because `typescript-eslint` does not yet support TypeScript 7. Revisit when it does.
- Educational portfolio project. Not affiliated with or endorsed by Netflix.
- <a href="https://www.themoviedb.org/"><img src="client/public/tmdb-logo.svg" alt="TMDB" width="120"></a><br>This product uses the TMDB API but is not endorsed or certified by TMDB.

## License

MIT
