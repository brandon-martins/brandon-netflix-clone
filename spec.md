# Netflix Clone — Rebuild Specification

> Rebuild of a 2022 Eduonix capstone project into a modern, full-stack, portfolio-grade application.

|                      |                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| **Status**           | Draft v1.1: open questions resolved (see §18)                                                      |
| **Owner**            | Brandon (Webify Web Solutions)                                                                     |
| **Original project** | Eduonix Institution capstone, 2022 — [certificate](https://www.eduonix.com/certificate/f8b441b205) |
| **Primary audience** | Recruiters and hiring engineers reviewing the GitHub repo and the live site                        |
| **Stack**            | React (Vite) · Express · MongoDB · Tailwind CSS · npm-workspaces monorepo                          |

---

## 1. Purpose and Goals

The 2022 capstone was a front-end-only Create React App that rendered movie rows from TMDB. This rebuild turns it into a **functional, secure, modern full-stack app** that demonstrates production habits, not just tutorial completion.

### Goals

1. **Functional** – real features (auth, My List, search, details + trailer), not static rows.
2. **Modern** – current React/Vite/Tailwind/Express, all dependencies on latest stable versions.
3. **Recruiter-ready** – a repo that makes a strong impression in 2 minutes: clear README, screenshots, live demo, architecture, tests, CI.
4. **Honest** – credit the original capstone, show what was rebuilt, disclose TMDB and non-affiliation with Netflix.

### Non-goals

- No video streaming or DRM. "Play" opens a trailer (YouTube embed via TMDB data).
- No payments or subscriptions.
- No use of Netflix trademarks or logos (see §12).

---

## 2. Audit of the Existing Project

Findings from the uploaded `netflix-clone.zip`. These drive the rebuild scope.

### 2.1 What exists

- CRA app (`react-scripts 5.0.1`, React 18, axios 0.27, `ReactDOM.render`).
- Components: `App`, `Banner`, `Row`; helpers `axios.js` (TMDB base URL) and `requests.js` (endpoint paths).
- 8 rows: Netflix Originals, Trending, Top Rated, Action, Comedy, Horror, Romance, Documentaries.
- Plain CSS files per component; leftover CRA boilerplate (`App.css` logo styles, default manifest, default meta description).

### 2.2 Defects (why it is "not functional")

| #   | Location                             | Problem                                                                           | Effect                                                     |
| --- | ------------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 1   | `Banner.js`                          | `Math.randam()` typo                                                              | Throws at runtime, banner never loads                      |
| 2   | `Banner.js`                          | `Math.floor(random * length - 1)`                                                 | Can produce index `-1` (undefined movie)                   |
| 3   | `Banner.js`                          | `movie.orginal_name` typo                                                         | Fallback title never works                                 |
| 4   | `Banner.js`, `Row.js`, `requests.js` | Template strings written with **single quotes** (`'${...}'`) instead of backticks | Image URLs and API URLs are literal text, so nothing loads |
| 5   | `requests.js`                        | `${API_KEY]` (wrong bracket) on five endpoints                                    | Broken URLs even with backticks                            |
| 6   | `Row.js`                             | `alt={movie.name}`                                                                | Movies use `title`, so alt text is empty for most items    |
| 7   | `Row.js` / `Banner.js`               | No loading, empty, or error states; no `console.log` cleanup                      | Poor UX, noisy console                                     |
| 8   | `index.js`                           | `ReactDOM.render`                                                                 | Deprecated, removed in React 19                            |
| 9   | `row.css`                            | Global `*` reset inside a component stylesheet                                    | Leaks globally                                             |
| 10  | Layout                               | No navbar, no responsive handling, fixed 448px banner                             | Not recruiter-presentable                                  |

### 2.3 Security issue (must fix before anything is published)

- A **TMDB API key is hard-coded** in `src/requests.js` and repeated in `MDB API.txt`, which also contains what looks like a credential.
- In a client-side app any key ships to every browser, and committing it to a public repo exposes it permanently in git history.

**Required actions:**

1. Revoke/regenerate the TMDB key and change any password that appears in `MDB API.txt`.
2. Never commit the old files. Start the new repo from a clean history (do not push the old `.git` history if one exists).
3. Keep the new key only in `server/.env` (git-ignored). The Express server becomes a **TMDB proxy**, so the key never reaches the browser. This is also the strongest justification for having a backend at all.

---

## 3. Decision: Create React App vs Vite

**Decision: use Vite. Do not keep Create React App.**

| Factor                    | Create React App                                                                         | Vite (chosen)                            |
| ------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------- |
| Maintenance               | Deprecated by the React team; no longer recommended for new projects                     | Actively maintained, de facto standard   |
| React 19 / modern tooling | Pinned to an old webpack 5 / Babel / Jest toolchain; dependency warnings and audit noise | Works out of the box                     |
| Dev speed                 | Slow cold start and HMR                                                                  | Near-instant start and HMR               |
| Tailwind integration      | Awkward (PostCSS config, old versions)                                                   | First-party Vite plugin for Tailwind v4  |
| Recruiter signal          | Reads as "tutorial from 2022"                                                            | Reads as current practice                |
| Match with your stack     | No                                                                                       | Yes (React + Vite is already your stack) |

Migration is cheap here: the project is ~9 source files, so this is effectively a rewrite of the structure, not a painful port. Components `Banner` and `Row` carry over conceptually.

---

## 4. Technical Stack

> Install the **latest stable** of each at project start, then pin via the lockfile. Verify versions at install time rather than trusting this document.

### 4.1 Client (`/client`)

| Concern      | Choice                            | Notes                                                                        |
| ------------ | --------------------------------- | ---------------------------------------------------------------------------- |
| Framework    | React (latest, 19.x)              | `createRoot`, function components, hooks                                     |
| Build tool   | Vite                              | `@vitejs/plugin-react`                                                       |
| Styling      | Tailwind CSS (v4)                 | `@tailwindcss/vite` plugin, design tokens in `@theme`                        |
| Routing      | React Router                      | `/`, `/login`, `/register`, `/search`, `/my-list`, `/title/:type/:id`        |
| Server state | TanStack Query                    | Caching, loading/error states, retries; replaces manual `useEffect` fetching |
| HTTP         | Native `fetch` via a thin wrapper | Drops the axios dependency (0.27 is outdated)                                |
| Icons        | `lucide-react`                    |                                                                              |
| Language     | **TypeScript**                    | Decided (see §18)                                                            |
| Testing      | Vitest + React Testing Library    | Replaces CRA's Jest setup                                                    |

### 4.2 Server (`/server`)

| Concern    | Choice                                                 | Notes                                        |
| ---------- | ------------------------------------------------------ | -------------------------------------------- |
| Runtime    | Node.js (current LTS)                                  | Set in `engines` and `.nvmrc`                |
| Framework  | Express (latest, 5.x)                                  | Async error handling built in                |
| Database   | MongoDB (Atlas)                                        |                                              |
| ODM        | Mongoose                                               | Schemas and validation                       |
| Auth       | Signed JWT (`jose`) in an httpOnly cookie              | Node's built-in `scrypt` for password hashes |
| Validation | Zod                                                    | Request body/query validation                |
| Security   | `helmet`, `cors` (allow-list), `express-rate-limit`    |                                              |
| Logging    | `pino` / `pino-http`                                   |                                              |
| Testing    | Vitest (or Jest) + Supertest + `mongodb-memory-server` |                                              |
| Language   | TypeScript                                             | Run in dev with `tsx`; build with `tsc`      |

### 4.3 Tooling (root)

- **npm workspaces** for the monorepo (no extra tool needed).
- `concurrently` to run client and server together (`npm run dev`).
- ESLint (flat config) + Prettier, shared at root.
- Husky + lint-staged (optional but a good recruiter signal).
- GitHub Actions CI: install, lint, typecheck, test, build.

---

## 5. Repository Structure

```
netflix-clone/
├── client/                     # React + Vite + Tailwind
│   ├── public/
│   ├── src/
│   │   ├── api/                # fetch wrapper + typed endpoint functions
│   │   ├── components/         # Navbar, Banner, Row, TitleCard, TitleModal, ...
│   │   ├── features/           # auth/, my-list/, search/
│   │   ├── hooks/
│   │   ├── pages/              # Home, Login, Register, Search, MyList, Title
│   │   ├── lib/
│   │   ├── styles/             # index.css (Tailwind + @theme tokens)
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
├── server/                     # Express + MongoDB
│   ├── src/
│   │   ├── config/             # env parsing (zod), db connection
│   │   ├── models/             # User, MyListItem, TmdbCache
│   │   ├── routes/             # auth, titles, my-list, health
│   │   ├── controllers/
│   │   ├── services/           # tmdb.service (proxy + cache)
│   │   ├── middleware/         # auth, error handler, rate limit, validate
│   │   ├── app.ts              # express app (exported for tests)
│   │   └── server.ts           # listen()
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── docs/                       # screenshots, architecture diagram
├── .github/workflows/ci.yml
├── .gitignore
├── .nvmrc
├── LICENSE
├── package.json                # workspaces: ["client", "server"]
├── README.md
└── spec.md
```

---

## 6. Architecture

```
Browser (React/Vite)
   │  fetch /api/*  (same-origin in prod via rewrite, Vite proxy in dev)
   ▼
Express API ──► MongoDB Atlas (users, my list, TMDB response cache)
   │
   ▼
TMDB API  (API key lives only here, in server env)
```

Key design points:

- **TMDB proxy**: the client never talks to TMDB directly. The server adds the key, shapes responses, and returns only the fields the UI needs.
- **Caching**: TMDB responses (rows, details) are cached in MongoDB with a TTL index (e.g. 1 hour for rows). This cuts API calls, speeds up first paint, and gives MongoDB a legitimate role beyond user data.
- **Auth**: JWT stored in an httpOnly, `SameSite` cookie, so it is not readable by JavaScript.
- **Env-driven config**: parsed and validated with Zod at startup; the server refuses to boot with missing config.

---

## 7. Functional Requirements

### 7.1 Core (MVP)

| ID  | Requirement                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | Home page with a hero banner showing a random title (bug-free random selection) with title, overview, **Play** (opens trailer) and **My List** buttons |
| F2  | Horizontally scrolling rows: Netflix Originals, Trending, Top Rated, Action, Comedy, Horror, Romance, Documentaries (same as original)                 |
| F3  | Title detail modal/page: backdrop, overview, rating, release year, genres, cast (top few), trailer embed                                               |
| F4  | Search by title with debounce; results grid                                                                                                            |
| F5  | Register / log in / log out                                                                                                                            |
| F6  | My List: add/remove a title, persisted per user in MongoDB, shown on `/my-list`                                                                        |
| F7  | Loading skeletons, empty states, and error states with retry on every data surface                                                                     |
| F8  | Fully responsive (mobile, tablet, desktop), including touch-friendly row scrolling                                                                     |
| F9  | **Continue as guest**: one click creates a sandbox account (auto-expiring) so recruiters can try login-gated features without registering              |

### 7.2 Stretch items

**Included in v1.0**

- Row scroll arrows and keyboard navigation.
- One Playwright end-to-end smoke test (guest login → add to My List → see it on `/my-list`).

**Deferred to v1.1+**

- "Continue watching" history (store last opened titles).
- Genre/category filter page.
- Dark/light theming is not planned; the app stays dark.

---

## 8. API Design

Base path: `/api`. JSON in/out. Errors use a consistent shape: `{ "error": { "code": "...", "message": "..." } }`.

| Method | Path                          | Auth | Purpose                                                                                                      |
| ------ | ----------------------------- | ---- | ------------------------------------------------------------------------------------------------------------ |
| GET    | `/health`                     | No   | Liveness check (also used for uptime pings)                                                                  |
| POST   | `/auth/register`              | No   | Create account                                                                                               |
| POST   | `/auth/login`                 | No   | Set auth cookie                                                                                              |
| POST   | `/auth/guest`                 | No   | Create an auto-expiring guest user and set auth cookie (strict rate limit)                                   |
| POST   | `/auth/logout`                | Yes  | Clear cookie                                                                                                 |
| GET    | `/auth/me`                    | Yes  | Current user                                                                                                 |
| GET    | `/titles/rows/:rowKey`        | No   | Row content (`trending`, `originals`, `top-rated`, `action`, `comedy`, `horror`, `romance`, `documentaries`) |
| GET    | `/titles/featured`            | No   | Random hero title (selected server-side, guarded against empty results)                                      |
| GET    | `/titles/search?q=`           | No   | Search                                                                                                       |
| GET    | `/titles/:type/:id`           | No   | Details, cast, trailer key (`type` = `movie` or `tv`)                                                        |
| GET    | `/my-list`                    | Yes  | List saved titles                                                                                            |
| POST   | `/my-list`                    | Yes  | Add `{ tmdbId, mediaType }`                                                                                  |
| DELETE | `/my-list/:mediaType/:tmdbId` | Yes  | Remove                                                                                                       |

The row keys map to the same TMDB endpoints as the original `requests.js`, but live on the server.

---

## 9. Data Models (MongoDB / Mongoose)

**User**

```
_id, email (unique, lowercased; generated for guests), passwordHash, displayName,
isGuest (bool), createdAt, expiresAt (set only for guests)
TTL index on expiresAt (expireAfterSeconds: 0); guests expire 7 days after creation
```

**MyListItem**

```
_id, userId (ref User, indexed), tmdbId, mediaType ('movie' | 'tv'),
title, posterPath, backdropPath, addedAt
unique compound index: (userId, tmdbId, mediaType)
```

Denormalising title and poster keeps the My List page to a single query. Items belonging to a guest also carry the guest's `expiresAt` (same TTL index), so no orphaned data is left behind when a guest expires.

**TmdbCache**

```
_id, key (unique, e.g. "row:trending"), payload (Mixed), expiresAt
TTL index on expiresAt (expireAfterSeconds: 0)
```

---

## 10. UI / UX and Styling (Tailwind)

- **Look**: dark, cinematic, original branding. A red accent is fine, but use an original name and wordmark (see §12).
- **Tokens**: define colors, fonts, and spacing in Tailwind's `@theme` block; no scattered hex values.
- **Components**: Navbar (transparent → solid on scroll), Hero banner with gradient scrim, Row with snap scrolling, TitleCard with hover scale, Modal, Skeletons, Toasts.
- **Images**: use TMDB's sized variants (`w342`, `w780`, `w1280`) with `srcset`, `loading="lazy"`, and explicit dimensions to avoid layout shift. The original used `/original/` everywhere, which is very heavy.
- **Accessibility**: semantic landmarks, alt text from the correct field (`title ?? name`), focus-visible styles, keyboard-operable rows and modal (focus trap, Esc to close), sufficient contrast over images, `prefers-reduced-motion` respected.
- **Performance targets**: Lighthouse 90+ on Performance, Accessibility, Best Practices, and SEO (desktop).

---

## 11. Security Requirements

- TMDB key and all secrets only in server env; `.env.example` committed, `.env` ignored.
- Passwords hashed with scrypt (OWASP-recommended parameters, per-user salt, constant-time comparison); minimum password policy; the same error and the same amount of work for an unknown email and a wrong password.
- Cross-site request protection: `SameSite=Lax` cookies plus a server check that rejects state-changing requests from any origin other than the client.
- httpOnly + `Secure` + `SameSite` cookies; CORS allow-list limited to the deployed client origin.
- `helmet`, request body size limits, rate limiting (stricter on `/auth/*`).
- Zod validation on every input; Mongoose query params never passed raw (avoid NoSQL operator injection).
- `npm audit` clean in CI at the high/critical level.
- Pre-publish check: scan the repo and git history for secrets (e.g. `gitleaks`) before the first push.

---

## 12. Legal and Attribution

- TMDB requires attribution: show the TMDB logo with the text _"This product uses the TMDB API but is not endorsed or certified by TMDB."_ in the footer and README. TMDB's API terms also restrict commercial use, so keep this a non-commercial portfolio piece.
- Add a visible disclaimer: _"Educational portfolio project. Not affiliated with or endorsed by Netflix."_
- Avoid using Netflix's logo or trademarked assets. The repo is named `netflix-clone` for discoverability, but the in-app wordmark is original (Nightreel, see §18).
- Add an MIT `LICENSE` and a note crediting the 2022 Eduonix capstone as the origin.

---

## 13. Quality, Testing, and CI

| Layer                             | Tool                                           | Minimum coverage                                                             |
| --------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------- |
| Client unit/component             | Vitest + RTL                                   | Row, Banner, Search, auth forms, My List button states                       |
| Server unit/integration           | Vitest + Supertest, with in-memory data stores | Auth flow, My List CRUD, TMDB service with mocked fetch, cache TTL behaviour |
| End-to-end (v1.0, one smoke test) | Playwright                                     | Guest login → add to My List → see it on `/my-list`                          |

CI (GitHub Actions) on every push/PR: `npm ci` → lint → typecheck → test → build. Add a status badge to the README.

Regression tests must explicitly cover the original bugs: banner never selects an invalid index, and no template-string/URL construction errors (assert built URLs).

---

## 14. Deployment

| Piece    | Suggested host               | Notes                                                                                                                                                                                                                                          |
| -------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client   | Vercel (free Hobby tier)     | One Vercel project from the repo root: `vercel.json` builds the client, serves `client/dist` with a SPA fallback and security headers, and rewrites `/api/*` to the function, so the site and API share one address and cookies stay same-site |
| Server   | Vercel (free Hobby tier)     | The same project: `api/index.js` loads the compiled server (`server/dist/handler.js`), which builds the Express app on the first request and reuses it while the instance is warm                                                              |
| Database | MongoDB Atlas (free M0 tier) | Dedicated least-privilege DB user with a strong password. Vercel functions use dynamic IPs, so Atlas network access will likely need to allow all IPs                                                                                          |

Serverless notes:

- **Cache the Mongoose connection** across invocations (module-level promise) so each request does not open a new connection.
- Cold starts are short compared with sleeping free servers on other hosts, but keep `/health` cheap and the client's loading states friendly.
- The Hobby tier is for non-commercial use, which fits a portfolio project (and matches TMDB's non-commercial terms).

- Environment variables managed in each host's dashboard; never in the repo.
- Custom domain or subdomain (e.g. under your Webify domain) is a nice touch for the live link.
- Add the live URL to the GitHub repo's "About" section and README.

---

## 15. GitHub Repository Presentation (for recruiters)

The README is the product. It must include, in this order:

1. Name, one-line pitch, and **live demo link** + demo credentials (or the guest login).
2. Hero screenshot/GIF, plus mobile screenshot.
3. "What this demonstrates" (3–5 bullets: full-stack TypeScript, TMDB proxy + caching, secure auth, tests/CI, responsive accessible UI).
4. Tech stack badges.
5. Architecture diagram (from §6) and a short "key decisions" section (why Vite over CRA, why a proxy, why MongoDB cache).
6. Features list.
7. Getting started: prerequisites, env setup, `npm install`, `npm run dev`.
8. Scripts, testing, project structure.
9. "Origin story": built as a 2022 Eduonix capstone, rebuilt in 2026; link to the certificate.
10. TMDB attribution and disclaimer, license.

Repo hygiene: clean conventional commit history from day one, descriptive PRs or milestones, issue labels, repo topics (`react`, `vite`, `express`, `mongodb`, `tailwindcss`), and a pinned repo on your GitHub profile.

---

## 16. Milestones

**M0 — Prep** ☐ Revoke old TMDB key · ☐ new repo from clean history · ☑ workspace scaffolding · ☑ lint/format/CI skeleton

**M1 — Server foundation** ☑ Express app + env validation · ☑ Mongo connection (written, not yet run against a real database) · ☑ TMDB service + cache (tested with mocked responses; not yet run against live TMDB) · ☑ row/featured/details/search endpoints · ☑ tests · ☑ mock-data mode (`USE_MOCK_DATA=true`)

**M2 — Client foundation** ☑ Vite + Tailwind + tokens · ☑ API layer + TanStack Query · ☑ Navbar, Banner, Rows, skeletons · ☑ responsive layout (checked in headless Chromium from 320 to 1920 px; not yet on real devices) · ☑ row arrows + keyboard navigation · ☑ loading, empty and error states

**M3 — Auth and My List** ☑ register/login/logout/me API · ☑ My List API · ☑ guest login API (auto-expiring sandbox users) · ☑ server tests (the MongoDB repositories are written but not yet run against a real database) · ☑ sign-in, register, guest and My List screens on the client

**M4 — Details and search** ☑ title dialog + trailer · ☑ search page · ☑ accessibility pass (automated axe checks on every screen; a manual screen-reader pass is still to do)

**M5 — Polish and ship** ☑ Playwright smoke test + CI job · ☑ Lighthouse pass (accessibility, best practices and SEO 100; performance 74 desktop and 61 mobile, measured on a slow laptop) · ☑ robots.txt and link-preview tags · ☑ README, screenshots and deployment guide · ☑ Vercel configuration and serverless entry · ☑ deploy client + server to Vercel, database on Atlas · ☐ secret scan · ☐ tag `v1.0.0`

---

## 17. Acceptance Criteria

- All items in §7.1 work on the live site on desktop and mobile.
- No secrets in the repo or git history; TMDB key never appears in browser network traffic.
- All dependencies on latest stable at release; `npm audit` shows no high/critical issues.
- CI green; tests cover the areas in §13.
- Lighthouse 90+ across the four categories.
- README meets every point in §15; live demo link works from the repo.

---

## 18. Decisions Log

| #   | Question                   | Decision                                                                                                                                                                                                        |
| --- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | TypeScript or JavaScript?  | **TypeScript** on both client and server                                                                                                                                                                        |
| 2   | Repo name and branding     | Repo stays `netflix-clone` for discoverability; **original in-app wordmark**, wordmark **Nightreel** (confirmed)                                                                                                |
| 3   | Hosting and budget         | **Free tiers; Vercel** for client and server, MongoDB Atlas free M0 for the database                                                                                                                            |
| 4   | Guest demo login           | **Auto-created, auto-expiring sandbox user per visitor** (see rationale below)                                                                                                                                  |
| 5   | Stretch scope for v1.0     | Row arrows + keyboard navigation, and one Playwright smoke test. Everything else deferred (see §7.2)                                                                                                            |
| 6   | Page margins               | **One shared gutter** (`--gutter`, 1rem, then 1.5rem from the `sm` breakpoint) for the navbar, banner, rows and footer                                                                                          |
| 7   | Accent and error colours   | **Separate tokens for red fills, red text and errors**, each at WCAG AA (4.5:1) or better; a unit test checks every pair                                                                                        |
| 8   | TMDB attribution           | **Footer shows TMDB's required sentence word for word**, larger than the disclaimer; with TMDB's approved `blue_short` logo above it                                                                            |
| 9   | Passwords and sessions     | **Node's built-in scrypt** for password hashes and **signed JWTs (`jose`) in an httpOnly cookie**; no native modules                                                                                            |
| 10  | Client account state       | **TanStack Query holds the signed-in user and the saved titles**, My List changes apply instantly and roll back on error, and short toasts report the result                                                    |
| 11  | Title details and trailers | **Details open in a native `<dialog>` over the page the visitor was on**; trailers load only on request from `youtube-nocookie.com`, and the server only passes on well-formed YouTube ids                      |
| 12  | End-to-end test            | **One Playwright smoke test runs against the production build and the mock-data API**, always on fresh servers, and CI runs it as a separate `e2e` job so a browser failure never hides a unit-test result      |
| 13  | One Vercel project         | **Client and API deploy as a single Vercel project**: static client plus one serverless function, so the site and API share an address and the origin check also accepts the site's own host                    |
| 14  | Search and link previews   | **`robots.txt` allows crawlers but not `/api/`, and the page carries Open Graph and Twitter tags**; the preview image, canonical URL and sitemap wait for the live address                                      |
| 15  | Screenshots and guides     | **Screenshots come from the sample catalogue and are retaken on the live site; a deployment guide lives in `docs/deployment.md`**; Lighthouse numbers are published only once measured on the live site         |
| 16  | Live address and previews  | **The live address is `https://nightreel.brandonmartins.co.za`**, written into the canonical link, `og:url`, `og:image`, `robots.txt` and the sitemap; the repository is renamed `nightreel` to match the brand |

### Rationale for decision 13: one Vercel project

- **One address.** The session cookie is `SameSite=Lax`, so the client and API must be same-site. A single project serves both from one host, with no second project and no cross-site cookie settings.
- **Own-host origin check.** Preview deployments and custom domains have addresses the server is not configured with. A write is allowed when its `Origin` host equals the `Host` the request was sent to, as well as when it matches `CLIENT_ORIGIN`; a lookalike such as `site.example.evil.test` is still rejected.
- **Lazy, retrying start-up.** The app is built on the first request and reused while warm, so database connections open once per instance. A failed start returns a generic 503 and is retried, and the error goes only to the log.
- **Content security policy.** The client pages carry a policy that allows only the site itself, TMDB images (`image.tmdb.org`) and the trailer frame (`youtube-nocookie.com`). `'unsafe-inline'` is allowed for styles only, because components set inline `style` attributes.
- **Known limit.** The rate limiters keep their counts in each instance's memory, so on serverless the limits are per instance and reset when an instance is replaced. That is acceptable for a portfolio site; a shared store would be needed for hard limits.

### Rationale for decision 14: search and link previews

- **What is in.** A title and description, Open Graph type, site name, title and description, and a `summary` card. These need no address, so they work on any deployment.
- **What is left out on purpose.** `og:image`, `og:url`, a canonical link and a sitemap all need an absolute URL. They are added with the live address in PR 16, because a guessed domain would be wrong on previews and custom domains.
- **Crawlers and the API.** The API returns JSON and carries session cookies, so `robots.txt` keeps well-behaved crawlers off `/api/`. It is not access control.
- **Guarded by a test.** `seo.test.ts` fails if the tags or the `robots.txt` rules go missing.

### Rationale for decision 15: screenshots and guides

- **Sample data first.** The screenshot script runs against the production build with the sample catalogue, so anyone can regenerate the images with no keys. Sample posters are plain gradients, so they are retaken from the live site with real artwork (`BASE_URL=... npm run screenshots`).
- **No unmeasured scores.** An earlier build recorded Lighthouse scores, but the UI has changed since, so none are quoted until they are measured on the live site.
- **Say what is unverified.** The README and deployment guide list what has not been run: MongoDB on a real database, live TMDB and trailers, and Vercel's own build.

### Rationale for decision 16: live address and previews

- **A custom subdomain** (`nightreel.brandonmartins.co.za`) is the public address. The `*.vercel.app` address keeps working as a fallback, and the canonical link points search engines at the custom domain so the two are not seen as duplicates.
- **The preview image is original artwork** (the wordmark and tagline on the app's dark surface, 1200 by 630), not a screenshot, so a shared link never reuses TMDB posters.
- **The sitemap lists only the home page.** Titles and search results come from the API and the account pages are private, so listing them would add no value.
- **Performance numbers are quoted with their limit.** They were measured on a slow laptop and the page is a single-page app, so the largest-paint request starts late. Accessibility, best practices and SEO are 100 on both devices. Server-side rendering would help performance but is out of scope for this project.
- **Repository renamed to `nightreel`** so the repository, the site and the brand share one name. GitHub redirects the old address.

### Rationale for decisions 6 and 7: gutter and colour tokens

- **Measured, not assumed.** In headless Chromium the navbar was centred while the banner and rows were not, so the logo sat 80 px or more from the content edge at 1440 px and wider. At 320 and 360 px the Sign in button was pushed off screen.
- **One gutter.** Every section reads `--gutter`, so left and right edges line up at any width and there is one value to change.
- **Why the red is split.** Near-white text on the original accent was 4.00:1, below AA. A darker red passes as a button fill, but is too dark to read as text on the page, so red text uses a lighter token. Errors have their own token for the same reason.
- **Guarded by a test.** `contrast.test.ts` reads the real stylesheet and fails if a token pair drops below 4.5:1.

### Rationale for decision 8: TMDB attribution

- **Wording from TMDB.** TMDB's API FAQ (developer.themoviedb.org/docs/faq, checked 9 December 2026) requires this notice: "This product uses the TMDB API but is not endorsed or certified by TMDB." It must be shown prominently, in an About or Credits type section, and any TMDB logo must be less prominent than the app's own mark. A test checks the sentence word for word.
- **Approved logo.** The unmodified `blue_short` logo from TMDB is `client/public/tmdb-logo.svg`. It is 120 px wide, above the notice in the footer and in the README, and links to themoviedb.org. The wide, low version suits a one-line footer.

### Rationale for decision 9: scrypt and `jose`

- **No native module.** `bcrypt` needs a compiled binary, which is a risk on Vercel's serverless runtime and on Windows. `crypto.scrypt` ships with Node and is OWASP-recommended with N=2^15, r=8, p=3.
- **Parameters travel with the hash.** Each stored hash records its own settings, so the cost can be raised later without locking anyone out.
- **No user enumeration.** An unknown email costs the same work as a wrong password, and both return the same error.
- **Sessions.** A signed JWT (HS256) in an httpOnly, `SameSite=Lax` cookie. A guest's token expires with the account. A server-side origin check adds to `SameSite` for writes.
- **Caps.** A guest can save 50 titles and a registered user 500, enforced in the repository so the limit holds under concurrent requests.

### Rationale for decision 10: account state on the client

- **One source of truth.** `useAuth` reads `/auth/me` through TanStack Query, so the navbar, the My List button and the pages all agree without a separate store.
- **Instant feedback.** Adding or removing a title updates the cached list first and rolls back with an error message if the server refuses (for example when the list is full), then re-fetches to confirm.
- **Nothing leaks between accounts.** Signing in refreshes the saved titles and signing out removes them from the cache.
- **Signed-out visitors are guided, not blocked.** The My List button sends them to sign in and brings them back to the page they were on.
- **Toasts.** Short messages sit in a live region, and in the browser's top layer where supported so they stay visible above a dialog.

### Rationale for decision 11: details dialog, trailers and accessibility checks

- **Native dialog.** A `<dialog>` opened with `showModal()` gives a focus trap, the Escape key, hiding the page from assistive technology and returning focus to the card, with no extra library.
- **Keeps your place.** The page behind stays mounted while the dialog is open, and closing goes back to it. A direct link to a title puts the home page underneath, and a missing or malformed title shows "Title not found".
- **Trailers are opt-in and checked twice.** The embed only loads after Watch trailer (or Play), from `youtube-nocookie.com`. The server drops video keys that are not 6 to 20 letters, digits, `-` or `_`, and the client checks again before building the URL.
- **Search.** Typing waits 300 ms, the term is kept in the address bar so a search can be shared, and the previous results stay on screen while new ones load.
- **Accessibility checks.** `axe-core` runs over every screen in the states a visitor sees. Colour contrast is covered by the token test, because jsdom has no layout engine. A skip link and focus moving to the content on navigation help keyboard users.

### Rationale for decision 4: per-visitor guest accounts

- **No shared state.** With one shared demo account, two recruiters would see (and change) each other's My List. Per-visitor accounts avoid that.
- **No credentials to publish.** A shared login in the README is a public password that anyone can abuse.
- **Shows the real flow.** Guests are real users in MongoDB with real auth cookies, so reviewers exercise the same code path as a registered user.
- **Self-cleaning.** A TTL index removes guests (and their list items) 7 days after creation, which keeps the Atlas free tier well within its storage limit and is a small, visible use of MongoDB features.
- **Abuse control.** `POST /auth/guest` is rate-limited, and normal registration remains available.

### Guest account policy (decided)

| Setting        | Value                                                | Why                                                                                                                                |
| -------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Lifetime       | **7 days from creation**, fixed (no sliding renewal) | Recruiters often review a portfolio across several sittings, so 24h is too short. A hard cap keeps data minimal and cleanup simple |
| Auth cookie    | httpOnly, same lifetime as the account               | Returning visitors in the same browser keep their list                                                                             |
| Data collected | None personal: generated email, no real PII          | Nothing sensitive to retain                                                                                                        |
| Creation limit | 5 guests per hour per IP                             | Stops scripted abuse of `/auth/guest`                                                                                              |
| Per-guest cap  | 50 My List items                                     | Bounds storage per account                                                                                                         |
| Cleanup        | MongoDB TTL index on `expiresAt`                     | No cron job needed                                                                                                                 |

There is no single formal industry standard for guest/anonymous session length; real products range from hours to weeks. This value is a judgement call based on the use case (multi-day recruiter review), data minimisation, and the Atlas free-tier limits. It is one config constant, so it is easy to change.

### Wordmark: Nightreel (confirmed)

Wordmark: **Nightreel**. It suggests late-night watching and film, has no echo of the Netflix name, and works as a short typographic wordmark (e.g. "Night" in white, "reel" in the red accent).

Alternatives considered: Cinevault, Watchlight, Reelwave. Avoid any "-flix" name, since it sits too close to the Netflix trademark.

**Availability:** the domain, GitHub/npm names and trademark checks were to be done before committing; the name has since been confirmed. If a conflict turns up later, fall back to one of the alternatives above.

### Still open

Nothing outstanding.
