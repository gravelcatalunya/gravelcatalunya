// Tracks: llegeix GPX al navegador, en calcula distància i desnivell,
// el redueix a ~400 punts (≈10 KB) i el dibuixa com a mapa + perfil.
window.GCTrack = (() => {
  const RAD = Math.PI / 180;
  const hav = (a, b) => {
    const dLa = (b[0] - a[0]) * RAD, dLo = (b[1] - a[1]) * RAD;
    const s = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(dLo / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(s));
  };
  const r5 = (n) => Math.round(n * 1e5) / 1e5;
  const MAX_POINTS = 400;

  function fromPoints(raw) {
    raw = raw.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (raw.length < 2) throw new Error('El fitxer no té prou punts de track.');
    const cum = [0];
    for (let i = 1; i < raw.length; i++) cum[i] = cum[i - 1] + hav(raw[i - 1], raw[i]);
    const total = cum[cum.length - 1];
    if (total < 0.2) throw new Error('El track és massa curt.');
    const hasEle = raw.filter((p) => Number.isFinite(p[2])).length > raw.length * 0.6;
    let up = 0, down = 0;
    if (hasEle) {
      let ref = raw.find((p) => Number.isFinite(p[2]))[2];
      for (const p of raw) {
        if (!Number.isFinite(p[2])) continue;
        const d = p[2] - ref;
        if (d >= 4) { up += d; ref = p[2]; } else if (d <= -4) { down -= d; ref = p[2]; }
      }
    }
    const N = Math.min(MAX_POINTS, raw.length);
    const pts = []; let j = 0;
    for (let k = 0; k < N; k++) {
      const target = (total * k) / (N - 1);
      while (j < cum.length - 2 && cum[j + 1] < target) j++;
      const seg = cum[j + 1] - cum[j], f = seg > 0 ? Math.min(1, Math.max(0, (target - cum[j]) / seg)) : 0;
      const a = raw[j], b = raw[j + 1];
      const lat = a[0] + (b[0] - a[0]) * f, lon = a[1] + (b[1] - a[1]) * f;
      let ele = null;
      if (hasEle) { const ea = Number.isFinite(a[2]) ? a[2] : b[2], eb = Number.isFinite(b[2]) ? b[2] : a[2]; ele = Math.round(ea + (eb - ea) * f); }
      pts.push([r5(lat), r5(lon), ele]);
    }
    return { pts, km: Math.round(total * 10) / 10, up: Math.round(up), down: Math.round(down), loop: hav(raw[0], raw[raw.length - 1]) < 0.6 };
  }

  function parseGpx(text) {
    const doc = new DOMParser().parseFromString(String(text).replace(/^\uFEFF/, '').trim(), 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('El fitxer no és un GPX vàlid.');
    // Accepta GPX amb o sense prefix d’espai de noms (p. ex. <gpx:trkpt>)
    const byName = (n) => [...doc.getElementsByTagNameNS('*', n)];
    let nodes = byName('trkpt');
    if (!nodes.length) nodes = byName('rtept');
    if (!nodes.length) throw new Error('El GPX no conté cap track.');
    const raw = nodes.map((n) => {
      const e = n.getElementsByTagNameNS('*', 'ele')[0];
      return [parseFloat(n.getAttribute('lat')), parseFloat(n.getAttribute('lon')), e ? parseFloat(e.textContent) : NaN];
    }).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    const t = fromPoints(raw);
    // Còpia completa (sense hores ni dades personals) per descarregar-la i enviar-la al GPS
    Object.defineProperty(t, 'raw', { value: thin(raw), enumerable: false });
    return t;
  }

  // Treu punts a menys de 4 m de l’anterior i, com a màxim, en deixa 8.000
  function thin(raw) {
    let out = [raw[0]];
    for (let i = 1; i < raw.length; i++) if (hav(out[out.length - 1], raw[i]) >= 0.004 || i === raw.length - 1) out.push(raw[i]);
    if (out.length > 8000) { const k = out.length / 8000; out = Array.from({ length: 8000 }, (_, i) => out[Math.min(out.length - 1, Math.round(i * k))]); out[out.length - 1] = raw[raw.length - 1]; }
    return out;
  }
  // Fitxer GPX net: només coordenades i altitud
  function toGpx(points, name) {
    const x = (v) => String(v).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
    const body = points.map((p) => `<trkpt lat="${(+p[0]).toFixed(6)}" lon="${(+p[1]).toFixed(6)}">${Number.isFinite(p[2]) && p[2] !== null ? `<ele>${Math.round(p[2] * 10) / 10}</ele>` : ''}</trkpt>`).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Gravel Catalunya" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${x(name)}</name></metadata>\n<trk><name>${x(name)}</name><trkseg>\n${body}\n</trkseg></trk>\n</gpx>\n`;
  }
  const fmtKm = (n) => n.toLocaleString('ca', { maximumFractionDigits: 1, minimumFractionDigits: n < 100 ? 1 : 0 });
  const summary = (t) => `${fmtKm(t.km)} km${t.up ? ` • ↗ ${t.up.toLocaleString('ca')} m` : ''} • ${t.loop ? 'circular' : 'lineal'}`;

  function project(pts, W, H, padX, padY) {
    const mLat = pts.reduce((s, p) => s + p[0], 0) / pts.length, k = Math.cos(mLat * RAD);
    const xs = pts.map((p) => p[1] * k), ys = pts.map((p) => -p[0]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const s = Math.min((W - 2 * padX) / (maxX - minX || 1e-6), (H - 2 * padY) / (maxY - minY || 1e-6));
    const ox = (W - (maxX - minX) * s) / 2, oy = (H - (maxY - minY) * s) / 2;
    return pts.map((_, i) => [Math.round((ox + (xs[i] - minX) * s) * 10) / 10, Math.round((oy + (ys[i] - minY) * s) * 10) / 10]);
  }

  // Miniatura del track: un camí SVG de ~60 punts (≈1 KB) que es desa a part
  // perquè la portada no hagi de descarregar el track sencer.
  function thumbPath(t) {
    const step = Math.max(1, Math.floor(t.pts.length / 60));
    const pts = t.pts.filter((_, i) => i % step === 0 || i === t.pts.length - 1);
    const xy = project(pts, 200, 120, 12, 12);
    return 'M' + xy.map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L');
  }
  const SAFE_PATH = /^M[\d .L-]+$/;
  function miniSvg(src, cls = 'trk-mini') {
    const d = typeof src === 'string' ? src : thumbPath(src);
    if (!SAFE_PATH.test(d)) return '';
    const m = d.match(/^M(-?[\d.]+) (-?[\d.]+)/);
    return `<svg class="${cls}" viewBox="0 0 200 120" aria-hidden="true"><path d="${d}" class="trk-halo"/><path d="${d}" class="trk-line"/><circle cx="${m[1]}" cy="${m[2]}" r="7" class="trk-start"/></svg>`;
  }
  // Miniatura quan no hi ha GPX
  function noGpxMini(cls = 'trk-mini none') {
    return `<span class="${cls}"><svg viewBox="0 0 200 120" aria-hidden="true"><path d="M20 96 C70 96 60 30 110 40 S160 96 186 30" class="trk-dash"/></svg><b>Sense GPX</b></span>`;
  }
  // Mapa + perfil interactius a la fitxa
  // Colors del pendent (en %): baixada, 0-4, 4-8, 8-12, >12
  const GRADES = [
    { max: -1, c: '#8DA2B8', t: 'Baixada' },
    { max: 4, c: '#2E9E5B', t: '0–4 %' },
    { max: 8, c: '#D9970F', t: '4–8 %' },
    { max: 12, c: '#CF4A22', t: '8–12 %' },
    { max: Infinity, c: '#9C1D1D', t: '+12 %' },
  ];
  const gradeColor = (g) => (g < -1 ? GRADES[0].c : GRADES.find((x, i) => i > 0 && g < x.max).c);
  const niceStep = (range, n) => { const raw = range / n, p = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= raw); };
  const fmtPct = (g) => `${g > 0 ? '+' : ''}${Math.round(g)} %`;

  function render(el, t, opts = {}) {
    const N = t.pts.length;
    const cum = [0];
    for (let i = 1; i < N; i++) cum[i] = cum[i - 1] + hav(t.pts[i - 1], t.pts[i]);
    const total = cum[N - 1] || 1;
    const hasEle = t.pts.every((p) => Number.isFinite(p[2]));
    // Pendent suavitzat: diferència d’altitud en ~300 m de recorregut
    const grade = new Array(N).fill(0);
    if (hasEle) {
      let a = 0, b = 0;
      for (let i = 0; i < N; i++) {
        while (cum[i] - cum[a] > 0.15) a++;
        while (b < N - 1 && cum[b] - cum[i] < 0.15) b++;
        const dk = cum[b] - cum[a];
        grade[i] = dk > 0.03 ? ((t.pts[b][2] - t.pts[a][2]) / (dk * 1000)) * 100 : 0;
      }
    }
    const maxG = hasEle ? Math.max(...grade) : 0;
    const es = hasEle ? t.pts.map((p) => p[2]) : [0];
    const minE = Math.min(...es), maxE = Math.max(...es);

    // Dibuix de reserva (si el mapa real no carrega)
    const W = 640, H = 400;
    const xy = project(t.pts, W, H, 34, 34);
    const d = 'M' + xy.map((p) => p.join(' ')).join('L');
    const end = xy[N - 1];

    let prof = '';
    if (hasEle) {
      const PW = 1000, PH = 200;
      const span = Math.max(40, maxE - minE);
      const lo = minE - span * 0.1, hi = maxE + span * 0.12;
      const X = (i) => (cum[i] / total) * PW, Y = (e) => PH - ((e - lo) / (hi - lo)) * PH;
      let polys = '';
      for (let i = 0; i < N - 1; i++) {
        const x1 = X(i).toFixed(1), x2 = (X(i + 1) + 0.6).toFixed(1);
        polys += `<path d="M${x1} ${PH}L${x1} ${Y(t.pts[i][2]).toFixed(1)}L${x2} ${Y(t.pts[i + 1][2]).toFixed(1)}L${x2} ${PH}Z" fill="${gradeColor(grade[i])}"/>`;
      }
      const line = t.pts.map((p, i) => `${X(i).toFixed(1)} ${Y(p[2]).toFixed(1)}`).join('L');
      const eStep = niceStep(hi - lo, 3), kStep = niceStep(total, 5);
      let grid = '', yLab = '', xLab = '';
      for (let e = Math.ceil(lo / eStep) * eStep; e < hi; e += eStep) {
        grid += `<path d="M0 ${Y(e).toFixed(1)}H${PW}" class="trk-grid"/>`;
        yLab += `<span class="trk-ylab" style="top:${(Y(e) / PH * 100).toFixed(2)}%">${Math.round(e).toLocaleString('ca')} m</span>`;
      }
      for (let k = kStep; k < total - kStep * 0.6; k += kStep) {
        grid += `<path d="M${(k / total * PW).toFixed(1)} 0V${PH}" class="trk-grid"/>`;
        xLab += `<span class="trk-xlab" style="left:${(k / total * 100).toFixed(2)}%">${fmtKm(k).replace(/,0$/, '')}</span>`;
      }
      xLab += `<span class="trk-xlab end">${fmtKm(t.km)} km</span>`;
      prof = `<div class="trk-profwrap">
        <div class="trk-prof"><svg viewBox="0 0 ${PW} ${PH}" preserveAspectRatio="none" aria-hidden="true">${grid}<g class="trk-fill">${polys}</g><path class="trk-pline" d="M${line}"/></svg>
          ${yLab}${xLab}<div class="trk-cursor" hidden></div><div class="trk-tip" hidden></div></div>
        <div class="trk-grades">${GRADES.map((g) => `<span><i style="background:${g.c}"></i>${g.t}</span>`).join('')}</div></div>`;
    }

    el.innerHTML = `
      <div class="trk-stats">
        <div><b>${fmtKm(t.km)}</b><span>km</span></div>
        ${hasEle ? `<div><b>${(t.up || 0).toLocaleString('ca')}</b><span>m de desnivell +</span></div>` : ''}
        ${hasEle ? `<div><b>${maxE.toLocaleString('ca')}</b><span>m d’altitud màxima</span></div>` : ''}
        ${hasEle ? `<div><b>${Math.round(maxG)} %</b><span>pendent màxim</span></div>` : `<div><b>${t.loop ? 'Circular' : 'Lineal'}</b><span>tipus de ruta</span></div>`}
      </div>
      <div class="trk-map">
        <svg class="trk-draw" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Dibuix del recorregut">
          <path d="${d}" class="trk-halo"/><path d="${d}" class="trk-line"/>
          ${t.loop ? '' : `<circle cx="${end[0]}" cy="${end[1]}" r="9" class="trk-end"/>`}
          <circle cx="${xy[0][0]}" cy="${xy[0][1]}" r="10" class="trk-start"/>
          <circle r="8" class="trk-dot" cx="-50" cy="-50"/>
        </svg>
        <span class="trk-legend"><i class="s"></i>${t.loop ? 'Sortida i arribada (circular)' : 'Sortida<i class="e"></i>Arribada'}</span>
      </div>
      ${prof || '<p class="muted trk-noele">Aquest track no inclou altituds.</p>'}`;

    const host = el.querySelector('.trk-map');
    const dot = el.querySelector('.trk-dot');
    const pbox = el.querySelector('.trk-prof');
    const cur = pbox?.querySelector('.trk-cursor'), tip = pbox?.querySelector('.trk-tip');
    let hoverMarker = null;
    const show = (i) => {
      if (i == null) {
        dot.setAttribute('cx', -50);
        if (hoverMarker) hoverMarker.setStyle({ opacity: 0, fillOpacity: 0 });
        if (cur) { cur.hidden = true; tip.hidden = true; }
        return;
      }
      dot.setAttribute('cx', xy[i][0]); dot.setAttribute('cy', xy[i][1]);
      if (hoverMarker) { hoverMarker.setLatLng([t.pts[i][0], t.pts[i][1]]); hoverMarker.setStyle({ opacity: 1, fillOpacity: 1 }); }
      if (cur) {
        const f = (cum[i] / total) * 100;
        cur.hidden = false; tip.hidden = false;
        cur.style.left = f + '%';
        tip.style.left = Math.min(82, Math.max(18, f)) + '%';
        tip.innerHTML = `km ${fmtKm(cum[i])} <b>${t.pts[i][2].toLocaleString('ca')} m</b> <span style="color:${gradeColor(grade[i])}">●</span> ${fmtPct(grade[i])}`;
      }
    };
    const indexAtKm = (km) => { let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < km) lo = m + 1; else hi = m; } return lo; };
    if (pbox) {
      const move = (clientX) => { const r = pbox.getBoundingClientRect(); show(indexAtKm(Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * total)); };
      pbox.addEventListener('pointermove', (e) => move(e.clientX));
      pbox.addEventListener('pointerdown', (e) => move(e.clientX));
      pbox.addEventListener('pointerleave', () => show(null));
    }

    // Mapa real d’OpenStreetMap: es carrega quan la fitxa arriba a la pantalla.
    if (!opts.realMap) return;
    const start = async () => {
      try {
        await loadLeaflet();
        const L = window.L;
        const box = document.createElement('div'); box.className = 'trk-leaflet'; host.appendChild(box);
        const map = L.map(box, { scrollWheelZoom: false, zoomSnap: 0.25, zoomDelta: 0.5 });
        map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
        // La roda del ratolí només fa zoom un cop has clicat el mapa (així no s’encalla l’scroll de la pàgina)
        map.on('click focus', () => map.scrollWheelZoom.enable());
        box.addEventListener('mouseleave', () => map.scrollWheelZoom.disable());
        const tiles = L.tileLayer(opts.tileUrl || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        });
        let shown = false, failed = 0;
        tiles.on('tileload', () => { if (!shown) { shown = true; host.classList.add('real'); } });
        tiles.on('tileerror', () => { if (!shown && ++failed >= 3) { map.remove(); box.remove(); } });
        tiles.addTo(map);

        const ll = t.pts.map((p) => [p[0], p[1]]);
        L.polyline(ll, { color: '#FFFFFF', weight: 10, opacity: 0.95, interactive: false }).addTo(map);
        const line = L.polyline(ll, { color: '#00968B', weight: 6, opacity: 1, interactive: false }).addTo(map);

        // Fletxes de sentit de la marxa
        const icon = (html, cls, size) => L.divIcon({ html, className: cls, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
        const arrows = L.layerGroup().addTo(map);
        const nArrows = Math.max(6, Math.min(24, Math.round(total / 4)));
        for (let k = 1; k <= nArrows; k++) {
          const i = indexAtKm((total * (k - 0.5)) / nArrows), j = Math.min(N - 1, i + 2);
          const ang = Math.atan2(-(t.pts[j][0] - t.pts[i][0]), (t.pts[j][1] - t.pts[i][1]) * Math.cos(t.pts[i][0] * RAD)) * 180 / Math.PI;
          L.marker(ll[i], { icon: icon(`<svg viewBox="0 0 12 12" style="transform:rotate(${ang.toFixed(0)}deg)"><path d="M3.5 2.5 8 6l-4.5 3.5"/></svg>`, 'trk-arrow', 14), interactive: false, keyboard: false }).addTo(arrows);
        }
        // Fites quilomètriques
        const kms = L.layerGroup().addTo(map);
        const kStep = total > 120 ? 20 : total > 40 ? 10 : 5;
        for (let k = kStep; k < total - kStep * 0.4; k += kStep) {
          L.marker(ll[indexAtKm(k)], { icon: icon(`<span>${k}</span>`, 'trk-km', 26), interactive: false, keyboard: false }).addTo(kms);
        }
        // Sortida i arribada
        if (!t.loop) L.marker(ll[N - 1], { icon: icon('<span>A</span>', 'trk-pin end', 30), title: 'Arribada', keyboard: false }).addTo(map);
        L.marker(ll[0], { icon: icon('<span>S</span>', 'trk-pin', 30), title: t.loop ? 'Sortida i arribada' : 'Sortida', keyboard: false }).addTo(map);
        hoverMarker = L.circleMarker(ll[0], { radius: 8, color: '#fff', weight: 3, fillColor: '#14161D', opacity: 0, fillOpacity: 0, interactive: false }).addTo(map);

        // Botó per tornar a veure tota la ruta
        const Fit = L.Control.extend({
          options: { position: 'topright' },
          onAdd() {
            const b = L.DomUtil.create('button', 'trk-fit');
            b.type = 'button'; b.textContent = 'Tota la ruta'; b.title = 'Torna a veure tota la ruta';
            L.DomEvent.disableClickPropagation(b);
            b.addEventListener('click', () => map.fitBounds(line.getBounds(), { padding: [28, 28] }));
            return b;
          },
        });
        map.addControl(new Fit());

        // Passar el ratolí per la ruta mostra el punt al perfil
        map.on('mousemove', (e) => {
          const pt = map.latLngToContainerPoint(e.latlng); let best = -1, bd = 400;
          for (let i = 0; i < N; i += 1) { const q = map.latLngToContainerPoint(ll[i]); const dd = (q.x - pt.x) ** 2 + (q.y - pt.y) ** 2; if (dd < bd) { bd = dd; best = i; } }
          show(best >= 0 ? best : null);
        });
        map.on('mouseout', () => show(null));
        const toggleDetail = () => { const z = map.getZoom(); kms.eachLayer((m) => m.getElement() && (m.getElement().style.display = z >= 9 ? '' : 'none')); arrows.eachLayer((m) => m.getElement() && (m.getElement().style.display = z >= 10 ? '' : 'none')); };
        map.on('zoomend', toggleDetail);
        map.fitBounds(line.getBounds(), { padding: [28, 28] });
        toggleDetail();
        setTimeout(() => map.invalidateSize(), 200);
      } catch (e) { /* sense mapa real: es queda el dibuix */ }
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '200px' });
      io.observe(host);
    } else start();
  }

  /* ---------- Sortides amb diversos tracks (etapes, variants…) ----------
     Un mapa amb tots els tracks de colors i la llegenda amb els títols, i
     a sota el perfil de cada track. */
  const COLORS = ['#00968B', '#E4572E', '#3B5BDB', '#B5179E', '#E8A100', '#2B8A3E', '#7048E8', '#C92A2A',
    '#0B7285', '#5C940D', '#D6336C', '#495057', '#1864AB', '#A0522D', '#862E9C'];
  const colorOf = (i) => COLORS[i % COLORS.length];
  const escT = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function analyse(t) {
    const N = t.pts.length, cum = [0];
    for (let i = 1; i < N; i++) cum[i] = cum[i - 1] + hav(t.pts[i - 1], t.pts[i]);
    const total = cum[N - 1] || 1;
    const hasEle = t.pts.every((p) => Number.isFinite(p[2]));
    const grade = new Array(N).fill(0);
    if (hasEle) {
      let a = 0, b = 0;
      for (let i = 0; i < N; i++) {
        while (cum[i] - cum[a] > 0.15) a++;
        while (b < N - 1 && cum[b] - cum[i] < 0.15) b++;
        const dk = cum[b] - cum[a];
        grade[i] = dk > 0.03 ? ((t.pts[b][2] - t.pts[a][2]) / (dk * 1000)) * 100 : 0;
      }
    }
    const es = hasEle ? t.pts.map((p) => p[2]) : [0];
    return { N, cum, total, hasEle, grade, maxG: hasEle ? Math.max(...grade) : 0, minE: Math.min(...es), maxE: Math.max(...es) };
  }
  function profileHTML(t, a) {
    if (!a.hasEle) return '<p class="muted trk-noele">Aquest track no inclou altituds.</p>';
    const PW = 1000, PH = 200, span = Math.max(40, a.maxE - a.minE);
    const lo = a.minE - span * 0.1, hi = a.maxE + span * 0.12;
    const X = (i) => (a.cum[i] / a.total) * PW, Y = (e) => PH - ((e - lo) / (hi - lo)) * PH;
    let polys = '';
    for (let i = 0; i < a.N - 1; i++) {
      const x1 = X(i).toFixed(1), x2 = (X(i + 1) + 0.6).toFixed(1);
      polys += `<path d="M${x1} ${PH}L${x1} ${Y(t.pts[i][2]).toFixed(1)}L${x2} ${Y(t.pts[i + 1][2]).toFixed(1)}L${x2} ${PH}Z" fill="${gradeColor(a.grade[i])}"/>`;
    }
    const line = t.pts.map((p, i) => `${X(i).toFixed(1)} ${Y(p[2]).toFixed(1)}`).join('L');
    const eStep = niceStep(hi - lo, 3), kStep = niceStep(a.total, 5);
    let grid = '', yLab = '', xLab = '';
    for (let e = Math.ceil(lo / eStep) * eStep; e < hi; e += eStep) {
      grid += `<path d="M0 ${Y(e).toFixed(1)}H${PW}" class="trk-grid"/>`;
      yLab += `<span class="trk-ylab" style="top:${(Y(e) / PH * 100).toFixed(2)}%">${Math.round(e).toLocaleString('ca')} m</span>`;
    }
    for (let k = kStep; k < a.total - kStep * 0.6; k += kStep) {
      grid += `<path d="M${(k / a.total * PW).toFixed(1)} 0V${PH}" class="trk-grid"/>`;
      xLab += `<span class="trk-xlab" style="left:${(k / a.total * 100).toFixed(2)}%">${fmtKm(k).replace(/,0$/, '')}</span>`;
    }
    xLab += `<span class="trk-xlab end">${fmtKm(t.km)} km</span>`;
    return `<div class="trk-profwrap"><div class="trk-prof"><svg viewBox="0 0 ${PW} ${PH}" preserveAspectRatio="none" aria-hidden="true">${grid}<g class="trk-fill">${polys}</g><path class="trk-pline" d="M${line}"/></svg>
      ${yLab}${xLab}<div class="trk-cursor" hidden></div><div class="trk-tip" hidden></div></div></div>`;
  }

  function renderMulti(el, tracks, opts = {}) {
    const A = tracks.map(analyse);
    const totKm = tracks.reduce((n, t) => n + (Number(t.km) || 0), 0);
    const totUp = tracks.reduce((n, t) => n + (Number(t.up) || 0), 0);
    const anyEle = A.some((a) => a.hasEle);
    const maxE = Math.max(...A.filter((a) => a.hasEle).map((a) => a.maxE), 0);
    // Dibuix de reserva amb tots els tracks a la mateixa escala
    const W = 640, H = 400;
    const allXY = project(tracks.flatMap((t) => t.pts), W, H, 34, 34);
    let off = 0;
    const XY = tracks.map((t) => { const xy = allXY.slice(off, off + t.pts.length); off += t.pts.length; return xy; });
    const paths = XY.map((xy, i) => { const d = 'M' + xy.map((p) => p.join(' ')).join('L'); return `<path d="${d}" class="trk-halo"/><path d="${d}" class="trk-line" style="stroke:${colorOf(i)}" data-ti="${i}"/>`; }).join('');
    const starts = XY.map((xy, i) => `<circle cx="${xy[0][0]}" cy="${xy[0][1]}" r="8" fill="${colorOf(i)}" stroke="#fff" stroke-width="3"/>`).join('');
    el.innerHTML = `
      <div class="trk-stats">
        <div><b>${fmtKm(totKm)}</b><span>km en total</span></div>
        ${anyEle ? `<div><b>${totUp.toLocaleString('ca')}</b><span>m de desnivell + en total</span></div>` : ''}
        <div><b>${tracks.length}</b><span>tracks</span></div>
        ${anyEle ? `<div><b>${maxE.toLocaleString('ca')}</b><span>m d’altitud màxima</span></div>` : ''}
      </div>
      <div class="trk-map multi">
        <svg class="trk-draw" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Dibuix dels recorreguts">${paths}${starts}<circle r="8" class="trk-dot" cx="-50" cy="-50"/></svg>
      </div>
      <div class="trk-mlegend" role="list" aria-label="Llegenda del mapa">${tracks.map((t, i) => `<button type="button" role="listitem" data-ti="${i}" title="Mostra només aquest track al mapa"><i style="background:${colorOf(i)}"></i>${escT(t.title)}</button>`).join('')}</div>
      <div class="trk-stages">${tracks.map((t, i) => `<section class="trk-stage" data-ti="${i}">
        <header><span class="trk-num" style="background:${colorOf(i)}">${i + 1}</span><div class="trk-sttl"><h3>${escT(t.title)}</h3><span>${escT(summary(t))}</span></div>
          ${opts.onDownload ? `<button type="button" class="btn ghost small" data-dl="${i}">GPX</button>` : ''}</header>
        ${profileHTML(t, A[i])}</section>`).join('')}
        ${anyEle ? `<div class="trk-grades">${GRADES.map((g) => `<span><i style="background:${g.c}"></i>${g.t}</span>`).join('')}</div>` : ''}</div>`;

    const host = el.querySelector('.trk-map'), dot = el.querySelector('.trk-dot');
    let hoverMarker = null, lines = [], map = null;
    const boxes = [...el.querySelectorAll('.trk-stage')].map((s) => s.querySelector('.trk-prof'));
    const show = (ti, i) => {
      boxes.forEach((b) => { if (b) { b.querySelector('.trk-cursor').hidden = true; b.querySelector('.trk-tip').hidden = true; } });
      if (ti == null) { dot.setAttribute('cx', -50); if (hoverMarker) hoverMarker.setStyle({ opacity: 0, fillOpacity: 0 }); return; }
      const t = tracks[ti], a = A[ti];
      dot.setAttribute('cx', XY[ti][i][0]); dot.setAttribute('cy', XY[ti][i][1]);
      if (hoverMarker) { hoverMarker.setLatLng([t.pts[i][0], t.pts[i][1]]); hoverMarker.setStyle({ opacity: 1, fillOpacity: 1, fillColor: colorOf(ti) }); }
      const b = boxes[ti];
      if (b && a.hasEle) {
        const f = (a.cum[i] / a.total) * 100, cur = b.querySelector('.trk-cursor'), tip = b.querySelector('.trk-tip');
        cur.hidden = false; tip.hidden = false; cur.style.left = f + '%'; tip.style.left = Math.min(82, Math.max(18, f)) + '%';
        tip.innerHTML = `km ${fmtKm(a.cum[i])} <b>${t.pts[i][2].toLocaleString('ca')} m</b> <span style="color:${gradeColor(a.grade[i])}">●</span> ${fmtPct(a.grade[i])}`;
      }
    };
    const idxAt = (a, km) => { let lo = 0, hi = a.N - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (a.cum[m] < km) lo = m + 1; else hi = m; } return lo; };
    boxes.forEach((b, ti) => {
      if (!b) return;
      const move = (x) => { const r = b.getBoundingClientRect(); show(ti, idxAt(A[ti], Math.min(1, Math.max(0, (x - r.left) / r.width)) * A[ti].total)); };
      b.addEventListener('pointermove', (e) => move(e.clientX));
      b.addEventListener('pointerdown', (e) => move(e.clientX));
      b.addEventListener('pointerleave', () => show(null));
    });
    el.querySelectorAll('[data-dl]').forEach((btn) => btn.addEventListener('click', () => opts.onDownload(Number(btn.dataset.dl))));
    // Llegenda: un clic mostra només aquell track (i hi fa zoom); un altre clic els torna a mostrar tots
    let focus = null;
    const legend = [...el.querySelectorAll('.trk-mlegend button')];
    const setFocus = (ti) => {
      focus = focus === ti ? null : ti;
      legend.forEach((b, i) => b.classList.toggle('off', focus != null && i !== focus));
      el.querySelectorAll('.trk-draw .trk-line').forEach((pth) => { pth.style.opacity = focus == null || Number(pth.dataset.ti) === focus ? 1 : 0.18; });
      lines.forEach((l, i) => l.setStyle({ opacity: focus == null || i === focus ? 1 : 0.2 }));
      if (map) map.fitBounds(focus == null ? L0.featureGroup(lines).getBounds() : lines[focus].getBounds(), { padding: [28, 28] });
    };
    legend.forEach((b) => b.addEventListener('click', () => setFocus(Number(b.dataset.ti))));
    let L0 = null;

    if (!opts.realMap) return;
    const start = async () => {
      try {
        await loadLeaflet();
        const L = L0 = window.L;
        const box = document.createElement('div'); box.className = 'trk-leaflet'; host.appendChild(box);
        map = L.map(box, { scrollWheelZoom: false, zoomSnap: 0.25, zoomDelta: 0.5 });
        map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
        map.on('click focus', () => map.scrollWheelZoom.enable());
        box.addEventListener('mouseleave', () => map.scrollWheelZoom.disable());
        const tiles = L.tileLayer(opts.tileUrl || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        });
        let shown = false, failed = 0;
        tiles.on('tileload', () => { if (!shown) { shown = true; host.classList.add('real'); } });
        tiles.on('tileerror', () => { if (!shown && ++failed >= 3) { map.remove(); map = null; box.remove(); } });
        tiles.addTo(map);
        const LL = tracks.map((t) => t.pts.map((p) => [p[0], p[1]]));
        LL.forEach((ll) => L.polyline(ll, { color: '#FFFFFF', weight: 9, opacity: 0.95, interactive: false }).addTo(map));
        lines = LL.map((ll, i) => L.polyline(ll, { color: colorOf(i), weight: 5, opacity: 1, interactive: false }).addTo(map));
        const icon = (html, cls, size) => L.divIcon({ html, className: cls, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
        // Inici de cada track, numerat
        LL.forEach((ll, i) => L.marker(ll[0], { icon: icon(`<span style="background:${colorOf(i)};color:#fff">${i + 1}</span>`, 'trk-pin', 30), title: tracks[i].title, keyboard: false }).addTo(map));
        hoverMarker = L.circleMarker(LL[0][0], { radius: 8, color: '#fff', weight: 3, fillColor: '#14161D', opacity: 0, fillOpacity: 0, interactive: false }).addTo(map);
        const all = L.featureGroup(lines);
        const Fit = L.Control.extend({
          options: { position: 'topright' },
          onAdd() {
            const b = L.DomUtil.create('button', 'trk-fit');
            b.type = 'button'; b.textContent = 'Tota la ruta'; b.title = 'Torna a veure tots els tracks';
            L.DomEvent.disableClickPropagation(b);
            b.addEventListener('click', () => { if (focus != null) setFocus(focus); else map.fitBounds(all.getBounds(), { padding: [28, 28] }); });
            return b;
          },
        });
        map.addControl(new Fit());
        map.on('mousemove', (e) => {
          const pt = map.latLngToContainerPoint(e.latlng); let best = null, bd = 400;
          LL.forEach((ll, ti) => { if (focus != null && ti !== focus) return; for (let i = 0; i < ll.length; i++) { const q = map.latLngToContainerPoint(ll[i]); const dd = (q.x - pt.x) ** 2 + (q.y - pt.y) ** 2; if (dd < bd) { bd = dd; best = [ti, i]; } } });
          if (best) show(best[0], best[1]); else show(null);
        });
        map.on('mouseout', () => show(null));
        map.fitBounds(all.getBounds(), { padding: [28, 28] });
        setTimeout(() => map && map.invalidateSize(), 200);
      } catch (e) { /* sense mapa real: es queda el dibuix */ }
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '200px' });
      io.observe(host);
    } else start();
  }

  let leafletP = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    if (leafletP) return leafletP;
    leafletP = new Promise((res, rej) => {
      const css = document.createElement('link'); css.rel = 'stylesheet';
      css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css'; document.head.appendChild(css);
      const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';
      s.onload = () => res(); s.onerror = () => { leafletP = null; rej(new Error('leaflet')); }; document.head.appendChild(s);
    });
    return leafletP;
  }

  /* ---------- Ferm (asfalt / pista / corriol) amb OpenStreetMap ----------
     Es demanen a Overpass els camins a menys de 20 m del recorregut i, cada 20 m, es mira sobre quin camí passa.
     Mateixa classificació que la funció «avisos» del servidor. © col·laboradors d'OpenStreetMap (ODbL). */
  const PAVED = new Set(['asphalt', 'paved', 'concrete', 'concrete:plates', 'concrete:lanes', 'paving_stones', 'sett', 'cobblestone', 'unhewn_cobblestone', 'metal', 'wood', 'chipseal', 'bricks']);
  const FIRM = new Set(['compacted', 'fine_gravel', 'gravel', 'pebblestone']);
  const UNPAVED = new Set([...FIRM, 'unpaved', 'dirt', 'earth', 'ground', 'grass_paver', 'grass', 'mud', 'rock', 'sand', 'woodchips', 'stepping_stones']);
  const ROADS = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service', 'living_street', 'pedestrian', 'cycleway',
    'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'busway']);
  const NARROW = new Set(['path', 'footway', 'bridleway', 'steps']);
  function classifyWay(t = {}) {
    const hw = t.highway || '', sf = String(t.surface || '').split(';')[0].trim();
    if (PAVED.has(sf)) return 'asfalt';
    if (NARROW.has(hw)) return FIRM.has(sf) && !t.sac_scale && !t['mtb:scale'] ? 'pista' : 'corriol';
    if (UNPAVED.has(sf)) return 'pista';
    if (hw === 'track') return t.tracktype === 'grade1' ? 'asfalt' : 'pista';
    if (ROADS.has(hw)) return 'asfalt';
    return 'nd';
  }
  // Servidors públics d'OpenStreetMap (Overpass). Es pregunta al primer i, si en pocs segons no respon,
  // també als altres: el primer que contesta bé és el que val.
  const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass.osm.jp/api/interpreter'];
  const HW = 'motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|living_street|pedestrian|cycleway|busway|road|track|path|footway|bridleway|steps|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link';
  // El recorregut es parteix en trossos d'1,5 km com a màxim i es demanen els camins de cada rectangle (amb 30 m de marge).
  // És una consulta molt més lleugera per al servidor que buscar «al voltant» de tota la línia.
  function boxesOf(pts) {
    const boxes = []; let cur = null;
    for (const p of pts) {
      const la = +p[0], lo = +p[1];
      if (!cur) { cur = { s: la, n: la, w: lo, e: lo, lastLa: la, lastLo: lo }; continue; }
      const s2 = Math.min(cur.s, la), n2 = Math.max(cur.n, la), w2 = Math.min(cur.w, lo), e2 = Math.max(cur.e, lo);
      if (hav([s2, w2], [n2, e2]) > 1.5) { boxes.push(cur); cur = { s: Math.min(la, cur.lastLa), n: Math.max(la, cur.lastLa), w: Math.min(lo, cur.lastLo), e: Math.max(lo, cur.lastLo) }; }
      else { cur.s = s2; cur.n = n2; cur.w = w2; cur.e = e2; }
      cur.lastLa = la; cur.lastLo = lo;
    }
    if (cur) boxes.push(cur);
    const m = 0.0003;
    return boxes.map((b) => [b.s - m, b.w - m * 1.35, b.n + m, b.e + m * 1.35].map((x) => x.toFixed(5)).join(','));
  }
  function askOne(url, q, signal) {
    const t0 = Date.now();
    return fetch(url, { method: 'POST', body: new URLSearchParams({ data: q }), signal }).then(async (r) => {
      const txt = await r.text();
      let j = null; try { j = JSON.parse(txt); } catch (e) { /* no és JSON: missatge d'error del servidor */ }
      if (!r.ok || !j) {
        const plain = txt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const why = (txt.match(/<remark>([\s\S]*?)<\/remark>/) || [])[1] || (plain.match(/Error\s*:\s*(.*)$/i) || [])[1] || plain;
        throw new Error(`${new URL(url).host}: ha respost ${r.status}${why ? ' · ' + why.trim().slice(0, 160) : ''}`);
      }
      if (!Array.isArray(j.elements)) throw new Error(`${new URL(url).host}: resposta sense dades`);
      return { elements: j.elements, host: new URL(url).host, ms: Date.now() - t0 };
    }, (e) => { throw new Error(`${new URL(url).host}: ${e.name === 'AbortError' ? 'no ha respost a temps' : 'no s’hi ha pogut connectar (' + (e.message || e) + ')'}`); });
  }
  function askHedged(q) {
    return new Promise((resolve, reject) => {
      const ctls = [], errs = []; let done = false, started = 0;
      const start = () => {
        if (done || started >= OVERPASS.length) return;
        const ctl = new AbortController(); ctls.push(ctl); const i = started++;
        const to = setTimeout(() => ctl.abort(), 30000);
        askOne(OVERPASS[i], q, ctl.signal).then((r) => { clearTimeout(to); if (done) return; done = true; ctls.forEach((c) => c !== ctl && c.abort()); resolve(r); },
          (e) => { clearTimeout(to); if (done) return; errs.push(e.message); if (errs.length === OVERPASS.length) { done = true; reject(new Error(errs.join(' · '))); } else start(); });
      };
      start();
      for (let k = 1; k < OVERPASS.length; k++) setTimeout(start, k * 4000);
    });
  }
  async function overpassQuery(q, onStep) {
    try { return (await askHedged(q)).elements; } catch (e) {
      onStep?.('Els servidors d’OpenStreetMap van carregats, ho tornem a provar…');
      await new Promise((res) => setTimeout(res, 4000));
      try { return (await askHedged(q)).elements; } catch (e2) { throw new Error('OpenStreetMap no ha respost. ' + e2.message); }
    }
  }
  // Prova ràpida de connexió (Administració → Estat): demana els camins d'un quadrat petit a cada servidor
  async function testOverpass() {
    const q = '[out:json][timeout:20];way[highway](41.3870,2.1690,41.3890,2.1710);out tags 5;';
    const val = (async () => {
      const t0 = Date.now();
      try { const j = await askValhalla([[41.38790, 2.16990], [41.38860, 2.17080], [41.38930, 2.17170]]); return { host: 'valhalla1.openstreetmap.de (principal)', ok: true, ms: Date.now() - t0, n: (j.edges || []).length }; }
      catch (e) { return { host: 'valhalla1.openstreetmap.de (principal)', ok: false, error: e.message }; }
    })();
    return Promise.all([val, ...OVERPASS.map(async (url) => {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 25000);
      try { const r = await askOne(url, q, ctl.signal); return { host: r.host + ' (reserva)', ok: true, ms: r.ms, n: r.elements.length }; }
      catch (e) { return { host: new URL(url).host + ' (reserva)', ok: false, error: e.message }; } finally { clearTimeout(to); }
    })]);
  }
  async function overpassWays(pts, onStep) {
    const boxes = boxesOf(pts), ways = new Map();
    for (let i = 0; i < boxes.length; i += 40) {
      const q = `[out:json][timeout:60];(${boxes.slice(i, i + 40).map((b) => `way[highway~"^(${HW})$"](${b});`).join('')});out tags geom;`;
      for (const w of await overpassQuery(q, onStep)) ways.set(w.id, w);
    }
    return [...ways.values()];
  }
  function measureSurface(pts, ways, step = 20, maxDist = 20) {
    const res = { asfalt: 0, pista: 0, corriol: 0, nd: 0 };
    if (!pts || pts.length < 2) return res;
    const kx = Math.cos(pts[0][0] * Math.PI / 180) * 111320, ky = 110540, P = (lat, lon) => [lon * kx, lat * ky];
    const CELL = 50, grid = new Map(), segs = [];
    for (const w of ways) {
      const g = w.geometry || []; if (g.length < 2) continue;
      const c = classifyWay(w.tags);
      for (let i = 0; i < g.length - 1; i++) {
        const a = P(g[i].lat, g[i].lon), b = P(g[i + 1].lat, g[i + 1].lon), id = segs.push({ a, b, c }) - 1;
        const x0 = Math.floor((Math.min(a[0], b[0]) - maxDist) / CELL), x1 = Math.floor((Math.max(a[0], b[0]) + maxDist) / CELL);
        const y0 = Math.floor((Math.min(a[1], b[1]) - maxDist) / CELL), y1 = Math.floor((Math.max(a[1], b[1]) + maxDist) / CELL);
        if ((x1 - x0 + 1) * (y1 - y0 + 1) > 4000) continue;
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const k = x + ':' + y; const l = grid.get(k); if (l) l.push(id); else grid.set(k, [id]); }
      }
    }
    const nearest = (p) => {
      const l = grid.get(Math.floor(p[0] / CELL) + ':' + Math.floor(p[1] / CELL)); if (!l) return 'nd';
      let best = maxDist, cat = 'nd';
      for (const id of l) {
        const { a, b, c } = segs[id], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
        const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
        const d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
        if (d <= best) { best = d; cat = c; }
      }
      return cat;
    };
    for (let i = 0; i < pts.length - 1; i++) {
      const a = P(pts[i][0], pts[i][1]), b = P(pts[i + 1][0], pts[i + 1][1]), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!len) continue;
      const n = Math.max(1, Math.round(len / step));
      for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; res[nearest([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])] += len / n; }
    }
    for (const k of Object.keys(res)) res[k] = Math.round(res[k]);
    return res;
  }
  /* ---------- Mètode principal: Valhalla (motor de rutes d'OpenStreetMap, el que fa servir openstreetmap.org) ----------
     «trace_attributes» encaixa el recorregut sobre la xarxa de camins (com un GPS) i diu el ferm i el tipus de cada tram. */
  const VALHALLA = 'https://valhalla1.openstreetmap.de/trace_attributes';
  function valhallaCat(e) {
    const sf = e.surface || '', use = e.use || '';
    if (/^paved/.test(sf)) return 'asfalt';
    if (['footway', 'path', 'steps', 'bridleway', 'mountain_bike', 'pedestrian'].includes(use)) return ['compacted', 'gravel'].includes(sf) ? 'pista' : 'corriol';
    if (sf === 'path' || sf === 'impassable') return 'corriol';
    if (['compacted', 'dirt', 'gravel'].includes(sf)) return 'pista';
    if (use === 'track') return 'pista';
    return sf || e.road_class ? 'asfalt' : 'nd';
  }
  async function askValhalla(shape) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 30000);
    try {
      const r = await fetch(VALHALLA, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shape: shape.map((p) => ({ lat: +(+p[0]).toFixed(6), lon: +(+p[1]).toFixed(6) })), costing: 'bicycle',
          costing_options: { bicycle: { bicycle_type: 'Mountain' } }, shape_match: 'map_snap', trace_options: { search_radius: 50 },
          filters: { attributes: ['edge.length', 'edge.surface', 'edge.use', 'edge.road_class'], action: 'include' } }) });
      const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch (e) { /* */ }
      if (!r.ok || !j) throw new Error(`valhalla1.openstreetmap.de: ha respost ${r.status}${j?.error ? ' · ' + j.error : ''}`);
      return j;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('valhalla1.openstreetmap.de: no ha respost a temps');
      if (/^valhalla1/.test(e.message)) throw e;
      throw new Error('valhalla1.openstreetmap.de: no s’hi ha pogut connectar (' + (e.message || e) + ')');
    } finally { clearTimeout(to); }
  }
  async function valhallaSurface(pts) {
    const res = { asfalt: 0, pista: 0, corriol: 0, nd: 0 };
    // Trossos de com a màxim 300 punts (uns 25-30 km), amb una petita pausa entre peticions (norma d'ús del servei)
    const chunks = [];
    for (let i = 0; i < pts.length - 1; i += 299) chunks.push(pts.slice(i, i + 300));
    let okChunks = 0, lastErr = null;
    for (let c = 0; c < chunks.length; c++) {
      const ch = chunks[c]; let len = 0;
      for (let i = 0; i < ch.length - 1; i++) len += hav(ch[i], ch[i + 1]) * 1000;
      if (c) await new Promise((r) => setTimeout(r, 1100));
      try {
        const j = await askValhalla(ch); okChunks++;
        let matched = 0;
        for (const e of j.edges || []) { const m = (Number(e.length) || 0) * 1000; matched += m; res[valhallaCat(e)] += m; }
        if (matched > len * 1.15) { const k = (len * 1.15) / matched; for (const x of ['asfalt', 'pista', 'corriol']) res[x] *= k; matched = len * 1.15; }
        res.nd += Math.max(0, len - matched);
      } catch (e) { lastErr = e; res.nd += len; }
    }
    if (!okChunks) throw lastErr || new Error('valhalla1.openstreetmap.de: sense resposta');
    for (const k of Object.keys(res)) res[k] = Math.round(res[k]);
    return res;
  }
  // Ferm d'un track (punts [lat, lon, ele]). Es guarda 30 dies al navegador perquè no calgui tornar-lo a demanar.
  const cacheKey = (pts) => { let h = 0; for (let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 200))) h = (h * 31 + Math.round(pts[i][0] * 1e5) + Math.round(pts[i][1] * 1e5)) | 0;
    return `gc-ferm-v3:${pts.length}:${h}`; };
  async function surfaceOf(pts, onStep) {
    const k = cacheKey(pts);
    try { const c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && Date.now() - c.t < 30 * 864e5) return c.r; } catch (e) { /* sense memòria del navegador */ }
    let r;
    try { r = await valhallaSurface(pts); }
    catch (e1) {
      // Reserva: servidors Overpass
      onStep?.('Provant un altre servidor d’OpenStreetMap…');
      try { r = measureSurface(pts, await overpassWays(pts, onStep)); }
      catch (e2) { throw new Error(`${e1.message} · ${e2.message}`); }
    }
    try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), r })); } catch (e) { /* ple o no disponible */ }
    return r;
  }
  // Ferm de tots els tracks d'una sortida, en el format que es desa a la base de dades
  async function surfaceAll(list, onStep) {
    const tracks = [];
    for (let i = 0; i < list.length; i++) { if (list.length > 1) onStep?.(`Calculant el ferm del track ${i + 1} de ${list.length}…`); tracks.push(await surfaceOf(list[i], onStep)); }
    const total = { asfalt: 0, pista: 0, corriol: 0, nd: 0 };
    tracks.forEach((t) => Object.keys(total).forEach((k) => { total[k] += t[k]; }));
    return { v: 1, at: new Date().toISOString(), tracks, total };
  }
  return { parseGpx, fromPoints, toGpx, summary, miniSvg, noGpxMini, thumbPath, render, renderMulti, colorOf, fmtKm, classifyWay, measureSurface, surfaceOf, surfaceAll, testOverpass };
})();
