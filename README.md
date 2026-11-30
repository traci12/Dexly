# Dexly

Mobile-first React (Vite) app for browsing every Pokémon from [PokéAPI](https://pokeapi.co):
search by name or number, filter by generation, and open any Pokémon for its artwork (with
female look and every form PokéAPI lists: regional, Mega, Gigantamax, sizes, Rotom and
the like), each with its own cry, plus gender ratio, types,
description, size, base stats and cry.

Data from PokéAPI is saved in the browser's local storage after the first pull (the full list
with generations once, and each Pokémon the first time it's opened), so repeat visits don't call
the API again. Images and cries are cached by the browser.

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
  index.css                  colour tokens, Inter font, base styles
  components/Button.jsx      shared button
  components/Icon.jsx        inline SVG icons
  hooks/useHashRoute.js      tiny hash router
  lib/pokeapi.js             PokéAPI client (list + generations, entries), saves results locally
  lib/cache.js               localStorage wrapper (keys start with dexly:v4:)
  lib/cry.js                 plays a Pokémon's cry
  lib/types.js               type badge colours
  screens/Welcome/           start screen
  screens/Dex/               list (search + generation filter) and detail screens
```

## Hosting

Hosted on Firebase Hosting (project `dexly-web`): https://dexly-web.web.app

- Every push to `main` builds the app and deploys it live (`.github/workflows/firebase-hosting-merge.yml`).
- Every pull request gets its own preview URL, posted as a comment on the PR (`.github/workflows/firebase-hosting-pull-request.yml`).
- Both need the GitHub secret `FIREBASE_SERVICE_ACCOUNT_DEXLY_WEB` (a Firebase service account key, JSON).

Manual deploy: `npm run build` then `npx firebase-tools deploy --only hosting`.
