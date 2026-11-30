# Dexly

Mobile-first React (Vite) app styled as a retro handheld. **Start** opens an index of every
Pokémon species from [PokéAPI](https://pokeapi.co); tap one for its types, size, description
and base stats.

Data from PokéAPI is saved in the browser's local storage after the first pull (the full list
once, and each Pokémon the first time it's opened), so repeat visits don't call the API again.
Sprites load from the PokéAPI sprites repo and are cached by the browser.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints. For a phone view, use your browser's device toolbar (F12 → toggle device), or open the "Network" URL on your phone with `npm run dev -- --host`.

## Structure

```
src/
  App.jsx                    picks the screen from the URL hash (#/, #/dex, #/dex/25)
  index.css                  colour tokens and base styles
  components/Device.jsx      the handheld shell; screens render on its display
  components/Button.jsx      shared button
  hooks/useHashRoute.js      tiny hash router
  lib/pokeapi.js             PokéAPI client (list + entry), saves results locally
  lib/cache.js               localStorage wrapper (keys start with dexly:v1:)
  screens/Welcome/           start screen
  screens/Dex/               list (with search) and entry detail screens
```

## Hosting

Hosted on Firebase Hosting (project `dexly-web`): https://dexly-web.web.app

- Every push to `main` builds the app and deploys it live (`.github/workflows/firebase-hosting-merge.yml`).
- Every pull request gets its own preview URL, posted as a comment on the PR (`.github/workflows/firebase-hosting-pull-request.yml`).
- Both need the GitHub secret `FIREBASE_SERVICE_ACCOUNT_DEXLY_WEB` (a Firebase service account key, JSON).

Manual deploy: `npm run build` then `npx firebase-tools deploy --only hosting`.
