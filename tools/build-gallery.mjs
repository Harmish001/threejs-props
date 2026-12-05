// Bundles gallery/main.js (+ three.js + the whole library) into ONE self-contained gallery.html.
// Open it by double-clicking: no server, no network. Usage: node tools/build-gallery.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = await build({ entryPoints: [join(root, 'gallery/main.js')], bundle: true, format: 'iife', minify: true, target: 'es2020', write: false, legalComments: 'none' });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(join(root, 'gallery/template.html'), 'utf8').replace('/*BUNDLE*/', () => js);
writeFileSync(join(root, 'gallery.html'), html);
console.log(`gallery.html written (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
