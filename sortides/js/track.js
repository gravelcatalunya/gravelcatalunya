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

  return { parseGpx, fromPoints, toGpx, summary, miniSvg, noGpxMini, thumbPath, render, fmtKm };
})();
