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

## Chapitres

30 niveaux par mode : chapitre 1 (1 à 10), puis 5 niveaux par chapitre (Nuit, Braise, Cristal, Ombres). Un chapitre s'ouvre en battant le niveau précédent ou avec 20 / 33 / 46 / 59 étoiles (`CH_START`, `CH_STARS` dans `meta.js`). À partir du 3e, chaque chapitre ouvert ajoute 2 niveaux à Power Paws et Zoomies (`upMax`).

- Aventure : `LEVELS` et `MAPDEFS` dans `td.js`. Fusion : `MLEVELS` dans `logic.js`. Pouvoirs communs des monstres : `monTick`, `monHit` dans `content.js`.
- Réglage de la difficulté : `node tools/tune.cjs td|merge`, puis contrôle avec `UP=plus PLUS=2|4|6 MAS=900 node tools/sim.cjs niveaux` ou `node tools/simtd.cjs 24 applique plus`.
- Décors `n_ e_ c_ v_` : recoloriage des décors du chapitre 1 (`REALM` dans `art.js`). Une image `bg_e_desert.jpg`, si elle existe, prend sa place.
- Monstres des chapitres 3 à 5 : recoloriés (`look`) tant que `m_<id>.png` n'existe pas ; déposer l'image et relancer `node tools/build-manifest.mjs` suffit.

### Planche Canva à faire (1 image, 3x3, fond uni magenta, référence : planche des monstres)

Rang 1, Braise : `cinder` boule de lave craquelée ; `magboar` sanglier de magma aux défenses incandescentes ; `emdragon` dragon de braise (boss).
Rang 2, Cristal : `frostwolf` loup de givre ; `crystal` golem de cristaux ; `marshal` maréchal en armure de glace avec grand bouclier (boss).
Rang 3, Ombres : `shade` spectre d'ombre effiloché ; `hexer` sorcière au bâton violet ; `voidking` roi du Néant, couronne brisée et cape d'étoiles (boss).
