'use strict';
// Vérifie que chaque texte visible a une traduction : littéraux de render.js + données (niveaux, héros, monstres, bonus, boutique, succès, missions)
const fs = require('fs'), vm = require('vm');
const c = { console, Math, navigator: { language: 'fr' }, localStorage: { getItem: () => 'fr', setItem() {} } }; c.globalThis = c.window = c; c.module = { exports: {} }; vm.createContext(c);
const rd = f => fs.readFileSync(__dirname + '/../public/game/' + f + '.js', 'utf8');
['content', 'logic', 'meta', 'td', 'i18n', 'lang_fr'].forEach(f => vm.runInContext(rd(f), c));
const S = new Set(), add = s => { if (typeof s === 'string' && /[A-Za-z]{2}/.test(s)) S.add(s); };
const walk = (o, d) => { if (!o || d > 5) return; if (typeof o === 'string') return; for (const k of Object.keys(o)) { const v = o[k]; if (['name', 'desc', 'story', 'rname', 'rdesc'].includes(k)) add(v); if (typeof v === 'object') walk(v, d + 1); } };
[c.PF, c.TD.LEVELS, c.TD.BONUSES, c.TD.DAILY_RULES, c.MT, c.MTMeta.PRODUCTS, c.MTMeta.ACHS].forEach(x => walk(x, 0)); Object.values(c.PF.TIPS).forEach(add);
for (const u of c.MTMeta.UPGRADES) { add(u.name); add(u.desc(1) + ' / lvl'); for (let l = 1; l <= u.max; l++) add(u.desc(l)); add(u.name + ' - level 2'); }
for (let d = 1; d < 29; d++) c.MTMeta.questsFor(c.MTMeta.defaultSave(), '2026-12-' + String(d).padStart(2, '0')).list.forEach(q => add(c.MTMeta.questText(q)));
for (const m of rd('render').matchAll(/(?:name|story|sub|n): '((?:[^'\\]|\\.)+)'/g)) add(m[1].replace(/\\'/g, "'"));
for (const line of rd('render').split('\n')) for (const call of line.matchAll(/\b(?:toast|text|dark|button|wrap|hintPill)\((.*)/g)) for (const m of call[1].matchAll(/'((?:[^'\\]|\\.)+)'/g)) { const s = m[1].replace(/\\'/g, "'"); if (/^[A-Z][a-z]+.*[a-z!?.]$/.test(s) && !/^#/.test(s)) add(s); }
['Wave 3 cleared!', 'Wave 7 of 20', '+10 {gem} Gems', '+10 {gem} Gems!', 'Total: 23 Gems', 'BOSS! Wave 8/8', 'BOSS! Wave 12', 'Rare defender: Fox Pyro!', 'Merge Rookie +30 {gem}', 'Clear this level on Hard first', 'Get it for $1.99', 'Piggy Bank (80 Gems)', 'Swift Swarm: Monsters move 30% faster', 'Sharp Claws  x2', 'Sunny Meadow - Hard', 'Reward +30 {gem}', 'Replay +9 {gem}', '3 waves', '500 Gems', 'Starter Squad: received!', 'Daily gift - day 3', 'Tap to claim +20 Gems!', '3. Moonlit Boo', 'Keep playing: the piggy needs 60 Gems', '+80 {gem} from the piggy bank!', '+20 {gem} Gems received!', 'Merged 3 pairs!', 'Watch an ad for another spin (3 left today)', '3 left today', 'Bonus +40 {gem}!', 'Best wave: 12', 'Best wave 12', 'New record: wave 9!', 'Wave 9 (record: 12)', 'Wave 9 reached', 'BOSS! Wave 10/20'].forEach(add);
const miss = [...S].filter(s => c.PFI18N.t(s) === s && !['ice', 'Rare', 'Piggy Bank (', 'Replay', 'Reward', 'Choose your language', 'Choisis ta langue', 'Français', 'English', 'Gloop', 'Boo', 'Normal', 'Menu', 'Auto', 'Apocalypse', 'Plushfort v0.1', 'Vibration', 'MAX'].includes(s));
console.log(S.size + ' textes, ' + miss.length + ' sans traduction'); miss.forEach(m => console.log('  - ' + m)); process.exitCode = miss.length ? 1 : 0;
