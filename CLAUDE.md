# Dexly – working notes

- React + Vite app, mobile-first. Run `npm run lint` and `npm run build` before committing.
- Always commit and push changes to `main` on GitHub (`traci12/Dexly`). Pushing to `main`
  deploys automatically to Firebase Hosting (https://dexly-web.web.app) via
  `.github/workflows/firebase-hosting-merge.yml`.

## Adding a new legendary encounter (checklist — every one gets all of this)

Add it as a trial in `src/lib/trials.js` (`TRIALS`) whenever possible: most of the list below then
comes for free. Whatever the shape, a new legendary encounter must have:

1. **Rotom's new-location news** in its pop-up: the trial's `announce` text (`trialNews` /
   `newsFlash` with a `pick` place in `Adventure.jsx`). News with a `pick` makes the phone
   **rumble** (long vibration + hard shake, `rumblePhone`) by default — don't pass `quake: false`.
   The place stays off the map until Rotom has introduced it (`useHeardTrials` / `hearTrials`).
2. **Its intro in Rotom's pop-up** when you challenge it (`intro` → `newsFlash` with
   "Let's go!", as in `meetTrial`).
3. **A dark aura** if it's frenzied: `frenzied: true` (or "frenzy" in its `intro`) —
   `trialFrenzied` / `.field__aura`.
4. **The must-catch lock** once it's beaten and calm (`lib/legendCatch.js`: tabs greyed, no
   Scan, no maps, no "Later", reopening the app returns to it) — automatic for a trial, Arceus
   and the roamers; anything else must be added to `legendToCatch` / `legendRegion`.
5. **Rotom's "Caught!" pop-up** then the **teleport to the World Map** (`congrats` in
   `throwAtNoble`, `then: 'world'`).
6. **Its own mark** in `MARKS` (`src/lib/ribbons.js`): name, symbol, colors, story and where it
   was caught (`how`); `markTarget` in `legendCatch.js` if it isn't a trial.
7. **"Scan again" only after DexNav encounters** — a map encounter ends with "Back to the map"
   (`setLastFrom('map')`, done by `challenge`).
8. Update `README.md` (the feature list) as with every feature.
