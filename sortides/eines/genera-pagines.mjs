// Genera una pàgina per a cada sortida i esdeveniment (sortida-06-02-27.html o
// esdeveniment-06-02-27.html, a la carpeta de l’app). GitHub Pages la serveix també sense «.html».
// · És una pàgina de veritat, amb el contingut visible i les dades d’esdeveniment (schema.org/Event):
//   Google la pot indexar i mostrar-la amb la data i el lloc als resultats.
// · Té les etiquetes que llegeixen WhatsApp, Telegram i les xarxes per a la vista prèvia.
// · Un botó porta a la fitxa de l’app per apuntar-s’hi. Els identificadors antics redirigeixen a la pàgina bona.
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
const CSS = `*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#F4F6F7;color:#14161D;line-height:1.55}
a{color:#00756C}.top{background:#14161D;padding:12px 20px}.top a{display:inline-flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-weight:800;letter-spacing:.04em;text-transform:uppercase;font-size:.85rem}
.top img{width:40px;height:40px}main{max-width:760px;margin:0 auto;padding:22px 18px 40px}
.hero{width:100%;height:auto;aspect-ratio:2/1;object-fit:cover;border-radius:20px;background:#00BAAD;display:block}
.kicker{margin:18px 0 4px;color:#00756C;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:.8rem}
h1{margin:0 0 6px;font-size:clamp(1.6rem,5vw,2.4rem);line-height:1.1}.place{margin:0;color:#4B5563}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0;padding:0;list-style:none}.chips li{padding:6px 12px;border:1px solid #D9DEE3;border-radius:999px;background:#fff;font-size:.9rem;font-weight:600}
.cancel{margin:16px 0 0;padding:12px 14px;border-radius:14px;background:#FFF0F0;border:1px solid #E03131;color:#8B1A1A;font-weight:700}
.cta{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 22px;border-radius:14px;font-weight:800;text-decoration:none;text-transform:uppercase;letter-spacing:.05em;font-size:.85rem}
.btn.p{background:#00BAAD;color:#06231F}.btn.s{background:#fff;color:#14161D;border:2px solid #D9DEE3}
.desc{background:#fff;border:1px solid #E4E7EB;border-radius:18px;padding:6px 20px}.desc p{margin:14px 0}
footer{max-width:760px;margin:0 auto;padding:0 18px 40px;color:#4B5563;font-size:.85rem}
@media (prefers-color-scheme:dark){body{background:#0E1015;color:#E9ECF1}.place,footer{color:#AAB2BF}.chips li,.desc{background:#171A21;border-color:#2A2F3A}.btn.s{background:#171A21;color:#E9ECF1;border-color:#2A2F3A}a,.kicker{color:#2EE6D6}.cancel{background:#3A1515;color:#FFD6D6}}`;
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
  const html = `<!doctype html>
<html lang="ca"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Gravel Catalunya</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canon)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${esc(canon)}">
<meta property="og:site_name" content="Gravel Catalunya">
<meta property="og:locale" content="ca_ES">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#14161D">
<link rel="icon" href="https://www.gravelcatalunya.com/img/favicon.png" sizes="32x32">
<style>${CSS}</style>
<script type="application/ld+json">${ld(event)}</script>
</head><body>
<header class="top"><a href="${esc(BASE)}"><img src="https://www.gravelcatalunya.com/img/logo.png" alt="" width="40" height="40">Gravel Catalunya</a></header>
<main>
${hasImg ? `<img class="hero" src="${esc(img)}" alt="" width="1200" height="600">` : ''}
<p class="kicker">${r.is_collab ? 'Esdeveniment' : 'Sortida social gratuïta'} · ${esc(when(r))}</p>
<h1>${esc(r.title)}</h1>
${place ? `<p class="place">📍 ${esc(place)}</p>` : ''}
<ul class="chips">${[km, up, lev && `Nivell: ${lev}`].filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
${r.cancelled ? `<p class="cancel">${r.is_collab ? 'Aquest esdeveniment s’ha anul·lat.' : 'Aquesta sortida s’ha anul·lat.'}</p>` : ''}
<div class="cta"><a class="btn p" href="${esc(app)}">${r.cancelled ? 'Veure-la a la web' : r.is_collab ? 'Més informació i avisos' : 'Apunta-t’hi a la web'}</a><a class="btn s" href="${esc(BASE)}">Totes les sortides</a></div>
${texts.length ? `<section class="desc">${texts.map((t) => `<p>${esc(t)}</p>`).join('')}</section>` : ''}
</main>
<footer>Gravel Catalunya · comunitat de gravel de Catalunya · <a href="https://www.gravelcatalunya.com/">gravelcatalunya.com</a></footer>
</body></html>
`;
  // Pàgina bona (amb contingut) i, perquè els enllaços antics continuïn funcionant,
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
