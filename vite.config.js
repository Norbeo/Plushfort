import { defineConfig } from 'vite';
// base './' : indispensable pour que l'app Capacitor (et GitHub Pages en sous-dossier) trouve ses fichiers
export default defineConfig({ base: './', build: { outDir: 'dist', emptyOutDir: true } });
