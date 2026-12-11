# Deployment guide

Nightreel deploys as **one Vercel project**: the client is served as static files and the API runs as a serverless function at `/api/*`, on the same address. The database is a free MongoDB Atlas cluster.

## 1. Before you start

- [ ] Any TMDB key or database password that was ever pasted into code, a file or a chat is **revoked or changed**.
- [ ] No `.env` file or secret is committed. `gitleaks detect` is a good check; `git log -p | grep -i secret` is a quick one.

## 2. Services

**TMDB** (free): create an API application (type: Website, name: Nightreel) and copy the **API Read Access Token**, the long one. You can set the application URL to your Vercel address later.

**MongoDB Atlas** (free M0):

1. Create a cluster.
2. Database Access: add a dedicated user with the built-in role **readWrite on the `nightreel` database only**, and a strong generated password.
3. Network Access: Vercel functions have no fixed IP address, so allow `0.0.0.0/0`. The database user's strong password and limited role are what protect it.
4. Copy the connection string and add the database name: `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/nightreel?retryWrites=true&w=majority`

Generate the session secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 3. Vercel

1. Import the GitHub repo. Leave the framework as **Other**: `vercel.json` already sets the install, build and output settings. The Node version comes from `engines` in `package.json` (26.x).
2. Add these environment variables (Production, and Preview if you want previews to work):

| Variable                 | Value                                                               |
| ------------------------ | ------------------------------------------------------------------- |
| `USE_MOCK_DATA`          | `false`                                                             |
| `MONGODB_URI`            | the Atlas connection string from step 2                             |
| `TMDB_READ_ACCESS_TOKEN` | the TMDB read access token                                          |
| `JWT_SECRET`             | the generated secret                                                |
| `CLIENT_ORIGIN`          | your production address, for example `https://nightreel.vercel.app` |

3. Deploy. If you only learn the address after the first deploy, set `CLIENT_ORIGIN` then and redeploy. Requests from the site's own address are also accepted, so preview deployments work without extra setup.

## 4. Check it works

Open these and confirm:

- `https://YOUR-SITE/api/health` returns `{"status":"ok", ...}`.
- The home page shows real posters and the hero banner.
- **Continue as guest** works, and a title can be saved to My List and appears on the My List page. After a few minutes the guest user should show up in Atlas (collection `users`), and the My List item in `mylistitems`.
- A title with a trailer: press **Play** and it plays.
- Open the browser console: there should be **no Content-Security-Policy errors**. The policy allows images from `image.tmdb.org` and video from `youtube-nocookie.com`, which could not be exercised with sample data, so this is the first real check.

If `/api/health` returns `503 SERVICE_UNAVAILABLE`, the function could not start. Look at the function logs in Vercel: the cause is logged there (a missing variable, or Atlas refusing the connection) and is deliberately never sent to the browser.

Rate limits are counted per function instance, so they are softer on Vercel than on a single server (see decision 13 in [`spec.md`](../spec.md)).

## 5. Finish

- [ ] Put the live URL in the README and the repo's **About** box, and add topics: `react`, `vite`, `express`, `mongodb`, `tailwindcss`, `typescript`.
- [ ] Set the TMDB application URL to the live address.
- [ ] Add `og:image`, `og:url` and a canonical link to `client/index.html`, and a sitemap, using the live address.
- [ ] Measure Lighthouse on the live site (mobile and desktop) and put the real numbers in the README.
- [ ] Retake the screenshots with real posters: `npx cross-env BASE_URL=https://YOUR-SITE npm run screenshots`.
- [ ] Tag the release: `git tag v1.0.0` then `git push --tags`.

## What has and has not been verified

Verified in a real browser against the production build with sample data: the full user flow, the Playwright test, the security headers, and the Vercel entry point behind a stand-in server.

Not verifiable without real accounts, so check them on first deploy: the MongoDB storage code (including the guest expiry index), live TMDB calls, trailer playback, and Vercel's own build and routing.
