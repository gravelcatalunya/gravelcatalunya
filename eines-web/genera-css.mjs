// Genera css/web.css a partir de les classes que fan servir index.html i js/portada.js (Tailwind CSS v4, sense CDN).
// Ús: node eines-web/genera-css.mjs   (des de la carpeta de la web; cal tenir instal·lat el paquet «tailwindcss»)
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const twBase = process.env.TW_DIR || dirname(require.resolve('tailwindcss/package.json'));
const { compile } = await import(join(twBase, 'dist/lib.mjs'));
const html = (await readFile('index.html', 'utf8')) + '\n' + (await readFile('js/portada.js', 'utf8').catch(() => ''));
const src = await readFile('eines-web/web.src.css', 'utf8');
const load = async (id, base) => {
  const p = id === 'tailwindcss' ? join(twBase, 'index.css') : id.startsWith('tailwindcss/') ? join(twBase, id.slice(12)) : join(base, id);
  return { path: p, base: dirname(p), content: await readFile(p, 'utf8') };
};
const c = await compile(src, { base: process.cwd(), loadStylesheet: load });
const candidates = [...new Set(html.split(/[\s"'`<>=]+/).filter((t) => t && t.length < 80))];
await writeFile('css/web.css', c.build(candidates));
console.log('css/web.css generat');
