import { defineConfig } from 'vite';
// base './' : indispensable pour que l'app Capacitor (et GitHub Pages en sous-dossier) trouve ses fichiers
// Chaque build ajoute ?v=<date> aux scripts et images : le navigateur ne garde jamais une ancienne version en cache.
const V = Date.now().toString(36);
const bust = { name: 'cache-bust', transformIndexHtml: html => html.replace(/(src|href)="(\.\/game\/[^"]+\.js|assets\/[^"]+)"/g, '$1="$2?v=' + V + '"').replace('<script src="./game/content.js', '<script>window.__BUILD="' + V + '"</script>\n<script src="./game/content.js') };
export default defineConfig({ base: './', plugins: [bust], build: { outDir: 'dist', emptyOutDir: true } });
