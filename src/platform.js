/* ============================================================
   PLUSHFORT — pont avec le natif (Android / iOS via Capacitor)
   - Consentement RGPD (UMP) puis pubs récompensées AdMob
   - Achats intégrés via RevenueCat (projet RevenueCat PROPRE à Plushfort, distinct de Meldkeep)
   Sur le web, ce fichier ne fait rien : le jeu garde ses pubs/achats simulés (window.MTPlatform).
   ============================================================ */
import '@fontsource/lilita-one/latin-400.css';
import { Capacitor } from '@capacitor/core';
import { AdMob, AdmobConsentStatus, RewardAdPluginEvents } from '@capacitor-community/admob';
import { Purchases } from '@revenuecat/purchases-capacitor';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App } from '@capacitor/app';

/* ----- À REMPLIR AVANT LA SORTIE (voir README > RevenueCat) ----- */
const CONFIG = {
  testing: true,                 // pubs de TEST Google ; passer à false en production
  adUnits: {                     // identifiants de TEST publiés par Google : à remplacer par ceux de Plushfort dans AdMob
    android: 'ca-app-pub-3940256099942544/5224354917',
    ios: 'ca-app-pub-3940256099942544/1712485313',
  },
  // Clés publiques du SDK du projet RevenueCat « Plushfort » (Projet > Clés API). Laissées vides : achats désactivés tant qu'elles manquent.
  revenuecat: { android: '', ios: '' },
  vipEntitlement: 'plushfort_plush_pass',      // « entitlement » RevenueCat du Plush Pass
  // id interne du jeu -> identifiant du produit dans Google Play / App Store (tous préfixés plushfort_)
  products: { starter: 'plushfort_starter_squad', gems_s: 'plushfort_gems_150', gems_l: 'plushfort_gems_600', vip: 'plushfort_plush_pass', piggy: 'plushfort_piggy_break' },
};

const platform = Capacitor.getPlatform();
const isNative = Capacitor.isNativePlatform();
const packages = {}, prices = {};
let adsReady = false;

async function init() {
  if (!isNative) return;
  try {
    const info = await AdMob.requestConsentInfo();
    if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) await AdMob.showConsentForm();
  } catch (e) { console.warn('[consent]', e); }
  try { await AdMob.initialize({ initializeForTesting: CONFIG.testing }); adsReady = true; } catch (e) { console.warn('[admob]', e); }
  try {
    const apiKey = CONFIG.revenuecat[platform];
    if (!apiKey) return;
    await Purchases.configure({ apiKey });
    const offerings = await Purchases.getOfferings();
    const list = (offerings.current && offerings.current.availablePackages) || [];
    for (const p of list) { packages[p.product.identifier] = p; prices[p.product.identifier] = p.product.priceString; }
  } catch (e) { console.warn('[revenuecat]', e); }
}

/* Résout true UNIQUEMENT si la récompense a été gagnée. */
async function showRewarded() {
  if (!isNative || !adsReady) return false;
  const handles = []; let rewarded = false, done;
  const finished = new Promise(r => { done = r; });
  try {
    const on = async (ev, fn) => handles.push(await AdMob.addListener(ev, fn));
    await on(RewardAdPluginEvents.Rewarded, () => { rewarded = true; });
    await on(RewardAdPluginEvents.Dismissed, () => done(rewarded));
    await on(RewardAdPluginEvents.FailedToLoad, () => done(false));
    await on(RewardAdPluginEvents.FailedToShow, () => done(false));
    await AdMob.prepareRewardVideoAd({ adId: CONFIG.adUnits[platform], isTesting: CONFIG.testing });
    await AdMob.showRewardVideoAd();
    return await finished;
  } catch (e) { console.warn('[rewarded]', e); return false; }
  finally { handles.forEach(h => { try { h.remove(); } catch (e) {} }); }
}

async function purchase(id) {
  const pkg = packages[CONFIG.products[id]];
  if (!pkg) return { ok: false, error: 'product unavailable' };
  try { await Purchases.purchasePackage({ aPackage: pkg }); return { ok: true }; }
  catch (e) { return { ok: false, cancelled: !!(e && e.userCancelled), error: String((e && e.message) || e) }; }
}

async function restore() {
  if (!isNative || !CONFIG.revenuecat[platform]) return { vip: false, starter: false };
  const { customerInfo } = await Purchases.restorePurchases();
  const bought = customerInfo.allPurchasedProductIdentifiers || [];
  return { vip: !!customerInfo.entitlements.active[CONFIG.vipEntitlement], starter: bought.includes(CONFIG.products.starter) };
}

/* Rappel quotidien : notification locale le lendemain à 18 h 30 (replanifiée à chaque partie). */
async function scheduleReminder() {
  if (!isNative) return false;
  try {
    let st = await LocalNotifications.checkPermissions();
    if (st.display === 'prompt' || st.display === 'prompt-with-rationale') st = await LocalNotifications.requestPermissions();
    if (st.display !== 'granted') return false;
    await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
    const at = new Date(); at.setDate(at.getDate() + 1); at.setHours(18, 30, 0, 0);
    const fr = window.PFI18N ? window.PFI18N.lang === 'fr' : /^fr/i.test(navigator.language || '');
    await LocalNotifications.schedule({ notifications: [{ id: 1, title: 'Plushfort', body: fr ? 'Ton cadeau du jour et la roue de la chance t\u2019attendent ! \uD83E\uDDF8' : 'Your daily gift and the Lucky Spin are waiting! \uD83E\uDDF8', schedule: { at, allowWhileIdle: true } }] });
    return true;
  } catch (e) { return false; }
}
window.MTPlatform = { isNative, scheduleReminder, init, showRewarded, purchase, restore, price: id => prices[CONFIG.products[id]] || null };
/* Bouton retour Android : pause en jeu, retour au menu ailleurs, quitte seulement depuis le menu. */
if (isNative) App.addListener('backButton', () => { if (!window.PFBack || !window.PFBack()) App.exitApp(); });
/* Version web : garde le jeu en mémoire pour y jouer sans connexion. */
if (!isNative && 'serviceWorker' in navigator && window.isSecureContext) addEventListener('load', () => {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => {
    const base = new URL('./', location.href).href, urls = performance.getEntriesByType('resource').map(x => x.name).filter(u => u.startsWith(base));
    if (r.active) r.active.postMessage({ keep: [base, ...new Set(urls)] });
  }, 6000)).catch(() => {});
});
init();
