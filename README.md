# Plushfort

Cute chibi merge + tower-defense game (HTML5 Canvas, Vite, Capacitor). Separate game from Meldkeep: own repo, appId `com.norbeo.plushfort`, own RevenueCat project.

- **Adventure**: 10 path-defense levels, 5 difficulty tiers, merge friends on cushions, Starfall spell.
- **Merge Rush**: 10 lane levels + merge mode, combos, blessings.
- **Meta**: single currency (Gems), 7 upgrades, daily gift, daily missions, achievements, Lucky Spin (1 free + 3 ad spins/day), Piggy Bank, starter offer, Plush Pass (VIP).
- Art: Canva illustrations in `public/assets/` (heroes `<id><rank>.png`, monsters `m_<id>.png`, icons `ic_<name>.png`, backgrounds `bg_<theme>.jpg`, `logo.png`, `slot.png`, `road.png`, `wheel.png`). Only a few small UI icons are still drawn in code.

## Commands
`npm run dev` · `npm run build` · `node tools/simtd.cjs 30 applique max` · `node tools/sim.cjs` · `node tests/shots.mjs` (needs Playwright + Chrome)

## Release checklist (manual steps)
1. **AdMob**: create the app + a rewarded unit; put the IDs in `src/platform.js` (`CONFIG.adUnits`) and the app ID in `android/app/src/main/AndroidManifest.xml`; set `testing: false`.
2. **RevenueCat** (new project "Plushfort", not Meldkeep's): entitlement `plushfort_plush_pass`; products `plushfort_starter_squad`, `plushfort_gems_150`, `plushfort_gems_600`, `plushfort_plush_pass`, `plushfort_piggy_break` in an offering; paste the public SDK keys in `CONFIG.revenuecat`. Purchases stay disabled while keys are empty.
3. Signing keystore for a release build (the CI workflow builds a **debug** APK).

## Analytics (optional)
Events (`run_start`, `run_end`, `ad_start`, `ad_reward`, `boost_used`, `spin`…) are kept in `localStorage` (`plushfort_ev`, 300 max). To collect them, set `window.PF_ANALYTICS_URL` (e.g. in `index.html`) to an HTTPS endpoint of yours: batches `{app, uid, events}` are sent with `sendBeacon` at each run end. Nothing is sent while the URL is empty.

## Récupérer une image Canva en pleine taille (sans téléchargement manuel)
Le design Canva « Claude - Plushfort export » (`DAHfIkxQk08`) sert de passerelle : ajouter une page à la taille de l'image, la mettre en fond de page, exporter cette page en PNG, puis télécharger l'URL d'export. Découpe : `python3 tools/cutout.py planche.png public/assets nom1 nom2 ... --rows N`.
