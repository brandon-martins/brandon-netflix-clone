# Notes for AI assistants

Read `README.md` and `CONTRIBUTING.md` first. `spec.md` is the specification and decisions log: record any new decision there. `docs/dependency-decisions.md` records dependency exceptions.

## Rules

- Never push to `main`. One concern per branch and pull request; the PR title is a Conventional Commit.
- Run `npm run verify` before handing anything over, and say which checks you could not run.
- Deliver only the files that changed, at their repository paths. Never hand back a whole project to copy over the repo.
- Use the latest stable version of every dependency and of Node (the current LTS). A pin needs a documented reason: a GitHub issue, an entry in `docs/dependency-decisions.md` and a comment in `.github/dependabot.yml`.
- Follow the comment standard in `CONTRIBUTING.md`: one-line doc comments on exports, comments that explain why, no commented-out code, no `TODO` (open an issue).
- Add dependencies from the root with `-w client` or `-w server`, with caret ranges, and commit `package-lock.json`.
- Never commit, print or ask for real secrets. `.env` is ignored.
- Say plainly what was and was not verified, and in which browser and width for UI changes.

## Project facts

- npm workspaces: `client/` (React 19, Vite, Tailwind v4), `server/` (Express 5, Mongoose), `api/` (Vercel entry), `e2e/` (Playwright).
- `USE_MOCK_DATA=true` (the default in `.env.example`) runs everything with no TMDB key or database. Data stores sit behind small interfaces in `server/src/repositories` and `server/src/services/cache`, with in-memory and MongoDB versions.
- Automated tests use the in-memory data stores. The MongoDB code has been run by hand against Atlas on the live deployment (guest sign-in and My List), but not by any automated test, and the guest expiry index has not been observed to expire a document.
- Node 26 LTS is the runtime. `typescript` is held at 6.0.x (see `docs/dependency-decisions.md`).
- Tests live next to the code (`*.test.ts(x)`) and in `server/tests`. Accessibility is checked with axe and a contrast test that reads the colour tokens; keep both passing.

## Windows (PowerShell 5.1)

- `&&` does not work in PowerShell, so give commands one per line. (It does work inside `package.json` scripts.)
- Commit messages containing double quotes break `-m '...'`. Use a here-string: set `$OutputEncoding = [System.Text.UTF8Encoding]::new($false)`, then pipe the message into `git commit -F -`.
- Use `git --no-pager diff --stat`. After a squash-merge, delete the local branch with `git branch -D <branch>`.
