// Genera una pàgina per a cada sortida i esdeveniment (sortida-06-02-27.html o
// esdeveniment-06-02-27.html, a la carpeta de l’app). GitHub Pages la serveix també sense «.html».
// · És la mateixa web de sortides (index.html), que s’obre directament a la fitxa: qui recarrega la pàgina
//   o hi arriba des d’un enllaç veu la web completa, sense cap salt.
// · Porta les dades d’esdeveniment (schema.org/Event), perquè Google la pugui mostrar amb la data i el lloc.
// · Té les etiquetes que llegeixen WhatsApp, Telegram i les xarxes per a la vista prèvia.
// · Els identificadors antics redirigeixen a la pàgina bona.
// · Escriu també sitemap-sortides.xml amb totes les pàgines, perquè els cercadors les trobin.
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
const BASE = (process.env.PAGES_BASE || 'https://www.gravelcatalunya.com/sortides/').replace(/\/?$/, '/');
// JSON dins d'un <script>: sense «<» perquè cap text pugui tancar l'etiqueta
const ld = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
const paras = (html) => String(html || '').replace(/<\/(p|li|h\d)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .split(/\n+/).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 30);
const redirectPage = (to) => `<!doctype html>
<html lang="ca"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<link rel="canonical" href="${esc(to)}"><meta http-equiv="refresh" content="0;url=${esc(to)}">
<title>Gravel Catalunya</title></head><body><p><a href="${esc(to)}">Continua</a></p></body></html>
`;
// La pàgina base és l'index.html publicat: se'n canvia només la capçalera
const shell = await readFile(join(dir, 'index.html'), 'utf8');
if (!/<main id="app"[^>]*>/.test(shell) || !/<\/head>/i.test(shell)) throw new Error('index.html no té el format esperat: no es canvia res');
// Substitueix una etiqueta de la capçalera o, si no hi és, l'afegeix. (Les funcions eviten que un «$» del títol faci res estrany.)
const setTag = (h, re, tag) => (re.test(h) ? h.replace(re, () => tag) : h.replace(/<\/head>/i, (m) => `${tag}\n${m}`));
const meta = (h, attr, k, v) => setTag(h, new RegExp(`<meta ${attr}="${k}"[^>]*>`, 'i'), `<meta ${attr}="${k}" content="${esc(v)}">`);
const sitemap = [];

const keep = new Set();
for (const r of rides) {
  if (!SLUG.test(r.slug)) continue;
  const hasImg = !!r.image_path;
  const img = hasImg ? `${URL_}/storage/v1/object/public/ride-images/${r.image_path}` : 'https://www.gravelcatalunya.com/img/logo.png';
  const km = r.distance_km ? `${String(r.distance_km).replace('.', ',')} km` : '';
  const up = r.elevation_gain ? `${r.elevation_gain} m de desnivell` : '';
  const lev = LEV[r.difficulty] || '';
  const facts = [when(r), r.start_place || r.province, km, r.elevation_gain ? `↗ ${r.elevation_gain} m` : '', lev].filter(Boolean).join(' · ');
  const title = `${r.cancelled ? 'ANUL·LADA · ' : ''}${r.title}`;
  const desc = `${facts}. ${plain(r.description)}`.slice(0, 280);
  const pre = r.is_collab ? 'esdeveniment-' : 'sortida-';   // els esdeveniments (Avantatges) tenen adreça pròpia
  const canon = `${BASE}${pre}${r.slug}`;
  const app = `${BASE}#${pre}${r.slug}`;
  const place = [r.start_place, r.province].filter(Boolean).filter((t, i, l) => l.indexOf(t) === i).join(', ');
  const event = {
    '@context': 'https://schema.org', '@type': 'Event', name: r.title, url: canon,
    startDate: new Date(r.date).toISOString(),
    ...(r.end_day ? { endDate: r.end_day } : {}),
    eventStatus: r.cancelled ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: r.start_place || r.province || 'Catalunya',
      address: { '@type': 'PostalAddress', addressLocality: r.start_place || '', addressRegion: r.province || 'Catalunya', addressCountry: 'ES' } },
    image: [img], description: desc,
    organizer: { '@type': 'Organization', name: 'Gravel Catalunya', url: 'https://www.gravelcatalunya.com/' },
    ...(r.is_collab ? {} : { isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR', availability: 'https://schema.org/InStock', url: app } }),
  };
  const texts = paras(r.description);
  let html = setTag(shell, /<title>[^<]*<\/title>/i, `<title>${esc(title)} | Gravel Catalunya</title>`);
  html = setTag(html, /<link rel="canonical"[^>]*>/i, `<link rel="canonical" href="${esc(canon)}">`);
  html = meta(html, 'name', 'description', desc);
  html = meta(html, 'property', 'og:type', 'article');
  html = meta(html, 'property', 'og:url', canon);
  html = meta(html, 'property', 'og:title', title);
  html = meta(html, 'property', 'og:description', desc);
  html = meta(html, 'property', 'og:image', img);
  html = meta(html, 'name', 'twitter:card', 'summary_large_image');
  html = html.replace(/<\/head>/i, (m) => `<script type="application/ld+json">${ld(event)}</script>\n${m}`);
  // Sense JavaScript (alguns cercadors i lectors) es veu el contingut bàsic
  html = html.replace(/<main id="app"[^>]*>/, (m) => `${m}<noscript><div class="wrap"><h1>${esc(r.title)}</h1>
<p>${r.is_collab ? 'Esdeveniment' : 'Sortida social gratuïta'} · ${esc(when(r))}${place ? ` · ${esc(place)}` : ''}</p>
<p>${esc([km, up, lev && `Nivell: ${lev}`].filter(Boolean).join(' · '))}</p>${r.cancelled ? `<p><strong>${r.is_collab ? 'Aquest esdeveniment s’ha anul·lat.' : 'Aquesta sortida s’ha anul·lat.'}</strong></p>` : ''}
${texts.map((t) => `<p>${esc(t)}</p>`).join('')}</div></noscript>`);
  // Pàgina bona i, perquè els enllaços antics continuïn funcionant,
  // pàgines que hi redirigeixen: identificadors anteriors i, als esdeveniments, l'adreça «sortida-…»
  const files = [[`${pre}${r.slug}.html`, html]];
  for (const sl of [r.slug, ...(r.slug_aliases || [])]) {
    if (!SLUG.test(sl)) continue;
    for (const p2 of r.is_collab ? ['esdeveniment-', 'sortida-'] : ['sortida-']) {
      const f = `${p2}${sl}.html`; if (f !== files[0][0]) files.push([f, redirectPage(canon)]);
    }
  }
  sitemap.push(canon);
  for (const [file, content] of files) {
    if (keep.has(file)) continue;
    keep.add(file);
    const path = join(dir, file);
    const old = await readFile(path, 'utf8').catch(() => '');
    if (old !== content) await writeFile(path, content);
  }
}
// Mapa del lloc de les pàgines de sortides (sense dates de modificació: només canvia quan canvien les sortides)
const sm = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${esc(BASE)}</loc><changefreq>daily</changefreq><priority>0.9</priority></url>
${sitemap.map((u) => `  <url><loc>${esc(u)}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`).join('\n')}
</urlset>
`;
{ const smPath = join(dir, 'sitemap-sortides.xml'); const old = await readFile(smPath, 'utf8').catch(() => ''); if (old !== sm) await writeFile(smPath, sm); }
// Només s’esborren les pàgines de sortides que ja no existeixen (cap altre fitxer de l’app)
const PAGE = /^(sortida|esdeveniment)-[a-z0-9-]{1,100}\.html$/;
const removed = [];
for (const f of await readdir(dir)) if (PAGE.test(f) && !keep.has(f)) { await unlink(join(dir, f)); removed.push(f); }
console.log(`Pàgines actuals: ${keep.size} · esborrades: ${removed.length}${removed.length ? ` (${removed.join(', ')})` : ''}`);
