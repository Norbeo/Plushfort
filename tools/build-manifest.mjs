// Liste les images présentes dans public/assets -> public/assets/manifest.json (lu par le jeu au démarrage)
import fs from 'node:fs'; import path from 'node:path';
const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '../public/assets');
fs.mkdirSync(dir, { recursive: true });
const files = fs.readdirSync(dir).filter(f => /\.(png|jpg)$/i.test(f)).sort();
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(files));
console.log('assets manifest:', files.length, 'images');
