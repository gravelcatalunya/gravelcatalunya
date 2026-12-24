// Gravel Catalunya · portada (menú, informació legal, properes sortides i contacte)
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);

  // La web no es pot mostrar dins d'una altra pàgina (evita que algú la incrusti per enganyar la gent)
  if (window.top !== window.self) {
    document.body.innerHTML = '<p style="padding:24px;font:16px system-ui">Obre la web a <a href="https://www.gravelcatalunya.com/" target="_top">www.gravelcatalunya.com</a>.</p>';
    return;
  }

  /* ---------- Menú del mòbil ---------- */
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const setMenu = (open) => { menu.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'Tanca el menú' : 'Obre el menú'); };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Informació legal (finestra) ---------- */
  const legal = $('#legal-modal');
  document.querySelectorAll('[data-legal]').forEach((b) => b.addEventListener('click', () => legal.showModal()));
  legal.querySelectorAll('[data-legal-close]').forEach((b) => b.addEventListener('click', () => legal.close()));
  legal.addEventListener('click', (e) => { if (e.target === legal) legal.close(); });   // clic fora del requadre

  /* ---------- Properes sortides, en directe des de l'app ---------- */
  const box = $('#rides');
  const LEV = ['Fàcil', 'Moderat', 'Difícil', 'Molt difícil', 'Només experts/es'];
  const LEVC = ['#2E9E5B', '#2B76C0', '#D9970F', '#CF4A22', '#14161D'];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tz = { timeZone: 'Europe/Madrid' };
  const fDay = new Intl.DateTimeFormat('ca', { ...tz, weekday: 'short' });
  const fNum = new Intl.DateTimeFormat('ca', { ...tz, day: 'numeric' });
  const fMon = new Intl.DateTimeFormat('ca', { ...tz, month: 'short' });
  const fHour = new Intl.DateTimeFormat('ca', { ...tz, hour: 'numeric', minute: '2-digit' });
  const fLong = new Intl.DateTimeFormat('ca', { ...tz, weekday: 'long', day: 'numeric', month: 'long' });
  const clean = (s) => s.replace(/\.$/, '').replace(/^de /, '');
  const num = (n, d = 0) => Number(n).toLocaleString('ca', { maximumFractionDigits: d });
  const SLUG = /^[a-z0-9-]{1,100}$/, IMG = /^[A-Za-z0-9/_.-]{1,200}$/;
  let base = '', key = '', timer = 0, last = '';

  const until = (d) => {
    const days = Math.round((new Date(new Date(d).toLocaleDateString('en-CA', tz)) - new Date(new Date().toLocaleDateString('en-CA', tz))) / 864e5);
    return days === 0 ? 'Avui' : days === 1 ? 'Demà' : days < 7 ? `D'aquí a ${days} dies` : '';
  };
  const card = (r) => {
    const d = new Date(r.date), soon = until(r.date);
    const img = r.image_path && IMG.test(r.image_path) ? `${base}/storage/v1/object/public/ride-images/${r.image_path.split('/').map(encodeURIComponent).join('/')}` : '';
    const lv = Math.max(0, Math.min(4, Number(r.difficulty) || 0));
    const facts = [r.distance_km ? `${num(r.distance_km, 1)} km` : '', r.elevation_gain ? `↗ ${num(r.elevation_gain)} m` : ''].filter(Boolean).join(' · ');
    const n = Number(r.signups_count) || 0;
    return `<a class="ride" href="sortides/#sortida-${r.slug}" aria-label="${esc(r.title)}, ${esc(fLong.format(d))}">
      <div class="ride-img">${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` : ''}
        <span class="ride-date"><small>${esc(clean(fDay.format(d)))}</small><b>${esc(fNum.format(d))}</b><small>${esc(clean(fMon.format(d)))}</small></span>
        ${soon ? `<span class="ride-soon">${esc(soon)}</span>` : ''}</div>
      <div class="ride-body">
        <p class="ride-when">${r.end_day ? 'Diversos dies · ' : ''}${esc(fHour.format(d))} h · ${esc(r.province || '')}</p>
        <h3>${esc(r.title)}</h3>
        ${r.start_place || facts ? `<p class="ride-meta">${esc([r.start_place, facts].filter(Boolean).join(' · '))}</p>` : ''}
        <div class="ride-foot">
          <span class="lvl" style="--c:${LEVC[lv]}"><span class="bars" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<i${i <= lv ? ' class="on"' : ''}></i>`).join('')}</span>${LEV[lv]}</span>
          <span class="who">${n ? `${num(n)} ${n === 1 ? 'inscrit/a' : 'inscrits/es'}` : 'Sigues la primera persona!'}</span>
        </div>
      </div></a>`;
  };
  const fallback = (msg) => {
    box.setAttribute('aria-busy', 'false');
    box.innerHTML = `<div class="ride-empty"><p>${msg}</p><a href="sortides/">Ves a l'apartat de sortides →</a></div>`;
  };
  // Dades estructurades (schema.org/Event) perquè els cercadors mostrin les properes sortides
  function seoEvents(rides) {
    try {
      const ev = rides.map((r) => ({
        '@type': 'Event', name: String(r.title).slice(0, 120),
        startDate: new Date(r.date).toISOString(),
        ...(r.end_day && /^\d{4}-\d{2}-\d{2}$/.test(r.end_day) ? { endDate: r.end_day } : {}),
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        isAccessibleForFree: true,
        location: { '@type': 'Place', name: String(r.start_place || r.province || 'Catalunya').slice(0, 120),
          address: { '@type': 'PostalAddress', addressRegion: String(r.province || ''), addressCountry: 'ES' } },
        organizer: { '@type': 'Organization', name: 'Gravel Catalunya', url: 'https://www.gravelcatalunya.com/' },
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR', availability: 'https://schema.org/InStock', url: `https://www.gravelcatalunya.com/sortides/sortida-${r.slug}` },
        url: `https://www.gravelcatalunya.com/sortides/sortida-${r.slug}`,
        ...(r.image_path && IMG.test(r.image_path) ? { image: [`${base}/storage/v1/object/public/ride-images/${r.image_path}`] } : {}),
      }));
      let tag = document.getElementById('ld-sortides');
      if (!tag) { tag = document.createElement('script'); tag.type = 'application/ld+json'; tag.id = 'ld-sortides'; document.head.appendChild(tag); }
      // JSON.stringify i «<» escapat: cap text de les sortides pot tancar l'etiqueta
      tag.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': ev }).replace(/</g, '\\u003c');
    } catch (e) { /* res: les dades estructurades són opcionals */ }
  }
  async function load() {
    if (!base) return;
    try {
      const now = new Date(Date.now() - 2 * 36e5).toISOString();   // les que han començat fa poc encara surten
      const q = 'select=slug,title,date,end_day,start_place,province,distance_km,elevation_gain,difficulty,image_path,signups_count'
        + `&review_status=eq.published&hidden=eq.false&cancelled=eq.false&is_collab=eq.false&date=gte.${encodeURIComponent(now)}&order=date.asc&limit=6`;
      const headers = { apikey: key };
      if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
      const res = await fetch(`${base}/rest/v1/rides?${q}`, { headers, cache: 'no-store' });
      if (!res.ok) throw new Error(res.status);
      const rides = (await res.json()).filter((r) => r && SLUG.test(r.slug) && r.title && !isNaN(new Date(r.date)));
      const html = rides.length ? rides.map(card).join('') : '';
      if (html === last && last) return;   // res no ha canviat: no es torna a pintar
      last = html;
      box.setAttribute('aria-busy', 'false');
      if (!rides.length) return fallback('Ara mateix no hi ha cap sortida prevista. Torna-hi aviat o crea\'n una de nova!');
      box.innerHTML = html;
      seoEvents(rides);
    } catch (e) {
      if (!last) fallback('No s\'han pogut carregar les sortides.');
    }
  }
  const start = () => {
    const c = window.GC_CONFIG || {};
    base = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(String(c.SUPABASE_URL || '').replace(/\/$/, '')) ? String(c.SUPABASE_URL).replace(/\/$/, '') : '';
    key = String(c.SUPABASE_ANON_KEY || '');
    if (!base || !key) return fallback('Consulta les properes sortides a l\'apartat de sortides.');
    // Es carreguen quan la secció és a prop de la pantalla, i s'actualitzen cada 2 minuts mentre la pàgina és visible
    const go = () => { load(); clearInterval(timer); timer = setInterval(() => { if (!document.hidden) load(); }, 120000); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '600px' });
      io.observe(box);
    } else go();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && last) load(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  /* ---------- Formulari de contacte ---------- */
  const form = $('#contact-form'), btn = $('#submit-btn'), ok = $('#form-success'), err = $('#form-error');
  const WORKER_URL = 'https://gravel-contact.gravelcatalunya.workers.dev';
  const showErr = (m) => { err.textContent = m; err.classList.remove('hidden'); };
  // Verificació anti-robots (Cloudflare Turnstile). Només es carrega quan algú comença a omplir el formulari.
  const TS_KEY = () => String((window.GC_CONFIG || {}).TURNSTILE_SITE_KEY || '');
  let tsToken = '', tsId = null, tsLoading = false, tsFailed = false;
  const tsLoad = () => {
    if (tsLoading || !/^[0-9A-Za-z_-]{10,100}$/.test(TS_KEY())) return;
    tsLoading = true;
    window.gcTurnstile = () => {
      tsId = window.turnstile.render('#cf-ts', {
        sitekey: TS_KEY(), language: 'ca', action: 'contacte',
        callback: (t) => { tsToken = t; }, 'expired-callback': () => { tsToken = ''; }, 'error-callback': () => { tsToken = ''; },
      });
    };
    const sc = document.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=gcTurnstile';
    sc.async = true; sc.onerror = () => { tsFailed = true; }; document.head.appendChild(sc);
  };
  form.addEventListener('focusin', tsLoad);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.classList.add('hidden');
    const honeypot = $('#honeypot').value;
    if (honeypot) { form.classList.add('hidden'); ok.classList.remove('hidden'); return; }
    const payload = { name: $('#name').value.trim(), email: $('#email').value.trim(), message: $('#message').value.trim(), honeypot, token: tsToken };
    if (!payload.name) { showErr('Escriu el teu nom.'); $('#name').focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) { showErr('Escriu un correu electrònic vàlid.'); $('#email').focus(); return; }
    if (payload.message.length < 5) { showErr('Escriu el missatge.'); $('#message').focus(); return; }
    if (/^[0-9A-Za-z_-]{10,100}$/.test(TS_KEY()) && !tsToken && !tsFailed) { tsLoad(); showErr('Espera un moment: estem comprovant que no ets un robot.'); return; }
    btn.disabled = true; btn.textContent = 'S\'està enviant…';
    try {
      const res = await fetch(WORKER_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.status === 429) throw new Error('massa');
      if (!res.ok) throw new Error(res.status);
      form.classList.add('hidden'); ok.classList.remove('hidden');
    } catch (e2) {
      showErr(e2.message === 'massa'
        ? 'Has enviat diversos missatges en poca estona. Espera uns minuts i torna-ho a provar.'
        : 'No s\'ha pogut enviar el missatge. Torna-ho a provar o escriu-nos a hola@gravelcatalunya.com');
      btn.disabled = false; btn.textContent = 'Envia el missatge →';
    } finally {
      tsToken = ''; if (tsId !== null && window.turnstile) window.turnstile.reset(tsId);
    }
  });
})();
