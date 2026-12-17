# Plushfort — visuels à générer (Canva)

**29 images.** Règle : *une seule image par « Go »*. Aucune génération n'est lancée avant ton « Go », et jamais deux à la suite.

Le jeu fonctionne déjà avec des sprites dessinés en code : chaque PNG livré remplace automatiquement son équivalent (voir le nom de fichier).

## Chaîne de traitement (fond uni -> sans halo)
1. Chaque prompt demande un **fond magenta pur #FF00FF**, plat, sans ombre portée.
2. `python3 tools/chroma.py planche.png planche_rgba.png` (détourage + dé-halo).
3. Planches : `python3 tools/slice_sheet.py planche_rgba.png public/assets nom1 nom2 nom3 nom4`.
4. Fonds (`bg_*`) : à enregistrer tels quels en `public/assets/bg_<theme>.jpg`.
5. `npm run build` régénère le manifeste des images.

| # | Fichier(s) | Type | Description |
|---|---|---|---|
| 1 | `bunny1`, `bunny2`, `bunny3`, `bunny4` | sheet | Défenseur Bunny Archer (4 évolutions) |
| 2 | `kitty1`, `kitty2`, `kitty3`, `kitty4` | sheet | Défenseur Kitty Mage (4 évolutions) |
| 3 | `pup1`, `pup2`, `pup3`, `pup4` | sheet | Défenseur Puppy Lancer (4 évolutions) |
| 4 | `fox1`, `fox2`, `fox3`, `fox4` | sheet | Défenseur Fox Pyro (4 évolutions) |
| 5 | `penguin1`, `penguin2`, `penguin3`, `penguin4` | sheet | Défenseur Penguin Frost (4 évolutions) |
| 6 | `panda1`, `panda2`, `panda3`, `panda4` | sheet | Défenseur Panda Paladin (4 évolutions) |
| 7 | `m_slime`, `m_nibbler`, `m_grumpkin`, `m_flutter` | sheet | Monstres slime, nibbler, grumpkin, flutter |
| 8 | `m_acorn`, `m_boo`, `m_shroom`, `m_conjurer` | sheet | Monstres acorn, boo, shroom, conjurer |
| 9 | `m_snail`, `m_devlet`, `m_wolfie`, `m_spinner` | sheet | Monstres snail, devlet, wolfie, spinner |
| 10 | `m_rockbird`, `m_boar`, `m_witchling`, `m_golem` | sheet | Monstres rockbird, boar, witchling, golem |
| 11 | `m_dragon` | single | Boss dragon |
| 12 | `m_general` | single | Boss general |
| 13 | `m_king` | single | Boss king |
| 14 | `bg_meadow` | background | Fond meadow |
| 15 | `bg_forest` | background | Fond forest |
| 16 | `bg_autumn` | background | Fond autumn |
| 17 | `bg_sky` | background | Fond sky |
| 18 | `bg_beach` | background | Fond beach |
| 19 | `bg_swamp` | background | Fond swamp |
| 20 | `bg_shroom` | background | Fond shroom |
| 21 | `bg_desert` | background | Fond desert |
| 22 | `bg_snow` | background | Fond snow |
| 23 | `bg_castle` | background | Fond castle |
| 24 | `ic_gem`, `ic_coin`, `ic_heart`, `ic_star`, `ic_crown`, `ic_gift` | sheet | Icônes gem, coin, heart, star, crown, gift |
| 25 | `ic_paw`, `ic_bolt`, `ic_hat`, `ic_clover`, `ic_wall`, `ic_trophy` | sheet | Icônes paw, bolt, hat, clover, wall, trophy |
| 26 | `ic_chest`, `ic_piggy`, `ic_tv`, `ic_gear`, `ic_lock`, `ic_book` | sheet | Icônes chest, piggy, tv, gear, lock, book |
| 27 | `logo` | single | Logo Plushfort |
| 28 | `app_icon` | single | Icône d'application |
| 29 | `splash` | single | Écran de lancement |

## Prompts

### 1. Défenseur Bunny Archer (4 évolutions)
Fichiers : `bunny1.png`, `bunny2.png`, `bunny3.png`, `bunny4.png`

```
A horizontal sheet of exactly 4 chibi characters in a row, same character evolving left to right (level 1 to 4, each clearly bigger and more glorious): a cream-and-mint bunny with long ears and a small wooden bow. 1) plain cloth scarf, short bow. 2) leaf cape, bigger bow, little quiver. 3) silver armor bits, glowing arrows, ribbon streamers. 4) radiant golden crown, floating spirit bow, sparkle wings. Full body, front 3/4 view, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 2. Défenseur Kitty Mage (4 évolutions)
Fichiers : `kitty1.png`, `kitty2.png`, `kitty3.png`, `kitty4.png`

```
A horizontal sheet of exactly 4 chibi characters in a row, same character evolving left to right (level 1 to 4, each clearly bigger and more glorious): a lilac kitten with a pointy hat and a tiny wand. 1) small hat, stubby wand. 2) star-tipped wand, short cape. 3) big starry robe, floating spellbook. 4) celestial robe, galaxy hat, orbiting stars and moon staff. Full body, front 3/4 view, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 3. Défenseur Puppy Lancer (4 évolutions)
Fichiers : `pup1.png`, `pup2.png`, `pup3.png`, `pup4.png`

```
A horizontal sheet of exactly 4 chibi characters in a row, same character evolving left to right (level 1 to 4, each clearly bigger and more glorious): a teal puppy with floppy ears and a toy lance. 1) cloth cap, wooden lance. 2) small helmet, iron-tip lance, shield. 3) plumed helmet, armor, banner lance. 4) golden knight armor, glowing lance, flowing cape and halo. Full body, front 3/4 view, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 4. Défenseur Fox Pyro (4 évolutions)
Fichiers : `fox1.png`, `fox2.png`, `fox3.png`, `fox4.png`

```
A horizontal sheet of exactly 4 chibi characters in a row, same character evolving left to right (level 1 to 4, each clearly bigger and more glorious): an orange fox with a fluffy tail and a little torch. 1) tiny flame on tail tip, small torch. 2) bigger flame tail, goggles. 3) three flame tails, ember scarf. 4) blazing phoenix-fox with fire wings and crown of flames. Full body, front 3/4 view, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 5. Défenseur Penguin Frost (4 évolutions)
Fichiers : `penguin1.png`, `penguin2.png`, `penguin3.png`, `penguin4.png`

```
A horizontal sheet of exactly 4 chibi characters in a row, same character evolving left to right (level 1 to 4, each clearly bigger and more glorious): a round blue penguin with an ice wand. 1) woolly scarf, snowflake wand. 2) icy cape, crystal wand. 3) ice armor, floating snowflakes. 4) frost king crown, giant ice crystals and aurora cape. Full body, front 3/4 view, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 6. Défenseur Panda Paladin (4 évolutions)
Fichiers : `panda1.png`, `panda2.png`, `panda3.png`, `panda4.png`

```
A horizontal sheet of exactly 4 chibi characters in a row, same character evolving left to right (level 1 to 4, each clearly bigger and more glorious): a round panda with a small round shield and a hammer. 1) little shield, wooden hammer. 2) steel shield, gentle halo. 3) golden armor, bigger hammer, cape. 4) radiant holy armor, angel wings, huge glowing hammer. Full body, front 3/4 view, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 7. Monstres slime, nibbler, grumpkin, flutter
Fichiers : `m_slime.png`, `m_nibbler.png`, `m_grumpkin.png`, `m_flutter.png`

```
A horizontal sheet of exactly 4 different cute chibi enemy monsters in a row, left to right: 1) a happy green jelly blob; 2) a tiny buck-toothed brown rodent; 3) a grumpy orange pumpkin creature; 4) a small purple bat with big round wings. Full body, front view, mildly grumpy but adorable, same size, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 8. Monstres acorn, boo, shroom, conjurer
Fichiers : `m_acorn.png`, `m_boo.png`, `m_shroom.png`, `m_conjurer.png`

```
A horizontal sheet of exactly 4 different cute chibi enemy monsters in a row, left to right: 1) an angry little acorn warrior with a cap helmet; 2) a shy white ghost with rosy cheeks; 3) a red-capped spotted mushroom walker; 4) a tiny dark-robed cultist holding a candle. Full body, front view, mildly grumpy but adorable, same size, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 9. Monstres snail, devlet, wolfie, spinner
Fichiers : `m_snail.png`, `m_devlet.png`, `m_wolfie.png`, `m_spinner.png`

```
A horizontal sheet of exactly 4 different cute chibi enemy monsters in a row, left to right: 1) a chubby snail with a swirly shell; 2) a little red imp with tiny horns and a pitchfork; 3) a small grey wolf pup with a scarf; 4) a cute round spider with striped legs. Full body, front view, mildly grumpy but adorable, same size, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 10. Monstres rockbird, boar, witchling, golem
Fichiers : `m_rockbird.png`, `m_boar.png`, `m_witchling.png`, `m_golem.png`

```
A horizontal sheet of exactly 4 different cute chibi enemy monsters in a row, left to right: 1) a chubby grey rock-feathered bird; 2) a round pink boar with tiny tusks; 3) a small witch riding a broom, green skin; 4) a chunky mossy stone golem with a heart crystal. Full body, front view, mildly grumpy but adorable, same size, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 11. Boss dragon
Fichiers : `m_dragon.png`

```
One single large chibi boss monster: Gumdrop Dragon: a huge jelly-bean-colored cute dragon with candy spikes and tiny wings. Full body, front view, imposing but still cute, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 12. Boss general
Fichiers : `m_general.png`

```
One single large chibi boss monster: General Grumble: a chubby armored grumpy bear general with a plumed helmet and a cake-sword. Full body, front view, imposing but still cute, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 13. Boss king
Fichiers : `m_king.png`

```
One single large chibi boss monster: King Cavity: a tall smug sugar-crystal king with a chocolate crown and a lollipop scepter. Full body, front view, imposing but still cute, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 14. Fond meadow
Fichiers : `bg_meadow.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a sunny flower meadow with soft hills, clouds and clover. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 15. Fond forest
Fichiers : `bg_forest.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a enchanted pastel forest with giant mushrooms-trees and fireflies. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 16. Fond autumn
Fichiers : `bg_autumn.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a orange-pink autumn pumpkin patch with fallen leaves. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 17. Fond sky
Fichiers : `bg_sky.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a dreamy sky island among fluffy clouds and rainbows. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 18. Fond beach
Fichiers : `bg_beach.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a candy beach with shells, palm trees and gentle turquoise waves. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 19. Fond swamp
Fichiers : `bg_swamp.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a misty purple bog with lily pads, reeds and glowing flowers. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 20. Fond shroom
Fichiers : `bg_shroom.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a glowing mushroom hollow with spores and tiny lanterns. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 21. Fond desert
Fichiers : `bg_desert.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a sandy dunes with cacti, dragon bones made of cookies and warm sunset. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 22. Fond snow
Fichiers : `bg_snow.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a snowy peak with snowmen, ice crystals and soft aurora. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 23. Fond castle
Fichiers : `bg_castle.png`

```
Portrait 9:16 game background, top-down-ish storybook view of a candy castle courtyard with lollipops, cakes and a chocolate fortress. IMPORTANT: decor only, NO road, NO path, NO characters, NO text; keep the central area calm and low-contrast (lighter, soft) so game sprites stay readable; pastel colors, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 24. Icônes gem, coin, heart, star, crown, gift
Fichiers : `ic_gem.png`, `ic_coin.png`, `ic_heart.png`, `ic_star.png`, `ic_crown.png`, `ic_gift.png`

```
A sheet of 6 separate cute chunky game UI icons in 2 rows of 3, left-to-right then top-to-bottom: gem, coin, heart, star, crown, gift. Each a single glossy sticker-like object with thick dark-plum outline and soft highlight, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 25. Icônes paw, bolt, hat, clover, wall, trophy
Fichiers : `ic_paw.png`, `ic_bolt.png`, `ic_hat.png`, `ic_clover.png`, `ic_wall.png`, `ic_trophy.png`

```
A sheet of 6 separate cute chunky game UI icons in 2 rows of 3, left-to-right then top-to-bottom: paw, bolt, hat, clover, wall, trophy. Each a single glossy sticker-like object with thick dark-plum outline and soft highlight, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 26. Icônes chest, piggy, tv, gear, lock, book
Fichiers : `ic_chest.png`, `ic_piggy.png`, `ic_tv.png`, `ic_gear.png`, `ic_lock.png`, `ic_book.png`

```
A sheet of 6 separate cute chunky game UI icons in 2 rows of 3, left-to-right then top-to-bottom: chest, piggy, tv, gear, lock, book. Each a single glossy sticker-like object with thick dark-plum outline and soft highlight, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 27. Logo Plushfort
Fichiers : `logo.png`

```
Game logo with the single word "Plushfort" in big bubbly rounded 3D letters, each letter a different pastel color (pink, orange, yellow, green, blue, purple), white sticker outline then dark plum outline, a tiny plush bunny peeking over the top, sparkles. Landscape, on a perfectly flat solid pure magenta #FF00FF background, no gradient, no shadow on the ground, no text, no border, subjects well separated with wide magenta gaps, nothing touching the image edges
```

### 28. Icône d'application
Fichiers : `app_icon.png`

```
Square app icon: a smiling chibi bunny knight hugging a pink plush castle tower, big shiny eyes, soft sparkles, vivid pastel gradient sky background filling the whole square, no text, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```

### 29. Écran de lancement
Fichiers : `splash.png`

```
Portrait 9:16 splash artwork: the six chibi heroes (bunny, kitty, puppy, fox, penguin, panda) cheering in front of a pink plush castle on a hill, confetti, bright pastel sky, no text, cute chibi kawaii game art, thick soft dark-plum outline, big sparkling eyes, pastel candy colors, smooth cel shading, clean vector-like finish, tiny rosy cheeks
```
