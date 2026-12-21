'use strict';
/* Langues : anglais (langue du code) et français. Le choix est mémorisé (clé plushfort_lang) ; au premier lancement le jeu le demande.
   Les nombres sont remplacés par § pour que "Wave 3/8" et "Wave 5/10" partagent la même traduction. */
(function (root) {
const KEY = 'plushfort_lang';
const FR = {}, RULES = [];   // RULES : [expression, m => texte] pour les phrases composées (nom + suffixe)
let lang = null;
try { const v = localStorage.getItem(KEY); if (v === 'en' || v === 'fr') lang = v; } catch (e) {}
const guess = /^fr/i.test((root.navigator && root.navigator.language) || '') ? 'fr' : 'en';
const norm = s => { const nums = []; const k = s.replace(/\d+(?:[.,]\d+)?/g, m => { nums.push(m); return '§'; }); return { k, nums }; };
function t(s) {
  if (lang !== 'fr' || !s) return s;
  if (FR[s]) return FR[s];
  const { k, nums } = norm(s); const v = FR[k];
  if (!v) { for (const [re, f] of RULES) { const m = re.exec(s); if (m) { const r = f(m, t); if (r) return r; } } return s; }
  let i = 0; return v.replace(/§/g, () => nums[i++] !== undefined ? nums[i - 1] : '');
}
const I = root.PFI18N = { t, FR, RULES, get lang() { return lang || guess; }, get chosen() { return !!lang; }, guess,
  set(l) { lang = l === 'fr' ? 'fr' : 'en'; try { localStorage.setItem(KEY, lang); } catch (e) {} } };
})(window);
