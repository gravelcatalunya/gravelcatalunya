// Capa de dades de demostració: imita Supabase però desa al navegador.
// Serveix per provar l’app sense configurar res.
window.createDemoStore = function () {
  const KEY = 'gc-sortides-demo-v15';
  const uid = () => Math.random().toString(36).slice(2, 10);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (days, h, m) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, m, 0, 0); return d.toISOString(); };
  const wait = (v) => new Promise((r) => setTimeout(() => r(v), 120));
  const listeners = [];

  function scene(a, b, h1, h2, h3, sun) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="800" height="400" fill="url(#s)"/><circle cx="590" cy="140" r="42" fill="${sun}"/><path d="M0 280 L110 200 L215 255 L345 145 L465 240 L575 172 L690 232 L800 192 V450 H0Z" fill="${h1}"/><path d="M0 333 Q200 273 400 320 T800 300 V450 H0Z" fill="${h2}"/><path d="M0 407 Q265 360 465 393 T800 380 V450 H0Z" fill="${h3}"/><path d="M345 450 C400 405 333 380 425 353 S533 327 506 318" stroke="#EFE6D2" stroke-width="8" fill="none" stroke-linecap="round" opacity=".9"/></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function synth(lat, lon, rKm, base, amp, seedN, loop = true) {
    const raw = [], n = 420, span = loop ? Math.PI * 2 : Math.PI * 1.55;
    for (let i = 0; i <= n; i++) {
      const a = (span * i) / n;
      const r = rKm * (1 + 0.28 * Math.sin(3 * a + seedN) + 0.12 * Math.sin(7 * a + seedN * 2) + 0.05 * Math.sin(17 * a));
      const la = lat + (r / 111) * Math.sin(a), lo = lon + (r / (111 * Math.cos(lat * Math.PI / 180))) * Math.cos(a) - (loop ? r / (111 * Math.cos(lat * Math.PI / 180)) : 0);
      const e = base + amp * (0.5 + 0.5 * Math.sin(2 * a + seedN)) + amp * 0.15 * Math.sin(9 * a + seedN);
      raw.push([la, lo, e]);
    }
    if (loop) raw.push(raw[0]);
    return window.GCTrack.fromPoints(raw);
  }

  // Mateix format d’adreça que genera la base de dades
  // Mateix format que la base de dades: 15-febrer-2027, 28-29-30-maig-2027, 1-al-7-juny-2027 (i -2, -3… si cal)
  const MSLUG = ['gener', 'febrer', 'marc', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
  const slugText = (dateIso, endDate) => {
    const a = new Date(dateIso); a.setHours(12, 0, 0, 0);
    const one = (x) => `${x.getDate()}-${MSLUG[x.getMonth()]}-${x.getFullYear()}`;
    if (!endDate) return one(a);
    const [y, m, d] = endDate.split('-').map(Number), b = new Date(y, m - 1, d, 12);
    const n = Math.round((b - a) / 864e5) + 1;
    if (n <= 1) return one(a);
    if (n > 4) {
      const sameM = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
      return `${a.getDate()}${sameM ? '' : '-' + MSLUG[a.getMonth()] + (a.getFullYear() !== b.getFullYear() ? '-' + a.getFullYear() : '')}-al-${one(b)}`;
    }
    let out = '', x = new Date(a);
    for (;;) {
      out += x.getDate();
      if (x.getDate() === b.getDate() && x.getMonth() === b.getMonth()) break;
      const nx = new Date(x); nx.setDate(x.getDate() + 1);
      if (nx.getMonth() !== x.getMonth()) out += '-' + MSLUG[x.getMonth()] + (nx.getFullYear() !== x.getFullYear() ? '-' + x.getFullYear() : '');
      out += '-'; x = nx;
    }
    return `${out}-${MSLUG[b.getMonth()]}-${b.getFullYear()}`;
  };
  const slugOf = (dateIso, endDate, taken) => {
    const base = slugText(dateIso, endDate);
    let c = base, n = 1; while (taken.includes(c)) c = `${base}-${++n}`; return c;
  };
  const ymd = (iso, plus) => { const d = new Date(iso); d.setDate(d.getDate() + plus); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  function seed() {
    const users = [
      { id: 'u1', name: 'Marta Puig', username: 'martagravel', email: 'marta@exemple.cat', role: 'admin', blocked: false },
      { id: 'u2', name: 'Jordi Vilà', username: 'jordi.pedals', email: 'jordi@exemple.cat', role: 'user', blocked: false },
      { id: 'u3', name: 'Laia Serra', username: 'laiaserra', email: 'laia@exemple.cat', role: 'user', blocked: false },
      { id: 'u4', name: 'Pau Roca', username: 'pau_roca', email: 'pau@exemple.cat', role: 'user', blocked: true },
    ];
    let k = 0; const r = (o) => Object.assign({ id: 'r' + (++k), participants: [], comments: [] }, o);
    const rides = [
      r({ date: iso(3, 8, 30), title: 'Gravel Osona i el Ter', description: '<p>Sortida social circular des de Vic resseguint el <strong>Ter</strong> per pistes amples i camins de pagès. Ritme tranquil, parada per esmorzar a mig matí.</p><p><strong>Què cal portar</strong></p><ul><li>Llums davanter i darrere: a l’hivern el sol marxa d’hora.</li><li>Recanvis bàsics i una càmera.</li><li>Esmorzar o diners per al bar.</li></ul>', image: scene('#9FD8D3', '#E8F6F4', '#5E8F7C', '#3F6E5E', '#2A4F43', '#FFF1C9'), organizerId: 'u2', track: 'https://www.komoot.com', trackData: synth(41.93, 2.255, 7.5, 480, 180, 1), start: 'Plaça Major, Vic', province: 'Barcelona', level: 1, participants: ['u2', 'u3'] }),
      r({ date: iso(7, 9, 0), title: 'Priorat entre vinyes i costers', description: '<p>Ruta per camins de vinya entre Falset, Gratallops i Porrera. Desnivell constant amb <strong>rampes curtes però dretes</strong>.</p><ol><li>Trobada a les 8:45 a la plaça.</li><li>Sortida puntual a les 9:00.</li><li>Dinar opcional a Porrera.</li></ol>', image: scene('#E9C9A0', '#F5E6D3', '#8C6A4F', '#6E5240', '#4E3A2E', '#FFF1CF'), organizerId: 'u1', track: 'https://www.komoot.com', trackData: synth(41.145, 0.82, 7, 300, 300, 2), start: 'Plaça de la Quartera, Falset', province: 'Tarragona', level: 2, participants: ['u1'] }),
      r({ date: iso(10, 8, 0), title: 'Garrotxa volcànica', description: 'Volta tranquil·la per la Fageda d’en Jordà i els volcans de Santa Margarida i el Croscat. Ideal per a qui comença amb el gravel.', image: scene('#B9D3C2', '#E8F0EA', '#6E8F5C', '#4E7342', '#35552E', '#F7F0C8'), organizerId: 'u3', track: 'https://www.komoot.com', trackData: synth(42.18, 2.49, 5, 430, 120, 3), start: 'Parc Nou, Olot', province: 'Girona', level: 0, participants: ['u3', 'u2', 'u1'] }),
      r({ date: iso(17, 7, 30), title: 'Serra del Montsec des d’Àger', description: 'Etapa llarga i exigent amb pujada per pista i baixada tècnica cap al pantà de Canelles. Aigua per a tot el dia: no hi ha fonts fiables.', image: scene('#A7B8D6', '#E4E9F2', '#7D7A86', '#5E5C68', '#403F49', '#FCE9C2'), organizerId: 'u2', track: 'https://www.komoot.com', start: 'Àger', cancelled: true, cancelReason: 'Previsió de pluja forta i vent a la serra. La tornarem a programar d’aquí a unes setmanes.', province: 'Lleida', level: 3 }),
      r({ date: iso(31, 8, 0), title: 'Pirinexus en tres etapes', description: 'Bikepacking per la Pirinexus amb nit a Prats de Molló. Cal portar alforges i sac de dormir. Ritme alt i molt desnivell: només amb experiència en rutes llargues.', image: scene('#C9D9EC', '#F1F5FA', '#7593AE', '#58758F', '#3D566C', '#FFFFFF'), organizerId: 'u1', track: '', trackSoon: true, start: 'Estació de Girona', province: 'Fora de Catalunya', level: 4 }),
      r({ date: iso(-9, 9, 0), title: 'Delta de l’Ebre en pla', description: 'Sortida de descoberta per les pistes dels arrossars i les llacunes.', image: scene('#F2D6A8', '#FBEEDC', '#B9A36A', '#8E8B54', '#6A7440', '#FFF6DE'), organizerId: 'u3', track: 'https://www.komoot.com', trackData: synth(40.72, 0.72, 6, 2, 4, 6), start: 'Deltebre', province: 'Tarragona', level: 0, participants: ['u3', 'u2'], comments: [{ id: 'c1', userId: 'u2', text: 'Quin vent de cara a la tornada! Bona sortida igualment.', at: iso(-8, 18, 0) }] }),
      r({ date: iso(-6, 8, 30), title: 'Collserola de punta a punta', description: 'Sortida social per les pistes de Collserola, de Sant Cugat a Vallvidrera.', image: scene('#C9D8B6', '#EEF3E6', '#7E9A5E', '#5E7A42', '#3F5A2E', '#F4F8EE'), organizerId: 'u1', track: 'https://www.komoot.com', trackData: synth(41.43, 2.1, 7, 300, 120, 8), start: 'Sant Cugat', province: 'Barcelona', level: 1, participants: ['u1', 'u2', 'u3'], absent: ['u3'], comments: [] }),
      r({ date: iso(-4, 8, 0), endDate: ymd(iso(-4, 8, 0), 1), title: 'Bikepacking per l’Empordà', description: 'Dos dies de bikepacking entre les Gavarres i la Costa Brava.', image: scene('#BFD7E6', '#EAF3F8', '#6E9AB4', '#4F7A94', '#33586E', '#F2F8FB'), organizerId: 'u2', track: 'https://www.komoot.com', trackData: synth(41.95, 3.0, 12, 100, 200, 9), start: 'Girona', province: 'Girona', level: 2, participants: ['u2', 'u1'], comments: [] }),
    ];
    rides[2].collab = true;
    // Exemples de moderació: una proposta pendent de revisió i una col·laboració amagada
    const pend = r({ date: iso(12, 9, 0), title: 'Volta pel Lluçanès', description: '<p>Primera proposta de la Laia: pistes tranquil·les entre Prats i Olost, amb parada a esmorzar.</p>', image: scene('#C9D8B6', '#EEF3E6', '#7E9A5E', '#5E7E45', '#405E30', '#FBF4D2'), organizerId: 'u3', track: 'https://www.komoot.com', trackData: synth(41.98, 2.08, 5, 650, 200, 4), start: 'Plaça Major, Prats de Lluçanès', province: 'Barcelona', level: 1, participants: ['u3'] });
    pend.reviewStatus = 'pending'; rides.push(pend);
    const hid = rides.find((x) => x.title.startsWith('Priorat')); if (hid) { hid.hidden = true; hid.collab = true; }
    rides[2].perks = { title: 'Avantatges per a la comunitat', partner: 'Taller de bicis d’exemple', note: 'Codi vàlid fins a final de mes a la botiga en línia. Un sol ús per persona.',
      items: [{ kind: 'code', label: 'Codi de descompte (10 %)', value: 'GRAVELCAT10' }, { kind: 'link', label: 'Botiga en línia', value: 'https://www.gravelcatalunya.com/' }, { kind: 'text', label: 'Avituallament', value: 'Cafè gratuït al punt de sortida per a la gent apuntada.' }] };
    const pir = rides.find((x) => x.title.startsWith('Pirinexus'));
    if (pir) {
      pir.endDate = ymd(pir.date, 2); pir.trackSoon = false; pir.track = 'https://www.komoot.com';
      pir.trackData = synth(42.0, 2.75, 14, 150, 500, 7, false); pir.trackTitle = 'Etapa 1: Girona – Olot';
      pir.extraTracks = [
        { title: 'Etapa 2: Olot – Prats de Molló', ...synth(42.25, 2.55, 13, 600, 700, 8, false) },
        { title: 'Etapa 3: Prats de Molló – Girona', ...synth(42.2, 2.95, 16, 300, 600, 9, false) },
      ].map(({ raw, ...x }) => x);
    }
    rides.forEach((x, i) => { x.slug = slugOf(x.date, x.endDate, rides.slice(0, i).map((y) => y.slug)); x.aliases = []; });
    const words = ['fill de puta', 'malparit', 'imbecil', 'idiota', 'subnormal', 'gilipolles', 'puta', 'hijo de puta', 'gilipollas', 'fuck', 'bitch', 'asshole', 'connard', 'salope', 'viagra', 'casino online'];
    return { users, rides, session: null, words, views: {} };
  }

  let S;
  let mfaPassed = true;   // en memòria; com a Supabase, en recarregar la pàgina la sessió verificada es manté
  try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { S = seed(); }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { throw new Error('El navegador no té prou espai per desar la imatge.'); }
  };
  const nameOf = (id) => S.users.find((u) => u.id === id)?.username || '';
  const current = () => S.users.find((u) => u.id === S.session) || null;
  const emit = (ev) => listeners.forEach((cb) => setTimeout(() => cb(ev), 0));
  const deny = (m) => { const e = new Error(m); e.code = '42501'; throw e; };
  const isPublic = (r) => (r.reviewStatus || 'published') === 'published' && !r.hidden;
  const canSee = (r) => isPublic(r) || isAdmin() || (active() && r.organizerId === active().id);
  const viewsOf = (id, withDays) => {
    const v = (S.views || {})[id] || {}, today = new Date(); let total = 0, last7 = 0, t = 0; const days = [];
    for (const [d, n] of Object.entries(v)) { total += n; const age = Math.floor((today - new Date(d + 'T12:00')) / 864e5); if (age < 7) last7 += n; if (age <= 0) t += n; }
    if (withDays) for (let i = 13; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); const k = d.toISOString().slice(0, 10); days.push({ day: k, views: v[k] || 0 }); }
    return { total, last7, today: t, days };
  };
  // Mateix filtre de comentaris que la base de dades (versió reduïda per a la demo)
  const modNorm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[0134578@$]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's' }[c]))
    .replace(/[^a-z0-9]+/g, ' ').replace(/([a-z])\1{2,}/g, '$1');
  const checkComment = (text, userId) => {
    if (isAdmin()) return;
    const t = ' ' + modNorm(text) + ' ';
    if ((S.words || []).some((w) => t.includes(' ' + w + ' '))) { const e = new Error('comment_blocked'); throw e; }
    if ((String(text).match(/(https?:\/\/|www\.)/gi) || []).length > 1 || /(.)\1{11,}/.test(text)) throw new Error('comment_spam');
    const recent = S.rides.flatMap((r) => r.comments).filter((c) => c.userId === userId && Date.now() - new Date(c.at) < 30 * 6e4);
    if (recent.some((c) => modNorm(c.text) === modNorm(text))) throw new Error('comment_duplicate');
  };
  const active = () => { const u = current(); return u && !u.blocked ? u : null; };
  // Historial de l'administració (a la demo es desa al navegador, amb uns quants exemples inicials)
  if (!S.log) {
    const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
    S.log = [
      { id: 1, at: ago(75), actor: 'martagravel', action: 'word_add', kind: 'word', label: 'casino online', detail: {} },
      { id: 2, at: ago(50), actor: 'martagravel', action: 'block', kind: 'user', targetId: 'u4', label: 'pau_roca', detail: {} },
      { id: 3, at: ago(28), actor: 'martagravel', action: 'collab_on', kind: 'ride', targetId: 'r3', label: 'Garrotxa volcànica', detail: {} },
      { id: 4, at: ago(27), actor: 'martagravel', action: 'perks', kind: 'perks', targetId: 'r3', label: 'Garrotxa volcànica', detail: { op: 'on' } },
      { id: 5, at: ago(6), actor: 'martagravel', action: 'hide', kind: 'ride', targetId: 'r2', label: 'Priorat entre vinyes i costers', detail: {} },
      { id: 6, at: ago(2), actor: 'martagravel', action: 'message', kind: 'ride', targetId: 'r1', label: 'Gravel Osona i el Ter', detail: { subject: 'Canvi del punt de trobada', recipients: 2 } },
    ];
    S.outbox = [];
  }
  // Missatges a les persones inscrites (còpia per a l'administració)
  if (!S.messages) S.messages = [
    { id: 2, at: new Date(Date.now() - 2 * 864e5).toISOString(), rideId: 'r1', rideTitle: 'Gravel Osona i el Ter', sender: 'jordi.pedals', role: 'organizer',
      subject: 'Canvi del punt de trobada', body: 'Hola! Quedem a les 8:30 a l’aparcament de l’estació en lloc de la plaça. Porteu llums, que fa fosca aviat.', recipients: 2 },
    { id: 1, at: new Date(Date.now() - 9 * 864e5).toISOString(), rideId: 'r2', rideTitle: 'Priorat entre vinyes i costers', sender: 'martagravel', role: 'admin',
      subject: 'Previsió de pluja', body: 'Si dissabte plou més del previst, la sortida s’ajorna una setmana. Ho confirmarem divendres.', recipients: 3 },
  ];
  // Establiments d'exemple (Avantatges)
  if (!S.shops) S.shops = [
    { id: 's1', announced: true, name: 'Pedals de Vic', benefit: '10% de descompte en recanvis i accessoris', description: 'Taller i botiga de bicicletes al centre de Vic. Revisions de gravel i bikepacking, i lloguer de bosses.', town: 'Vic', province: 'Barcelona', address: 'Carrer de la Riera, 12', web: 'https://www.gravelcatalunya.com', image: '', imagePath: '', active: true, code: 'GRAVELCAT10', how: 'Ensenya el codi a la botiga o fes-lo servir a la botiga en línia.' },
    { id: 's2', announced: true, name: 'Cafè del Camí', benefit: 'Cafè i entrepà per 6 €', description: 'Parada ciclista amb terrassa i aparcament de bicis just al costat de la Via Verda del Carrilet.', town: 'Girona', province: 'Girona', address: 'Plaça de l’Estació, 3', web: '', image: '', imagePath: '', active: true, code: '', how: 'Obre el teu perfil a l’app i ensenya’l a la barra: amb això n’hi ha prou.' },
  ];
  if (S.shops && !S.shopsTagged) {   // paraules clau de mostra (demo)
    S.shopsTagged = true;
    const T = { s1: ['tallers', 'botigues'], s2: ['cafès i restaurants'] };
    S.shops.forEach((x) => { if (!x.tags) x.tags = T[x.id] || []; });
    const more = [
      ['Bicis Garrotxa', 'Olot', 'Girona', '15% en lloguer de gravel', ['lloguer', 'tallers']],
      ['Forn de la Plaça', 'Vic', 'Barcelona', 'Coca de recapte gratis amb l’esmorzar', ['cafès i restaurants']],
      ['Cal Ciclista', 'Manresa', 'Barcelona', '10% en tota la botiga', ['botigues']],
      ['Hostal del Priorat', 'Falset', 'Tarragona', 'Garatge per a bicis i 10% a l’habitació', ['allotjament']],
      ['Fisio Pedal', 'Girona', 'Girona', 'Primera sessió a 30 €', ['salut i fisioteràpia']],
      ['Taller Sant Celoni', 'Sant Celoni', 'Barcelona', 'Revisió completa per 35 €', ['tallers']],
      ['Càmping Pirineu', 'La Seu d’Urgell', 'Lleida', 'Parcel·la amb 15% de descompte', ['allotjament']],
      ['Bar La Parada', 'Tortosa', 'Tarragona', 'Refresc gratis amb l’entrepà', ['cafès i restaurants']],
      ['Roba Ciclista Lleida', 'Lleida', 'Lleida', '12% en roba tècnica', ['botigues', 'roba']],
      ['Nutrició Endurance', 'Reus', 'Tarragona', '20% en barretes i gels', ['nutrició', 'botigues']],
      ['Masia del Camí', 'Ripoll', 'Girona', 'Esmorzar de forquilla a 9 €', ['cafès i restaurants', 'allotjament']],
      ['Bike Fit Barcelona', 'Barcelona', 'Barcelona', '25 € de descompte en l’estudi', ['salut i fisioteràpia']],
      ['Lloguer Delta', 'Deltebre', 'Tarragona', 'Segona hora de lloguer gratis', ['lloguer']],
    ];
    more.forEach(([name, town, province, benefit, tags], i) => S.shops.push({ id: 'sx' + i, announced: true, name, town, province, benefit, tags, description: '', address: '', web: '', code: 'GRAVELCAT', how: 'Ensenya aquest codi.', active: true }));
  }
  const logAdd = (action, kind, targetId, label, detail = {}) => {
    const u = active(); if (!u || u.role !== 'admin') return;
    S.log.push({ id: (S.log.reduce((m, x) => Math.max(m, x.id), 0) || 0) + 1, at: new Date().toISOString(), actor: u.username, action, kind, targetId, label: String(label || '').slice(0, 140), detail });
  };
  // Notificacions de la demo (a Supabase les crea la base de dades)
  const notifPush = (userIds, n) => {
    S.notifs = S.notifs || [];
    [...new Set(userIds)].forEach((u) => { if (u && !S.users.find((x) => x.id === u)?.blocked) S.notifs.unshift({ id: (S.notifs[0]?.id || 0) + 1, user: u, at: new Date().toISOString(), read: false, info: {}, actor: '', title: '', link: '', ...n }); });
    S.notifs = S.notifs.filter((x) => Date.now() - new Date(x.at) < 60 * 864e5).slice(0, 500);
  };
  const isAdmin = () => active()?.role === 'admin';
  // Període de publicació dels avantatges (programats)
  const liveWin = (x) => (!x.startsAt || new Date(x.startsAt) <= new Date()) && (!x.endsAt || new Date(x.endsAt) > new Date());
  // Notificacions d'exemple per a la demo
  if (!S.notifs) {
    S.notifs = []; let id = 0; const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
    const fut = S.rides.filter((r) => new Date(r.date) > new Date() && !r.collab && !r.cancelled);
    const past = S.rides.find((r) => r.comments.length) || S.rides[0];
    S.users.forEach((u) => {
      const add = (n) => S.notifs.push({ id: ++id, user: u.id, read: false, info: {}, actor: '', ...n });
      if (fut[0]) add({ kind: 'new_ride', title: fut[0].title, link: '#sortida-' + fut[0].slug, at: ago(2), info: { province: fut[0].province } });
      if (fut[1]) add({ kind: 'changed', title: fut[1].title, link: '#sortida-' + fut[1].slug, at: ago(20), info: { place: fut[1].start || '' } });
      add({ kind: 'comment', title: past.title, actor: u.id === 'u1' ? 'jordi.pedals' : 'martagravel', link: '#sortida-' + past.slug, at: ago(5), info: { text: 'Hi haurà lloc per aparcar a prop del punt de sortida?' } });
      add({ kind: 'new_shop', title: 'Cafè del Camí', link: '#avantatges', at: ago(50), read: true, info: { benefit: 'Cafè i entrepà per 6 €' } });
    });
    S.notifs.sort((a, b) => new Date(b.at) - new Date(a.at));
  }

  const RESERVED = (u) => /(^|[._])(admin|administracio|administrador|moderador|moderacio|suport|oficial|staff|root)([._]|$)/.test(u) || u.replace(/[._]/g, '').includes('gravelcatalunya');
  const demoSurface = (r) => {
    let h = 0; for (const ch of r.id + r.title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) / 16777216; };
    const tracks = [r.trackData, ...(r.extraTracks || [])].map((t) => {
      const m = Math.round((t.km || 10) * 1000), a = 0.08 + rnd() * 0.3, c = rnd() < 0.5 ? rnd() * 0.15 : 0, nd = rnd() * 0.05;
      const o = { asfalt: Math.round(m * a), corriol: Math.round(m * c), nd: Math.round(m * nd) }; o.pista = m - o.asfalt - o.corriol - o.nd; return o;
    });
    const total = { asfalt: 0, pista: 0, corriol: 0, nd: 0 }; tracks.forEach((t) => Object.keys(total).forEach((k) => { total[k] += t[k]; }));
    return { at: new Date().toISOString(), tracks, total };
  };
  const mapRide = (r) => ({
    id: r.id, slug: r.slug, date: r.date, endDate: r.endDate || null, title: r.title, description: r.description, imagePath: r.image, image: r.image,
    organizerId: r.organizerId, organizerName: nameOf(r.organizerId), track: r.track, start: r.start || '',
    province: r.province, level: r.level, count: r.collab ? 0 : r.participants.length, trackSoon: !!r.trackSoon, trackOnlyHere: !!r.trackOnlyHere, cancelled: !!r.cancelled, cancelReason: r.cancelReason || '',
    thumb: r.trackData ? window.GCTrack.thumbPath(r.trackData) : '',
    trackData: r.trackData || null, trackTitle: r.trackTitle || '', extraTracks: (r.extraTracks || []).map((x) => ({ ...x, gpxUrl: '' })),
    surface: r.surface || null, surfaceState: r.trackData ? (r.surface ? 'done' : 'pending') : 'none',
    km: r.trackData ? Math.round([r.trackData, ...(r.extraTracks || [])].reduce((n, x) => n + (x.km || 0), 0) * 10) / 10 : null,
    up: r.trackData ? [r.trackData, ...(r.extraTracks || [])].reduce((n, x) => n + (x.up || 0), 0) : null,
    hasPerks: !!r.perks && liveWin(r.perks), collab: !!r.collab,
    commentsOn: r.commentsOn == null ? !r.collab : !!r.commentsOn,
    reviewStatus: r.reviewStatus || 'published', reviewNote: r.reviewNote || '', hidden: !!r.hidden,
  });

  return {
    mode: 'demo',
    demoAccounts: () => S.users.map((u) => ({ ...u })),
    async demoSignIn(id) { S.session = id; mfaPassed = false; save(); emit('SIGNED_IN'); },
    resetDemo() { S = seed(); save(); emit('SIGNED_OUT'); },
    async me() { const u = current(); return wait(u ? { notifyProvinces: [], notifyComments: true, ...u, since: u.since || '2024-03-12T10:00:00Z' } : null); },
    onAuth(cb) { listeners.push(cb); },
    async usernameAvailable(u) { return wait(/^[a-z0-9_.]{3,20}$/.test(u) && !RESERVED(u) && !S.users.some((x) => x.username === u)); },
    async signUp({ name, username, email }) {
      if (S.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new Error('Ja hi ha un compte amb aquest correu.');
      if (S.users.some((u) => u.username === username)) throw new Error('username_taken');
      const u = { id: uid(), name, username, email, role: 'user', blocked: false, privacyAcceptedAt: new Date().toISOString() };
      S.users.push(u); S.session = u.id; save(); emit('SIGNED_IN');
      return { needsConfirmation: false };
    },
    async signIn(email) {
      const u = S.users.find((x) => x.email.toLowerCase() === email.toLowerCase());
      if (!u) throw new Error('Invalid login credentials');
      S.session = u.id; save(); emit('SIGNED_IN');
    },
    async updateProfile(id, patch) {
      if (patch.username && S.users.some((u) => u.username === patch.username && u.id !== id)) throw new Error('username_taken');
      if (patch.username && RESERVED(patch.username) && current()?.role !== 'admin' && patch.username !== current()?.username) throw new Error('username_reserved');
      Object.assign(S.users.find((u) => u.id === id), patch); save(); return wait();
    },
    async deleteAccount() {
      const me = current(); if (!me) deny('Cal haver entrat.');
      if (me.role === 'admin' && !S.users.some((u) => u.role === 'admin' && u.id !== me.id && !u.blocked)) throw new Error('last_admin');
      S.rides.forEach((r) => {
        r.participants = r.participants.filter((p) => p !== me.id);
        r.comments = r.comments.filter((c) => c.userId !== me.id);
        if (r.organizerId === me.id) r.organizerId = null;
      });
      S.users = S.users.filter((u) => u.id !== me.id); S.session = null; save(); emit('SIGNED_OUT'); return wait();
    },
    async resetPassword() { return wait(); },
    async setPassword() { return wait(); },
    async signOut() { S.session = null; mfaPassed = false; save(); emit('SIGNED_OUT'); },
    // Verificació en dos passos simulada: el codi de la demostració és 123456
    async mfaState() {
      const on = !!(S.session && (S.mfa || {})[S.session]);
      return { enrolled: on, need: on && !mfaPassed, factorId: on ? 'demo' : null };
    },
    async mfaFactor() { return S.session && (S.mfa || {})[S.session] ? { id: 'demo' } : null; },
    async mfaEnroll() {
      const qr = 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" shape-rendering="crispEdges"><rect width="21" height="21" fill="#fff"/>' +
        Array.from({ length: 21 * 21 }, (_, i) => ((i * 7919 + (i >> 3) * 31) % 5 < 2 ? `<rect x="${i % 21}" y="${Math.floor(i / 21)}" width="1" height="1"/>` : '')).join('') + '</svg>';
      return wait({ factorId: 'demo-new', qr, secret: 'JBSWY3DPEHPK3PXP' });
    },
    async mfaVerify(factorId, code) {
      if (code !== '123456') { const e = new Error('Invalid TOTP code entered'); e.code = 'mfa_verification_failed'; throw e; }
      if (factorId === 'demo-new') { S.mfa = { ...(S.mfa || {}), [S.session]: true }; save(); }
      mfaPassed = true; emit('MFA_CHALLENGE_VERIFIED'); return wait();
    },
    async mfaCancel() { return wait(); },
    async mfaDisable() { if (S.mfa) delete S.mfa[S.session]; save(); return wait(); },

    async listRides() { return wait(S.rides.filter(isPublic).map(mapRide).sort((a, b) => new Date(a.date) - new Date(b.date))); },
    async moderation() { return wait(S.rides.filter((r) => !isPublic(r)).map(mapRide).sort((a, b) => new Date(a.date) - new Date(b.date))); },
    async myUnpublished(userId) { return wait(S.rides.filter((r) => r.organizerId === userId && (r.reviewStatus || 'published') !== 'published').map(mapRide)); },
    async pendingCount() { return isAdmin() ? S.rides.filter((r) => r.reviewStatus === 'pending').length : 0; },
    async reviewRide(id, approve, note) {
      if (!isAdmin()) deny('Només l’administració pot revisar sortides.');
      const r = S.rides.find((x) => x.id === id); r.reviewStatus = approve ? 'published' : 'rejected'; r.reviewNote = approve ? '' : note || '';
      logAdd(approve ? 'approve' : 'reject', 'ride', id, r.title, !approve && note ? { note } : {}); save(); return wait();
    },
    async setHidden(id, hidden) {
      if (!isAdmin()) deny('Només l’administració pot canviar-ho.');
      const r = S.rides.find((x) => x.id === id); if (!!r.hidden !== !!hidden) logAdd(hidden ? 'hide' : 'show', 'ride', id, r.title);
      r.hidden = !!hidden; save(); return wait();
    },
    async trackView(id) {
      const r = S.rides.find((x) => x.id === id); if (!r || !isPublic(r) || isAdmin() || r.organizerId === active()?.id) return;
      const d = new Date().toISOString().slice(0, 10); S.views = S.views || {}; S.views[id] = S.views[id] || {}; S.views[id][d] = (S.views[id][d] || 0) + 1; save();
    },
    async rideViews(id) { return wait(viewsOf(id, true)); },
    async allViews() { return wait(Object.fromEntries(S.rides.map((r) => [r.id, viewsOf(r.id, false)]))); },
    async listWords() { return wait([...(S.words || [])].sort()); },
    async addWord(w) { if (!isAdmin()) deny('No permès.'); const n = modNorm(w).trim(); if (n.length < 2) deny('Paraula massa curta.'); if (!(S.words || []).includes(n)) logAdd('word_add', 'word', null, n); S.words = [...new Set([...(S.words || []), n])]; save(); return wait(); },
    async removeWord(w) { if (!isAdmin()) deny('No permès.'); logAdd('word_remove', 'word', null, w); S.words = (S.words || []).filter((x) => x !== w); save(); return wait(); },
    async getRide(key, loggedIn) {
      const r = S.rides.find((x) => x.slug === key || x.id === key) || S.rides.find((x) => (x.aliases || []).includes(key));
      if (!r || !canSee(r)) return wait(null);
      // A la demo el ferm és d'exemple (a l'app real es calcula amb OpenStreetMap en triar el GPX)
      if (r.trackData && !r.surface) { r.surface = demoSurface(r); try { save(); } catch (e) { /* si el navegador va ple, es queda només en memòria */ } }
      const ride = mapRide(r);
      // Esdeveniments: ningú (fora de l'administració) veu qui hi està interessat, només si ho està ell/a
      ride.participants = loggedIn ? r.participants.filter((p) => !r.collab || isAdmin() || p === S.session).map((p) => ({ id: p, name: nameOf(p), absent: (r.absent || []).includes(p) })) : [];
      ride.comments = loggedIn && (ride.commentsOn || isAdmin()) ? r.comments.map((c) => ({ ...c, name: nameOf(c.userId) })) : [];
      ride.medalCounts = {};
      if (loggedIn && !((S.settings || {}).medals?.enabled === false)) {
        await Promise.all([...new Set([...r.participants, ...r.comments.map((c) => c.userId)])].map(async (id) => {
          const u = S.users.find((x) => x.id === id); if (!u || u.blocked) return;
          const m = await this.userMedals(u.username); ride.medalCounts[id] = m ? m.medals.filter((x) => x.earned).length : 0;
        }));
      }
      ride.perks = r.perks && (isAdmin() || (active() && liveWin(r.perks))) ? JSON.parse(JSON.stringify(r.perks)) : null;
      return wait(ride);
    },
    async uploadImage(blob) {
      return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
    },
    async removeImage() {},
    async uploadGpx() { return null; },   // a la demostració el GPX es genera a partir del track simplificat
    async removeGpx() {},
    async adminStats(period = '12m') {
      if (!isAdmin()) deny('Només per a l’administració.');
      const now = new Date(), cy = now.getFullYear(), rr = S.rides.filter((r) => !r.cancelled && (r.reviewStatus || 'published') === 'published');
      const firstY = cy - 3;   // la demo s'inventa tres anys d'història
      let start, n;
      if (/^\d{4}$/.test(period)) { start = new Date(+period, 0, 1); n = 12; }
      else if (period === 'all') { start = new Date(firstY, 0, 1); n = (cy - firstY) * 12 + now.getMonth() + 1; }
      else { period = '12m'; start = new Date(cy, now.getMonth() - 11, 1); n = 12; }
      const months = Array.from({ length: n }, (_, i) => new Date(start.getFullYear(), start.getMonth() + i, 1)).map((d) => {
        const e = new Date(d.getFullYear(), d.getMonth() + 1, 1), inM = rr.filter((r) => new Date(r.date) >= d && new Date(r.date) < e);
        const k = d.getFullYear() * 12 + d.getMonth(), seed = (k * 7 + 3) % 9, grow = 1 + (d.getFullYear() - firstY) * 0.35;   // dades d’exemple
        const fake = d < new Date(cy, now.getMonth() + 1, 1);
        return { month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
          rides: inM.length || (fake ? Math.round((seed % 5 + 2) * grow) : 0), signups: inM.reduce((t, r) => t + r.participants.length, 0) || (fake ? Math.round((seed * 4 + 9) * grow) : 0),
          people: new Set(inM.flatMap((r) => r.participants)).size || (fake ? Math.round((seed * 3 + 7) * grow) : 0), newUsers: fake ? Math.round((seed % 4 + 1) * grow) : 0 };
      });
      const yrs = {}; months.forEach((m) => { const y = +m.month.slice(0, 4); yrs[y] = yrs[y] || { year: y, rides: 0, signups: 0, people: 0, newUsers: 0 }; ['rides', 'signups', 'newUsers'].forEach((k) => { yrs[y][k] += m[k]; }); yrs[y].people = Math.max(yrs[y].people, Math.round(m.people * 2.4)); });
      const prov = {}; rr.forEach((r) => { prov[r.province] = prov[r.province] || { province: r.province, rides: 0, signups: 0 }; prov[r.province].rides++; prov[r.province].signups += r.participants.length; });
      const org = {}; rr.forEach((r) => { const nm = nameOf(r.organizerId); if (!nm) return; org[nm] = org[nm] || { username: nm, rides: 0, signups: 0 }; org[nm].rides++; org[nm].signups += r.participants.length; });
      return wait({ period, months, years: Object.values(yrs), available: [cy, cy - 1, cy - 2, cy - 3],
        provinces: Object.values(prov).sort((a, b) => b.rides - a.rides), organizers: Object.values(org).sort((a, b) => b.rides - a.rides),
        totals: { users: S.users.length, newUsers: months.reduce((t, m) => t + m.newUsers, 0), rides: months.reduce((t, m) => t + m.rides, 0), signups: months.reduce((t, m) => t + m.signups, 0), cancelled: S.rides.filter((r) => r.cancelled).length,
          km: rr.filter((r) => new Date(r.date) < now).reduce((t, r) => t + (r.trackData?.km || 0), 0) } });
    },
    // Medalles de l'any: el mateix càlcul que fa la base de dades
    async userMedals(username, year = null) {
      if (!active()) deny('Cal haver entrat.');
      const u = S.users.find((x) => x.username === username && (!x.blocked || isAdmin())); if (!u) return wait(null);
      const y = year || new Date().getFullYear(), now = new Date();
      const valid = S.rides.filter((r) => (r.reviewStatus || 'published') === 'published' && !r.hidden && !r.cancelled && !r.collab
        && new Date(r.date) <= now && new Date(r.date).getFullYear() === y);
      const went = (r, id) => r.participants.includes(id) && !(r.absent || []).includes(id);
      const part = valid.filter((r) => went(r, u.id));
      const days = (r) => (r.endDate ? Math.round((new Date(r.endDate) - new Date(r.date.slice(0, 10))) / 864e5) + 1 : 1);
      const km = Math.round(part.reduce((t, r) => t + Math.min(r.trackData?.km || 0, 300 * days(r)), 0));
      const org = valid.filter((r) => r.organizerId === u.id && r.participants.some((p) => p !== u.id && went(r, p))).length;
      const prov = new Set(part.map((r) => r.province).filter((p) => ['Barcelona', 'Girona', 'Lleida', 'Tarragona'].includes(p))).size;
      const vals = { debutant: [part.length, 1], rodador: [part.length, 5], pioner: [org, 1], guia: [org, 5], tracador: [org, 10], referent: [org, 15],
        bikepacker: [part.filter((r) => r.endDate).length, 1], rodamon: [prov, 4], volta: [km, 1000] };
      S.medalOv = S.medalOv || {};
      return wait({ year: y, medals: Object.entries(vals).map(([code, [base, goal]]) => {
        let o = S.medalOv[`${u.id}|${y}|${code}`]; if (typeof o === 'string') o = { state: o, adjust: 0 };
        const adj = o?.adjust || 0, progress = Math.max(0, base + adj), st = o?.state === 'grant' || o?.state === 'revoke' ? o.state : null;
        const m = { code, progress, goal, earned: st ? st === 'grant' : progress >= goal };
        return isAdmin() ? { ...m, override: st, adjust: adj, base } : m;
      }) });
    },
    async setMedal(username, year, code, state) {
      if (!isAdmin()) deny('No permès.');
      const u = S.users.find((x) => x.username === username); if (!u) deny('Aquest perfil no existeix');
      S.medalOv = S.medalOv || {}; const k = `${u.id}|${year}|${code}`;
      let o = S.medalOv[k]; if (typeof o === 'string') o = { state: o, adjust: 0 };
      o = { adjust: 0, ...(o || {}), state };
      if (o.state === 'auto' && !o.adjust) delete S.medalOv[k]; else S.medalOv[k] = o;
      logAdd('medal_set', 'medal', u.id, u.username, { year, code, state }); save(); return wait();
    },
    async notifCounts() {
      const me = current(); if (!me) return wait({ all: 0, messages: 0 });
      const mine = (S.notifs || []).filter((x) => x.user === me.id && !x.read);
      return wait({ all: mine.length, messages: mine.filter((x) => x.kind === 'message').length });
    },
    async notifList(limit = 40) { const me = current(); return wait(me ? (S.notifs || []).filter((x) => x.user === me.id).slice(0, limit).map((x) => ({ ...x })) : []); },
    async notifRead(ids = null, kind = null) {
      const me = current(); (S.notifs || []).forEach((x) => { if (x.user === me?.id && (!ids || ids.includes(x.id)) && (!kind || x.kind === kind)) x.read = true; }); save(); return wait();
    },
    async medalsCheck() {
      const me = active(); if (!me || (S.settings || {}).medals?.enabled === false) return wait(0);
      const y = new Date().getFullYear(), m = await this.userMedals(me.username); if (!m) return 0;
      S.medalAwards = S.medalAwards || {}; let n = 0;
      m.medals.filter((x) => x.earned).forEach((x) => { const k = `${me.id}|${y}|${x.code}`; if (!S.medalAwards[k]) { S.medalAwards[k] = 1; n++; notifPush([me.id], { kind: 'medal', title: x.code, link: '#compte', info: { code: x.code, year: y } }); } });
      if (n) save(); return n;
    },
    async myRideMessages(meId) {
      const mine = new Set(S.rides.filter((r) => r.participants.includes(meId) || r.organizerId === meId).map((r) => r.id));
      return wait(S.messages.filter((x) => mine.has(x.rideId)).map((x) => { const r = S.rides.find((y) => y.id === x.rideId); return { ...x, slug: r?.slug || '', rideTitle: r?.title || x.rideTitle, rideDate: r?.date || null }; }));
    },
    async adjustMedal(username, year, code, progress) {
      if (!isAdmin()) deny('No permès.');
      const u = S.users.find((x) => x.username === username); if (!u) deny('Aquest perfil no existeix');
      const cur = (await this.userMedals(username, year)).medals.find((m) => m.code === code); if (!cur) deny('medalla no vàlida');
      S.medalOv = S.medalOv || {}; const k = `${u.id}|${year}|${code}`;
      let o = S.medalOv[k]; if (typeof o === 'string') o = { state: o, adjust: 0 };
      o = { state: 'auto', ...(o || {}), adjust: progress - cur.base };
      if (o.state === 'auto' && !o.adjust) delete S.medalOv[k]; else S.medalOv[k] = o;
      logAdd('medal_set', 'medal', u.id, u.username, { year, code, state: 'adjust', from: cur.progress, to: progress }); save(); return wait();
    },
    async setAbsent(rideId, userId, absent) {
      const me = active(), r = S.rides.find((x) => x.id === rideId);
      if (!me || !r || new Date(r.date) > new Date() || !(isAdmin() || r.organizerId === me.id)) deny('No permès.');
      r.absent = (r.absent || []).filter((p) => p !== userId); if (absent) r.absent.push(userId);
      save(); return wait();
    },
    async profileStats(username) {
      if (!active()) deny('Cal haver entrat.');
      const u = S.users.find((x) => x.username === username && !x.blocked); if (!u) return wait(null);
      const now = new Date(), mine = S.rides.filter((r) => !r.cancelled && r.participants.includes(u.id));
      const done = mine.filter((r) => new Date(r.date) < now && !(r.absent || []).includes(u.id)).sort((a, b) => new Date(b.date) - new Date(a.date));
      const provinces = {}; done.forEach((r) => { provinces[r.province] = (provinces[r.province] || 0) + 1; });
      return wait({ username: u.username, since: u.since || '2024-03-12T10:00:00Z', done: done.length,
        km: done.reduce((n, r) => n + (r.trackData?.km || 0), 0), up: done.reduce((n, r) => n + (r.trackData?.up || 0), 0),
        organized: S.rides.filter((r) => r.organizerId === u.id && !r.cancelled && new Date(r.date) < now).length, provinces,
        recent: done.slice(0, 12).map((r) => ({ slug: r.slug, title: r.title, date: r.date, km: r.trackData?.km || null, level: r.level })),
        upcoming: mine.filter((r) => new Date(r.date) >= now).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 6).map((r) => ({ slug: r.slug, title: r.title, date: r.date })) });
    },
    async saveRide(d, id, meId) {
      const u = active(); if (!u) deny('Has d’entrar per fer això.');
      const fields = { date: new Date(d.date).toISOString(), endDate: d.endDate || null, title: d.title, description: d.description, image: d.imagePath, organizerId: d.organizerId, track: d.trackSoon || d.trackOnlyHere ? '' : d.track, trackSoon: !!d.trackSoon, trackOnlyHere: !!d.trackOnlyHere, trackData: d.trackData || null, trackTitle: d.trackData ? d.trackTitle || '' : '', extraTracks: d.trackData ? (d.extraTracks || []).map(({ gpxPath, gpxUrl, raw, ...x }) => x) : [], start: d.start, province: d.province, level: d.level };
      if (id) {
        const r = S.rides.find((x) => x.id === id);
        if (!isAdmin() && r.organizerId !== u.id) deny('No pots editar aquesta sortida.');
        if (!isAdmin()) fields.organizerId = r.organizerId;
        fields.collab = isAdmin() && typeof d.collab === 'boolean' ? d.collab : !!r.collab;
        fields.hidden = isAdmin() && typeof d.hidden === 'boolean' ? d.hidden : !!r.hidden;
        if (!isAdmin() && r.reviewStatus === 'rejected') fields.reviewStatus = 'pending';   // es torna a revisar
        const prev = { ...r }; Object.assign(r, fields);
        if (JSON.stringify(prev.trackData || null) !== JSON.stringify(r.trackData || null) || JSON.stringify(prev.extraTracks || []) !== JSON.stringify(r.extraTracks || [])) { r.surface = r.trackData ? (d.surface || demoSurface(r)) : null; }
        if (isAdmin() && prev.organizerId !== u.id) {
          const MAPF = { title: 'title', description: 'description', date: 'date', endDate: 'end_day', start: 'start_place', province: 'province', level: 'difficulty', track: 'track_url', image: 'image_path', trackData: 'track_points', extraTracks: 'extra_tracks', organizerId: 'organizer_id' };
          const ch = Object.keys(MAPF).filter((k) => JSON.stringify(prev[k] ?? null) !== JSON.stringify(r[k] ?? null)).map((k) => MAPF[k]);
          if (ch.length) logAdd('edit', 'ride', id, r.title, { fields: ch });
          if (!!prev.hidden !== !!r.hidden) logAdd(r.hidden ? 'hide' : 'show', 'ride', id, r.title);
          if (!!prev.collab !== !!r.collab) logAdd(r.collab ? 'collab_on' : 'collab_off', 'ride', id, r.title);
        }
        if (slugText(prev.date, prev.endDate) !== slugText(r.date, r.endDate)) {   // han canviat els dies: identificador nou
          r.aliases = [...(prev.aliases || []), prev.slug];
          r.slug = slugOf(r.date, r.endDate, S.rides.filter((x) => x !== r).flatMap((x) => [x.slug, ...(x.aliases || [])]));
          r.aliases = r.aliases.filter((a) => a !== r.slug);
        }
        try { save(); } catch (e) { Object.assign(r, prev); throw e; }
        return wait(r.slug);
      }
      if (!isAdmin()) fields.organizerId = u.id;
      fields.collab = isAdmin() && !!d.collab;
      fields.hidden = isAdmin() && !!d.hidden;
      // La primera sortida d’un compte queda pendent de revisió
      fields.reviewStatus = isAdmin() || S.rides.some((x) => x.organizerId === u.id && (x.reviewStatus || 'published') === 'published') ? 'published' : 'pending';
      const r = { id: uid(), slug: slugOf(fields.date, fields.endDate, S.rides.flatMap((x) => [x.slug, ...(x.aliases || [])])), aliases: [], ...fields, participants: fields.organizerId === meId ? [meId] : [], comments: [] }; if (r.trackData) r.surface = d.surface || demoSurface(r);
      S.rides.push(r);
      try { save(); } catch (e) { S.rides.pop(); throw e; }
      return wait(r.slug);
    },
    async savePerks(rideId, perks) {
      if (!isAdmin()) deny('Només l’administració pot configurar els avantatges.');
      const r = S.rides.find((x) => x.id === rideId); if (!r) deny('No permès.');
      logAdd('perks', 'perks', rideId, r.title, { op: perks ? (r.perks ? 'edit' : 'on') : 'off' });
      if (perks) r.perks = JSON.parse(JSON.stringify(perks)); else delete r.perks;
      save(); return wait();
    },
    async setCollab(id, collab) {
      if (!isAdmin()) deny('Només l’administració pot canviar-ho.');
      const r = S.rides.find((x) => x.id === id); if (!r) deny('No permès.');
      if (!!r.collab !== !!collab) logAdd(collab ? 'collab_on' : 'collab_off', 'ride', id, r.title);
      r.collab = !!collab; save(); return wait();
    },
    async setComments(id, on) {
      if (!isAdmin()) deny('Només l’administració pot canviar-ho.');
      const r = S.rides.find((x) => x.id === id); if (!r) deny('No permès.');
      const was = r.commentsOn == null ? !r.collab : !!r.commentsOn;
      if (was !== !!on) logAdd(on ? 'comments_on' : 'comments_off', 'ride', id, r.title);
      r.commentsOn = !!on; save(); return wait();
    },
    async setCancelled(id, cancelled, reason) {
      const u = active(), r = S.rides.find((x) => x.id === id);
      if (!u || !(isAdmin() || r.organizerId === u.id)) deny('No permès.');
      if (!!r.cancelled !== !!cancelled) logAdd(cancelled ? 'cancel' : 'uncancel', 'ride', id, r.title, cancelled && reason ? { reason } : {});
      if (!!r.cancelled !== !!cancelled && new Date(r.date) > new Date()) notifPush(r.participants.filter((p) => p !== u.id), { kind: cancelled ? 'cancelled' : 'reactivated', title: r.title, link: '#sortida-' + r.slug, info: { reason: cancelled ? reason || '' : '' } });
      r.cancelled = cancelled; r.cancelReason = cancelled ? reason || '' : ''; save(); return wait();
    },
    async deleteRide(id) {
      const r = S.rides.find((x) => x.id === id), me = active();
      if (!isAdmin() && !(me && r && r.organizerId === me.id && !r.participants.some((p) => p !== me.id))) throw new Error('delete_denied'); if (r) logAdd('delete', 'ride', null, r.title, { date: r.date, organizer: nameOf(r.organizerId) || null });
      S.rides = S.rides.filter((x) => x.id !== id); save(); return wait();
    },
    async join(rideId, userId) {
      const r = S.rides.find((x) => x.id === rideId);
      if (!active() || new Date(r.date) < new Date() || r.cancelled) deny('No t’hi pots apuntar.');
      if (!r.participants.includes(userId)) r.participants.push(userId); save(); return wait();
    },
    async leave(rideId, userId) { const r = S.rides.find((x) => x.id === rideId); r.participants = r.participants.filter((p) => p !== userId); save(); return wait(); },
    async addComment(rideId, userId, text, parentId = null) {
      if (!active()) deny('Has d’entrar per comentar.');
      const rr = S.rides.find((x) => x.id === rideId); if (!isPublic(rr) && !isAdmin()) deny('No permès.');
      if (!(rr.commentsOn == null ? !rr.collab : rr.commentsOn)) deny('Els comentaris estan desactivats.');
      checkComment(text, userId);
      const cs = S.rides.find((x) => x.id === rideId).comments; let pid = parentId;
      if (pid) { const p = cs.find((c) => c.id === pid); if (!p) throw new Error('reply_invalid'); if (p.parentId) pid = p.parentId; }
      cs.push({ id: 'c' + uid(), parentId: pid || null, userId, text, at: new Date().toISOString() });
      const parentAuthor = pid ? cs.find((c) => c.id === pid)?.userId : null, base = { title: rr.title, actor: nameOf(userId), link: '#sortida-' + rr.slug, info: { text: text.slice(0, 140) } };
      if (parentAuthor && parentAuthor !== userId) notifPush([parentAuthor], { ...base, kind: 'reply' });
      notifPush([rr.organizerId, ...rr.participants].filter((x) => x !== userId && x !== parentAuthor), { ...base, kind: 'comment' });
      save(); return wait();
    },
    async editComment(id, text) {
      const me = active(); if (!me) deny('Has d’entrar per editar.');
      checkComment(text, '-');
      S.rides.forEach((r) => r.comments.forEach((c) => { if (c.id === id) { if (c.userId !== me.id) deny('No permès.'); c.text = text; c.editedAt = new Date().toISOString(); } }));
      save(); return wait();
    },
    async deleteComment(id) {
      const me = active(); if (!me) deny('No permès.');
      S.rides.forEach((r) => r.comments.forEach((c) => { if (c.id === id && c.userId !== me.id && me.role === 'admin') logAdd('comment_delete', 'comment', r.id, r.title, { author: nameOf(c.userId), text: String(c.text).slice(0, 200) }); }));
      S.rides.forEach((r) => { const gone = new Set(r.comments.filter((c) => c.id === id && (me.role === 'admin' || c.userId === me.id)).map((c) => c.id)); r.comments = r.comments.filter((c) => !gone.has(c.id) && !gone.has(c.parentId)); }); save(); return wait();
    },
    async adminInterestCounts(ids) {
      if (!isAdmin()) return {};
      return Object.fromEntries(S.rides.filter((r) => ids.includes(r.id)).map((r) => [r.id, r.participants.length]));
    },
    async adminUsers() {
      if (!isAdmin()) deny('Només per a l’administració.');
      const sinceOf = { u1: '2024-03-12T10:00:00Z', u2: '2025-05-02T18:20:00Z', u3: '2026-11-28T09:10:00Z', u4: '2025-09-14T20:45:00Z' };
      return wait(S.users.map((u) => ({ ...u, rides: S.rides.filter((r) => r.organizerId === u.id).length, signups: S.rides.filter((r) => r.participants.includes(u.id)).length,
        since: u.since || sinceOf[u.id] || new Date(Date.now() - 3 * 864e5).toISOString(), lastSignIn: u.id === S.session ? new Date().toISOString() : new Date(Date.now() - (u.id.charCodeAt(1) % 9 + 1) * 864e5).toISOString(), mfa: !!(S.mfa || {})[u.id] }))
        .sort((a, b) => a.username.localeCompare(b.username)));
    },
    async adminRides() { if (!isAdmin()) deny('No permès.'); return wait(S.rides.filter((r) => (r.reviewStatus || 'published') === 'published').map(mapRide).sort((a, b) => new Date(b.date) - new Date(a.date))); },
    async adminRideSignups(id) {
      if (!isAdmin()) deny('Només per a l’administració.');
      const r = S.rides.find((x) => x.id === id); logAdd('export', 'ride', id, r.title, { what: 'inscrits' }); save();
      return wait(r.participants.map((p, i) => { const u = S.users.find((x) => x.id === p) || {}; return { username: u.username || '', name: u.name || '', email: u.email || '', at: new Date(Date.now() - (i + 2) * 864e5).toISOString() }; }));
    },
    async noteExport(what) { logAdd('export', 'export', null, what); save(); },
    async messageRide(id, subject, body) {
      const u = active(), r = S.rides.find((x) => x.id === id);
      if (!u || !r || !(isAdmin() || r.organizerId === u.id)) deny('No permès.');
      subject = String(subject || '').replace(/[\u0000-\u001f]+/g, ' ').trim(); body = String(body || '').trim();
      if (subject.length < 3 || subject.length > 100 || body.length < 5 || body.length > 2000) throw new Error('message_length');
      const recent = new Set(S.outbox.filter((m) => m.ride === id && Date.now() - new Date(m.at) < 864e5).map((m) => m.mid));
      if (recent.size >= (isAdmin() ? 10 : 3)) throw new Error('message_rate');
      if (!isAdmin()) checkComment(subject + ' ' + body, '-');
      const to = r.participants.filter((p) => p !== u.id && !S.users.find((x) => x.id === p)?.blocked);
      const mid = uid(); to.forEach((p) => S.outbox.push({ mid, ride: id, to: p, at: new Date().toISOString() }));
      logAdd('message', 'ride', id, r.title, { subject, recipients: to.length });
      S.messages.unshift({ id: (S.messages[0]?.id || 0) + 1, at: new Date().toISOString(), rideId: id, rideTitle: r.title, sender: u.username, role: isAdmin() ? 'admin' : 'organizer', subject, body, recipients: to.length });
      notifPush(to, { kind: 'message', title: r.title, actor: u.username, link: '#missatges', info: { subject } });
      save(); return wait(to.length);
    },
    async adminMessages(before = null, limit = 40) {
      if (!isAdmin()) deny('No permès.');
      return wait(S.messages.filter((x) => !before || x.id < before).slice(0, limit).map((x) => ({ ...x, slug: S.rides.find((y) => y.id === x.rideId)?.slug || x.rideId })));
    },
    async adminLog(before = null, limit = 60) {
      if (!isAdmin()) deny('No permès.');
      return wait(S.log.filter((x) => !before || x.id < before).sort((a, b) => b.id - a.id).slice(0, limit).map((x) => ({ ...x })));
    },
    async getSetting(key) { return wait((S.settings || {})[key] || null); },
    async setSetting(key, value) { if (!isAdmin()) deny('Només l’administració pot canviar-ho.'); S.settings = { ...(S.settings || {}), [key]: value }; save(); return wait(); },
    async listShops(withCodes = false) {
      const me = active(), canCode = withCodes && (me || isAdmin());
      return wait(S.shops.filter((x) => (x.active && liveWin(x)) || isAdmin()).map((x) => ({ ...x, code: canCode ? x.code : '', how: canCode ? x.how : '' })));
    },
    async saveShop(d, id) {
      if (!isAdmin()) deny('Només l’administració pot gestionar els establiments.');
      let x = id && S.shops.find((y) => y.id === id);
      if (!x) { x = { id: uid() }; S.shops.push(x); }
      Object.assign(x, { ...d, image: d.imagePath || '' });
      if (!x.announced && x.active !== false && liveWin(x)) { x.announced = true; notifPush(S.users.map((u) => u.id), { kind: 'new_shop', title: x.name, link: '#avantatges', info: { benefit: x.benefit || '' } }); }
      logAdd(id ? 'shop_edit' : 'shop_add', 'shop', x.id, x.name); save(); return wait(x.id);
    },
    async deleteShop(id) {
      if (!isAdmin()) deny('Només l’administració pot gestionar els establiments.');
      const x = S.shops.find((y) => y.id === id); if (x) logAdd('shop_delete', 'shop', id, x.name);
      S.shops = S.shops.filter((y) => y.id !== id); save(); return wait();
    },
    async saveSurface(id, surface) { const r = S.rides.find((x) => x.id === id); if (r) { r.surface = surface; save(); } return wait(); },
    async surfacePending() { return wait(S.rides.filter((r) => r.trackData && !r.surface).map((r) => r.id)); },
    async systemStatus() {
      if (!isAdmin()) deny('No permès.');
      const day0 = new Date(); day0.setHours(0, 0, 0, 0);
      const today = S.outbox.filter((m) => new Date(m.at) >= day0).length;
      const h = (n) => new Date(Date.now() - n * 36e5).toISOString();
      return wait({ cap: 280, sent_today: 23 + today, skipped_today: 1, pending: 0, failed: 0, sent_7d: 142 + today, last_sent: h(0.3), oldest_pending: null, errors: [],
        last_backup: h(52), backup_partial: null, pages_changed: h(5), pages_done: h(4.9), db_bytes: 38.4e6, storage_bytes: 212e6,
        cron: { status: 'succeeded', at: h(0.12), message: '1 row' }, surface: { pending: S.rides.filter((r) => r.trackData && !r.surface).length, done: S.rides.filter((r) => r.surface).length, error: 0 } });
    },
    async adminDeleteUser(id) {
      if (!isAdmin()) deny('No permès.');
      if (id === S.session) throw new Error('self_delete');
      const u = S.users.find((x) => x.id === id); if (u.role === 'admin') throw new Error('target_admin');
      S.rides.forEach((r) => { r.participants = r.participants.filter((p) => p !== id); r.comments = r.comments.filter((c) => c.userId !== id); if (r.organizerId === id) r.organizerId = null; });
      logAdd('user_delete', 'user', id, u.username);
      S.users = S.users.filter((x) => x.id !== id); save(); return wait();
    },
    async adminMfaReset(id) {
      if (!isAdmin()) deny('Només per a l’administració.');
      const u = S.users.find((x) => x.id === id); if (S.mfa) delete S.mfa[id];
      logAdd('mfa_reset', 'user', id, u?.username || id); save(); return wait();
    },
    async adminMedalsOverview(year) {
      if (!isAdmin()) deny('Només per a l’administració.');
      const out = [];
      for (const u of S.users.filter((x) => !x.blocked)) {
        const ms = ((await this.userMedals(u.username, year)) || {}).medals || [];
        out.push({ id: u.id, username: u.username, name: u.name, earned: ms.filter((m) => m.earned).length,
          medals: Object.fromEntries(ms.map((m) => [m.code, { goal: m.goal, progress: m.progress, earned: !!m.earned, override: m.override || null }])) });
      }
      return out.sort((a, b) => b.earned - a.earned || a.username.localeCompare(b.username));
    },
    async adminSetUser(id, patch) {
      if (!isAdmin() || id === S.session) deny('No permès.');
      const u = S.users.find((x) => x.id === id);
      if (patch.role && patch.role !== u.role) { logAdd('role', 'user', id, u.username, { from: u.role, to: patch.role }); u.role = patch.role; }
      if (typeof patch.blocked === 'boolean' && patch.blocked !== !!u.blocked) { logAdd(patch.blocked ? 'block' : 'unblock', 'user', id, u.username); u.blocked = patch.blocked; }
      save(); return wait();
    },
  };
};
