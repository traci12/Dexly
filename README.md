# Dexly

Mobile-first React (Vite) app. Currently contains a single welcome screen.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints. For a phone view, use your browser's device toolbar (F12 → toggle device), or open the "Network" URL on your phone with `npm run dev -- --host`.

## Structure

```
src/
  App.jsx                    renders the welcome screen
  index.css                  colour tokens (light + dark) and base styles
  components/Button.jsx      shared primary / secondary button
  screens/Welcome/           welcome screen, its hero graphic and styles
```

## Hosting

Hosted on Firebase Hosting (project `dexly-web`): https://dexly-web.web.app

- Every push to `main` builds the app and deploys it live (`.github/workflows/firebase-hosting-merge.yml`).
- Every pull request gets its own preview URL, posted as a comment on the PR (`.github/workflows/firebase-hosting-pull-request.yml`).
- Both need the GitHub secret `FIREBASE_SERVICE_ACCOUNT_DEXLY_WEB` (a Firebase service account key, JSON).

Manual deploy: `npm run build` then `npx firebase-tools deploy --only hosting`.
