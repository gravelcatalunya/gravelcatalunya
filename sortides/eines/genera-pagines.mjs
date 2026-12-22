// Genera una pàgina petita per a cada sortida (sortida-06-02-27.html, a la carpeta
// de l’app) amb les etiquetes que llegeixen WhatsApp, Telegram i les xarxes per
// mostrar la vista prèvia (títol, data i imatge). GitHub Pages la serveix també
// sense «.html»: /sortides/sortida-06-02-27. La pàgina redirigeix a la fitxa de l’app.
// S’esborren soles les pàgines de sortides esborrades, amagades o pendents, i les de sortides
// que ja han acabat (l’endemà; es pot canviar amb PAGES_KEEP_DAYS al workflow).
// Ús: node eines/genera-pagines.mjs <carpeta de l’app>
import { readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';

const dir = process.argv[2] || '.';
const cfg = await readFile(join(dir, 'js/config.js'), 'utf8');
const pick = (k) => (cfg.match(new RegExp(`${k}:\\s*'([^']*)'`)) || [])[1] || '';
const URL_ = process.env.SUPABASE_URL || pick('SUPABASE_URL');
const KEY = process.env.SUPABASE_ANON_KEY || pick('SUPABASE_ANON_KEY');
if (!URL_ || !KEY) { console.log('config.js no té les claus de Supabase: no es genera res.'); process.exit(0); }

// Quants dies es conserva la pàgina d'una sortida un cop acabada (PAGES_KEEP_DAYS; per defecte 1: l'endemà s'esborra)
const KEEP_DAYS = Math.max(0, Math.min(365, Number(process.env.PAGES_KEEP_DAYS ?? 1) || 0));
const since = new Date(Date.now() - (KEEP_DAYS + 40) * 864e5).toISOString();   // marge per a les de diversos dies
const res = await fetch(`${URL_}/rest/v1/rides?select=slug,slug_aliases,is_collab,end_day,title,date,start_place,province,distance_km,elevation_gain,difficulty,image_path,cancelled,description&date=gte.${since}&order=date.desc&limit=2000`, {
  headers: { apikey: KEY, Authorization: KEY.startsWith('eyJ') ? `Bearer ${KEY}` : undefined },
});
if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
const all = await res.json();
if (!Array.isArray(all)) throw new Error('Resposta inesperada de Supabase: no s’esborra res');
// Només les sortides que encara no han acabat (o que han acabat fa menys de KEEP_DAYS dies)
const limit = Date.now() - KEEP_DAYS * 864e5;
const ends = (r) => (r.end_day ? new Date(`${r.end_day}T23:59:59+01:00`) : new Date(new Date(r.date).getTime() + 12 * 36e5)).getTime();
const rides = all.filter((r) => ends(r) >= limit);

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LEV = ['Fàcil', 'Moderat', 'Difícil', 'Molt difícil', 'Només experts/es'];
const fmt = new Intl.DateTimeFormat('ca', { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
const dayFmt = new Intl.DateTimeFormat('ca', { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long' });
const hourFmt = new Intl.DateTimeFormat('ca', { timeZone: 'Europe/Madrid', hour: 'numeric', minute: '2-digit' });
// Sortides de diversos dies: «Del dissabte, 28 de maig al dilluns, 30 de maig · sortida a les 8:30»
const when = (r) => (r.end_day
  ? `Del ${dayFmt.format(new Date(r.date))} al ${dayFmt.format(new Date(r.end_day + 'T12:00:00Z'))} · sortida a les ${hourFmt.format(new Date(r.date))}`
  : fmt.format(new Date(r.date)));
const plain = (html) => String(html || '').replace(/<\/(p|li)>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const SLUG = /^[a-z0-9-]{1,100}$/;

const keep = new Set();
for (const r of rides) {
  if (!SLUG.test(r.slug)) continue;
  const img = r.image_path ? `${URL_}/storage/v1/object/public/ride-images/${r.image_path}` : 'https://www.gravelcatalunya.com/img/logo.png';
  const facts = [when(r), r.start_place || r.province,
    r.distance_km ? `${String(r.distance_km).replace('.', ',')} km` : '', r.elevation_gain ? `↗ ${r.elevation_gain} m` : '', LEV[r.difficulty] || ''].filter(Boolean).join(' · ');
  const title = `${r.cancelled ? 'ANUL·LADA · ' : ''}${r.title}`;
  const desc = `${facts}. ${plain(r.description)}`.slice(0, 280);
  const pre = r.is_collab ? 'esdeveniment-' : 'sortida-';   // els esdeveniments (Avantatges) tenen adreça pròpia
  const target = `./#${pre}${r.slug}`;
  const html = `<!doctype html>
<html lang="ca"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Gravel Catalunya</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Gravel Catalunya">
<meta property="og:locale" content="ca_ES">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="800">
<meta property="og:image:height" content="400">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<link rel="icon" href="https://www.gravelcatalunya.com/img/favicon.png" sizes="32x32">
<style>body{margin:0;font-family:system-ui,sans-serif;background:#F4F6F7;color:#14161D;display:grid;place-items:center;min-height:100vh}a{color:#00857B;font-weight:700}</style>
</head><body><p><a href="${esc(target)}">Obre ${r.is_collab ? 'l’esdeveniment' : 'la sortida'} «${esc(r.title)}»</a></p>
<script>location.replace(${JSON.stringify(target)});</script></body></html>
`;
  // La pàgina de l’identificador actual i, perquè els enllaços antics continuïn
  // funcionant, una per a cada identificador anterior (porten a la mateixa fitxa)
  for (const sl of [r.slug, ...(r.slug_aliases || [])]) {
    if (!SLUG.test(sl)) continue;
    // Esdeveniments: esdeveniment-….html (i també sortida-….html, perquè els enllaços d'abans funcionin)
    for (const file of r.is_collab ? [`esdeveniment-${sl}.html`, `sortida-${sl}.html`] : [`sortida-${sl}.html`]) {
      if (keep.has(file)) continue;
      keep.add(file);
      const path = join(dir, file);
      const old = await readFile(path, 'utf8').catch(() => '');
      if (old !== html) await writeFile(path, html);
    }
  }
}
// Només s’esborren les pàgines de sortides que ja no existeixen (cap altre fitxer de l’app)
const PAGE = /^(sortida|esdeveniment)-[a-z0-9-]{1,100}\.html$/;
const removed = [];
for (const f of await readdir(dir)) if (PAGE.test(f) && !keep.has(f)) { await unlink(join(dir, f)); removed.push(f); }
console.log(`Pàgines actuals: ${keep.size} · esborrades: ${removed.length}${removed.length ? ` (${removed.join(', ')})` : ''}`);
