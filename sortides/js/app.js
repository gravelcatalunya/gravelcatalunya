(() => {
'use strict';
const CFG = window.GC_CONFIG || {};
// Si hi ha Supabase configurat però la llibreria no s'ha pogut carregar (bloquejador, xarxa…),
// no es passa mai al mode demostració: es mostra un avís (vegeu init)
const LOAD_FAIL = !!CFG.SUPABASE_URL && !(window.supabase && window.createSupabaseStore);
const store = (CFG.SUPABASE_URL && !LOAD_FAIL) ? window.createSupabaseStore(CFG) : window.createDemoStore();
const DEMO = !LOAD_FAIL && store.mode === 'demo';

const PROV = ['Barcelona', 'Tarragona', 'Lleida', 'Girona', 'Fora de Catalunya'];
// Icona 🏅 amb el nombre de medalles de l'any al costat d'un nom (només si en té alguna)
const medalBadge = (r, id) => { const n = r?.medalCounts?.[id]; return n ? `<span class="mbadge" title="${n} medall${n === 1 ? 'a' : 'es'} el ${new Date().getFullYear()}" aria-label="${n} medall${n === 1 ? 'a' : 'es'}"><i aria-hidden="true">🏅</i><b>${n}</b></span>` : ''; };
// Medalles: l'administració les pot desactivar per a tothom (app_settings, clau «medals»)
// Previsió meteorològica: es pot desactivar per a sortides socials i per a esdeveniments (administració)
const weatherOn = async (collab) => { try { const v = await store.getSetting('weather'); return !(v && v[collab ? 'events' : 'rides'] === false); } catch (e) { return true; } };
const medalsEnabled = async () => { try { const v = await store.getSetting('medals'); return !(v && v.enabled === false); } catch (e) { return true; } };
// Medalles anuals (es calculen a la base de dades; aquí només hi ha els textos)
const EYE = '<svg class="ico-eye" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>';
const EYE_OFF = '<svg class="ico-eye" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 3l18 18M10.6 5.6A10.6 10.6 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a17.6 17.6 0 0 1-3.2 4M6.6 6.7C3.7 8.5 2 12 2 12s3.6 6.5 10 6.5c1.7 0 3.2-.4 4.5-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MEDALS = [
  { code: 'debutant', icon: '🌱', name: 'Debutant', how: 'Participa en la teva primera sortida social de l’any.', unit: ['sortida', 'sortides'] },
  { code: 'rodador', icon: '🚴', name: 'Rodador/a', how: 'Participa en cinc sortides socials durant l’any.', unit: ['sortida', 'sortides'] },
  { code: 'pioner', icon: '🚩', name: 'Pioner/a', how: 'Organitza la teva primera sortida social de l’any.', unit: ['organitzada', 'organitzades'] },
  { code: 'guia', icon: '🧭', name: 'Guia', how: 'Organitza cinc sortides socials durant l’any.', unit: ['organitzada', 'organitzades'] },
  { code: 'tracador', icon: '🗺️', name: 'Traçador/a de camins', how: 'Organitza deu sortides socials durant l’any.', unit: ['organitzada', 'organitzades'] },
  { code: 'referent', icon: '🏆', name: 'Referent', how: 'Organitza quinze sortides socials durant l’any.', unit: ['organitzada', 'organitzades'] },
  { code: 'bikepacker', icon: '🏕️', name: 'Bikepacker', how: 'Participa en una sortida de bikepacking (de més d’un dia) durant l’any.', unit: ['bikepacking', 'bikepackings'] },
  { code: 'rodamon', icon: '🌍', name: 'Rodamón', how: 'Participa en almenys una sortida a cadascuna de les quatre províncies: Barcelona, Girona, Lleida i Tarragona.', unit: ['província', 'províncies'] },
  { code: 'volta', icon: '🏁', name: 'Volta a Catalunya', how: 'Recorre 1.000 km sumant les sortides socials de l’any.', unit: ['km', 'km'] },
];
const LEV = ['Fàcil', 'Moderat', 'Difícil', 'Molt difícil', 'Només experts/es'];
const MONTHS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
const MSHORT = ['gen', 'febr', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des'];
const WDL = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
const IMG_MAX_BYTES = 90 * 1024;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Emoticones per als comentaris: un botó petit (😊) obre un selector per categories, a l'estil WhatsApp.
// Un clic posa l'emoticona on hi ha el cursor; les més fetes servir surten a «Recents».
const EMO_CATS = [
  ['🕘', 'Recents', []],
  ['😀', 'Cares', '😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😜 🤪 😎 🤩 🥳 😏 😌 🤔 🤗 🫡 🤭 😴 🥵 🥶 😮‍💨 😬 😱 😢 😭 😤 😡 🤯 🙄 🫠'],
  ['👍', 'Gestos i cors', '👍 👎 👌 ✌️ 🤞 🤘 🤙 👋 👏 🙌 🙏 💪 🤝 ✋ 👊 🫶 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💯 ✨ 🔥 ⭐ ✅ ❌ ❗ ❓ 💬 👀'],
  ['🚵', 'Gravel', '🚴 🚴‍♀️ 🚴‍♂️ 🚵 🚵‍♀️ 🚵‍♂️ 🚲 🛞 🔧 🪛 🧰 🦺 ⛑️ 🏁 🏆 🥇 🥈 🥉 🎖️ 📍 🗺️ 🧭 ⏱️ ⌚ 📸 🚗 🚐 🚆 🅿️ 🔋 💦 🧴'],
  ['⛰️', 'Natura i temps', '⛰️ 🏔️ 🌄 🌅 🌲 🌳 🍂 🍁 🌾 🌻 🌸 🌊 🏞️ 🏕️ ☀️ 🌤️ ⛅ 🌦️ 🌧️ ⛈️ 🌩️ ❄️ 🌬️ 🌫️ 🌈 🌙 🐗 🐄 🐑 🐕 🦅 🐝'],
  ['🥐', 'Menjar i beure', '🥐 🥖 🥪 🍳 🥓 🍕 🍔 🍝 🥗 🍎 🍌 🍊 🍇 🫒 🧀 🍫 🍪 🍰 ☕ 🍵 🧃 🥤 💧 🍺 🍻 🍷 🥂 🍹'],
  ['🎉', 'Celebració i avisos', '🎉 🎊 🎂 🎁 🎶 📅 ⏰ 🔔 📢 📌 🎯 💡 🆗 🆕 🔝'],
].map(([icon, name, list]) => ({ icon, name, list: Array.isArray(list) ? list : list.split(' ') }));
const EMO_ALL = new Set(EMO_CATS.flatMap((c) => c.list));
const EMO_DEFAULT = ['👍', '❤️', '😂', '🙌', '👏', '💪', '🔥', '🚵', '⛰️', '☀️', '🥐', '🍺'];
const emoRecent = () => { try { const v = JSON.parse(localStorage.getItem('gc-emo-recents') || '[]'); const ok = Array.isArray(v) ? v.filter((x) => EMO_ALL.has(x)) : []; return ok.length ? ok : EMO_DEFAULT; } catch (e) { return EMO_DEFAULT; } };
const emoRemember = (e) => { try { localStorage.setItem('gc-emo-recents', JSON.stringify([e, ...emoRecent().filter((x) => x !== e)].slice(0, 24))); } catch (err) { /* no és crític */ } };
const emojiBar = () => `<div class="emo-tool"><button type="button" class="emo-btn" data-emoopen aria-haspopup="dialog" aria-expanded="false" aria-label="Afegeix una emoticona" title="Emoticones">😊</button></div>`;
const emoGrid = (k) => (k === 0 ? emoRecent() : EMO_CATS[k].list).map((e) => `<button type="button" data-emo="${esc(e)}" aria-label="${esc(e)}">${esc(e)}</button>`).join('');
const emoClose = () => $$('.emo-pop').forEach((x) => { x.closest('.emo-tool')?.querySelector('[data-emoopen]')?.setAttribute('aria-expanded', 'false'); x.remove(); });
document.addEventListener('mousedown', (e) => { if (e.target.closest?.('[data-emo], [data-emotab]')) e.preventDefault(); });   // no treu el cursor del quadre de text
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('.emo-pop')) { const b = $('.emo-pop').closest('.emo-tool').querySelector('[data-emoopen]'); emoClose(); b?.focus(); } });
document.addEventListener('click', (e) => {
  const open = e.target.closest?.('[data-emoopen]');
  if (open) {
    const had = open.getAttribute('aria-expanded') === 'true'; emoClose(); if (had) return;
    const pop = document.createElement('div'); pop.className = 'emo-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Emoticones');
    pop.innerHTML = `<div class="emo-tabs" role="tablist">${EMO_CATS.map((c, i) => `<button type="button" role="tab" data-emotab="${i}" aria-selected="${i === 0}" title="${esc(c.name)}" aria-label="${esc(c.name)}">${c.icon}</button>`).join('')}</div>
      <div class="emo-name">${esc(EMO_CATS[0].name)}</div><div class="emo-grid">${emoGrid(0)}</div>`;
    open.after(pop); open.setAttribute('aria-expanded', 'true'); pop.querySelector('[data-emo]')?.focus({ preventScroll: true });
    return;
  }
  const tab = e.target.closest?.('[data-emotab]');
  if (tab) {
    const pop = tab.closest('.emo-pop'), k = Number(tab.dataset.emotab);
    pop.querySelectorAll('[data-emotab]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
    pop.querySelector('.emo-name').textContent = EMO_CATS[k].name; pop.querySelector('.emo-grid').innerHTML = emoGrid(k); pop.querySelector('.emo-grid').scrollTop = 0;
    return;
  }
  const b = e.target.closest?.('[data-emo]');
  if (!b) { if (!e.target.closest?.('.emo-pop')) emoClose(); return; }
  const add = b.dataset.emo; if (!EMO_ALL.has(add)) return;
  const ta = b.closest('.field, .rform, .cedit')?.querySelector('textarea'); if (!ta) return;
  const max = Number(ta.maxLength) > 0 ? ta.maxLength : 1000;
  if (ta.value.length + add.length > max) return;
  const st = ta.selectionStart ?? ta.value.length, en = ta.selectionEnd ?? st;
  ta.setRangeText(add, st, en, 'end'); ta.focus({ preventScroll: true }); ta.dispatchEvent(new Event('input', { bubbles: true }));
  emoRemember(add);
});
const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const startToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const ts = (r) => new Date(r.date).getTime();
// Sortides de diversos dies: endDate és l’últim dia (AAAA-MM-DD). Una sortida en curs encara surt com a prevista.
const endDay = (r) => { if (!r.endDate) return null; const [y, m, d] = r.endDate.split('-').map(Number); return new Date(y, m - 1, d); };
const endTs = (r) => (r.endDate ? endDay(r).getTime() + 864e5 - 1 : ts(r));
const nDays = (r) => { if (!r.endDate) return 1; const s0 = new Date(r.date); s0.setHours(0, 0, 0, 0); return Math.round((endDay(r) - s0) / 864e5) + 1; };
const isUpcoming = (r) => endTs(r) >= startToday();
const isFuture = (r) => ts(r) > Date.now();
const safeImg = (s) => (typeof s === 'string' && /^(https:\/\/|data:image\/)/.test(s) ? s : '');
const safeUrl = (s) => (typeof s === 'string' && /^https:\/\//i.test(s) ? s : '');
const mapsLink = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const mapsEmbed = (q) => 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&z=14&output=embed';
const deMonth = (m) => (/^[aeiou]/.test(MONTHS[m]) ? 'd’' : 'de ') + MONTHS[m];
const hour = (d) => `${d.getHours()}:${pad(d.getMinutes())}`;
const longDate = (s) => { const d = new Date(s); return `${WDL[d.getDay()]} ${d.getDate()} ${deMonth(d.getMonth())}, a les ${hour(d)}`; };
const stamp = (s) => { const d = new Date(s), now = new Date(), mins = Math.round((now - d) / 6e4);
  if (mins < 1) return 'ara mateix'; if (mins < 60) return `fa ${mins} min`;
  const sameDay = d.toDateString() === now.toDateString(), y = new Date(now); y.setDate(now.getDate() - 1);
  if (sameDay) return `avui a les ${hour(d)}`; if (d.toDateString() === y.toDateString()) return `ahir a les ${hour(d)}`;
  return `${d.getDate()} ${deMonth(d.getMonth())}${d.getFullYear() !== now.getFullYear() ? ' de ' + d.getFullYear() : ''}, a les ${hour(d)}`; };
const stampLong = (s) => { const d = new Date(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${hour(d)}`; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function countdown(s) {
  const d = new Date(s); d.setHours(0, 0, 0, 0);
  const n = Math.round((d.getTime() - startToday()) / 864e5);
  return n <= 0 ? 'Avui' : n === 1 ? 'Demà' : `D’aquí a ${n} dies`;
}

let ME = null;
const active = () => (ME && !ME.blocked ? ME : null);
const isAdmin = () => active()?.role === 'admin';
const canEdit = (r) => !!active() && (isAdmin() || r.organizerId === ME.id);
// Després de començar una sortida social, qui l'organitza o l'administració marca qui no s'hi va presentar
// Esdeveniments (Avantatges): «Estic interessat/da». Ningú de fora veu qui ni quants; l'administració, sí.
function interestCard(r, { joined, open, pub, u }) {
  let act;
  if (!pub && !r.cancelled) act = '<p class="muted" style="margin:0">Es podrà marcar quan l’esdeveniment es publiqui.</p>';
  else if (r.cancelled) act = '<p class="muted" style="margin:0">Aquest esdeveniment s’ha anul·lat.</p>';
  else if (!open) act = '<p class="muted" style="margin:0">Aquest esdeveniment ja s’ha fet.</p>';
  else if (!ME) act = '<button class="btn block" id="needLogin3">Entra per marcar que t’interessa</button>';
  else if (!u) act = '<p class="muted" style="margin:0">El teu compte està bloquejat.</p>';
  else act = `<button class="btn block ${joined ? 'ghost' : ''}" id="toggleJoin" aria-pressed="${joined}">${joined ? '✓ T’interessa · Desmarca-ho' : 'Estic interessat/da'}</button>`;
  const admin = isAdmin() ? `<div class="interest-adm"><b>${r.participants.length}</b> ${r.participants.length === 1 ? 'persona interessada' : 'persones interessades'} <span class="muted">· només ho veu l’administració</span>
      ${r.participants.length ? `<details><summary>Qui són</summary><ul class="people">${r.participants.map((p) => (p.name ? `<li><a href="#perfil-${esc(p.name)}">${esc(p.name)}</a></li>` : '<li>Compte esborrat</li>')).join('')}</ul></details>` : ''}</div>` : '';
  return `<div class="card interest"><h2>T’interessa?</h2>
    <p class="interest-txt">${joined ? 'Ho tens marcat: t’avisarem' : 'Marca «Estic interessat/da» i t’avisarem'} a la campana i per correu si hi ha canvis a l’esdeveniment (data, lloc o anul·lació) i el dia abans.</p>
    ${act}
    <p class="hint interest-priv">Ningú més veu qui hi està interessat/da.</p>
    ${admin}</div>`;
}
const attendEditable = (r) => canEdit(r) && !r.cancelled && !r.collab && new Date(r.date) <= new Date();
const roleLabel = (r) => (r === 'admin' ? 'Administració' : 'Persona registrada');
const orgName = (r) => r.organizerName || 'Compte esborrat';
const rideKey = (r) => r.slug || r.id;
const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
const RESERVED_RE = (u) => /(^|[._])(admin|administracio|administrador|moderador|moderacio|suport|oficial|staff|root)([._]|$)/.test(u) || u.replace(/[._]/g, '').includes('gravelcatalunya');
const toUsername = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/·/g, '').replace(/\s+/g, '.').replace(/[^a-z0-9_.]/g, '').slice(0, 20);

function errText(e) {
  const m = String(e?.message || e || '');
  const code = String(e?.code || '');
  console.error(e);
  // Errors de Supabase Auth (registre i entrada): es miren pel codi, que és més fiable que el text
  if (code === 'mfa_verification_failed' || code === 'mfa_challenge_expired' || /invalid totp|totp code|challenge.*expired/i.test(m)) return 'El codi no és correcte o ja ha caducat. Espera que l’app en mostri un de nou i torna-ho a provar.';
  if (code === 'insufficient_aal' || /aal2/i.test(m)) return 'Per fer això has d’haver entrat amb el codi de verificació. Surt del compte i torna a entrar.';
  if (/mfa.*(disabled|not enabled)|enroll.*disabled/i.test(m) || code === 'mfa_totp_enroll_not_enabled') return 'La verificació en dos passos no està activada al projecte de Supabase (Authentication > Multi-Factor > TOTP).';
  if (code === 'too_many_enrolled_mfa_factors') return 'Hi ha massa intents d’activació a mitges. Torna-ho a provar d’aquí a uns minuts.';
  if (/error sending|sending (confirmation|recovery|magic)/i.test(m) || code === 'smtp_error') return 'No hem pogut enviar el correu de confirmació. Torna-ho a provar d’aquí a uns minuts. Si continua passant, escriu-nos.';
  if (/database error saving new user/i.test(m)) return 'No s’ha pogut crear el compte. Prova amb un altre nom d’usuari i, si continua passant, escriu-nos.';
  if (code === 'email_address_invalid' || /email address .* is invalid|invalid format/i.test(m)) return 'Aquest correu no és vàlid. Revisa’l o fes-ne servir un altre.';
  if (code === 'email_address_not_authorized') return 'Ara mateix no podem enviar correus a aquesta adreça. Prova amb un altre correu o escriu-nos.';
  if (code === 'signup_disabled' || /signups not allowed/i.test(m)) return 'Ara mateix no es poden crear comptes nous.';
  if (code === 'over_email_send_rate_limit' || /email rate limit/i.test(m)) return 'S’han enviat massa correus en poca estona. Torna-ho a provar d’aquí a una hora.';
  // Falta executar alguna migració a Supabase (taula o columna que encara no existeix)
  if (code === 'PGRST205' || code === 'PGRST204' || code === '42P01' || code === '42703') { const what = (m.match(/'([a-z_]{1,40})' column of '([a-z_]{1,40})'/) || m.match(/column ([a-z_.]{1,60}) does not exist/) || m.match(/table '(?:public\.)?([a-z_]{1,40})'/) || []).slice(1).filter(Boolean).reverse().join('.'); return isAdmin() ? `A la base de dades li falta una actualització${what ? ' (' + what + ')' : ''}: executa les migracions pendents de la carpeta supabase al SQL Editor (codi: ${code}).` : 'Aquesta secció encara no està disponible. Torna-ho a provar més tard.'; }
  if (/ride_locked/.test(m)) return 'Aquesta sortida ja s’ha fet: no se’n pot canviar la data, els quilòmetres ni la província, ni tornar-la a activar. Si cal corregir-ho, escriu a l’administració.';
  if (/ride_past_date/.test(m)) return 'La data de la sortida ha de ser posterior a ara.';
  if (/comment_blocked/.test(m)) return 'El comentari conté paraules que no estan permeses. Revisa’l, si us plau.';
  if (/comment_spam/.test(m)) return 'Sembla spam: com a màxim un enllaç per comentari (els comptes nous encara no en poden posar) i sense caràcters repetits.';
  if (/comment_duplicate/.test(m)) return 'Ja has enviat aquest mateix comentari fa poc.';
  if (code === 'captcha_failed') return 'No s’ha pogut comprovar que no ets un robot. Torna-ho a provar.';
  if (code === 'user_already_exists' || code === 'email_exists') return 'Ja hi ha un compte amb aquest correu. Entra o recupera la contrasenya.';
  if (code === 'weak_password' || /weak|pwned|leaked/i.test(m)) return 'Aquesta contrasenya no és prou segura (o ha aparegut en filtracions conegudes). Tria’n una altra.';
  if (code === 'over_request_rate_limit' || /rate limit/i.test(m)) return 'Massa intents en poca estona. Espera uns minuts i torna-ho a provar.';
  if (/Invalid login credentials/i.test(m)) return 'El correu o la contrasenya no són correctes.';
  if (/Email not confirmed/i.test(m)) return 'Encara no has confirmat el correu. Revisa la safata d’entrada.';
  if (/already registered|already exists|Ja hi ha un compte/i.test(m)) return 'Ja hi ha un compte amb aquest correu.';
  if (/Password should|weak/i.test(m)) return 'La contrasenya és massa feble. Ha de tenir almenys 10 caràcters, amb lletres i números.';
  if (/rate limit|too many/i.test(m)) return 'Massa intents seguits. Espera uns minuts i torna-ho a provar.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'No hi ha connexió amb el servidor. Comprova la xarxa i torna-ho a provar.';
  if (e?.code === '42501' || /row-level security|permission|permís|No permès/i.test(m)) return 'No tens permís per fer això.';
  if (m === 'username_taken' || /profiles_username_key|duplicate key/i.test(m)) return 'Aquest nom d’usuari ja existeix. Prova’n un altre.';
  if (/rate_limited/.test(m)) return 'Massa accions seguides. Espera un minut i torna-ho a provar.';
  if (/delete_denied/.test(m)) return 'No es pot esborrar: s’hi ha apuntat més gent. Anul·la-la, així rebran l’avís.';
  if (/reply_invalid/.test(m)) return 'No s’ha pogut publicar la resposta: potser el comentari ja s’ha esborrat. Recarrega la fitxa.';
  if (/message_length/.test(m)) return 'L’assumpte ha de tenir entre 3 i 100 caràcters i el missatge, entre 5 i 2.000.';
  if (/upload_quota/.test(m)) return 'Has arribat al límit de fitxers que pots pujar avui. Torna-ho a provar demà o escriu a l’administració.';
  if (/message_rate/.test(m)) return 'Ja s’han enviat massa missatges d’aquesta sortida en les últimes 24 hores. Torna-ho a provar demà.';
  if (/username_reserved/.test(m)) return 'Aquest nom d’usuari està reservat. Prova’n un altre.';
  if (m === 'target_admin') return 'No es pot esborrar una persona administradora. Primer treu-li el rol.';
  if (m === 'self_delete') return 'El teu propi compte l’has d’esborrar des de «El meu compte».';
  if (m === 'last_admin') return 'Ets l’única persona administradora. Abans d’esborrar el compte, fes administrador/a algú altre.';
  if (/captcha/i.test(m)) return 'No s’ha pogut comprovar que no ets un robot. Torna-ho a provar.';
  if (/espai/.test(m)) return m;
  if (/payload too large|exceeded the maximum/i.test(m)) return 'La imatge pesa massa. Prova’n una altra.';
  // Si no és cap error conegut, s’ensenya el codi perquè la persona ens el pugui dir
  const ref = (code || m).replace(/[^\w .:-]/g, '').slice(0, 60);
  return 'Alguna cosa no ha funcionat. Torna-ho a provar.' + (ref ? ` (codi: ${ref})` : '');
}

let toastT;
function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3400);
}
async function busy(btn, fn) {
  if (btn) btn.disabled = true;
  try { return await fn(); } finally { if (btn && btn.isConnected) btn.disabled = false; }
}

function blaze(l, withLabel = true) {
  return `<span class="blaze l${l}" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>${withLabel ? `<span class="lvl">${LEV[l]}</span>` : ''}`;
}

/* ---------------- Text amb format ----------------
   Només es permeten paràgrafs, salts de línia, negreta i llistes.
   Es neteja sempre en mostrar-lo i en desar-lo. */
const RICH_TAGS = { P: 'p', DIV: 'p', H1: 'p', H2: 'p', H3: 'p', H4: 'p', H5: 'p', H6: 'p', BLOCKQUOTE: 'p', BR: 'br', B: 'strong', STRONG: 'strong', UL: 'ul', OL: 'ol', LI: 'li' };
function cleanRich(html) {
  const src = String(html || '');
  if (!/<[a-z][\s\S]*>/i.test(src)) return src.trim().split(/\n{2,}/).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const doc = new DOMParser().parseFromString(`<div>${src}</div>`, 'text/html');
  const walk = (node) => [...node.childNodes].map((n) => {
    if (n.nodeType === 3) return esc(n.nodeValue);
    if (n.nodeType !== 1) return '';
    const tag = RICH_TAGS[n.tagName];
    if (n.tagName === 'SPAN' && /font-weight:\s*(bold|[6-9]00)/i.test(n.getAttribute('style') || '')) return `<strong>${walk(n)}</strong>`;
    if (!tag) return /^(SCRIPT|STYLE|IFRAME|OBJECT|TEMPLATE)$/.test(n.tagName) ? '' : walk(n);
    if (tag === 'br') return '<br>';
    const inner = walk(n);
    if (tag === 'li') return `<li>${inner}</li>`;
    if ((tag === 'ul' || tag === 'ol') && !/<li>/.test(inner)) return '';
    if (tag === 'p' && !inner.replace(/<br>|\s|&nbsp;/g, '')) return '';
    if (tag === 'p' && /<(p|ul|ol)>/.test(inner)) return inner;
    return `<${tag}>${inner}</${tag}>`;
  }).join('');
  return walk(doc.body.firstChild).replace(/(<br>)+(<\/(p|li)>)/g, '$2').trim();
}
function plainText(html) {
  const doc = new DOMParser().parseFromString(`<div>${cleanRich(html).replace(/<\/(p|li)>/g, ' </$1>')}</div>`, 'text/html');
  return doc.body.textContent.replace(/\s+/g, ' ').trim();
}

/* ---------------- Capçalera ---------------- */
// A la fitxa d’una sortida, la secció marcada és la seva (Sortides o Avantatges)
let navRide = 'inici';
function markNav(k) {
  navRide = k;
  $$('#nav a, #menu a').forEach((a) => { if (a.getAttribute('href') === '#' + k) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
function renderHeader() {
  setTimeout(refreshPending, 0);
  const h = currentRoute();
  const links = [['inici', 'Sortides'], ['avantatges', 'Avantatges']];
  if (active()) links.push(['proposa', 'Nova sortida']);
  if (isAdmin()) links.push(['administracio', 'Administració']);
  if (ME) links.push(['compte', 'El meu compte']);
  const cur = h.startsWith('sortida-') || h.startsWith('esdeveniment-') ? navRide : h.startsWith('administracio-') ? 'administracio' : h;
  const html = links.map(([k, t]) => `<a href="#${k}" ${cur === k ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  $('#nav').innerHTML = html; $('#menu').innerHTML = html;
  $('#bar').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
  $('#who').innerHTML = ME
    ? `<a class="bell" id="msgBtn" href="#missatges" aria-label="Missatges" title="Missatges" ${h === 'missatges' ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="m4 7.5 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></a><button type="button" class="bell" id="bellBtn" aria-haspopup="dialog" aria-expanded="false" aria-label="Notificacions" title="Notificacions"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9.5a6 6 0 1 1 12 0c0 4.2 1.6 6 2.4 6.8.3.3.1.7-.3.7H3.9c-.4 0-.6-.4-.3-.7C4.4 15.5 6 13.7 6 9.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9.8 20a2.4 2.4 0 0 0 4.4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button><span class="name">${esc(ME.username)}<span class="role">${ME.blocked ? 'Compte bloquejat' : roleLabel(ME.role)}</span></span><button class="cta quiet" id="logout"><span>Surt</span></button>`
    : `<button class="cta" id="loginBtn"><span>Entra</span></button>`;
  $('#logout')?.addEventListener('click', async () => { await store.signOut(); ME = null; toast('Has sortit del compte.'); route(); });
  $('#loginBtn')?.addEventListener('click', () => openLogin());
  $('#bellBtn')?.addEventListener('click', (e) => { e.stopPropagation(); toggleNotifs(); });
  if ((ME?.id || null) !== notifFor) { notifFor = ME?.id || null; medalsChecked = false; NOTIF = { all: 0, messages: 0 }; }
  closeNotifs();
  paintNotifBadges(); setTimeout(refreshNotifs, 0);
  const b = $('#banner');
  if (ME?.blocked) { b.className = 'banner warn'; b.textContent = 'El teu compte està bloquejat. Pots consultar les sortides, però no apuntar-t’hi ni comentar. Si creus que és un error, escriu a l’organització.'; b.hidden = false; }
  else if (DEMO) {
    b.className = 'banner'; b.innerHTML = 'Mode demostració: les dades es desen només en aquest navegador. <button class="textlink" id="resetDemo">Restaura les dades d’exemple</button>'; b.hidden = false;
    $('#resetDemo').addEventListener('click', async () => { if (await confirmDlg('Es perdran les sortides, els comptes i els comentaris creats en aquest navegador.', 'Restaura les dades')) { store.resetDemo(); ME = null; location.hash = '#inici'; route(); toast('Dades d’exemple restaurades.'); } });
  } else b.hidden = true;
}

/* ---------------- Campana de notificacions ---------------- */
let NOTIF = { all: 0, messages: 0 }, notifFor = null, medalsChecked = false;
const NOTIF_ICON = { new_ride: '🚵', new_event: '🎟️', new_shop: '🏪', comment: '💬', reply: '↩️', changed: '🔄', cancelled: '🚫', reactivated: '✅', message: '✉️', medal: '🏅', approved: '✅', rejected: '⛔' };
function notifText(n) {
  const t = `<b>${esc(n.title)}</b>`, who = `<b>${esc(n.actor || 'Algú')}</b>`, i = n.info || {};
  const quote = (x) => (x ? ` <q>${esc(String(x).slice(0, 140))}</q>` : '');
  switch (n.kind) {
    case 'new_ride': return `Nova sortida${i.province ? ` a ${esc(i.province)}` : ''}: ${t}`;
    case 'new_event': return `Nou esdeveniment a Avantatges: ${t}`;
    case 'new_shop': return `Nou establiment a Avantatges: ${t}${i.benefit ? ` · ${esc(i.benefit)}` : ''}`;
    case 'comment': return `${who} ha comentat a ${t}:${quote(i.text)}`;
    case 'reply': return `${who} ha respost el teu comentari a ${t}:${quote(i.text)}`;
    case 'changed': return `Canvis a ${t}${i.old_date ? ` · nova data: ${esc(longDate(i.date))}` : ''}${i.place ? ` · nou punt de sortida: ${esc(i.place)}` : ''}`;
    case 'cancelled': return `S’ha anul·lat ${t}${i.reason ? `:${quote(i.reason)}` : ''}`;
    case 'reactivated': return `Torna a estar activa ${t}`;
    case 'message': return `Missatge de ${who} sobre ${t}:${quote(i.subject)}`;
    case 'medal': { const m = MEDALS.find((x) => x.code === (i.code || n.title)); return `Has aconseguit la medalla <b>${esc(m ? m.name : n.title)}</b>! Enhorabona 🎉`; }
    case 'approved': return `S’ha publicat la teva sortida ${t}`;
    case 'rejected': return `No s’ha publicat la teva sortida ${t}${i.note ? `:${quote(i.note)}` : ''}`;
    default: return t;
  }
}
async function refreshNotifs() {
  if (!ME) return;
  const me = ME.id;
  if (!medalsChecked && active()) { medalsChecked = true; try { await store.medalsCheck?.(); } catch (e) { /* sense medalles: res */ } }
  try { const c = await store.notifCounts?.(); if (c && ME?.id === me) NOTIF = { all: Number(c.all) || 0, messages: Number(c.messages) || 0 }; } catch (e) { return; }
  paintNotifBadges();
}
function paintNotifBadges() {
  const b = $('#bellBtn');
  if (b) {
    b.querySelector('.nb')?.remove();
    if (NOTIF.all) b.insertAdjacentHTML('beforeend', `<span class="nb">${NOTIF.all > 99 ? '99+' : NOTIF.all}</span>`);
    b.setAttribute('aria-label', NOTIF.all ? `Notificacions: ${NOTIF.all} sense llegir` : 'Notificacions');
  }
  const m = $('#msgBtn');
  if (m) {
    m.querySelector('.nb')?.remove();
    if (NOTIF.messages) m.insertAdjacentHTML('beforeend', `<span class="nb">${NOTIF.messages > 99 ? '99+' : NOTIF.messages}</span>`);
    m.setAttribute('aria-label', NOTIF.messages ? `Missatges: ${NOTIF.messages} sense llegir` : 'Missatges');
  }
}
function closeNotifs() { $('#notifPop')?.remove(); $('#bellBtn')?.setAttribute('aria-expanded', 'false'); }
async function toggleNotifs() {
  if ($('#notifPop')) { closeNotifs(); return; }
  const btn = $('#bellBtn'); if (!btn) return;
  const pop = document.createElement('div');
  pop.id = 'notifPop'; pop.className = 'notif-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Notificacions');
  pop.innerHTML = '<div class="np-head"><b>Notificacions</b><button type="button" class="textlink" id="npAll">Marca-ho tot com a llegit</button></div><div class="np-list"><p class="muted np-empty">Carregant…</p></div><a class="np-foot" href="#compte">Tria de quines províncies vols rebre les sortides noves</a>';
  document.body.appendChild(pop); btn.setAttribute('aria-expanded', 'true');
  const place = () => { const r = btn.getBoundingClientRect(); pop.style.top = `${Math.round(r.bottom + 10)}px`; pop.style.right = `${Math.max(8, Math.round(innerWidth - r.right - 8))}px`; };
  place();
  let list = [];
  try { list = await store.notifList(40); } catch (e) { list = null; }
  if (!$('#notifPop')) return;
  const box = pop.querySelector('.np-list');
  if (!list) { box.innerHTML = '<p class="muted np-empty">No s’han pogut carregar les notificacions.</p>'; return; }
  if (!list.length) { box.innerHTML = '<p class="muted np-empty">No tens cap notificació. Aquí veuràs les sortides noves, els comentaris, els canvis i els missatges de les teves sortides.</p>'; return; }
  box.innerHTML = list.map((n) => `<a class="ni${n.read ? '' : ' unread'}" href="${/^#[a-z0-9_.-]{1,120}$/.test(n.link) ? n.link : '#inici'}" data-nid="${Number(n.id)}">
      <span class="ni-ico" aria-hidden="true">${NOTIF_ICON[n.kind] || '🔔'}</span><span class="ni-txt">${notifText(n)}<small>${relTime(n.at)}</small></span></a>`).join('');
  box.addEventListener('click', (e) => {
    const a = e.target.closest('[data-nid]'); if (!a) return;
    if (a.classList.contains('unread')) { store.notifRead([Number(a.dataset.nid)]).then(refreshNotifs).catch(() => {}); }
    closeNotifs();
  });
  pop.querySelector('#npAll').addEventListener('click', async () => {
    try { await store.notifRead(null, null); pop.querySelectorAll('.ni.unread').forEach((x) => x.classList.remove('unread')); NOTIF = { all: 0, messages: 0 }; paintNotifBadges(); }
    catch (err) { toast(errText(err)); }
  });
  pop.querySelector('.np-foot').addEventListener('click', closeNotifs);
}
document.addEventListener('click', (e) => { const p = $('#notifPop'); if (p && !p.contains(e.target) && !e.target.closest('#bellBtn')) closeNotifs(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#notifPop')) { closeNotifs(); $('#bellBtn')?.focus(); } });
addEventListener('resize', () => closeNotifs());
setInterval(() => { if (ME && !document.hidden) refreshNotifs(); }, 120000);
document.addEventListener('visibilitychange', () => { if (ME && !document.hidden) refreshNotifs(); });

/* ---------------- Missatges de les sortides ---------------- */
async function messagesPage(my) {
  if (!ME) { $('#app').innerHTML = `<div class="wrap"><div class="formcard"><h1>Missatges</h1><p>Entra amb el teu compte per veure els missatges de les sortides on estàs inscrit/a.</p><div class="formactions"><button class="btn" id="goLogin">Entra</button></div></div></div>`; $('#goLogin').addEventListener('click', () => openLogin()); return; }
  let list;
  try { list = await store.myRideMessages(ME.id); } catch (e) { list = null; }
  if (my !== seq) return;
  const groups = new Map();
  (list || []).forEach((m) => { if (!groups.has(m.rideId)) groups.set(m.rideId, []); groups.get(m.rideId).push(m); });
  const cards = [...groups.values()].map((ms) => {
    const r = ms[0];
    return `<section class="card msg-ride"><div class="msg-rh"><h2>${r.slug ? `<a href="#sortida-${esc(r.slug)}">${esc(r.rideTitle)}</a>` : esc(r.rideTitle)}</h2>${r.rideDate ? `<span class="muted">${esc(longDate(r.rideDate))}</span>` : ''}</div>
      ${ms.map((m) => `<article class="msg"><header><b>${esc(m.subject)}</b><span class="muted">${esc(m.sender || 'Organització')}${m.role === 'admin' ? ' · Administració' : ' · Organització'} · <time datetime="${esc(m.at)}" title="${esc(dateShort(m.at))} ${esc(timeShort(m.at))}">${relTime(m.at)}</time></span></header><p>${esc(m.body).replace(/\n/g, '<br>')}</p></article>`).join('')}</section>`;
  }).join('');
  $('#app').innerHTML = `<div class="wrap msg-page"><div class="pagehead"><h1>Missatges</h1><p>Els avisos que envien les persones que organitzen les sortides on estàs inscrit/a. També t’arriben per correu.</p></div>
    ${list === null ? '<div class="empty">No s’han pogut carregar els missatges. Torna-ho a provar.</div>' : cards || '<div class="empty">Encara no tens cap missatge. Quan qui organitza una sortida on estàs inscrit/a enviï un avís, el veuràs aquí.</div>'}</div>`;
  document.title = 'Missatges · Sortides Gravel Catalunya';
  if (NOTIF.messages) { try { await store.notifRead(null, 'message'); } catch (e) { /* res */ } refreshNotifs(); }
}

/* ---------------- Portada ---------------- */
const filt = { prov: '', lev: '' };
const statsLine = (r) => [r.km ? `${GCTrack.fmtKm(r.km)} km` : '', r.up ? `↗ ${r.up.toLocaleString('ca')} m` : ''].filter(Boolean);
const thumbOf = (r) => (r.thumb ? GCTrack.miniSvg(r.thumb) : r.trackData ? GCTrack.miniSvg(r.trackData) : '') || GCTrack.noGpxMini();
function relDay(s) {
  const d = new Date(s); const d0 = new Date(s); d0.setHours(0, 0, 0, 0);
  const n = Math.round((d0.getTime() - startToday()) / 864e5);
  if (n <= 0) return 'Avui'; if (n === 1) return 'Demà';
  if (n < 7) return `Aquest ${WDL[d.getDay()]}`;
  return `D’aquí a ${n} dies`;
}
function whenLine(s) {
  const d = new Date(s); const d0 = new Date(s); d0.setHours(0, 0, 0, 0);
  const n = Math.round((d0.getTime() - startToday()) / 864e5);
  return n >= 0 && n < 7 ? `${relDay(s)} • ${d.getDate()} ${deMonth(d.getMonth())}, a les ${hour(d)}` : longDate(s);
}
/* Dates de les sortides de diversos dies */
function rangeLong(r) {   // «Del dissabte 28 al dilluns 30 de maig» / «Del dissabte 30 de maig al dilluns 1 de juny»
  const a = new Date(r.date), b = endDay(r), sameM = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  const yb = b.getFullYear() !== new Date().getFullYear() || a.getFullYear() !== b.getFullYear() ? ` de ${b.getFullYear()}` : '';
  const ya = !sameM && a.getFullYear() !== b.getFullYear() ? ` de ${a.getFullYear()}` : '';
  return `Del ${WDL[a.getDay()]} ${a.getDate()}${sameM ? '' : ' ' + deMonth(a.getMonth()) + ya} al ${WDL[b.getDay()]} ${b.getDate()} ${deMonth(b.getMonth())}${yb}`;
}
function rideWhen(r, open = true) {
  if (!r.endDate) return open ? whenLine(r.date) : longDate(r.date);
  const a = new Date(r.date);
  return `${rangeLong(r)} • sortida a les ${hour(a)}`;
}
/* ---------- Comentaris amb respostes (un nivell: les respostes queden sota el comentari) ---------- */
/* ---------- Previsió meteorològica (Open-Meteo) ----------
   Al punt d'inici del recorregut (o de la població de sortida) i a l'hora de la sortida.
   Open-Meteo dona fins a 16 dies de previsió. Dades: Open-Meteo.com (CC BY 4.0). */
const WX = { 0: ['☀️', 'Cel serè'], 1: ['🌤️', 'Gairebé serè'], 2: ['⛅', 'Parcialment ennuvolat'], 3: ['☁️', 'Ennuvolat'], 45: ['🌫️', 'Boira'], 48: ['🌫️', 'Boira gelant'],
  51: ['🌦️', 'Plugim feble'], 53: ['🌦️', 'Plugim'], 55: ['🌧️', 'Plugim intens'], 56: ['🌧️', 'Plugim gelat'], 57: ['🌧️', 'Plugim gelat'], 61: ['🌦️', 'Pluja feble'], 63: ['🌧️', 'Pluja'],
  65: ['🌧️', 'Pluja forta'], 66: ['🌧️', 'Pluja gelada'], 67: ['🌧️', 'Pluja gelada'], 71: ['🌨️', 'Neu feble'], 73: ['🌨️', 'Neu'], 75: ['❄️', 'Neu forta'], 77: ['🌨️', 'Neu granulada'],
  80: ['🌦️', 'Ruixats febles'], 81: ['🌧️', 'Ruixats'], 82: ['⛈️', 'Ruixats forts'], 85: ['🌨️', 'Ruixats de neu'], 86: ['🌨️', 'Ruixats de neu forts'], 95: ['⛈️', 'Tempesta'], 96: ['⛈️', 'Tempesta amb calamarsa'], 99: ['⛈️', 'Tempesta amb calamarsa'] };
const wxOf = (c) => WX[c] || ['🌡️', '—'];
const PROV_LL = { Barcelona: [41.39, 2.17], Tarragona: [41.12, 1.25], Lleida: [41.62, 0.62], Girona: [41.98, 2.82] };
const ymdLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
async function wxPlace(r) {
  const p = r.trackData?.pts?.[0];
  if (p) return { lat: +p[0], lon: +p[1], label: 'a l’inici del recorregut' };
  const town = String(r.start || '').split(',').pop().trim();
  if (town.length > 1) {
    try {
      const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(town)}&count=1&language=ca&format=json`)).json();
      const x = g.results?.[0]; if (x) return { lat: x.latitude, lon: x.longitude, label: `a ${x.name}` };
    } catch (e) { /* es prova amb la província */ }
  }
  const pv = PROV_LL[r.province]; if (pv) return { lat: pv[0], lon: pv[1], label: `a ${r.province} (aproximada)` };
  return null;
}
async function wxData(lat, lon) {
  const k = `gc-wx:${lat.toFixed(2)}:${lon.toFixed(2)}`;
  try { const c = JSON.parse(sessionStorage.getItem(k) || 'null'); if (c && Date.now() - c.t < 3600e3) return c.d; } catch (e) { /* */ }
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&timezone=Europe%2FMadrid&forecast_days=16`
    + '&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max';
  const res = await fetch(url); if (!res.ok) throw new Error('wx ' + res.status);
  const d = await res.json();
  try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), d })); } catch (e) { /* */ }
  return d;
}
// Dades d'exemple només per a la demo (el visor de la demo no es pot connectar amb el servei)
function wxDemo(r) {
  const start = new Date(r.date); start.setHours(0, 0, 0, 0);
  const days = [...Array(16)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; });
  const code = [1, 2, 0, 3, 61, 1, 2, 80, 0, 1, 2, 3, 63, 1, 0, 2];
  const hourly = { time: [], temperature_2m: [], precipitation_probability: [], precipitation: [], weather_code: [], wind_speed_10m: [], wind_gusts_10m: [] };
  days.forEach((d, i) => { for (let h = 0; h < 24; h++) { hourly.time.push(`${ymdLocal(d)}T${String(h).padStart(2, '0')}:00`); hourly.temperature_2m.push(Math.round(6 + 7 * Math.sin((h - 8) / 24 * Math.PI * 2) + (i % 4))); hourly.precipitation_probability.push(code[i] >= 61 ? 60 : 10 + (h % 5) * 3); hourly.precipitation.push(code[i] >= 61 ? 0.6 : 0); hourly.weather_code.push(code[i]); hourly.wind_speed_10m.push(8 + (h % 6) * 2); hourly.wind_gusts_10m.push(20 + (h % 6) * 4); } });
  return { demo: true, hourly, daily: { time: days.map(ymdLocal), weather_code: code, temperature_2m_max: days.map((_, i) => 13 + (i % 4)), temperature_2m_min: days.map((_, i) => 2 + (i % 3)),
    precipitation_probability_max: code.map((c) => (c >= 61 ? 70 : 15)), precipitation_sum: code.map((c) => (c >= 61 ? 4.2 : 0)), wind_speed_10m_max: days.map(() => 18), wind_gusts_10m_max: days.map((_, i) => 30 + i * 2) } };
}
async function loadWeather(r, my) {
  const body = () => (my === seq ? $('#wxBody') : null);
  const t0 = new Date(r.date), d0 = new Date(t0); d0.setHours(0, 0, 0, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const ahead = Math.round((d0 - today) / 864e5);
  if (ahead > 15) {
    const from = new Date(d0); from.setDate(from.getDate() - 15);
    if (body()) body().innerHTML = `<p class="wx-later">🗓️ La previsió es podrà consultar a partir del <b>${from.getDate()} ${deMonth(from.getMonth())}</b>. Es pot preveure el temps fins a 16 dies abans.</p>`;
    return;
  }
  let place = null, d;
  try {
    place = await wxPlace(r);
    if (!place) { if (body()) body().innerHTML = '<p class="muted">No es pot mostrar la previsió: no sabem on comença la sortida.</p>'; return; }
    d = await wxData(place.lat, place.lon);
  } catch (e) {
    if (!DEMO) { if (body()) body().innerHTML = '<p class="muted">Ara mateix no s’ha pogut carregar la previsió. Torna-ho a provar d’aquí a una estona.</p>'; return; }
    d = wxDemo(r); place = place || { label: 'a l’inici del recorregut' };
  }
  if (!body()) return;
  const H = d.hourly, D = d.daily;
  const hourIdx = H.time.indexOf(`${ymdLocal(t0)}T${String(t0.getHours()).padStart(2, '0')}:00`);
  const fmtT = (v) => `${Math.round(v)}°`;
  let main = '';
  if (hourIdx >= 0) {
    const [ico, txt] = wxOf(H.weather_code[hourIdx]);
    const di = D.time.indexOf(ymdLocal(t0));
    const slots = [0, 2, 4, 6, 8].map((k) => hourIdx + k).filter((i) => i < H.time.length);
    const warn = [];
    const winGust = Math.max(...slots.map((i) => H.wind_gusts_10m[i] || 0)), winRain = Math.max(...slots.map((i) => H.precipitation_probability[i] || 0));
    if (winRain >= 60) warn.push('☔ Probabilitat alta de pluja durant la sortida');
    if (winGust >= 50) warn.push('💨 Ratxes de vent fortes');
    if (di >= 0 && D.temperature_2m_max[di] >= 32) warn.push('🥵 Calor: porta aigua de sobres');
    if (di >= 0 && D.temperature_2m_min[di] <= 0) warn.push('🥶 Possibles glaçades a primera hora');
    main = `<div class="wx-now"><span class="wx-ico" aria-hidden="true">${ico}</span>
        <div><p class="wx-big">${fmtT(H.temperature_2m[hourIdx])} <span>${esc(txt)}</span></p>
        <p class="wx-sub">A les ${t0.getHours()}:${String(t0.getMinutes()).padStart(2, '0')}, hora de sortida${di >= 0 ? ` · màx. ${fmtT(D.temperature_2m_max[di])} / mín. ${fmtT(D.temperature_2m_min[di])}` : ''}</p></div></div>
      <div class="wx-chips"><span>💧 Pluja ${H.precipitation_probability[hourIdx] ?? '—'} %${H.precipitation[hourIdx] ? ` · ${fmtNum(H.precipitation[hourIdx], 1)} mm` : ''}</span><span>💨 Vent ${Math.round(H.wind_speed_10m[hourIdx])} km/h · ratxes ${Math.round(H.wind_gusts_10m[hourIdx])}</span></div>
      ${warn.length ? `<ul class="wx-warn">${warn.map((w) => `<li>${w}</li>`).join('')}</ul>` : ''}
      <ol class="wx-hours" aria-label="Previsió per hores">${slots.map((i) => { const [ic, tx] = wxOf(H.weather_code[i]); return `<li><b>${H.time[i].slice(11, 13)} h</b><span aria-hidden="true">${ic}</span><span class="sr">${esc(tx)}</span><span>${fmtT(H.temperature_2m[i])}</span><small>💧 ${H.precipitation_probability[i] ?? '—'} %</small></li>`; }).join('')}</ol>`;
  }
  let multi = '';
  if (r.endDate) {
    const end = new Date(r.endDate + 'T12:00'), rows = [];
    for (let x = new Date(d0); x <= end && rows.length < 16; x.setDate(x.getDate() + 1)) {
      const i = D.time.indexOf(ymdLocal(x));
      rows.push(i < 0 ? `<li><b>${WDL[x.getDay()]} ${x.getDate()}</b><span class="muted">Encara sense previsió</span></li>`
        : `<li><b>${WDL[x.getDay()]} ${x.getDate()}</b><span aria-hidden="true">${wxOf(D.weather_code[i])[0]}</span><span>${esc(wxOf(D.weather_code[i])[1])}</span><span>${fmtT(D.temperature_2m_max[i])} / ${fmtT(D.temperature_2m_min[i])}</span><small>💧 ${D.precipitation_probability_max[i] ?? '—'} % · 💨 ${Math.round(D.wind_gusts_10m_max[i])} km/h</small></li>`);
    }
    multi = `<h3 class="wx-h">Dia a dia</h3><ul class="wx-days">${rows.join('')}</ul>`;
  }
  body().innerHTML = `${main || '<p class="muted">Encara no hi ha previsió per a l’hora de sortida.</p>'}${multi}
    <p class="wx-foot">Previsió ${esc(place.label)}${d.demo ? ' · <b>dades d’exemple</b> (la demo no es connecta amb el servei)' : ''} · Font: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0) · S’actualitza cada hora.</p>`;
}
function commentsHTML(r, u) {
  const ids = new Set(r.comments.map((c) => c.id)), byParent = {}, tops = [];
  r.comments.forEach((c) => { if (c.parentId && ids.has(c.parentId)) (byParent[c.parentId] ||= []).push(c); else tops.push(c); });
  const one = (c, reply) => {
    const mine = u && c.userId === u.id, mod = isAdmin() && !mine, n = (byParent[c.id] || []).length;
    return `<div class="comment${reply ? ' reply' : ''}" data-cid="${esc(c.id)}"><div class="by"><span>${c.name ? `<a class="who-link" href="#perfil-${esc(c.name)}"><b>${esc(c.name)}</b></a>${medalBadge(r, c.userId)}` : '<b>Compte esborrat</b>'}
      <time datetime="${esc(c.at)}" title="${esc(stampLong(c.at))}">${esc(stamp(c.at))}</time>${c.editedAt ? `<span class="edited" title="Editat ${esc(stampLong(c.editedAt))}">· editat</span>` : ''}</span>
      <span class="acts">${mine ? `<button class="linkbtn edit" data-editc="${esc(c.id)}">Edita</button>` : ''}${mine || mod ? `<button class="linkbtn" data-delc="${esc(c.id)}" data-mod="${mod}" data-n="${n}">${mod ? 'Esborra (moderació)' : 'Esborra'}</button>` : ''}</span></div>
      <p class="ctext">${esc(c.text)}</p>
      ${u && !r.noReplies ? `<button class="linkbtn creply" data-replyc="${esc(reply ? c.parentId : c.id)}" data-to="${esc(reply ? c.name || '' : '')}">↩ Respon</button>` : ''}</div>`;
  };
  return tops.map((c) => `<div class="cthread">${one(c, false)}${byParent[c.id] ? `<div class="replies">${byParent[c.id].map((x) => one(x, true)).join('')}</div>` : ''}<div class="rslot" data-rslot="${esc(c.id)}"></div></div>`).join('');
}
/* ---------- Eines de la sortida (qui organitza i administració), amb icones ---------- */
const RT_ICONS = {
  edit: '<path d="M21.17 6.81a1 1 0 0 0-3.98-3.98L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  write: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  undo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  move: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
};
// Icona del temps (sol i núvol) per a l'opció de la previsió meteorològica
const WX_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.95 12.65A4 4 0 0 0 8.2 10"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/></svg>';
const RT_ICO = {
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  redo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  swap: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  chatoff: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="m2 2 20 20"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
};
function rideToolsHTML(r, joined, open) {
  const key = esc(rideKey(r));
  // Botons com els de «Comparteix i descarrega», amb una icona de color al costat del text
  const btn = (o) => {
    const inner = `<svg class="rtb-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RT_ICO[o.ico]}</svg><span class="rtb-t">${o.label}</span>`;
    const cls = `btn block rtb ${o.danger ? 'danger' : 'ghost'}`;
    return o.href ? `<a class="${cls}" href="${o.href}">${inner}</a>` : `<button type="button" class="${cls}" id="${o.id}">${inner}</button>`;
  };
  const own = [
    btn({ ico: 'edit', label: r.collab ? 'Edita l’esdeveniment' : 'Edita la sortida', href: `#edita-${key}` }),
    btn({ ico: 'copy', label: r.collab ? 'Duplica l’esdeveniment' : 'Duplica la sortida', href: `#duplica-${key}` }),
    (r.collab ? r.participants.length : r.count) > (joined ? 1 : 0) ? btn({ ico: 'bell', label: r.collab ? 'Avisa les persones interessades' : 'Avisa les persones inscrites', id: 'msgRide' }) : '',
    open ? (r.cancelled ? btn({ ico: 'redo', label: r.collab ? 'Reactiva l’esdeveniment' : 'Reactiva la sortida', id: 'uncancel' })
      : btn({ ico: 'ban', label: r.collab ? 'Anul·la l’esdeveniment' : 'Anul·la la sortida', id: 'cancelRide', danger: true })) : '',
    // Qui l'ha creada la pot esborrar si no s'hi ha apuntat ningú més (l'administració ho té a la seva secció)
    !isAdmin() && r.count <= (joined ? 1 : 0) ? btn({ ico: 'trash', label: r.collab ? 'Esborra l’esdeveniment' : 'Esborra la sortida', id: 'delRide', danger: true }) : '',
  ].join('');
  const adm = isAdmin() ? [
    btn({ ico: 'swap', label: r.collab ? 'Torna-la a Sortides socials' : 'Passa-la a Avantatges', id: 'collabRide' }),
    btn({ ico: r.commentsOn ? 'chatoff' : 'chat', label: r.commentsOn ? 'Desactiva els comentaris' : 'Activa els comentaris', id: 'cmtsRide' }),
    btn({ ico: 'trash', label: r.collab ? 'Esborra l’esdeveniment' : 'Esborra la sortida', id: 'delRide', danger: true }),
  ].join('') : '';
  return `<div class="ride-tools"><p class="rt-h">${r.collab ? 'Gestiona l’esdeveniment' : 'Gestiona la sortida'}</p><div class="rtb-list">${own}</div>
    ${adm ? `<p class="rt-h rt-adm">Només administració</p><div class="rtb-list">${adm}</div>` : ''}</div>`;
}
// Portada: només el dia (o els dies), sense hora ni descripció, perquè sigui compacta
function featWhen(r) {
  if (r.endDate) return rangeLong(r);
  const d = new Date(r.date), d0 = new Date(r.date); d0.setHours(0, 0, 0, 0);
  const n = Math.round((d0.getTime() - startToday()) / 864e5), day = `${d.getDate()} ${deMonth(d.getMonth())}`;
  return n >= 0 && n < 7 ? `${relDay(r.date)} • ${day}` : `${WDL[d.getDay()]} ${day}${d.getFullYear() !== new Date().getFullYear() ? ' de ' + d.getFullYear() : ''}`;
}
function chipHTML(r) {
  const a = new Date(r.date);
  if (!r.endDate) return `<b>${a.getDate()}</b><span>${MSHORT[a.getMonth()]}</span>`;
  const b = endDay(r);
  return a.getMonth() === b.getMonth()
    ? `<b>${a.getDate()}–${b.getDate()}</b><span>${MSHORT[a.getMonth()]}</span>`
    : `<b>${a.getDate()}–${b.getDate()}</b><span>${MSHORT[a.getMonth()]}–${MSHORT[b.getMonth()]}</span>`;
}
function cardWhen(r) {
  const a = new Date(r.date);
  if (!r.endDate) return `${WDL[a.getDay()]} ${a.getDate()} ${deMonth(a.getMonth())} • ${hour(a)}`;
  const b = endDay(r), sameM = a.getMonth() === b.getMonth();
  return `${WDL[a.getDay()]} ${a.getDate()}${sameM ? '' : ' ' + deMonth(a.getMonth())} – ${WDL[b.getDay()]} ${b.getDate()} ${deMonth(b.getMonth())} • ${nDays(r)} dies`;
}
function rideCard(r, past = false) {
  const d = new Date(r.date);
  const meta = [esc(r.start || r.province), ...statsLine(r)].join(' • ');
  return `<a class="rcard${past ? ' past' : ''}${r.cancelled ? ' cancelled' : ''}" href="#${ridePre(r)}${esc(rideKey(r))}">
    <div class="pic"><img loading="lazy" decoding="async" width="800" height="400" src="${esc(safeImg(r.image))}" alt="">
      <span class="dchip${r.endDate ? ' multi' : ''}">${chipHTML(r)}</span>${r.cancelled ? '<span class="xbadge">Anul·lada</span>' : r.hasPerks ? '<span class="pbadge">Avantatges</span>' : ''}</div>
    <div class="body">
      <span class="when">${esc(cardWhen(r))}</span>
      <h3>${esc(r.title)}</h3>
      <p class="meta">${meta}</p>
      <div class="foot"><span>${blaze(r.level)}</span>${thumbOf(r)}</div>
    </div></a>`;
}
let ridesEarly = null;
async function home(my, collab = false) {
  // Si la consulta falla, la portada es mostra igualment amb un avís al calendari
  let rides = [], loadErr = null;
  try {
    const early = ridesEarly; ridesEarly = null;
    const x = early && await early;
    // Només s’aprofita si és de fa poc (la primera pàgina que s’obre)
    if (x && Date.now() - x.t < 30000) { if (x.e) throw x.e; rides = x.v; } else rides = await store.listRides();
  } catch (e) { loadErr = e; }
  // Avantatges: quins blocs es mostren (ho decideix l'administració)
  let av = { events: true, shops: true };
  if (collab) { try { av = { ...av, ...(await store.getSetting('avantatges') || {}) }; } catch (e) { /* per defecte, tots dos visibles */ } }
  let wxS = { rides: true, events: true };
  if (collab && isAdmin()) { try { wxS = { ...wxS, ...(await store.getSetting('weather') || {}) }; } catch (e) { /* per defecte, activada */ } }
  if (my !== seq) return;
  const showEv = !collab || av.events !== false || isAdmin(), showSh = collab && (av.shops !== false || isAdmin());
  const avBar = (k, label) => (collab && isAdmin() ? `<div class="avbar${av[k] === false ? ' off' : ''}"><span><b>Bloc ${label}</b> · ${av[k] === false ? `${EYE_OFF} Ocult: només el veu l’administració` : `${EYE} Visible per a tothom`}</span>
      <button type="button" class="btn ${av[k] === false ? '' : 'ghost '}small" data-avtoggle="${k}">${av[k] === false ? 'Mostra el bloc' : 'Amaga el bloc'}</button></div>` : '');
  // Els esdeveniments amb avantatges van al seu apartat; la portada només mostra les sortides socials
  rides = rides.filter((r) => !!r.collab === collab);
  const pass = (r) => (!filt.prov || r.province === filt.prov) && (filt.lev === '' || String(r.level) === filt.lev);
  const upAll = rides.filter(isUpcoming).sort((a, b) => ts(a) - ts(b));
  const up = upAll.filter(pass);
  const past = rides.filter((r) => !isUpcoming(r)).sort((a, b) => ts(b) - ts(a)).filter(pass);
  let groups = '', cur = '';
  up.forEach((r) => {
    const d = new Date(r.date); const k = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (k !== cur) { if (cur) groups += '</div>'; groups += `<h3 class="month">${k}</h3><div class="grid">`; cur = k; }
    groups += rideCard(r);
  });
  if (cur) groups += '</div>';
  const next = upAll.find((r) => !r.cancelled);
  const cta = active() ? (collab ? (av.shops !== false && av.events !== false ? '<button type="button" class="btn ghost" id="goShops">Veure els establiments ↓</button>' : '') : `<a class="btn" href="#proposa">Nova sortida</a>`) : ME ? '' : `<button class="btn" id="heroLogin">${collab ? 'Registra’t per veure els avantatges' : 'Entra per apuntar-t’hi'}</button>`;
  const intro = collab
    ? `<div><span class="pill">Només per a la comunitat</span>
        <h1><span class="grad">Avantatges.</span></h1>
        <p>Esdeveniments amb entitats i marques, i descomptes en establiments per a les persones registrades.</p></div>`
    : `<div><span class="pill">Sortides socials 100% gratuïtes</span>
        <h1>Properes <span class="grad">sortides.</span></h1>
        <p>Tria una ruta, apunta-t’hi i coneix el territori pedalant en grup. <span class="nowrap">Per a tots els nivells.</span></p></div>`;
  $('#app').innerHTML = `<div class="wrap">
    <section class="intro">
      ${intro}
      ${cta ? `<div class="ctas">${cta}</div>` : ''}
    </section>
    ${collab && !showEv && !showSh ? '<div class="empty" style="margin-top:18px">Aviat hi trobaràs avantatges per a la comunitat.</div>' : ''}
    <div class="avblock${collab && av.events === false ? ' is-off' : ''}" ${showEv ? '' : 'hidden'}>${avBar('events', 'Esdeveniments')}
    ${collab && isAdmin() ? `<div class="avbar avsub${wxS.events === false ? ' off' : ''}"><span class="avsub-t"><span class="avsub-i" aria-hidden="true">${WX_ICON}</span><span><b>Previsió meteorològica</b> a les fitxes dels esdeveniments<small>${wxS.events === false ? `${EYE_OFF} Desactivada` : `${EYE} Es mostra a les fitxes`}</small></span></span>
      <button type="button" class="btn ${wxS.events === false ? '' : 'ghost '}small" id="wxEvToggle">${wxS.events === false ? 'Activa-la' : 'Desactiva-la'}</button></div>` : ''}
    ${next && !collab ? `<a class="feature" href="#sortida-${esc(rideKey(next))}">
      <div class="pic"><img src="${esc(safeImg(next.image))}" alt="" width="800" height="400" fetchpriority="high" decoding="async"></div>
      <div class="body">
        <span class="pill">${collab ? 'Proper esdeveniment' : 'Propera sortida'}</span>
        <h2>${esc(next.title)}</h2>
        <span class="date">${esc(featWhen(next))}</span>
        <div class="foot"><span>${blaze(next.level)}</span>${statsLine(next).length ? `<span>${statsLine(next).join(' • ')}</span>` : ''}<span class="btn">${collab ? 'Veure l’esdeveniment' : 'Veure la sortida'}</span></div>
      </div></a>` : ''}
    <section class="cal" id="calendari">
      <div class="cal-head"><h2>${collab ? 'Esdeveniments' : 'Calendari'}</h2>
        <div class="filters" role="group" aria-label="Filtres">
          <div class="chips"><button class="chip" data-prov="" aria-pressed="${!filt.prov}">Totes</button>
          ${PROV.map((p) => `<button class="chip" data-prov="${esc(p)}" aria-pressed="${filt.prov === p}">${p}</button>`).join('')}</div>
          <span class="sel prov-select${filt.prov ? ' on' : ''}"><select id="provF" aria-label="Filtra per província"><option value="">Província</option>${PROV.map((p) => `<option ${filt.prov === p ? 'selected' : ''}>${p}</option>`).join('')}</select></span>
          <span class="sel${filt.lev ? ' on' : ''}"><select id="levF" aria-label="Filtra per dificultat"><option value="">Tots els nivells</option>${LEV.map((l, i) => `<option value="${i}" ${filt.lev === String(i) ? 'selected' : ''}>${l}</option>`).join('')}</select></span>
        </div></div>
      ${loadErr ? `<div class="empty" style="margin-top:18px"><p style="margin:0 0 12px">No s’han pogut carregar les sortides. ${esc(errText(loadErr))}</p><button class="btn" id="retryHome">Torna-ho a provar</button></div>` : up.length ? groups : `<div class="empty" style="margin-top:18px">${upAll.length ? 'Cap sortida prevista coincideix amb aquests filtres.' : collab ? 'Ara mateix no hi ha cap esdeveniment previst. Aviat n’hi haurà!' : 'Encara no hi ha sortides previstes.'}${active() && !collab ? ' Per què no en proposes una?' : ''}</div>`}
      ${past.length ? `<details class="past"><summary>${collab ? 'Esdeveniments recents' : 'Sortides recents'} (${past.length})</summary><div class="grid">${past.map((r) => rideCard(r, true)).join('')}</div></details>` : ''}
    </section></div>
    ${showSh ? `<section class="shops avblock${av.shops === false ? ' is-off' : ''}" id="establiments" aria-labelledby="shopsH">${avBar('shops', 'Establiments')}<div class="cal-head"><h2 id="shopsH">Establiments</h2></div><div id="shopList"><p class="muted">Carregant…</p></div></section>` : ''}</div>`;
  $('#wxEvToggle')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
    try { await store.setSetting('weather', { ...wxS, events: wxS.events === false }); toast(wxS.events === false ? 'Previsió meteorològica activada als esdeveniments.' : 'Previsió meteorològica desactivada als esdeveniments.'); route(true, true); }
    catch (err) { toast(errText(err)); }
  }));
  $$('[data-avtoggle]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
    const k = b.dataset.avtoggle, next = { ...av, [k]: av[k] === false };
    try { await store.setSetting('avantatges', next); toast(next[k] ? 'El bloc ja és visible per a tothom.' : 'Bloc ocult: només el veu l’administració.'); route(true, true); } catch (err) { toast(errText(err)); }
  })));
  if (showSh) loadShops(my);
  if (collab) { $('#goShops')?.addEventListener('click', () => $('#establiments')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }
  $$('.chip').forEach((b) => b.addEventListener('click', () => { filt.prov = b.dataset.prov; route(true, true); }));
  $('#levF').addEventListener('change', (e) => { filt.lev = e.target.value; route(true, true); });
  $('#provF').addEventListener('change', (e) => { filt.prov = e.target.value; route(true, true); });
  $('#heroLogin')?.addEventListener('click', () => openLogin());
  $('#retryHome')?.addEventListener('click', () => route());
}

/* ---------------- Fitxa ---------------- */
async function detail(id, my) {
  const r = await store.getRide(id, !!ME);
  if (my !== seq) return;
  const wxOn = r ? await weatherOn(r.collab) : true;
  if (my !== seq) return;
  if (!r) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Aquesta sortida no existeix o s’ha esborrat. <a href="#inici">Torna al calendari</a></div></div>`; return; }
  prettify(r, my);
  markNav(r.collab ? 'avantatges' : 'inici');
  document.title = `${r.title} | Sortides Gravel Catalunya`;
  const u = active(); const joined = !!u && r.participants.some((p) => p.id === u.id);
  const open = isFuture(r); const track = safeUrl(r.track);
  const pub = r.reviewStatus === 'published' && !r.hidden;
  const mine = !!u && r.organizerId === u.id;
  // Visites: una per sessió i sortida; no compten les de l'administració ni les de qui l'organitza
  if (pub && !isAdmin() && !mine) {
    try { const k = 'gc-v-' + r.id; if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); store.trackView(r.id); } } catch (e) { store.trackView(r.id); }
  }
  let joinHtml;
  if (!pub && !r.cancelled) joinHtml = `<p class="muted" style="margin:0">Les inscripcions s’obriran quan la sortida es publiqui.</p>`;
  else if (r.cancelled) joinHtml = `<p class="muted" style="margin:0">Aquesta sortida s’ha anul·lat. No s’hi pot apuntar ningú.</p>`;
  else if (!open) joinHtml = `<p class="muted" style="margin:0">Aquesta sortida ja s’ha fet.</p>`;
  else if (!ME) joinHtml = `<button class="btn block" id="needLogin">Entra per apuntar-t’hi</button>`;
  else if (!u) joinHtml = `<p class="muted" style="margin:0">El teu compte està bloquejat.</p>`;
  else joinHtml = `<button class="btn block ${joined ? 'ghost' : ''}" id="toggleJoin">${joined ? 'Ja no hi vinc' : 'M’hi apunto'}</button>`;

  // Comentaris desactivats en aquesta fitxa: la resta no veu el bloc; l'administració hi veu un avís i els comentaris que hi hagi
  const cmtsOff = !r.commentsOn;
  const comments = cmtsOff ? `<p class="cmts-off">${EYE_OFF}<span>Comentaris desactivats ${r.collab ? 'en aquest esdeveniment' : 'en aquesta sortida'}. Ningú no hi pot escriure i, de moment, només l’administració veu aquest bloc.</span></p>`
      + (r.comments.length ? commentsHTML(r, null) : '')
    : !ME
    ? `<p class="muted">Els comentaris són visibles per a les persones registrades.</p><button class="btn ghost" id="needLogin2">Entra per veure’ls i comentar</button>`
    : (r.comments.length ? commentsHTML(r, u) : `<p class="muted">Encara no hi ha comentaris.</p>`)
      + (u ? `<div class="field" style="margin-top:16px"><label for="cText">Escriu un comentari general</label><textarea id="cText" maxlength="1000" style="min-height:90px" placeholder="Dubtes de la ruta, cotxes compartits, punt de trobada…"></textarea>${emojiBar()}<span class="err" id="cErr" hidden></span></div><button class="btn" id="cSend">Publica el comentari</button>` : '');

  const meta = [esc(r.start || r.province), ...statsLine(r)].join(' • ');
  const trackLink = r.trackOnlyHere
    ? `<span class="onlybox">Només a Gravel Catalunya</span><span class="onlyhint">No és a Wikiloc, Komoot ni altres webs: descarrega’n el GPX d’aquesta fitxa.</span>`
    : r.trackSoon || !track
    ? `<span class="soonbox">Properament</span>`
    : `<a href="${esc(track)}" target="_blank" rel="noopener">Obre el track a la web</a>`;
  const noGpx = `<div class="nogpx">
      <svg viewBox="0 0 200 120" aria-hidden="true"><path d="M30 96 C70 96 60 36 104 44 S150 90 172 28" class="trk-dash"/><circle cx="30" cy="96" r="10" class="trk-start"/><path d="M168 32 V4 l18 8 -18 8" class="trk-flag"/></svg>
      <div><h3>Recorregut pendent</h3>
        <p>Encara no s’ha carregat el fitxer GPX d’aquesta sortida, per això no es mostren el mapa ni l’altimetria.</p>
        <p>${r.trackSoon || !track ? 'L’organització publicarà el track properament.' : `Mentrestant, pots consultar-lo a la web: <a href="${esc(track)}" target="_blank" rel="noopener">obre el track</a>.`}</p></div></div>`;
  // Avís d'estat (pendent, rebutjada o amagada) i barra de l'administració
  let statusBar = '';
  if (r.reviewStatus === 'pending') statusBar = `<div class="modbar pending" role="status"><b>Pendent de revisió</b><span>${isAdmin() ? `Proposada per ${esc(orgName(r))}. Només la veu qui l’organitza i l’administració fins que l’aprovis.` : 'Gràcies per proposar-la! L’administració la revisarà aviat. Mentrestant, només la veus tu.'}</span></div>`;
  else if (r.reviewStatus === 'rejected') statusBar = `<div class="modbar rejected" role="status"><b>No publicada</b><span>${r.reviewNote ? `Motiu: ${esc(r.reviewNote)}. ` : ''}${isAdmin() ? 'Si qui l’organitza l’edita, es tornarà a revisar.' : 'Edita-la i es tornarà a revisar.'}</span></div>`;
  if (r.hidden) statusBar += `<div class="modbar hiddenbar" role="status"><b>Amagada</b><span>Ningú més la veu: ni al calendari ni amb l’enllaç. Mostra-la quan estigui a punt.</span></div>`;
  const adminBar = isAdmin() ? `<div class="adminbar" aria-label="Accions d’administració">
      <span class="ab-l">Administració</span>
      ${r.reviewStatus !== 'published' ? `<button class="btn small" id="approveRide">Aprova i publica</button>${r.reviewStatus === 'pending' ? '<button class="btn ghost small" id="rejectRide">Rebutja</button>' : ''}` : ''}
      <button class="btn ${r.hidden ? '' : 'ghost '}small" id="hideRide">${r.hidden ? 'Mostra la sortida' : 'Amaga la sortida'}</button>
      <span class="ab-views" id="abViews" title="Visites a la fitxa (només ho veu l’administració)">${pub ? 'Visites…' : ''}</span></div>` : '';
  $('#app').innerHTML = `<div class="wrap">
    ${adminBar}${statusBar}
    <a class="back" href="${r.collab ? '#avantatges' : '#inici'}">← ${r.collab ? 'Tots els avantatges' : 'Totes les sortides'}</a>
    <div class="dgrid">
      <section class="dcover${r.cancelled ? ' is-cancelled' : ''}">
        ${r.cancelled ? `<div class="cancelbar" role="status"><b>Sortida anul·lada</b>${r.cancelReason ? `<span>${esc(r.cancelReason)}</span>` : ''}</div>` : ''}
        <img src="${esc(safeImg(r.image))}" alt="" width="800" height="400">
        <div class="dark">
          <span class="when">${esc(rideWhen(r, open))}</span>
          <h1>${esc(r.title)}</h1><p class="meta">${meta}</p>
          <div class="tags"><span class="tag">${blaze(r.level)}</span><span class="tag">${esc(r.province)}</span>${r.endDate ? `<span class="tag">${nDays(r)} dies</span>` : ''}${r.collab ? '<span class="tag">Avantatges</span>' : ''}<span class="tag">Organitza ${esc(orgName(r))}</span>${r.trackSoon ? '<span class="tag soon">Track properament</span>' : ''}${r.hasPerks && !r.cancelled ? '<span class="tag perk">Avantatges per a la comunitat</span>' : ''}</div>
        </div>
      </section>
      <aside class="dside">
        ${r.collab ? interestCard(r, { joined, open, pub, u }) : `<div class="card"><h2>Inscrits/es</h2>
          <div class="count"><b>${r.count}</b><span>${r.cancelled ? (r.count === 1 ? 'persona apuntada' : 'persones apuntades') : open ? (r.count === 1 ? 'persona hi va' : 'persones hi van') : (r.count === 1 ? 'persona hi va anar' : 'persones hi van anar')}</span></div>
          ${ME && r.participants.length && attendEditable(r) ? `<p class="hint att-hint">Desmarca qui no s’hi va presentar: la resta compta com a sortida feta.</p>
            <ul class="people att-list">${r.participants.map((p) => `<li>${p.name ? `<a href="#perfil-${esc(p.name)}">${esc(p.name)}${medalBadge(r, p.id)}</a>` : '<span>Compte esborrat</span>'}<button type="button" class="att${p.absent ? ' off' : ''}" data-att="${esc(p.id)}" aria-pressed="${!p.absent}" title="${p.absent ? 'Marca que sí que hi va anar' : 'Marca que no s’hi va presentar'}">${p.absent ? '✗ No hi va anar' : '✓ Hi va anar'}</button></li>`).join('')}</ul>`
          : ME && r.participants.length ? `<ul class="people">${r.participants.map((p) => (p.name ? `<li><a href="#perfil-${esc(p.name)}">${esc(p.name)}${medalBadge(r, p.id)}</a></li>` : '<li>Compte esborrat</li>')).join('')}</ul>` : ''}
          ${!ME && r.count ? '<p class="hint people-hint">Entra o registra’t per veure qui hi va.</p>' : ''}
          ${joinHtml}</div>`}
        ${perksHTML(r)}
        <div class="card share-card"><h2>${r.collab ? 'Comparteix l’esdeveniment' : 'Comparteix la sortida'}</h2>
          <div class="share-two"><button class="btn block" id="shareRide">${SH_ICON}Comparteix</button><button class="btn ghost block" id="copyRide">${LK_ICON}Copia l’enllaç</button></div>
          ${open && !r.cancelled ? `<p class="hint share-nudge">${r.collab ? 'Coneixes algú a qui li pot interessar? Fes-l’hi arribar.' : 'Com més serem, millor: convida la teva colla!'}</p>` : ''}
          ${(open && !r.cancelled) || r.trackData ? `<div class="acts-grid share-more">
            ${open && !r.cancelled ? '<button class="btn ghost block" id="icsRide">Afegeix al teu calendari</button>' : ''}
            ${r.trackData ? `<button class="btn ghost block" id="gpxRide">${r.extraTracks?.length ? `Descarrega els GPX (${r.extraTracks.length + 1})` : 'Descarrega el GPX'}</button>` : ''}
          </div>` : ''}
        </div>
        <div class="card"><h2>Informació</h2><dl class="info">
          <div><dt>Organitza</dt><dd>${esc(orgName(r))}</dd></div>
          <div><dt>Track</dt><dd>${trackLink}</dd></div>
          ${r.start ? `<div><dt>Punt de sortida</dt><dd>${esc(r.start)}<br><a href="${esc(mapsLink(r.start))}" target="_blank" rel="noopener">Obre a Google Maps</a></dd>
            ${CFG.EMBED_MAP ? `<iframe class="map-embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Mapa del punt de sortida" src="${esc(mapsEmbed(r.start))}"></iframe>` : ''}</div>` : ''}
        </dl>
        ${canEdit(r) ? rideToolsHTML(r, joined, open) : ''}
        </div>
      </aside>
      <div class="dmain">
        ${open && !r.cancelled && !wxOn && isAdmin() ? `<p class="card wx-off">${EYE_OFF} La previsió meteorològica està desactivada per ${r.collab ? 'als esdeveniments' : 'a les sortides socials'}. Només ho veu l’administració. <a href="${r.collab ? '#avantatges' : '#administracio-sortides'}">Canvia-ho</a></p>` : ''}
        ${open && !r.cancelled && wxOn ? '<details class="card wx" id="wxCard"><summary><h2>Previsió meteorològica</h2><span class="wx-hint">Mostra el temps previst per al dia i l’hora de sortida</span></summary><div id="wxBody"><p class="muted">Carregant la previsió…</p></div></details>' : ''}
        <details class="card fold" id="trkCard" open><summary><h2>Recorregut</h2><span class="wx-hint">Mapa, altimetria i ferm del recorregut</span></summary><div class="fold-body">${r.trackData ? `<div id="trk"></div>${surfaceHTML(r)}` : noGpx}</div></details>
        <div class="card"><h2>La sortida</h2><div class="rich">${cleanRich(r.description)}</div></div>
        ${!cmtsOff || isAdmin() ? `<div class="card${cmtsOff ? ' cmts-card-off' : ''}"><h2>Comentaris</h2>${comments}</div>` : ''}
      </div>
    </div></div>`;
  const tracks = allTracks(r);
  if (tracks.length > 1) GCTrack.renderMulti($('#trk'), tracks, { realMap: !!CFG.REAL_MAP, tileUrl: CFG.TILE_URL, onDownload: (i) => downloadTrack(r, tracks[i], i) });
  else if (r.trackData) GCTrack.render($('#trk'), r.trackData, { realMap: !!CFG.REAL_MAP, tileUrl: CFG.TILE_URL });

  $('#needLogin')?.addEventListener('click', () => openLogin());
  $('#needLogin2')?.addEventListener('click', () => openLogin());
  $('#needLogin3')?.addEventListener('click', () => openLogin());
  if (inviteNext && inviteNext === rideKey(r) && joined) { inviteNext = null; setTimeout(() => invite(r, shUrl, r.collab ? 'interest' : 'joined'), 500); }
  $('#editPerks')?.addEventListener('click', () => openPerks(r));
  $('#hideRide')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
    try { await store.setHidden(r.id, !r.hidden); toast(r.hidden ? 'Ara la sortida és visible.' : 'Sortida amagada: ara només la veu l’administració.'); route(true); } catch (err) { toast(errText(err)); }
  }));
  $('#approveRide')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
    try { await store.reviewRide(r.id, true); toast('Sortida aprovada i publicada. S’ha avisat qui l’organitza.'); route(true); refreshPending(); } catch (err) { toast(errText(err)); }
  }));
  $('#rejectRide')?.addEventListener('click', () => openReject(r));
  if (isAdmin() && pub) store.rideViews(r.id).then((v) => { if (my === seq && $('#abViews')) $('#abViews').innerHTML = viewsHTML(v); }).catch(() => { if ($('#abViews')) $('#abViews').textContent = ''; });
  $('#cmtsRide')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
    try { await store.setComments(r.id, !r.commentsOn); toast(r.commentsOn ? 'Comentaris desactivats en aquesta fitxa.' : 'Comentaris activats: ja s’hi pot escriure.'); route(true); }
    catch (err) { toast(errText(err)); }
  }));
  $('#collabRide')?.addEventListener('click', async (e) => {
    busy(e.currentTarget, async () => {
      try { await store.setCollab(r.id, !r.collab); toast(r.collab ? 'Ara surt a Sortides.' : 'Ara surt a Avantatges.'); route(true); }
      catch (err) { toast(errText(err)); }
    });
  });
  $$('[data-copyperk]').forEach((b) => b.addEventListener('click', async () => {
    const v = r.perks?.items[Number(b.dataset.copyperk)]?.value || '';
    try { await navigator.clipboard.writeText(v); toast('Codi copiat.'); }
    catch (e) { const c = b.parentElement.querySelector('code'); const sel = getSelection(); const rg = document.createRange(); rg.selectNodeContents(c); sel.removeAllRanges(); sel.addRange(rg); toast('Selecciona’l i copia’l.'); }
  }));
  $('#toggleJoin')?.addEventListener('click', (e) => busy(e.currentTarget, async () => {
    try {
      if (joined) await store.leave(r.id, u.id); else await store.join(r.id, u.id);
      if (!joined) inviteNext = rideKey(r);
      toast(r.collab
        ? (joined ? 'D’acord: ja no t’avisarem d’aquest esdeveniment.' : 'Fet! T’avisarem si hi ha canvis a l’esdeveniment.')
        : (joined ? 'Has cancel·lat la inscripció a la sortida.' : 'Inscripció feta: ja tens plaça a la sortida.'));
      route(true);
    } catch (err) { toast(errText(err)); }
  }));
  $('#needLogin3')?.addEventListener('click', () => openLogin());
  $('#cSend')?.addEventListener('click', (e) => {
    const t = $('#cText').value.trim();
    if (!t) { const el = $('#cErr'); el.textContent = 'Escriu alguna cosa abans de publicar.'; el.hidden = false; return; }
    busy(e.currentTarget, async () => {
      try { await store.addComment(r.id, u.id, t); toast('Comentari publicat.'); route(true); }
      catch (err) { const el = $('#cErr'); if (el) { el.textContent = errText(err); el.hidden = false; } else toast(errText(err)); }
    });
  });
  $$('[data-editc]').forEach((b) => b.addEventListener('click', () => {
    const box = b.closest('.comment'), c = r.comments.find((x) => x.id === b.dataset.editc), p = box.querySelector('.ctext');
    if (box.querySelector('textarea')) return;
    p.hidden = true;
    const ed = document.createElement('div'); ed.className = 'cedit';
    ed.innerHTML = `<textarea maxlength="1000" aria-label="Edita el comentari"></textarea>${emojiBar()}<span class="err" hidden></span><div class="row"><button class="btn ghost small" data-x>Cancel·la</button><button class="btn small" data-ok>Desa</button></div>`;
    const ta = ed.querySelector('textarea'); ta.value = c.text; p.after(ed); ta.focus();
    ed.querySelector('[data-x]').addEventListener('click', () => { ed.remove(); p.hidden = false; });
    ed.querySelector('[data-ok]').addEventListener('click', (e) => {
      const t = ta.value.trim(), er = ed.querySelector('.err');
      if (!t) { er.textContent = 'El comentari no pot quedar buit.'; er.hidden = false; return; }
      if (t === c.text) { ed.remove(); p.hidden = false; return; }
      busy(e.currentTarget, async () => { try { await store.editComment(c.id, t); toast('Comentari editat.'); route(true); } catch (err) { er.textContent = errText(err); er.hidden = false; } });
    });
  }));
  $$('[data-replyc]').forEach((b) => b.addEventListener('click', () => {
    const slot = $(`[data-rslot="${b.dataset.replyc}"]`); if (!slot) return;
    const parent = r.comments.find((x) => x.id === b.dataset.replyc);
    slot.innerHTML = `<div class="rform"><label class="sr" for="rText">Resposta</label><textarea id="rText" maxlength="1000" placeholder="Respon a ${esc(parent?.name || 'aquest comentari')}…"></textarea>${emojiBar()}
      <span class="err" hidden></span><div class="row"><button class="btn ghost small" data-rx>Cancel·la</button><button class="btn small" data-rok>Respon</button></div></div>`;
    const ta = slot.querySelector('textarea'); if (b.dataset.to) ta.value = `@${b.dataset.to} `; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    slot.querySelector('[data-rx]').addEventListener('click', () => { slot.innerHTML = ''; });
    slot.querySelector('[data-rok]').addEventListener('click', (e) => {
      const t = ta.value.trim(), er = slot.querySelector('.err');
      if (!t || t === `@${b.dataset.to}`) { er.textContent = 'Escriu la resposta abans d’enviar-la.'; er.hidden = false; return; }
      busy(e.currentTarget, async () => { try { await store.addComment(r.id, u.id, t, b.dataset.replyc); toast('Resposta publicada.'); route(true); } catch (err) { er.textContent = errText(err); er.hidden = false; } });
    });
  }));
  $$('[data-delc]').forEach((b) => b.addEventListener('click', async () => {
    const mod = b.dataset.mod === 'true', withReplies = Number(b.dataset.n) > 0 ? ' També s’esborraran les respostes que té.' : '';
    if (!await confirmDlg((mod ? 'Vols esborrar aquest comentari com a moderació? La persona que l’ha escrit no en rebrà cap avís.' : 'Vols esborrar el teu comentari?') + withReplies, 'Esborra el comentari')) return;
    try { await store.deleteComment(b.dataset.delc); toast('Comentari esborrat.'); route(true); } catch (err) { toast(errText(err)); }
  }));
  $('#delRide')?.addEventListener('click', () => deleteRide(r));
  // L'enllaç es prepara abans: si s'espera la xarxa després del clic, alguns mòbils no obren el menú de compartir
  let shUrl = appUrl(r); shareUrl(r).then((u) => { shUrl = u; }).catch(() => {});
  $('#shareRide').addEventListener('click', () => shareNow(r, shUrl));
  $('#copyRide').addEventListener('click', () => copyLink(shUrl));
  if (justPublished && justPublished === rideKey(r) && pub && !r.cancelled) { justPublished = null; setTimeout(() => invite(r, shUrl, 'published'), 400); }
  $$('[data-att]').forEach((b) => b.addEventListener('click', async () => {
    const p = r.participants.find((x) => x.id === b.dataset.att); if (!p) return;
    const absent = !p.absent; b.disabled = true;
    try {
      await store.setAbsent(r.id, p.id, absent); p.absent = absent;
      b.classList.toggle('off', absent); b.setAttribute('aria-pressed', String(!absent));
      b.textContent = absent ? '✗ No hi va anar' : '✓ Hi va anar';
      b.title = absent ? 'Marca que sí que hi va anar' : 'Marca que no s’hi va presentar';
    } catch (err) { toast(errText(err)); } finally { b.disabled = false; }
  }));
  $('#icsRide')?.addEventListener('click', () => { downloadText(icsFor(r), 'text/calendar;charset=utf-8', `${rideKey(r)}.ics`); toast('Obre el fitxer per afegir la sortida al calendari.'); });
  $('#gpxRide')?.addEventListener('click', () => downloadGpx(r));
  $('#cancelRide')?.addEventListener('click', () => openCancel(r));
  $('#msgRide')?.addEventListener('click', () => openMessage(r, joined));
  // En tornar a obrir el recorregut, el mapa es recol·loca
  $('#trkCard')?.addEventListener('toggle', (e) => { if (e.target.open) setTimeout(() => window.dispatchEvent(new Event('resize')), 30); });
  // La previsió només es demana quan s'obre el desplegable
  $('#wxCard')?.addEventListener('toggle', (e) => { if (e.target.open && !e.target.dataset.loaded) { e.target.dataset.loaded = '1'; loadWeather(r, my); } });
  if (r.trackData && surfSuspect(r.surface)) liveSurface(r, my);
  $('#uncancel')?.addEventListener('click', async (e) => {
    if (!await confirmDlg('La sortida tornarà a estar activa i la gent s’hi podrà tornar a apuntar.', 'Reactiva la sortida')) return;
    try { await store.setCancelled(r.id, false, ''); toast('Sortida reactivada.'); route(true); } catch (err) { toast(errText(err)); }
  });
}
function openCancel(r) {
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg"><h2>Anul·la la sortida</h2>
    <p>La sortida es mantindrà al calendari marcada com a anul·lada, amb les inscripcions i els comentaris. Ningú més s’hi podrà apuntar.</p>
    <form id="cxF" novalidate><div class="field"><label for="cxR">Motiu <span class="opt">(opcional, es mostra a la fitxa)</span></label>
    <textarea id="cxR" maxlength="300" placeholder="Ex.: previsió de pluja forta. La reprogramarem aviat."></textarea></div>
    <p class="err" id="lErr" hidden></p>
    <div class="row"><button type="button" class="btn ghost" id="cxNo">Torna</button><button class="btn danger" type="submit" id="cxYes">Anul·la la sortida</button></div></form></div>`;
  dlg.showModal();
  $('#cxNo').addEventListener('click', () => dlg.close());
  $('#cxF').addEventListener('submit', (e) => {
    e.preventDefault();
    busy($('#cxYes'), async () => {
      try { await store.setCancelled(r.id, true, $('#cxR').value.trim()); dlg.close(); toast('Sortida anul·lada.'); route(true); }
      catch (err) { showLErr(errText(err)); }
    });
  });
}
async function deleteRide(r) {
  if (!await confirmDlg(`Vols esborrar «${r.title}»? També s’esborraran les inscripcions i els comentaris. No es pot desfer.`, 'Esborra la sortida')) return;
  try {
    await store.deleteRide(r.id, r.imagePath, r.gpxPath, (r.extraTracks || []).map((x) => x.gpxPath).filter(Boolean)); toast('Sortida esborrada.');
    if (location.hash.startsWith('#administracio')) route(true); else location.hash = '#inici';
  } catch (err) { toast(errText(err)); }
}

/* ---------------- Compartir, calendari i GPX ---------------- */
function downloadText(text, type, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
}
// Tots els tracks de la sortida, amb títol (el primer és el de sempre)
/* ---------- Ferm del recorregut (OpenStreetMap) ---------- */
const SURF = [['asfalt', 'Asfalt'], ['pista', 'Pista'], ['corriol', 'Corriol'], ['nd', 'Sense dades']];
// Percentatges enters que sumen 100 (mètode del residu més gran)
function surfPct(o) {
  const tot = SURF.reduce((n, [k]) => n + (o[k] || 0), 0); if (!tot) return null;
  const raw = SURF.map(([k]) => ((o[k] || 0) / tot) * 100), fl = raw.map(Math.floor);
  let left = 100 - fl.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { fl[i]++; left--; } });
  return Object.fromEntries(SURF.map(([k], i) => [k, fl[i]]));
}
function surfSummary(p) {
  if (p.nd >= 50) return 'Bona part del recorregut no té el ferm indicat a OpenStreetMap.';
  if (p.asfalt >= 80) return 'Gairebé tot asfalt.';
  if (p.pista >= 70) return 'Majoritàriament pista: terreny de gravel.';
  if (p.corriol >= 25) return 'Amb trams de corriol: més tècnic, en algun punt pot caldre baixar de la bici.';
  if (p.asfalt >= 50) return 'Més asfalt que pista.';
  if (p.pista >= 50) return 'Més pista que asfalt.';
  return 'Recorregut mixt.';
}
function surfBar(o, p, cls = '') {
  const km = (m) => fmtNum(m / 1000, m < 10000 ? 1 : 0);
  return `<div class="surf-bar${cls}" role="img" aria-label="${esc(SURF.filter(([k]) => p[k]).map(([k, l]) => `${l} ${p[k]} %`).join(', '))}">${SURF.filter(([k]) => o[k] > 0)
    .map(([k, l]) => `<span class="sf-${k}" style="flex-grow:${o[k]}" title="${esc(l)}: ${km(o[k])} km (${p[k]} %)"></span>`).join('')}</div>`;
}
// Un ferm desat amb gairebé tot «sense dades» ve d'un intent fallit anterior: es torna a calcular
const surfSuspect = (s) => !s || (surfPct(s.total)?.nd ?? 100) >= 90;
function surfaceHTML(r, fresh = false) {
  const s = fresh || !surfSuspect(r.surface) ? r.surface : null;
  if (!s) {
    // Encara no està desat: es calcula ara mateix al navegador (vegeu liveSurface), com el mapa i l'altimetria
    if (!r.trackData) return '';
    return '<section class="surf" id="surfBox" aria-labelledby="surfH" aria-busy="true"><h3 id="surfH">Ferm</h3><p class="hint surf-wait" role="status"><span class="surf-spin" aria-hidden="true"></span><span id="surfMsg">Calculant el ferm del recorregut amb OpenStreetMap…</span></p></section>';
  }
  const p = surfPct(s.total); if (!p) return '';
  const km = (m) => fmtNum(m / 1000, m < 10000 ? 1 : 0);
  const tracks = allTracks(r), per = tracks.length > 1 && s.tracks.length === tracks.length;
  return `<section class="surf" aria-labelledby="surfH"><h3 id="surfH">Ferm</h3>
    ${surfBar(s.total, p)}
    <ul class="surf-leg">${SURF.filter(([k]) => k !== 'nd' || s.total.nd > 0).map(([k, l]) => `<li><span class="sf-dot sf-${k}" aria-hidden="true"></span>${l} <b>${p[k]} %</b><small>${km(s.total[k])} km</small></li>`).join('')}</ul>
    ${per ? `<ul class="surf-tracks" aria-label="Ferm de cada track">${s.tracks.map((t, i) => { const q = surfPct(t); return q ? `<li>
      <span class="surf-tt"><span class="sf-tdot" style="background:${GCTrack.colorOf(i)}" aria-hidden="true"></span>${esc(tracks[i].title)}</span>
      ${surfBar(t, q, ' sm')}<span class="surf-tp">${SURF.filter(([k]) => q[k] && k !== 'nd').map(([k, l]) => `${l.toLowerCase()} ${q[k]} %`).join(' · ') || 'sense dades'}</span></li>` : ''; }).join('')}</ul>` : ''}
    <p class="surf-note">${esc(surfSummary(p))} Calculat amb dades d’<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>: el terreny real pot haver canviat.</p>
  </section>`;
}
// Ferm en temps real: si la sortida encara no el té desat, es calcula al navegador en obrir la fitxa.
// Quan l'obre qui l'organitza o l'administració, el resultat es desa perquè la resta ja el trobi fet.
async function liveSurface(r, my) {
  let note = 'Calculant el ferm del recorregut amb OpenStreetMap…';
  const t0 = Date.now(), msg = (t) => { note = t; paint(); };
  const paint = () => { const m = $('#surfMsg'); if (m && my === seq) m.textContent = `${note} (${Math.round((Date.now() - t0) / 1000)} s)`; };
  const tick = setInterval(paint, 1000);
  try {
    const s = await GCTrack.surfaceAll(allTracks(r).map((t) => t.pts), msg);
    clearInterval(tick);
    if (my !== seq) return;
    const box = $('#surfBox'); if (box) box.outerHTML = surfaceHTML({ ...r, surface: s }, true);
    if (canEdit(r) && r.reviewStatus !== 'rejected') store.saveSurface(r.id, s).catch((e) => console.warn('ferm: no s’ha pogut desar', e));
  } catch (e) {
    clearInterval(tick);
    console.warn('ferm', e);
    if (my !== seq) return;
    const box = $('#surfBox'); if (!box) return;
    if (canEdit(r)) box.outerHTML = `<section class="surf" id="surfBox"><h3>Ferm</h3><p class="hint surf-later">No s’ha pogut calcular el ferm: ${esc(e.message || String(e))}. Torna-ho a provar recarregant la fitxa d’aquí a una estona.</p></section>`;
    else box.remove();
  }
}
function allTracks(r) {
  if (!r.trackData) return [];
  return [{ ...r.trackData, title: r.trackTitle || 'Track 1', gpxUrl: r.gpxUrl },
    ...(r.extraTracks || []).map((x, i) => ({ ...x, title: x.title || `Track ${i + 2}` }))];
}
function downloadTrack(r, t, i) {
  if (t.gpxUrl && safeUrl(t.gpxUrl)) { const a = document.createElement('a'); a.href = t.gpxUrl; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); return; }
  downloadText(GCTrack.toGpx(t.pts, `${r.title} · ${t.title}`), 'application/gpx+xml', `${rideKey(r)}-${i + 1}.gpx`);
}
function downloadGpx(r) {
  // Amb diversos tracks, el botó porta a la llista, on cada un té el seu botó de descàrrega
  if (r.extraTracks?.length) { $('.trk-stages')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (r.gpxUrl && safeUrl(r.gpxUrl)) { const a = document.createElement('a'); a.href = r.gpxUrl; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); return; }
  // Sortides sense el fitxer original: es genera a partir del recorregut desat
  downloadText(GCTrack.toGpx(r.trackData.pts, r.title), 'application/gpx+xml', `${rideKey(r)}.gpx`);
}
/* Adreces de les sortides.
   Dins l’app es navega amb #sortida-06-02-27, però a la barra d’adreces es mostra
   l’adreça curta /sortides/sortida-06-02-27, que és la pàgina amb vista prèvia que
   genera l’acció de GitHub. Si aquesta pàgina encara no existeix (sortida acabada de
   crear), es queda l’adreça amb #, que sempre funciona. */
const BASE = location.pathname.replace(/[^/]*$/, '');
const PRETTY_RE = /\/(sortida|esdeveniment)-([a-z0-9-]{1,100})(?:\.html)?$/i;
const ridePre = (r) => (r && r.collab ? 'esdeveniment-' : 'sortida-');
const appUrl = (r) => location.origin + BASE + '#' + ridePre(r) + rideKey(r);
const prettyUrl = (r) => location.origin + BASE + ridePre(r) + rideKey(r);
const prettyOk = new Map();
async function hasPretty(r) {
  if (DEMO || !/^https?:$/.test(location.protocol)) return false;
  const k = rideKey(r);
  if (!prettyOk.has(k)) {
    prettyOk.set(k, fetch(prettyUrl(r), { method: 'HEAD', cache: 'no-store' }).then((x) => x.ok, () => false));
  }
  return prettyOk.get(k);
}
let lastHref = '';
async function prettify(r, my) {
  const ok = await hasPretty(r);
  if (my !== seq) return;
  const page = PRETTY_RE.test(location.pathname) ? BASE : location.pathname;
  const want = ok ? BASE + ridePre(r) + rideKey(r) : page + '#' + ridePre(r) + rideKey(r);
  if (location.pathname + location.hash !== want) { history.replaceState(history.state, '', want); lastHref = location.href; }
}
function currentRoute() {
  const h = location.hash.slice(1);
  if (h) return h;
  const m = location.pathname.match(PRETTY_RE);
  return m ? m[1].toLowerCase() + '-' + m[2].toLowerCase() : 'inici';
}
function icsFor(r) {
  const t = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const e = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (m) => '\\' + m);
  const fold = (line) => { const out = []; let l = line; while (l.length > 73) { out.push(l.slice(0, 73)); l = ' ' + l.slice(73); } out.push(l); return out.join('\r\n'); };
  const start = new Date(r.date), hours = r.km ? Math.min(10, Math.max(2, Math.round(r.km / 15) + 1)) : 4;
  // Diversos dies: fins a les 20:00 de l’últim dia
  const end = r.endDate ? new Date(endDay(r).getTime() + 20 * 36e5) : new Date(start.getTime() + hours * 36e5), url = appUrl(r);
  const desc = `${plainText(r.description).slice(0, 500)}\n\nOrganitza: ${orgName(r)}. Dificultat: ${LEV[r.level]}.\n${url}`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gravel Catalunya//Sortides//CA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:${r.id}@gravelcatalunya.com`, `DTSTAMP:${t(new Date())}`, `DTSTART:${t(start)}`, `DTEND:${t(end)}`,
    `SUMMARY:${e(r.title)}`, `LOCATION:${e(r.start || r.province)}`, `DESCRIPTION:${e(desc)}`, `URL:${url}`,
    'BEGIN:VALARM', 'TRIGGER:-PT12H', 'ACTION:DISPLAY', `DESCRIPTION:${e(r.title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
// Enllaç amb vista prèvia (pàgina generada a s/) si ja existeix; si no, l’enllaç directe a l’app
async function shareUrl(r) {
  return (await hasPretty(r)) ? prettyUrl(r) : appUrl(r);
}
let justPublished = null, inviteNext = null;
const SH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/></svg>';
const LK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
// Text que acompanya l'enllaç: títol, quan, on i (a les sortides socials) quanta gent hi va
function shareText(r) {
  if (r.cancelled) return `ANUL·LADA: ${r.title} · ${rideWhen(r)}`;
  const lines = [`${r.collab ? '🎟️' : '🚴'} ${r.title}`, `📅 ${rideWhen(r)}`];
  if (r.start || r.province) lines.push(`📍 ${r.start || r.province}`);
  if (!r.collab && r.count >= 3) lines.push(`👥 Ja hi van ${r.count} persones`);
  lines.push(r.collab ? 'Tota la informació a Gravel Catalunya:' : 'Apunta-t’hi a Gravel Catalunya:');
  return lines.join('\n');
}
async function shareNow(r, url) {
  const text = shareText(r);
  if (navigator.share) {
    try { await navigator.share({ title: r.title, text, url }); return true; }
    catch (e) { if (e && e.name === 'AbortError') return false; }   // l'ha tancat: no cal fer res més
  }
  // Ordinadors sense menú de compartir: es copia el text amb l'enllaç
  await copyLink(`${text}\n${url}`, 'Text i enllaç copiats: enganxa’ls on vulguis.');
  return true;
}
async function copyLink(url, msg = 'Enllaç copiat.') {
  try { await navigator.clipboard.writeText(url); toast(msg); return; } catch (e) { /* alternativa a sota */ }
  const t = document.createElement('textarea'); t.value = url; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.appendChild(t); t.select();
  let okc = false; try { okc = document.execCommand('copy'); } catch (e) { /* res */ }
  t.remove();
  toast(okc ? msg : 'No s’ha pogut copiar. Mantén premut l’enllaç a la barra d’adreces per copiar-lo.');
}
// Invitació a compartir en el moment de més ganes: just després d'apuntar-se, de marcar interès o de publicar
function invite(r, url, why) {
  if (dlg.open) return;
  const T = {
    joined: ['Ja hi tens plaça! 🎉', 'Les sortides són més bones amb companyia. Vols convidar algú?'],
    interest: ['Fet! T’avisarem dels canvis', 'Coneixes algú a qui li pot interessar? Fes-l’hi arribar.'],
    published: ['La sortida ja és publicada! 🎉', 'Comparteix-la ara perquè s’hi apunti més gent: als grups de WhatsApp, Telegram o a les xarxes.'],
  }[why];
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg invite"><button type="button" class="dlg-x" id="dlgX" aria-label="Tanca">×</button>
    <h2>${T[0]}</h2><p>${T[1]}</p>
    <div class="share-two"><button class="btn block" id="invShare">${SH_ICON}Comparteix</button><button class="btn ghost block" id="invCopy">${LK_ICON}Copia l’enllaç</button></div>
    <button type="button" class="textlink" id="invNo">Ara no</button></div>`;
  dlg.showModal();
  $('#dlgX').addEventListener('click', () => dlg.close());
  $('#invNo').addEventListener('click', () => dlg.close());
  $('#invShare').addEventListener('click', async () => { if (await shareNow(r, url)) dlg.close(); });
  $('#invCopy').addEventListener('click', async () => { await copyLink(url); dlg.close(); });
}

/* ---------------- Formulari ---------------- */
async function compressImage(file, W = 800, H = 400) {
  if (!file.type.startsWith('image/')) throw new Error('type');
  const src = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(file); });
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  let sx = 0, sy = 0, sw = im.width, sh = im.height;
  if (sw / sh > W / H) { sw = sh * W / H; sx = (im.width - sw) / 2; } else { sh = sw * H / W; sy = (im.height - sh) / 2; }
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.drawImage(im, sx, sy, sw, sh, 0, 0, W, H);
  const enc = (t, q) => new Promise((r) => c.toBlob(r, t, q));
  // JPEG: és el format que mostren totes les apps de missatgeria a la vista prèvia
  const type = 'image/jpeg'; let b = await enc(type, 0.78);
  for (let q = 0.62; b && b.size > IMG_MAX_BYTES && q >= 0.4; q -= 0.08) b = await enc(type, q);
  if (!b) throw new Error('encode');
  return b;
}
const blobToDataUrl = (b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });

async function form(id, my, dup = false) {
  const u = active();
  if (!u) {
    $('#app').innerHTML = `<div class="wrap"><div class="formcard"><h1>Nova sortida</h1><p>${ME ? 'El teu compte està bloquejat i no pot crear sortides.' : 'Entra amb el teu compte per proposar sortides a la comunitat.'}</p>${ME ? '' : '<button class="btn" id="fLogin">Entra</button>'}</div></div>`;
    $('#fLogin')?.addEventListener('click', () => openLogin()); return;
  }
  let [r, users] = await Promise.all([id ? store.getRide(id, true) : null, isAdmin() ? store.adminUsers() : null]);
  if (my !== seq) return;
  // Duplicar: es fa servir la sortida com a model d'una sortida nova (només qui l'ha creada)
  let src = null;
  if (dup && r) {
    if (!canEdit(r)) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Només qui ha creat aquesta sortida o l’administració la poden duplicar.</div></div>`; return; }
    src = r; r = null;
  }
  if (id && !r && !src) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Aquesta sortida no existeix.</div></div>`; return; }
  if (r && !canEdit(r)) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Només l’organitzador/a o l’administració poden editar aquesta sortida.</div></div>`; return; }
  const v = r || (src ? { ...src, id: null, slug: null, date: '', endDate: '', dupMulti: !!src.endDate, imagePath: '', gpxPath: null, extraTracks: [],
      organizerId: isAdmin() ? src.organizerId : u.id, organizerName: isAdmin() ? src.organizerName : u.username, surface: null, cancelled: false, collab: false, hidden: false }
    : { date: '', title: '', description: '', image: '', imagePath: '', organizerId: u.id, organizerName: u.username, track: '', trackSoon: false, trackData: null, start: '', province: '', level: -1 });
  let newBlob = null, trackData = v.trackData || null;
  // Duplicar: còpies pròpies de la imatge i dels GPX (l'original no es toca mai, ni si després s'anul·la o s'esborra)
  let dupExtras = [];
  if (src) {
    const toast0 = $('#app'); toast0.innerHTML = '<div class="wrap" style="padding-top:40px"><p class="muted">Preparant la còpia…</p></div>';
    const copyTrack = async (t, url) => {
      if (url) { try { const res = await fetch(url); if (res.ok) return GCTrack.parseGpx(await res.text()); } catch (e) { /* es fan servir els punts desats */ } }
      return { ...t, pts: t.pts.map((p) => [...p]) };
    };
    const [img, main, ...xs] = await Promise.all([
      src.image ? fetch(src.image).then((x) => (x.ok ? x.blob() : null)).catch(() => null) : null,
      src.trackData ? copyTrack(src.trackData, src.gpxUrl) : null,
      ...(src.extraTracks || []).map((x) => copyTrack(x, x.gpxUrl))]);
    if (my !== seq) return;
    if (img && /^image\//.test(img.type)) newBlob = img; else v.image = '';
    trackData = main;
    dupExtras = (src.extraTracks || []).map((x, i) => ({ title: x.title || '', data: xs[i], gpxPath: null, orig: false }));
  }
  // Tracks addicionals (etapes, variants…): fins a 15 en total
  const MAX_TRACKS = 15;
  let extras = src ? dupExtras : (v.extraTracks || []).map((x) => ({ title: x.title || '', data: x, gpxPath: x.gpxPath || null, orig: true }));
  // Ferm de cada track: es comença a calcular quan es tria el GPX (com l'altimetria) i es desa amb la sortida
  const surfJobs = new Map();
  const surfStart = (t) => {
    if (!t || DEMO || surfJobs.has(t)) return;
    const job = GCTrack.surfaceOf(t.pts).then((x) => { job.res = x; return x; }, (e) => { job.failed = e?.message || 'error'; return null; });
    surfJobs.set(t, job);
    job.then(() => $$(`[data-surf="${surfKey(t)}"]`).forEach((el) => { el.innerHTML = surfLine(job); }));
  };
  const surfKey = (t) => `${t.pts.length}-${(+t.pts[0][0]).toFixed(5)}-${(+t.pts[0][1]).toFixed(5)}`;
  const surfLine = (job) => {
    if (!job) return '';
    if (job.failed) return `No s’ha pogut calcular el ferm ara (${esc(job.failed)}). Es tornarà a provar en obrir la fitxa.`;
    if (!job.res) return '<span class="surf-spin" aria-hidden="true"></span>Calculant el ferm…';
    const p = surfPct(job.res); if (!p) return '';
    return `<span class="surf-mini">${surfBar(job.res, p, ' sm')}</span>${SURF.filter(([k]) => p[k]).map(([k, l]) => `${l} ${p[k]} %`).join(' · ')}`;
  };
  const surfInfo = (t) => (t && !DEMO ? `<span class="hint surf-line" data-surf="${surfKey(t)}" aria-live="polite">${surfLine(surfJobs.get(t))}</span>` : '');
  // Sortides que encara no tenen el ferm: es calcula en obrir el formulari
  if (r && v.trackData && !v.surface) [v.trackData, ...extras.map((x) => x.data)].forEach(surfStart);
  if (src) [trackData, ...extras.map((x) => x.data)].forEach(surfStart);
  const tMode0 = v.trackOnlyHere ? 'here' : v.trackSoon ? 'soon' : 'web';
  const multiOn = extras.length > 0 || !!v.trackTitle;
  const dateVal = v.date ? toLocalInput(new Date(v.date)) : '';
  $('#app').innerHTML = `<div class="wrap">
    <a class="back" href="${r || src ? '#' + ridePre(r || src) + esc(rideKey(r || src)) : '#inici'}">← ${r || src ? 'Torna a la fitxa' : 'Totes les sortides'}</a>
    <form class="formcard" id="rf" novalidate style="margin-top:0">
      <h1>${r ? 'Edita la sortida' : src ? 'Duplica la sortida' : 'Nova sortida'}</h1>
      ${src ? `<p class="dupnote"><b>És una còpia de «${esc(src.title)}».</b> Tria la nova data i canvia el que calgui. La sortida original no es modifica i la còpia comença sense inscripcions ni comentaris.</p>` : ''}
      <p>Els camps marcats com a opcionals es poden deixar en blanc. Amb el fitxer GPX, la fitxa mostrarà el dibuix del recorregut i l’altimetria.</p>
      <div class="grid2">
        <div class="field" data-f="date"><label for="fDate">Data i hora</label><input type="datetime-local" id="fDate" value="${esc(dateVal)}" ${r ? '' : `min="${toLocalInput(new Date())}"`}><span class="err" hidden></span></div>
        <div class="field"><label for="fOrg">Organitzador/a</label>
          ${users ? `<select id="fOrg">${users.filter((x) => !x.blocked || x.id === v.organizerId).map((x) => `<option value="${esc(x.id)}" ${x.id === v.organizerId ? 'selected' : ''}>${esc(x.username)} (${esc(x.name)})</option>`).join('')}</select><span class="hint">Com a administració, el pots canviar.</span>`
            : `<input type="text" id="fOrg" value="${esc(orgName(v))}" readonly>`}</div>
      </div>
      ${isAdmin() ? `<div class="field collab-opt"><label class="check"><input type="checkbox" id="fCollab" ${v.collab ? 'checked' : ''}><span><b>Esdeveniment amb avantatges</b> · només administració<br><span class="hint">Surt a l’apartat «Avantatges» i no a la portada de sortides socials. Els avantatges (codis, enllaços…) es configuren des de la fitxa.</span></span></label>
        <label class="check"><input type="checkbox" id="fHidden" ${v.hidden ? 'checked' : ''}><span><b>Amagada</b> · només administració<br><span class="hint">No la veu ningú fins que la mostris (des d’aquí o amb el botó de dalt de la fitxa). Va bé per preparar-la amb calma.</span></span></label></div>` : ''}
      <div class="field multiday" data-f="endDate">
        <label class="check"><input type="checkbox" id="fMulti" ${v.endDate || v.dupMulti ? 'checked' : ''}>Dura més d’un dia (sortida de cap de setmana, bikepacking…)</label>
        <div id="fEndWrap" ${v.endDate || v.dupMulti ? '' : 'hidden'} style="margin-top:10px"><label for="fEnd">Últim dia</label><input type="date" id="fEnd" value="${esc(v.endDate || '')}"><span class="hint">La data i l’hora de dalt són les de la sortida del primer dia. Fins a 15 dies.</span></div>
        <span class="err" hidden></span></div>
      <div class="field" data-f="title"><label for="fTitle">Títol</label><input type="text" id="fTitle" maxlength="90" value="${esc(v.title)}" placeholder="Ex.: Gravel Osona i el Ter"><span class="err" hidden></span></div>
      <div class="field" data-f="description"><span class="lab" id="fDescL">Descripció</span>
        <div class="rte"><div class="rte-bar" role="toolbar" aria-label="Format del text">
          <button type="button" data-cmd="bold" aria-pressed="false" title="Negreta (Ctrl+B)"><b>B</b><span class="sr">Negreta</span></button>
          <button type="button" data-cmd="insertUnorderedList" aria-pressed="false" title="Llista de punts"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="3.5" cy="4.5" r="1.6" fill="currentColor"/><circle cx="3.5" cy="9" r="1.6" fill="currentColor"/><circle cx="3.5" cy="13.5" r="1.6" fill="currentColor"/><path d="M7.5 4.5h8M7.5 9h8M7.5 13.5h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>Llista</button>
          <button type="button" data-cmd="insertOrderedList" aria-pressed="false" title="Llista numerada"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><text x="1" y="6.5" font-size="5.5" font-weight="700" fill="currentColor">1</text><text x="1" y="11" font-size="5.5" font-weight="700" fill="currentColor">2</text><text x="1" y="15.5" font-size="5.5" font-weight="700" fill="currentColor">3</text><path d="M7.5 4.5h8M7.5 9h8M7.5 13.5h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>Numerada</button>
        </div><div class="rte-area rich" id="fDesc" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="fDescL" data-placeholder="Recorregut, ritme, parades, què cal portar…">${cleanRich(v.description)}</div></div>
        <span class="hint">Pots fer servir negreta i llistes. Quan enganxes text, es manté només el contingut.</span><span class="err" hidden></span></div>
      <div class="field" data-f="image"><label for="fImg">Imatge de portada</label>
        <div class="drop"><img id="fPrev" src="${esc(safeImg(v.image))}" alt="" ${v.image ? '' : 'hidden'}>
          <div class="pick"><input type="file" id="fImg" accept="image/*" class="sr"><label for="fImg" class="btn ghost small">${v.image ? 'Canvia la imatge' : 'Tria una imatge'}</label><div class="hint" id="imgHint">${v.image ? '' : 'JPG, PNG o la foto del mòbil.'}</div></div></div><span class="err" hidden></span></div>
      <div class="grid2">
        <div class="field" data-f="track"><fieldset class="tmode"><legend>On és el track?</legend>
          <label class="check"><input type="radio" name="tMode" value="web" ${tMode0 === 'web' ? 'checked' : ''}><span>És a una altra web (Wikiloc, Komoot…)</span></label>
          <input type="url" id="fTrack" aria-label="Enllaç al track" value="${esc(tMode0 === 'web' ? v.track : '')}" placeholder="https://www.komoot.com/…" ${tMode0 === 'web' ? '' : 'disabled'}>
          <label class="check"><input type="radio" name="tMode" value="soon" ${tMode0 === 'soon' ? 'checked' : ''}><span>Properament: encara no el tinc</span></label>
          <label class="check"><input type="radio" name="tMode" value="here" ${tMode0 === 'here' ? 'checked' : ''}><span>No és a cap altra web: només el GPX que penjo aquí</span></label>
          </fieldset><span class="err" hidden></span></div>
        <div class="field"><label for="fStart">Punt de sortida <span class="opt">(opcional)</span></label><input type="text" id="fStart" maxlength="160" value="${esc(v.start)}" placeholder="Ex.: Plaça Major, Vic"><span class="hint">Escriu-lo com el buscaries a Google Maps. <a id="fMap" target="_blank" rel="noopener" ${v.start ? `href="${esc(mapsLink(v.start))}"` : 'hidden'}>Comprova’l</a></span></div>
      </div>
      <div class="field" data-f="gpx"><label for="fGpx">Fitxer GPX del track <span class="opt">(opcional, recomanat)</span></label>
        <div class="xhead" id="t0Ttl" ${multiOn ? '' : 'hidden'}><span class="trk-num" style="background:${GCTrack.colorOf(0)}">1</span><input type="text" id="fT0" maxlength="60" value="${esc(v.trackTitle || '')}" placeholder="Títol del track 1 (p. ex. Etapa 1: Girona – Olot)" aria-label="Títol del track 1"></div>
        <div class="drop" id="gpxBox"></div>
        <label class="check" style="margin-top:12px"><input type="checkbox" id="fMore" ${multiOn ? 'checked' : ''}>Té més d’un track (etapes d’un bikepacking, variants…)</label>
        <div id="moreBox" ${multiOn ? '' : 'hidden'}><div id="xRows"></div>
          <button type="button" class="btn ghost small" id="xAdd">+ Afegeix un altre track</button>
          <p class="hint" style="margin-top:8px">Fins a ${MAX_TRACKS} tracks. El títol de cada un surt a la llegenda del mapa i sobre el seu perfil.</p></div>
        <span class="err" hidden></span></div>
      <div class="field" data-f="province"><label for="fProv">Província</label><select id="fProv"><option value="">Tria’n una</option>${PROV.map((p) => `<option ${p === v.province ? 'selected' : ''}>${p}</option>`).join('')}</select><span class="err" hidden></span></div>
      <fieldset class="field" data-f="level"><legend>Dificultat</legend>
        <div class="levels">${LEV.map((l, i) => `<label><input type="radio" name="lev" value="${i}" ${i === v.level ? 'checked' : ''}>${blaze(i, false)}${l}</label>`).join('')}</div><span class="err" hidden></span></fieldset>
      <div class="formactions"><a class="btn ghost" href="${r ? '#' + ridePre(r) + esc(rideKey(r)) : '#inici'}">Cancel·la</a><button class="btn" type="submit" id="fSave">${r ? 'Desa els canvis' : 'Publica la sortida'}</button></div>
    </form></div>`;
  const ed = $('#fDesc');
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { /* navegadors antics */ }
  const syncBar = () => { if (!ed.isConnected) { document.removeEventListener('selectionchange', syncBar); return; } $$('.rte-bar button').forEach((b) => { let on = false; try { on = document.queryCommandState(b.dataset.cmd); } catch (e) {} b.setAttribute('aria-pressed', String(on && ed.contains(document.getSelection()?.anchorNode))); }); };
  $$('.rte-bar button').forEach((b) => {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => { if (document.activeElement !== ed) ed.focus(); document.execCommand(b.dataset.cmd, false, null); syncBar(); });
  });
  ed.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && /^[iu]$/i.test(e.key)) e.preventDefault(); });
  ed.addEventListener('paste', (e) => { e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); });
  ed.addEventListener('drop', (e) => e.preventDefault());
  // Sempre hi ha d’haver un paràgraf on escriure, perquè negreta i llistes s’apliquin bé
  const ensureBlock = () => {
    if (ed.innerHTML.replace(/<br>|\s/g, '')) return;
    ed.innerHTML = '<p><br></p>';
    const rg = document.createRange(); rg.setStart(ed.firstChild, 0); rg.collapse(true);
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg);
  };
  ed.addEventListener('focus', ensureBlock);
  ed.addEventListener('blur', () => { if (!plainText(ed.innerHTML)) ed.innerHTML = ''; });
  ['keyup', 'mouseup', 'input'].forEach((ev) => ed.addEventListener(ev, syncBar));
  document.addEventListener('selectionchange', syncBar);
  const endMin = () => { const v0 = $('#fDate').value; if (!v0) return; const a = new Date(v0); a.setDate(a.getDate() + 1); const b = new Date(v0); b.setDate(b.getDate() + 14);
    const f = (x) => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; $('#fEnd').min = f(a); $('#fEnd').max = f(b); };
  endMin(); $('#fDate').addEventListener('change', endMin);
  $('#fMulti').addEventListener('change', (e) => { $('#fEndWrap').hidden = !e.target.checked; if (e.target.checked) $('#fEnd').focus(); else setErr('endDate', ''); });
  $$('[name="tMode"]').forEach((r0) => r0.addEventListener('change', () => {
    const m = $('[name="tMode"]:checked').value, t = $('#fTrack'); t.disabled = m !== 'web'; setErr('track', ''); if (m === 'web') t.focus();
  }));
  const drawGpx = () => {
    $('#gpxBox').innerHTML = trackData
      ? `${GCTrack.miniSvg(trackData)}<div class="info"><b>${esc(GCTrack.summary(trackData))}</b><span class="hint">Track desat de forma simplificada (${trackData.pts.length} punts).</span>${surfInfo(trackData)}<br><button type="button" class="textlink" id="gpxDel">Treu el track</button> <label class="textlink" for="fGpx">Canvia’l</label><input type="file" id="fGpx" class="sr"></div>`
      : `<div class="pick"><input type="file" id="fGpx" class="sr"><label for="fGpx" class="btn ghost small">Tria el fitxer GPX</label><div class="hint">Exporta’l des de Komoot, Wikiloc, Strava o el teu GPS. Es llegeix al navegador i només se’n desen les coordenades i l’altitud (sense hores ni dades del dispositiu).</div></div>`;
    $('#gpxDel')?.addEventListener('click', () => { trackData = null; drawGpx(); });
    $('#fGpx').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        if (f.size > 15 * 1024 * 1024) throw new Error('El fitxer GPX és massa gran (màxim 15 MB).');
        if (!/\.gpx$/i.test(f.name) && !/gpx|xml/i.test(f.type)) throw new Error('Tria un fitxer GPX (acabat en .gpx).');
        trackData = GCTrack.parseGpx(await f.text()); setErr('gpx', ''); surfStart(trackData); drawGpx();
      } catch (err) { setErr('gpx', err.message && /GPX|track|fitxer/i.test(err.message) ? err.message : 'No s’ha pogut llegir el GPX.'); }
    });
  };
  drawGpx();

  const readX = () => { $$('#xRows [data-xt]').forEach((inp) => { const x = extras[Number(inp.dataset.xt)]; if (x) x.title = inp.value; }); };
  const readGpx = async (f) => {
    if (f.size > 15 * 1024 * 1024) throw new Error('El fitxer GPX és massa gran (màxim 15 MB).');
    if (!/\.gpx$/i.test(f.name) && !/gpx|xml/i.test(f.type)) throw new Error('Tria un fitxer GPX (acabat en .gpx).');
    return GCTrack.parseGpx(await f.text());
  };
  const drawX = () => {
    $('#xRows').innerHTML = extras.map((x, i) => {
      const n = i + 2;
      return `<div class="xrow">
        <div class="xhead"><span class="trk-num" style="background:${GCTrack.colorOf(i + 1)}">${n}</span><input type="text" data-xt="${i}" maxlength="60" value="${esc(x.title)}" placeholder="Títol del track ${n} (p. ex. Etapa ${n})" aria-label="Títol del track ${n}">
          <button type="button" class="linkbtn" data-xdel="${i}">Treu</button></div>
        <div class="drop">${x.data
          ? `${GCTrack.miniSvg(x.data)}<div class="info"><b>${esc(GCTrack.summary(x.data))}</b>${surfInfo(x.data)}<br><label class="textlink" for="xf${i}">Canvia el GPX</label><input type="file" id="xf${i}" data-xf="${i}" class="sr"></div>`
          : `<div class="pick"><input type="file" id="xf${i}" data-xf="${i}" class="sr"><label for="xf${i}" class="btn ghost small">Tria el fitxer GPX</label></div>`}</div></div>`;
    }).join('');
    $('#xAdd').hidden = extras.length >= MAX_TRACKS - 1;
    $$('#xRows [data-xdel]').forEach((b) => b.addEventListener('click', () => { readX(); extras.splice(Number(b.dataset.xdel), 1); drawX(); }));
    $$('#xRows [data-xf]').forEach((inp) => inp.addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return; readX();
      try { const x = extras[Number(inp.dataset.xf)]; x.data = await readGpx(f); x.gpxPath = null; x.orig = false; setErr('gpx', ''); surfStart(x.data); drawX(); }
      catch (err) { setErr('gpx', err.message && /GPX|track|fitxer/i.test(err.message) ? err.message : 'No s’ha pogut llegir el GPX.'); }
    }));
  };
  drawX();
  $('#xAdd').addEventListener('click', () => { readX(); extras.push({ title: '', data: null, gpxPath: null, orig: false }); drawX(); $$('#xRows [data-xt]').pop()?.focus(); });
  $('#fMore').addEventListener('change', (e) => {
    $('#moreBox').hidden = !e.target.checked; $('#t0Ttl').hidden = !e.target.checked;
    if (e.target.checked && !extras.length) { extras.push({ title: '', data: null, gpxPath: null, orig: false }); drawX(); }
    if (!e.target.checked) setErr('gpx', '');
  });

  $('#fStart').addEventListener('input', (e) => { const a = $('#fMap'); const q = e.target.value.trim(); a.hidden = !q; if (q) a.href = mapsLink(q); });
  $('#fImg').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      newBlob = await compressImage(f);
      const p = $('#fPrev'); p.src = await blobToDataUrl(newBlob); p.hidden = false;
      $('#imgHint').textContent = `Imatge preparada: ${Math.round(newBlob.size / 1024)} KB.`; setErr('image', '');
    } catch (err) { newBlob = null; setErr('image', 'No s’ha pogut llegir la imatge. Prova amb un JPG o PNG.'); }
  });
  $('#rf').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = {
      ...(isAdmin() ? { collab: $('#fCollab').checked, hidden: $('#fHidden').checked } : {}),
      date: $('#fDate').value, endDate: $('#fMulti').checked ? $('#fEnd').value : null, title: $('#fTitle').value.trim(), description: cleanRich(ed.innerHTML),
      track: $('#fTrack').value.trim(), trackSoon: $('[name="tMode"]:checked')?.value === 'soon', trackOnlyHere: $('[name="tMode"]:checked')?.value === 'here', start: $('#fStart').value.trim(), province: $('#fProv').value,
      level: Number(document.querySelector('input[name=lev]:checked')?.value ?? -1),
      organizerId: users ? $('#fOrg').value : v.organizerId,
      trackData,
    };
    const errs = {};
    if (!d.date) errs.date = 'Indica la data i l’hora.';
    else if ((!r || d.date !== dateVal) && new Date(d.date).getTime() < Date.now()) errs.date = 'La data ha de ser futura.';
    if ($('#fMulti').checked && d.date) {
      const s0 = new Date(d.date); s0.setHours(0, 0, 0, 0);
      const n = d.endDate ? Math.round((new Date(d.endDate + 'T00:00') - s0) / 864e5) : NaN;
      if (!d.endDate) errs.endDate = 'Indica l’últim dia de la sortida.';
      else if (!(n >= 1)) errs.endDate = 'L’últim dia ha de ser posterior al primer.';
      else if (n > 14) errs.endDate = 'Una sortida pot durar com a màxim 15 dies.';
    }
    const more = $('#fMore').checked;
    if (more) {
      readX();
      const miss = extras.findIndex((x) => !x.data);
      if (extras.length && !trackData) errs.gpx = 'Afegeix primer el fitxer GPX del track 1.';
      else if (miss >= 0) errs.gpx = `Falta el fitxer GPX del track ${miss + 2}. Tria’l o treu aquest track.`;
    }
    d.trackTitle = more && trackData ? ($('#fT0').value.trim() || 'Track 1') : '';
    d.extraTracks = more && trackData ? extras.filter((x) => x.data).map((x, i) => ({
      title: x.title.trim() || `Track ${i + 2}`, pts: x.data.pts, loop: !!x.data.loop, down: x.data.down || 0, km: x.data.km, up: x.data.up || 0,
      gpxPath: x.orig ? x.gpxPath : null, raw: x.orig ? null : x.data.raw || null })) : [];
    if (d.title.length < 3) errs.title = 'Posa un títol a la sortida (mínim 3 caràcters).';
    const descLen = plainText(d.description).length;
    if (descLen < 10) errs.description = 'Explica com serà la sortida (mínim 10 caràcters).';
    else if (d.description.length > 8000) errs.description = 'La descripció és massa llarga. Escurça-la una mica.';
    if (!newBlob && !v.imagePath) errs.image = 'Afegeix una imatge de portada.';
    if (d.trackSoon) d.track = '';
    else if (d.trackOnlyHere) { d.track = ''; if (!trackData) errs.track = 'Per a «No és a cap altra web» cal penjar el fitxer GPX a sota.'; }
    else if (!d.track) errs.track = 'Afegeix l’enllaç al track, o tria «Properament» o «No és a cap altra web».';
    else if (!/^https:\/\/\S+\.\S+$/i.test(d.track)) errs.track = 'L’enllaç ha de començar per https://';
    if (!d.province) errs.province = 'Tria una província.';
    if (d.level < 0) errs.level = 'Tria el nivell de dificultat.';
    ['date', 'endDate', 'gpx', 'title', 'description', 'image', 'track', 'province', 'level'].forEach((k) => setErr(k, errs[k] || ''));
    const first = Object.keys(errs)[0];
    if (first) { document.querySelector(`[data-f="${first}"]`).scrollIntoView({ block: 'center' }); return; }
    busy($('#fSave'), async () => {
      let uploaded = null, gpxUp = null; const xUp = [];
      try {
        // Ferm: si els tracks són nous o canviats, s'espera el càlcul (normalment ja està fet) i es desa amb la sortida
        const list = trackData ? [trackData, ...(more ? extras.filter((x) => x.data).map((x) => x.data) : [])] : [];
        const sameTracks = r && list.length === 1 + (v.extraTracks || []).length && list[0] === v.trackData && list.slice(1).every((t, i) => t === v.extraTracks[i]);
        if (list.length && !DEMO && !(sameTracks && v.surface)) {
          list.forEach(surfStart);
          await Promise.race([Promise.all(list.map((t) => surfJobs.get(t))), new Promise((res) => setTimeout(res, 20000))]);
          const res = list.map((t) => surfJobs.get(t)?.res);
          if (res.every(Boolean)) {
            const total = { asfalt: 0, pista: 0, corriol: 0, nd: 0 };
            res.forEach((x) => Object.keys(total).forEach((k) => { total[k] += x[k]; }));
            d.surface = { v: 1, at: new Date().toISOString(), tracks: res, total };
          }
        }
        d.imagePath = v.imagePath;
        if (newBlob) { uploaded = await store.uploadImage(newBlob); d.imagePath = uploaded; }
        d.gpxPath = trackData && trackData === v.trackData ? v.gpxPath || null : null;
        if (trackData && trackData !== v.trackData && trackData.raw) gpxUp = d.gpxPath = await store.uploadGpx(GCTrack.toGpx(trackData.raw, d.title));
        for (const x of d.extraTracks) {
          if (!x.gpxPath && x.raw) { x.gpxPath = await store.uploadGpx(GCTrack.toGpx(x.raw, `${d.title} · ${x.title}`)); if (x.gpxPath) xUp.push(x.gpxPath); }
          delete x.raw;
        }
        const savedId = await store.saveRide(d, r?.id, u.id);
        const keepX = new Set(d.extraTracks.map((x) => x.gpxPath).filter(Boolean));
        (v.extraTracks || []).forEach((x) => { if (x.gpxPath && !keepX.has(x.gpxPath)) store.removeGpx(x.gpxPath).catch(() => {}); });
        if (uploaded && v.imagePath && v.imagePath !== uploaded) store.removeImage(v.imagePath).catch(() => {});
        if (v.gpxPath && v.gpxPath !== d.gpxPath) store.removeGpx(v.gpxPath).catch(() => {});
        toast(r ? 'Canvis desats.' : 'Sortida publicada.');
        if (!r) justPublished = String(savedId);
        location.hash = '#sortida-' + savedId;
      } catch (err) {
        if (uploaded) store.removeImage(uploaded).catch(() => {});
        if (gpxUp) store.removeGpx(gpxUp).catch(() => {});
        xUp.forEach((g) => store.removeGpx(g).catch(() => {}));
        toast(errText(err));
      }
    });
  });
}
function setErr(k, msg) {
  const f = document.querySelector(`[data-f="${k}"]`); if (!f) return;
  const e = f.querySelector('.err'); e.textContent = msg; e.hidden = !msg; f.classList.toggle('bad', !!msg);
}

/* ---------------- Administració ---------------- */
let adminQuery = '';
function modRow(r, kind) {
  const d = new Date(r.date);
  return `<li class="mod-item ${kind}"><img src="${esc(safeImg(r.image))}" alt="" width="120" height="60" loading="lazy">
    <div class="mi-body"><a href="#${ridePre(r)}${esc(rideKey(r))}"><b>${esc(r.title)}</b></a>
      <span>${esc(cardWhen(r))} · ${esc(r.province)} · proposada per <b>${esc(orgName(r))}</b>${r.collab ? ' · Avantatges' : ''}</span>
      ${kind === 'rejected' && r.reviewNote ? `<span class="mi-note">Motiu: ${esc(r.reviewNote)}</span>` : ''}</div>
    <div class="mi-acts"><a class="btn ghost small" href="#${ridePre(r)}${esc(rideKey(r))}">Mira-la</a>
      ${kind === 'pending' ? `<button class="btn small" data-approve="${esc(r.id)}">Aprova</button><button class="btn ghost small" data-reject="${esc(r.id)}">Rebutja</button>` : ''}
      ${kind === 'hidden' ? `<button class="btn small" data-show="${esc(r.id)}">Mostra-la</button>` : ''}</div></li>`;
}
function statsCsv(st) {
  const mName = (k) => { const [y, m] = k.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
  const per = st.period === 'all' ? 'tot' : st.period;
  const rows = [['Per mes'], ['Mes', 'Sortides', 'Inscripcions', 'Persones diferents', 'Altes noves'],
    ...st.months.map((r) => [mName(r.month), r.rides, r.signups, r.people, r.newUsers]), [],
    ['Per any'], ['Any', 'Sortides', 'Inscripcions', 'Persones diferents', 'Altes noves'],
    ...(st.years || []).map((r) => [r.year, r.rides, r.signups, r.people, r.newUsers]), [],
    ['Per província'], ['Província', 'Sortides', 'Inscripcions'], ...st.provinces.map((x) => [x.province, x.rides, x.signups]), [],
    ['Qui organitza més'], ['Nom d’usuari', 'Sortides', 'Inscripcions'], ...st.organizers.map((x) => [x.username, x.rides, x.signups])];
  csvDownload(`estadistiques-${per}.csv`, [`Estadístiques Gravel Catalunya (${per === 'tot' ? 'des del principi' : per === '12m' ? 'últims 12 mesos' : 'any ' + per})`], rows);
  store.noteExport('estadistiques');
}
function wireStats() {
  $('#stCsv')?.addEventListener('click', () => { if (lastStats) statsCsv(lastStats); });
  $('#stPeriod')?.addEventListener('change', async (e) => {
    statsPeriod = e.target.value; e.target.disabled = true;
    try {
      const st = await store.adminStats(statsPeriod);
      const box = $('#admStats'); if (!box) return;
      box.outerHTML = statsHTML(st); wireStats(); $('#stPeriod')?.focus();
    } catch (err) { toast(errText(err)); e.target.disabled = false; }
  });
}
function moderationHTML(mod) {
  const pending = mod.filter((r) => r.reviewStatus === 'pending');
  const hidden = mod.filter((r) => r.hidden && r.reviewStatus === 'published');
  const rejected = mod.filter((r) => r.reviewStatus === 'rejected');
  return `<section class="modpanel${pending.length ? ' has-pending' : ''}" id="moderacio">
    <div class="mp-head"><h2>Moderació</h2>${pending.length ? `<span class="nbadge big">${pending.length} pendent${pending.length > 1 ? 's' : ''}</span>` : '<span class="mp-ok">Tot revisat ✓</span>'}</div>
    <p class="muted mp-intro">La primera sortida de cada compte s’ha de revisar abans de publicar-la. Quan n’aproves una, les següents d’aquella persona ja es publiquen directament. Rebràs un correu cada vegada que n’hi hagi una de nova.</p>
    ${pending.length ? `<h3>Pendents de revisió</h3><ul class="mod-list">${pending.map((r) => modRow(r, 'pending')).join('')}</ul>` : ''}
    ${hidden.length ? `<h3>Amagades</h3><ul class="mod-list">${hidden.map((r) => modRow(r, 'hidden')).join('')}</ul>` : ''}
    ${rejected.length ? `<h3>Rebutjades</h3><ul class="mod-list">${rejected.map((r) => modRow(r, 'rejected')).join('')}</ul>` : ''}
  </section>`;
}
function wireModeration(mod) {
  const find = (id) => mod.find((r) => r.id === id);
  $$('[data-approve]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
    try { await store.reviewRide(b.dataset.approve, true); toast('Sortida aprovada i publicada.'); route(true); refreshPending(); } catch (err) { toast(errText(err)); }
  })));
  $$('[data-reject]').forEach((b) => b.addEventListener('click', () => openReject(find(b.dataset.reject))));
  $$('[data-show]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
    try { await store.setHidden(b.dataset.show, false); toast('Ara la sortida és visible.'); route(true); } catch (err) { toast(errText(err)); }
  })));
}
function wordsHTML(words) {
  return `<details class="words card"><summary><h2 class="section-title" style="margin:0">Filtre de comentaris</h2><span class="muted">${words.length} paraules i expressions</span></summary>
    <p class="muted">Els comentaris que contenen alguna d’aquestes paraules no es publiquen. També es bloquegen l’spam (més d’un enllaç, o enllaços de comptes de menys d’un dia), els missatges repetits i l’excés de comentaris. Les variants amb accents, majúscules, lletres repetides o números en lloc de lletres també es detecten.</p>
    <form id="wF"><input type="text" id="wNew" maxlength="40" placeholder="Nova paraula" aria-label="Paraula o expressió nova" autocomplete="off"><button class="btn" type="submit">Afegeix</button></form>
    <div class="wchips">${words.map((w) => `<span class="wchip">${esc(w)}<button type="button" data-unword="${esc(w)}" aria-label="Treu ${esc(w)}">×</button></span>`).join('')}</div></details>`;
}
function wireWords() {
  const box = $('.words');
  try { if (sessionStorage.getItem('gc-words-open')) box.open = true; } catch (e) { /* res */ }
  box.addEventListener('toggle', () => { try { sessionStorage[box.open ? 'setItem' : 'removeItem']('gc-words-open', '1'); } catch (e) { /* res */ } });
  $('#wF').addEventListener('submit', (e) => {
    e.preventDefault(); const w = $('#wNew').value.trim(); if (!w) return;
    if (!/^[\p{L} ]{2,40}$/u.test(w)) { toast('Només lletres i espais (de 2 a 40 caràcters).'); return; }
    busy(e.submitter, async () => { try { await store.addWord(w); toast('Paraula afegida al filtre.'); route(true, true); } catch (err) { toast(errText(err)); } });
  });
  $$('[data-unword]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
    try { await store.removeWord(b.dataset.unword); route(true, true); } catch (err) { toast(errText(err)); }
  })));
}
/* ---------------- Administració: pantalla d’inici amb icones ----------------
   #administracio mostra les icones (com la pantalla d’inici d’un mòbil) i cada icona
   obre el seu apartat: #administracio-moderacio, -sortides, -usuaris, -estadistiques, -filtre, -historial, -estat. */
const ADM_ICONS = {
  moderacio: '<path d="M12 3l8 3v6c0 4.4-3.4 8.3-8 9-4.6-.7-8-4.6-8-9V6l8-3z"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>',
  sortides: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l-1.5-3H6.5M14 6h2.5l-1.5 3"/>',
  usuaris: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M15.8 14.6c2.6-.1 4.6 1.4 5.2 4.4"/>',
  estadistiques: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  filtre: '<path d="M4 5h16v10H9l-5 4V5z"/><path d="M9.5 8.5l5 3M14.5 8.5l-5 3"/>',
  colaboracions: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  proposa: '<path d="M12 5v14M5 12h14"/>',
  inscripcions: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 12l2.2 2.2L15.5 9.5"/>',
  km: '<path d="M4 19c3-1 4-5 7-5s3 4 6 4 3-3 3-3"/><circle cx="6.5" cy="8" r="2.5"/><path d="M6.5 10.5V14"/>',
  altes: '<circle cx="10" cy="8.5" r="3.4"/><path d="M3.5 20c.7-3.6 3.2-5.5 6.5-5.5 1.6 0 3 .4 4.1 1.2M18 13v6M15 16h6"/>',
  anul: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
  historial: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3 4.5v4h4"/><path d="M12 7.5V12l3 2"/>',
  estat: '<path d="M3 12h4l2.5-6 5 12 2.5-6h4"/>',
  difusio: '<circle cx="9" cy="8" r="3.6"/><path d="M2.8 20.5c.5-3.6 3.1-6 6.2-6s5.7 2.4 6.2 6"/><path d="M16 5.6a4 4 0 0 1 0 5.6M18.6 3.2a7.4 7.4 0 0 1 0 10.4"/>',
  medalles: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 3.5 10.5 9.8M15.5 3.5 13.5 9.8M8 3.5h8"/><path d="m12 12.6.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3z"/>',
  missatges: '<path d="M3.5 6.5h17v11h-17z"/><path d="M3.5 7l8.5 6.5L20.5 7"/>',
  cerca: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>',
};
const KPI_ICON = { sortides: 'sortides', inscripcions: 'inscripcions', km: 'km', altes: 'altes', anul: 'anul' };
function admIcon(k) { return `<svg viewBox="0 0 24 24" aria-hidden="true">${ADM_ICONS[k]}</svg>`; }
function admHead(title, sub) {
  return `<div class="adm-ph"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="adm-close" data-admclose aria-label="Tanca ${esc(title)}">×</button></div>`;
}
async function admin(my, sec = '') {
  if (!isAdmin()) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Aquesta secció és només per a l’administració.</div></div>`; return; }
  // Pantalla d’inici: ginys amb les xifres clau i la graella d’icones
  let admDenied = null;
  const [users, rides, mod, views, words, status, msgs, medalsOn] = await Promise.all([store.adminUsers().catch((e) => { admDenied = e; return []; }), store.listRides().catch(() => []),
    store.moderation().catch(() => []), store.allViews().catch(() => ({})), store.listWords().catch(() => []), store.systemStatus().catch(() => null), (store.adminMessages ? store.adminMessages(null, 40) : Promise.resolve([])).catch(() => []), medalsEnabled()]);
  if (my !== seq) return;
  const pending = mod.filter((r) => r.reviewStatus === 'pending').length;
  const hidden = mod.filter((r) => r.hidden).length;
  const upcoming = rides.filter((r) => isUpcoming(r) && !r.cancelled);
  const v7 = Object.values(views).reduce((n, v) => n + Number(v.last7 || 0), 0);
  const hour = new Date().getHours();
  const hello = hour < 6 ? 'Bona nit' : hour < 14 ? 'Bon dia' : hour < 21 ? 'Bona tarda' : 'Bona nit';
  const short = (n) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')}k` : String(n));
  // Cada icona porta una rodona amb la seva xifra: vermella si cal fer alguna cosa, del color del club si és informativa
  const app = (k, label, href, o = {}) => `<a class="adm-app" href="${href}"${ADM_SECS[k] ? ` data-sec="${k}" aria-expanded="false" aria-controls="admPanel"` : ''}${o.ext ? ' target="_blank" rel="noopener"' : ''}${o.title ? ` title="${esc(o.title)}"` : ''}>
      <span class="adm-ico ico-${k}">${admIcon(k)}${o.n ? `<span class="adm-badge${o.alert ? ' alert' : ''}" aria-hidden="true">${short(o.n)}</span>` : o.ok ? '<span class="adm-badge ok" aria-hidden="true">✓</span>' : ''}</span>
      <span class="adm-lab">${label}</span>${o.title ? `<span class="sr">${esc(o.title)}</span>` : ''}</a>`;
  const nUsers = users.length, nBlocked = users.filter((x) => x.blocked).length;
  const issues = status ? statusChecks(status).filter((c) => c.st !== 'ok').length : 0;
  const social = upcoming.filter((r) => !r.collab).length, collabs = upcoming.filter((r) => r.collab).length;
  setTimeout(() => $('#admRelog')?.addEventListener('click', async () => { await store.signOut(); ME = null; route(); openLogin(); }), 0);
  $('#app').innerHTML = `<div class="wrap">
    <section class="adm-home" aria-label="Administració">
      ${admDenied && /42501|administraci|permission|No permès/i.test(`${admDenied.code} ${admDenied.message}`) ? `<div class="banner warn adm-denied" role="alert"><b>La base de dades no et reconeix com a administració en aquest dispositiu.</b>
        Normalment és perquè has activat la verificació en dos passos en un altre dispositiu i aquí la sessió és anterior. Surt i torna a entrar per posar el codi.
        <button type="button" class="btn small" id="admRelog">Surt i torna a entrar</button></div>` : ''}
      <div class="adm-hello"><span>${hello}, ${esc(ME.username)}</span><h1>Administració</h1>
        <p class="adm-sum">${pending ? `<a href="#administracio-moderacio" class="adm-alert">${pending} ${pending > 1 ? 'sortides pendents' : 'sortida pendent'} de revisió</a>` : 'Tot revisat ✓'}${hidden ? ` · ${hidden} ${hidden > 1 ? 'amagades' : 'amagada'}` : ''}${issues ? ` · <a href="#administracio-estat" class="adm-alert">${issues} ${issues > 1 ? 'avisos' : 'avís'} a Estat</a>` : ''}</p></div>
      <div class="adm-search" role="search">
        <span class="adm-search-ico" aria-hidden="true">${admIcon('cerca')}</span>
        <input id="admQ" type="search" placeholder="Cerca persones o sortides…" autocomplete="off" spellcheck="false" maxlength="60"
          aria-label="Cerca persones o sortides" aria-controls="admQR" aria-expanded="false">
        <div id="admQR" class="adm-qr" hidden></div>
      </div>
      <nav class="adm-grid" aria-label="Apartats d’administració">
        ${app('estat', 'Estat', '#administracio-estat', status ? { n: issues, alert: issues > 0, ok: !issues, title: issues ? `${issues} aspecte${issues > 1 ? 's' : ''} a revisar` : 'Tot funciona correctament' } : { title: 'Estat del sistema' })}
        ${app('moderacio', 'Moderació', '#administracio-moderacio', { n: pending + hidden, alert: pending > 0, title: `${pending} pendents de revisió i ${hidden} amagades` })}
        ${app('filtre', 'Filtre', '#administracio-filtre', { n: words.length, title: `${words.length} paraules al filtre de comentaris` })}
        ${app('historial', 'Historial', '#administracio-historial', { title: 'Qui ha fet cada canvi d’administració, i quan' })}
        ${(() => { const m7 = msgs.filter((m) => Date.now() - new Date(m.at) < 7 * 864e5).length; return app('missatges', 'Missatges', '#administracio-missatges', { n: m7, title: `${m7} missatge${m7 === 1 ? '' : 's'} a persones inscrites els últims 7 dies` }); })()}
        ${app('usuaris', 'Persones', '#administracio-usuaris', { n: nUsers, title: `${nUsers} persones registrades${nBlocked ? `, ${nBlocked} bloquejades` : ''}` })}
        ${app('medalles', 'Medalles', '#administracio-medalles', medalsOn ? { title: 'Medalles visibles per a tothom' } : { alert: true, n: '!', title: 'Les medalles estan ocultes per a tothom' })}
        ${app('sortides', 'Sortides', '#administracio-sortides', { n: social, title: `${social} sortides socials previstes` })}
        ${app('colaboracions', 'Avantatges', '#avantatges', { n: collabs, title: `${collabs} esdeveniment${collabs === 1 ? '' : 's'} amb avantatges previst${collabs === 1 ? '' : 's'}` })}
        ${app('estadistiques', 'Estadístiques', '#administracio-estadistiques', { n: v7, title: `${v7} visites a les fitxes els últims 7 dies` })}
        ${app('difusio', 'Difusió', '#administracio-difusio', { title: 'Imatges per publicar a Instagram' })}
      </nav>
      <p class="adm-legend"><span class="lg"><span class="adm-badge alert" aria-hidden="true">!</span>feina pendent</span><span class="lg"><span class="adm-badge" aria-hidden="true">#</span>total de cada apartat</span></p>
    </section></div>`;
  $('.adm-grid').addEventListener('click', (e) => {
    const a = e.target.closest('[data-sec]'); if (!a) return;
    e.preventDefault();
    const k = a.dataset.sec;
    if (admOpen === k) { history.pushState(null, '', '#administracio'); lastHref = location.href; closeAdmSection(); }
    else { history.pushState(null, '', '#administracio-' + k); lastHref = location.href; openAdmSection(k, my, true); }
  });
  wireAdminSearch(users);
  if (sec && ADM_SECS[sec]) await openAdmSection(sec, my, false);
}

/* Desplegable d’un apartat: s’obre just sota la fila de la icona, amb una pestanya que hi apunta */
let admOpen = null;
function closeAdmSection() {
  admOpen = null;
  $('.adm-panel')?.remove();
  $$('.adm-app[data-sec]').forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-expanded', 'false'); });
  $('.adm-grid')?.classList.remove('has-open');
}
function placeAdmPanel() {
  const grid = $('.adm-grid'), panel = $('.adm-panel'); if (!grid || !panel || !admOpen) return;
  const icon = grid.querySelector(`[data-sec="${admOpen}"]`); if (!icon) return;
  const items = [...grid.querySelectorAll('.adm-app')];
  let last = icon; items.forEach((it) => { if (it.offsetTop === icon.offsetTop) last = it; });
  if (last.nextElementSibling !== panel) last.after(panel);
  panel.style.setProperty('--notch', `${icon.offsetLeft + icon.offsetWidth / 2 - panel.offsetLeft}px`);
}
let admResizeT;
window.addEventListener('resize', () => { clearTimeout(admResizeT); admResizeT = setTimeout(placeAdmPanel, 120); });
async function openAdmSection(sec, my, animate) {
  const grid = $('.adm-grid'); if (!grid) return;
  $('.adm-panel')?.remove();
  admOpen = sec;
  $$('.adm-app[data-sec]').forEach((x) => { const on = x.dataset.sec === sec; x.classList.toggle('on', on); x.setAttribute('aria-expanded', on ? 'true' : 'false'); });
  grid.classList.add('has-open');
  const panel = document.createElement('section');
  panel.className = 'adm-panel' + (animate ? ' anim' : ''); panel.id = 'admPanel';
  panel.innerHTML = '<div class="adm-panel-in"><div class="loading">Carregant…</div></div>';
  grid.appendChild(panel);
  placeAdmPanel();
  const box = panel.querySelector('.adm-panel-in');
  await ADM_SECS[sec](my, box);
  if (my !== seq || admOpen !== sec) return;
  box.addEventListener('click', (e) => { if (e.target.closest('[data-admclose]')) { history.pushState(null, '', '#administracio'); lastHref = location.href; closeAdmSection(); } });
  if (animate) {
    const head = ($('header.top')?.getBoundingClientRect().bottom || 80) + 12;
    const r = panel.getBoundingClientRect();
    if (r.top < head || r.top > window.innerHeight * 0.6) window.scrollBy({ top: r.top - head, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}
async function admModeration(my, box) {
  const mod = await store.moderation().catch(() => []);
  if (my !== seq) return;
  box.innerHTML = `${admHead('Moderació', 'Sortides pendents de revisió, rebutjades i amagades.')}${moderationHTML(mod)}`;
  wireModeration(mod);
}
async function admStatsPage(my, box) {
  const stats = await store.adminStats(statsPeriod).catch(() => null);
  if (my !== seq) return;
  box.innerHTML = `${admHead('Estadístiques', 'Sortides, inscripcions i persones de tot l’historial.')}${statsHTML(stats) || '<div class="empty">No s’han pogut carregar les estadístiques.</div>'}`;
  wireStats();
}
async function admWords(my, box) {
  const words = await store.listWords().catch(() => []);
  if (my !== seq) return;
  box.innerHTML = `${admHead('Filtre de comentaris', 'Paraules i expressions que no es poden publicar als comentaris.')}${wordsHTML(words)}`;
  $('.words').open = true;
  wireWords();
}
/* ---------- Eines comunes del panell ---------- */
const normTxt = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const dateShort = (iso) => { if (!iso) return ''; const d = new Date(iso); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };
const timeShort = (iso) => { const d = new Date(iso); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
function relTime(iso) {
  if (!iso) return '';
  const s = Math.round((Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'ara mateix';
  if (s < 3600) return `fa ${Math.round(s / 60)} min`;
  if (s < 86400) return `fa ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'ahir' : d < 60 ? `fa ${d} dies` : `el ${dateShort(iso)}`;
}
const fmtBytes = (b) => (b >= 1e9 ? `${fmtNum(b / 1e9, 1)} GB` : b >= 1e6 ? `${fmtNum(b / 1e6, b < 1e7 ? 1 : 0)} MB` : `${fmtNum(Math.max(0, b) / 1e3)} kB`);
// CSV que Excel obre bé en català (separador «;» i BOM). Els valors que comencen per = + - @ es neutralitzen
// perquè el full de càlcul no els executi com a fórmules.
function csvDownload(name, header, rows) {
  const cell = (v) => {
    let t = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const text = '\ufeff' + [header, ...rows].map((r) => (r.length ? r.map(cell).join(';') : '')).join('\r\n');
  downloadText(text, 'text/csv;charset=utf-8', name);
}

/* ---------- Cerca general (a dalt del panell) ---------- */
let admRidesCache = null;   // es carrega en començar a cercar
function wireAdminSearch(users) {
  const inp = $('#admQ'), box = $('#admQR'); if (!inp) return;
  admRidesCache = null;
  let t;
  const close = () => { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); };
  const hl = (txt, q) => { const i = normTxt(txt).indexOf(q); return i < 0 ? esc(txt) : `${esc(txt.slice(0, i))}<mark>${esc(txt.slice(i, i + q.length))}</mark>${esc(txt.slice(i + q.length))}`; };
  async function run() {
    const raw = inp.value.trim(), q = normTxt(raw);
    if (q.length < 2) { close(); return; }
    if (!admRidesCache) admRidesCache = store.adminRides().catch(() => []);
    const rides = await admRidesCache;
    if (normTxt(inp.value.trim()) !== q) return;
    const us = users.filter((u) => [u.username, u.name, u.email].some((f) => normTxt(f).includes(q)));
    const rs = rides.filter((r) => [r.title, orgName(r), r.province, r.start, cardWhen(r)].some((f) => normTxt(f).includes(q)))
      .sort((a, b) => (isUpcoming(b) - isUpcoming(a)) || (isUpcoming(a) ? ts(a) - ts(b) : ts(b) - ts(a)));
    box.innerHTML = (us.length || rs.length) ? `
      ${us.length ? `<p class="qr-h">Persones <span>${us.length}</span></p><ul>${us.slice(0, 5).map((u) => `<li><a href="#administracio-usuaris" data-uq="${esc(u.username)}">
        <span class="aav sm" aria-hidden="true">${esc((u.username || '?').slice(0, 1).toUpperCase())}</span>
        <span class="qr-t"><b>${hl(u.username, q)}</b><small>${hl(u.name || '', q)} · ${hl(u.email || '', q)}</small></span>${u.blocked ? '<span class="st blocked">Compte bloquejat</span>' : ''}</a></li>`).join('')}</ul>
        ${us.length > 5 ? `<a class="qr-more" href="#administracio-usuaris" data-uq="${esc(raw)}">Veure les ${us.length} persones</a>` : ''}` : ''}
      ${rs.length ? `<p class="qr-h">Sortides <span>${rs.length}</span></p><ul>${rs.slice(0, 6).map((r) => `<li><a href="#${ridePre(r)}${esc(rideKey(r))}">
        <span class="dchip sm${r.endDate ? ' multi' : ''}" aria-hidden="true">${chipHTML(r)}</span>
        <span class="qr-t"><b>${hl(r.title, q)}</b><small>${esc(cardWhen(r))} · ${hl(orgName(r), q)} · ${hl(r.province, q)}</small></span>${r.cancelled ? '<span class="st blocked">Anul·lada</span>' : !isUpcoming(r) ? '<span class="st past">Feta</span>' : ''}</a></li>`).join('')}</ul>
        ${rs.length > 6 ? `<a class="qr-more" href="#administracio-sortides" data-rq="${esc(raw)}">Veure les ${rs.length} sortides</a>` : ''}` : ''}`
      : `<p class="qr-none">Cap persona ni sortida coincideix amb «${esc(raw)}».</p>`;
    box.hidden = false; inp.setAttribute('aria-expanded', 'true');
  }
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 140); });
  inp.addEventListener('focus', () => { if (inp.value.trim().length >= 2) run(); });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { inp.value = ''; close(); }
    if (e.key === 'ArrowDown' && !box.hidden) { e.preventDefault(); box.querySelector('a')?.focus(); }
    if (e.key === 'Enter') { e.preventDefault(); box.querySelector('a')?.click(); }
  });
  box.addEventListener('keydown', (e) => {
    const links = [...box.querySelectorAll('a')], i = links.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); links[Math.min(links.length - 1, i + 1)]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (i <= 0 ? inp : links[i - 1]).focus(); }
    if (e.key === 'Escape') { close(); inp.focus(); }
  });
  box.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a) return;
    if (a.dataset.uq != null || a.dataset.rq != null) {
      e.preventDefault();
      if (a.dataset.uq != null) { adminQuery = a.dataset.uq; usersFilter = 'tots'; }
      if (a.dataset.rq != null) { ridesQuery = a.dataset.rq; ridesFilter = 'totes'; }
      close(); inp.value = '';
      const sec = a.dataset.uq != null ? 'usuaris' : 'sortides';
      history.pushState(null, '', '#administracio-' + sec); lastHref = location.href;
      openAdmSection(sec, seq, true);
    }
  });
  if (!wireAdminSearch.doc) {
    wireAdminSearch.doc = true;
    document.addEventListener('click', (e) => { if (!e.target.closest('.adm-search')) { const b = $('#admQR'); if (b) b.hidden = true; $('#admQ')?.setAttribute('aria-expanded', 'false'); } });
  }
}

/* ---------- Usuaris ---------- */
let usersFilter = 'tots';
const USER_FILTERS = [
  ['tots', 'Totes', () => true],
  ['admin', 'Administració', (u) => u.role === 'admin'],
  ['bloquejats', 'Bloquejades', (u) => u.blocked],
  ['noves', 'Altes dels últims 30 dies', (u) => u.since && Date.now() - new Date(u.since) < 30 * 864e5],
  ['inactives', 'Sense cap sortida', (u) => !u.signups && !u.rides],
  ['mfa', '🔐 Amb dos passos', (u) => u.mfa],
];
async function admUsers(my, box) {
  const users = await store.adminUsers();
  if (my !== seq) return;
  const nb = users.filter((x) => x.blocked).length;
  box.innerHTML = `${admHead('Persones', `${fmtNum(users.length)} persones registrades · ${nb === 1 ? '1 bloquejada' : `${nb} bloquejades`} · ${users.filter((x) => x.role === 'admin').length} amb rol d’administració`)}
    <div class="adm-tools">
      <input class="search" id="uq" type="search" placeholder="Cerca per nom d’usuari, nom o correu" value="${esc(adminQuery)}" aria-label="Cerca persones">
      <button type="button" class="btn ghost small" id="uCsv">${admIcon('inscripcions')}Descarrega CSV</button>
    </div>
    <div class="chips adm-chips" role="group" aria-label="Filtra les persones">${USER_FILTERS.map(([k, l, f]) => `<button type="button" class="chip" data-uf="${k}" aria-pressed="${usersFilter === k}">${l} <span>${users.filter(f).length}</span></button>`).join('')}</div>
    <p class="adm-count" id="uCount" aria-live="polite"></p>
    <ul class="alist" id="uList" aria-label="Persones registrades"></ul>`;
  const shown = () => {
    const q = normTxt(adminQuery), f = (USER_FILTERS.find((x) => x[0] === usersFilter) || USER_FILTERS[0])[2];
    return users.filter((x) => f(x) && (!q || [x.username, x.name, x.email].some((v) => normTxt(v).includes(q))));
  };
  const draw = () => {
    const list = shown();
    $('#uCount').textContent = list.length === users.length ? '' : `${list.length} de ${users.length} persones`;
    $('#uList').innerHTML = list.map((x) => `<li class="acard${x.blocked ? ' is-blocked' : ''}">
        <span class="aav" aria-hidden="true">${esc((x.username || '?').slice(0, 1).toUpperCase())}</span>
        <div class="ainfo"><a href="#perfil-${esc(x.username)}" class="aname">${esc(x.username)}</a>${x.id === ME.id ? ' <span class="muted">(tu)</span>' : ''}
          <span>${esc(x.name)}</span><span class="amail">${esc(x.email)}</span>
          <span class="adates">Alta ${esc(dateShort(x.since))}${x.lastSignIn ? ` · última entrada ${esc(relTime(x.lastSignIn))}` : ''}</span></div>
        <div class="ameta">${x.blocked ? '<span class="st blocked">Compte bloquejat</span>' : x.role === 'admin' ? '<span class="st">Administració</span>' : '<span class="st">Compte actiu</span>'}
          ${x.mfa ? '<span class="st mfa" title="Té activada la verificació en dos passos">🔐 Dos passos</span>' : '<span class="muted" title="No té activada la verificació en dos passos">Sense dos passos</span>'}
          <span class="muted">${x.signups} inscripci${x.signups === 1 ? 'ó' : 'ons'}</span><span class="muted">${x.rides} organitzad${x.rides === 1 ? 'a' : 'es'}</span></div>
        <div class="aacts">
          <label class="arole"><span class="sr">Rol de ${esc(x.username)}</span><select data-role="${esc(x.id)}" ${x.id === ME.id ? 'disabled' : ''}><option value="user" ${x.role === 'user' ? 'selected' : ''}>Persona registrada</option><option value="admin" ${x.role === 'admin' ? 'selected' : ''}>Administració</option></select></label>
          ${x.mfa && x.id !== ME.id ? `<button class="btn ghost small" data-mfaoff="${esc(x.id)}" data-name="${esc(x.username)}">Desactiva dos passos</button>` : ''}
          ${x.id === ME.id ? '' : `<button class="btn ghost small" data-block="${esc(x.id)}" data-name="${esc(x.username)}" data-blocked="${x.blocked}">${x.blocked ? 'Desbloqueja' : 'Bloqueja'}</button><button class="btn danger small" data-deluser="${esc(x.id)}" data-name="${esc(x.username)}" data-admin="${x.role === 'admin'}">Esborra</button>`}
        </div></li>`).join('') || '<li class="muted adm-empty">Cap persona coincideix amb la cerca o el filtre.</li>';
  };
  draw();
  let qt; $('#uq').addEventListener('input', (e) => { adminQuery = e.target.value; clearTimeout(qt); qt = setTimeout(draw, 150); });
  box.querySelector('.adm-chips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-uf]'); if (!c) return;
    usersFilter = c.dataset.uf; $$('[data-uf]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === c))); draw();
  });
  $('#uCsv').addEventListener('click', async () => {
    const list = shown(); if (!list.length) { toast('No hi ha cap persona a la llista.'); return; }
    if (!await confirmDlg(`Descarregaràs ${list.length} persones amb el nom i el correu. Són dades personals: guarda el fitxer en un lloc segur i esborra’l quan ja no el necessitis.`, 'Descarrega')) return;
    csvDownload(`usuaris-${new Date().toISOString().slice(0, 10)}.csv`, ['Nom d’usuari', 'Nom i cognoms', 'Correu', 'Rol', 'Estat', 'Dos passos', 'Alta', 'Última entrada', 'Inscripcions', 'Sortides organitzades'],
      list.map((x) => [x.username, x.name, x.email, x.role === 'admin' ? 'Administració' : 'Persona registrada', x.blocked ? 'Compte bloquejat' : 'Compte actiu', x.mfa ? 'Sí' : 'No', dateShort(x.since), x.lastSignIn ? dateShort(x.lastSignIn) : '', x.signups, x.rides]));
    store.noteExport('usuaris');
  });
  const list = $('#uList');
  list.addEventListener('change', async (e) => {
    const sel = e.target.closest('[data-role]'); if (!sel) return;
    try { await store.adminSetUser(sel.dataset.role, { role: sel.value }); const u = users.find((x) => x.id === sel.dataset.role); if (u) u.role = sel.value; toast('Rol actualitzat.'); } catch (err) { toast(errText(err)); route(true); }
  });
  list.addEventListener('click', async (e) => {
    const mo = e.target.closest('[data-mfaoff]');
    if (mo) {
      if (!await confirmDlg(`Es desactivarà la verificació en dos passos de ${mo.dataset.name}. Podrà entrar només amb la contrasenya i, si vol, tornar-la a activar a «El meu compte». Fes-ho només si t’ho ha demanat (per exemple, perquè ha perdut o canviat el mòbil).`, 'Desactiva-la')) return;
      try { await store.adminMfaReset(mo.dataset.mfaoff); toast('Verificació en dos passos desactivada.'); route(true); } catch (err) { toast(errText(err)); }
      return;
    }
    const b = e.target.closest('[data-block]');
    if (b) {
      const blocked = b.dataset.blocked === 'true';
      if (!blocked && !await confirmDlg(`Vols bloquejar ${b.dataset.name}? Podrà consultar sortides, però no apuntar-s’hi, comentar ni proposar-ne.`, 'Bloqueja')) return;
      try { await store.adminSetUser(b.dataset.block, { blocked: !blocked }); toast(blocked ? 'Compte desbloquejat.' : 'Compte bloquejat.'); route(true); } catch (err) { toast(errText(err)); }
      return;
    }
    const d = e.target.closest('[data-deluser]');
    if (d) {
      if (d.dataset.admin === 'true') { toast('Abans d’esborrar-la, treu-li el rol d’administració.'); return; }
      openDeleteUser(d.dataset.deluser, d.dataset.name);
    }
  });
  if (adminQuery && matchMedia('(pointer:fine)').matches) { const i = $('#uq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}

/* ---------- Sortides ---------- */
let ridesFilter = 'previstes', ridesQuery = '';
const RIDE_FILTERS = [
  ['previstes', 'Previstes', (r) => isUpcoming(r) && !r.cancelled],
  ['passades', 'Fetes', (r) => !isUpcoming(r) && !r.cancelled],
  ['anullades', 'Anul·lades', (r) => r.cancelled],
  ['collab', 'Avantatges', (r) => r.collab],
  ['totes', 'Totes', () => true],
];
async function admRides(my, box) {
  const [rides, views] = await Promise.all([store.adminRides(), store.allViews().catch(() => ({}))]);
  if (my !== seq) return;
  const interest = await (store.adminInterestCounts ? store.adminInterestCounts(rides.filter((r) => r.collab).map((r) => r.id)).catch(() => ({})) : {});
  if (my !== seq) return;
  const upcoming = rides.filter((r) => isUpcoming(r) && !r.cancelled);
  let limit = 40;
  box.onclick = async (e) => {
    const b = e.target.closest('[data-wxset]'); if (!b) return;
    const k = b.dataset.wxset, next = { ...wx, [k]: wx[k] === false };
    await busy(b, async () => {
      try { await store.setSetting('weather', next); toast(next[k] ? 'Previsió meteorològica activada.' : 'Previsió meteorològica desactivada.'); route(true); }
      catch (err) { toast(errText(err)); }
    });
  };
  let wx = { rides: true, events: true };
  try { wx = { ...wx, ...(await store.getSetting('weather') || {}) }; } catch (e) { /* per defecte, activada */ }
  if (my !== seq) return;
  const wxRow = (k, label) => `<div class="wx-set-row"><span>${wx[k] !== false ? EYE : EYE_OFF}<b>${label}</b> · ${wx[k] !== false ? 'es mostra' : 'desactivada'}</span>
    <button type="button" class="btn ${wx[k] !== false ? 'ghost ' : ''}small" data-wxset="${k}">${wx[k] !== false ? 'Desactiva-la' : 'Activa-la'}</button></div>`;
  box.innerHTML = `${admHead('Sortides', `${upcoming.length} previstes · ${fmtNum(upcoming.reduce((n, r) => n + r.count, 0))} inscripcions a sortides previstes · ${fmtNum(rides.length)} en total`)}
    <section class="wx-set" aria-labelledby="wxSetT"><h3 id="wxSetT" class="sr">Previsió meteorològica</h3>
      ${wxRow('rides', 'Previsió meteorològica a les sortides socials')}<p class="hint" style="margin:4px 0 0">La dels esdeveniments es canvia a l’apartat <a href="#avantatges">Avantatges</a>.</p></section>
    <div class="adm-tools"><input class="search" id="rq" type="search" placeholder="Cerca per títol, organització o província" value="${esc(ridesQuery)}" aria-label="Cerca sortides"></div>
    <div class="chips adm-chips" role="group" aria-label="Filtra les sortides">${RIDE_FILTERS.map(([k, l, f]) => `<button type="button" class="chip" data-rf="${k}" aria-pressed="${ridesFilter === k}">${l} <span>${rides.filter(f).length}</span></button>`).join('')}</div>
    <p class="adm-count" id="rCount" aria-live="polite"></p>
    <ul class="alist" id="rList" aria-label="Sortides"></ul>
    <p class="muted adm-foot">Les sortides pendents de revisió són a Moderació. Les amagades surten aquí amb l’etiqueta «Amagada».</p>`;
  const shown = () => {
    const q = normTxt(ridesQuery), f = (RIDE_FILTERS.find((x) => x[0] === ridesFilter) || RIDE_FILTERS[0])[2];
    const list = rides.filter((r) => f(r) && (!q || [r.title, orgName(r), r.province, r.start].some((v) => normTxt(v).includes(q))));
    // Les previstes, de la més propera a la més llunyana; la resta, de la més recent a la més antiga
    return ridesFilter === 'previstes' ? list.sort((a, b) => ts(a) - ts(b)) : list.sort((a, b) => ts(b) - ts(a));
  };
  const draw = () => {
    const list = shown();
    $('#rCount').textContent = `${list.length} sortid${list.length === 1 ? 'a' : 'es'}`;
    $('#rList').innerHTML = list.slice(0, limit).map((r) => `<li class="acard ride${isUpcoming(r) ? '' : ' is-past'}">
        <span class="dchip${r.endDate ? ' multi' : ''}">${chipHTML(r)}</span>
        <div class="ainfo"><a href="#${ridePre(r)}${esc(rideKey(r))}" class="aname">${esc(r.title)}</a>
          <span>${esc(cardWhen(r))}</span><span class="muted">Organitza ${esc(orgName(r))} · ${esc(r.province)}</span></div>
        <div class="ameta">${r.cancelled ? '<span class="st blocked">Anul·lada</span>' : ''}${r.hidden ? '<span class="st blocked">Amagada</span>' : ''}${r.collab ? '<span class="st">Avantatges</span>' : ''}
          ${r.collab ? `<span title="Persones interessades (només ho veu l’administració)">★ ${fmtNum(interest[r.id] || 0)} ${(interest[r.id] || 0) === 1 ? 'persona interessada' : 'persones interessades'}</span>` : `<span title="Inscripcions">👥 ${r.count}</span>`}<span title="Visites (${fmtNum(views[r.id]?.last7 || 0)} els últims 7 dies)">👁 ${fmtNum(views[r.id]?.total || 0)}</span></div>
        <div class="aacts"><a class="btn ghost small" href="#edita-${esc(rideKey(r))}">Edita</a>
          ${(r.collab ? interest[r.id] : r.count) ? `<button class="btn ghost small" data-msg="${esc(r.id)}">Missatge</button><button class="btn ghost small" data-csv="${esc(r.id)}">${r.collab ? 'Interessats/des CSV' : 'Inscrits CSV'}</button>` : ''}
          <button class="btn danger small" data-del="${esc(r.id)}">Esborra</button></div></li>`).join('') || '<li class="muted adm-empty">Cap sortida coincideix amb la cerca o el filtre.</li>';
    if (list.length > limit) $('#rList').insertAdjacentHTML('beforeend', `<li class="adm-more"><button type="button" class="btn ghost small" id="rMore">Mostra’n ${Math.min(40, list.length - limit)} més (de ${list.length - limit})</button></li>`);
  };
  draw();
  let qt; $('#rq').addEventListener('input', (e) => { ridesQuery = e.target.value; limit = 40; clearTimeout(qt); qt = setTimeout(draw, 150); });
  box.querySelector('.adm-chips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-rf]'); if (!c) return;
    ridesFilter = c.dataset.rf; limit = 40; $$('[data-rf]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === c))); draw();
  });
  $('#rList').addEventListener('click', async (e) => {
    if (e.target.closest('#rMore')) { limit += 40; draw(); return; }
    const find = (id) => rides.find((r) => r.id === id);
    const d = e.target.closest('[data-del]'); if (d) { deleteRide(find(d.dataset.del)); return; }
    const m = e.target.closest('[data-msg]'); if (m) { const rr = find(m.dataset.msg); openMessage(rr.collab ? { ...rr, count: interest[rr.id] || 0 } : rr); return; }
    const c = e.target.closest('[data-csv]');
    if (c) {
      const r = find(c.dataset.csv);
      await busy(c, async () => {
        try {
          const list = await store.adminRideSignups(r.id);
          csvDownload(`inscripcions-${rideKey(r)}.csv`, ['Nom d’usuari', 'Nom i cognoms', 'Correu', 'Data d’inscripció'], list.map((x) => [x.username, x.name, x.email, `${dateShort(x.at)} ${timeShort(x.at)}`]));
          toast('Llista descarregada. Conté dades personals: guarda-la en un lloc segur.');
        } catch (err) { toast(errText(err)); }
      });
    }
  });
}

/* ---------- Missatge a les persones apuntades ---------- */
function openMessage(r, alreadyIn = false) {
  const n = Math.max(0, (r.collab && r.participants ? r.participants.length : r.count) - (alreadyIn ? 1 : 0));
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg"><button type="button" class="dlg-x" id="dlgX" aria-label="Tanca">×</button><h2>Envia un missatge</h2>
    <p><b>${esc(r.title)}</b> · ${esc(cardWhen(r))}<br>Ho rebran per correu ${alreadyIn ? `les ${n} persones ${r.collab ? 'interessades' : 'apuntades'} (tu no)` : `fins a ${n} persones ${r.collab ? 'interessades' : 'apuntades'}`}.</p>
    <form id="msgF" novalidate>
      <div class="field"><label for="msgS">Assumpte</label><input type="text" id="msgS" maxlength="100" required placeholder="Canvi del punt de trobada"></div>
      <div class="field"><label for="msgB">Missatge</label><textarea id="msgB" maxlength="2000" required style="min-height:140px" placeholder="Hola! Quedem a les 8:30 a l’aparcament de l’estació en lloc de la plaça…"></textarea>
        <span class="hint" id="msgN">0 / 2.000</span></div>
      <p class="hint">S’envia en els propers minuts. Per respondre, la gent pot escriure un comentari a la fitxa. Màxim 3 missatges per sortida cada 24 hores.</p>
      <p class="err" id="lErr" hidden></p><div class="row" style="justify-content:flex-end"><button class="btn" type="submit">Envia el missatge</button></div></form></div>`;
  if (!dlg.open) dlg.showModal();
  $('#dlgX').addEventListener('click', () => dlg.close());
  $('#msgB').addEventListener('input', (e) => { $('#msgN').textContent = `${fmtNum(e.target.value.length)} / 2.000`; });
  $('#msgF').addEventListener('submit', (e) => {
    e.preventDefault();
    const subj = $('#msgS').value.trim(), body = $('#msgB').value.trim();
    if (subj.length < 3) { showLErr('Escriu un assumpte (mínim 3 caràcters).'); $('#msgS').focus(); return; }
    if (body.length < 5) { showLErr('Escriu el missatge.'); $('#msgB').focus(); return; }
    busy(e.submitter, async () => {
      try {
        const sent = await store.messageRide(r.id, subj, body); dlg.close();
        toast(sent ? `Missatge enviat a la cua: el rebran ${sent} persones en els propers minuts.` : 'No hi ha cap altra persona inscrita: no s’ha enviat cap correu.');
      } catch (err) {
        const m = String(err?.message || '');
        showLErr(/comment_blocked/.test(m) ? 'El missatge conté paraules que no estan permeses. Revisa’l, si us plau.'
          : /comment_spam/.test(m) ? 'El missatge té massa enllaços (com a màxim 2).' : errText(err));
      }
    });
  });
  $('#msgS').focus();
}

/* ---------- Historial ---------- */
const LOG_FIELDS = { title: 'títol', description: 'descripció', date: 'data', end_day: 'data final', start_place: 'punt de sortida', province: 'província', difficulty: 'dificultat',
  track_url: 'enllaç del track', track_soon: 'track', image_path: 'imatge', track_points: 'track', extra_tracks: 'tracks addicionals', organizer_id: 'organització' };
const LOG_GROUPS = [['tot', 'Tot'], ['ride', 'Sortides'], ['user', 'Persones'], ['comment', 'Comentaris i filtre'], ['message', 'Missatges i descàrregues']];
const logGroup = (e) => (e.action === 'message' || e.action === 'export' ? 'message' : e.kind === 'perks' || e.kind === 'shop' ? 'ride' : e.kind === 'word' ? 'comment' : e.kind);
function logText(e) {
  const d = e.detail || {};
  const ride = () => (e.targetId && e.action !== 'delete' ? `<a href="#sortida-${esc(e.targetId)}">«${esc(e.label)}»</a>` : `«${esc(e.label)}»`);
  const user = () => (e.action !== 'user_delete' ? `<a href="#perfil-${esc(e.label)}">${esc(e.label)}</a>` : `<b>${esc(e.label)}</b>`);
  const extra = (t) => (t ? `<q>${esc(t)}</q>` : '');
  switch (e.action) {
    case 'approve': return `ha aprovat ${ride()}`;
    case 'reject': return `ha rebutjat ${ride()}${d.note ? ` ${extra('Motiu: ' + d.note)}` : ''}`;
    case 'hide': return `ha amagat ${ride()}`;
    case 'show': return `ha tornat a mostrar ${ride()}`;
    case 'collab_on': return `ha passat ${ride()} a Avantatges`;
    case 'collab_off': return `ha tornat ${ride()} a Sortides socials`;
    case 'comments_on': return `ha activat els comentaris de ${ride()}`;
    case 'comments_off': return `ha desactivat els comentaris de ${ride()}`;
    case 'cancel': return `ha anul·lat ${ride()}${d.reason ? ` ${extra('Motiu: ' + d.reason)}` : ''}`;
    case 'uncancel': return `ha reactivat ${ride()}`;
    case 'edit': return `ha editat ${ride()}${Array.isArray(d.fields) && d.fields.length ? ` <span class="lg-f">(${esc([...new Set(d.fields.map((f) => LOG_FIELDS[f] || f))].join(', '))})</span>` : ''}`;
    case 'delete': return `ha esborrat la sortida ${ride()}${d.organizer ? ` de ${esc(d.organizer)}` : ''}`;
    case 'perks': return `ha ${d.op === 'off' ? 'desactivat' : d.op === 'on' ? 'activat' : 'editat'} els avantatges de ${ride()}`;
    case 'role': return `ha canviat el rol de ${user()} a <b>${d.to === 'admin' ? 'Administració' : 'Persona registrada'}</b>`;
    case 'block': return `ha bloquejat ${user()}`;
    case 'unblock': return `ha desbloquejat ${user()}`;
    case 'user_delete': return `ha esborrat el compte de ${user()}`;
    case 'comment_delete': return `ha esborrat un comentari de <b>${esc(d.author || '?')}</b> a ${ride()}${d.text ? ` ${extra(d.text)}` : ''}`;
    case 'word_add': return `ha afegit <b>${esc(e.label)}</b> al filtre de comentaris`;
    case 'word_remove': return `ha tret <b>${esc(e.label)}</b> del filtre de comentaris`;
    case 'message': return `ha enviat un missatge a ${fmtNum(d.recipients || 0)} persones de ${ride()}${d.subject ? ` ${extra(d.subject)}` : ''}`;
    case 'shop_add': return `ha afegit l’establiment <b>${esc(e.label)}</b> a Avantatges`;
    case 'shop_edit': return `ha editat l’establiment <b>${esc(e.label)}</b>`;
    case 'shop_delete': return `ha esborrat l’establiment <b>${esc(e.label)}</b>`;
    case 'mfa_reset': return `ha desactivat la verificació en dos passos de ${user()}`;
    case 'medal_set': { const md = MEDALS.find((x) => x.code === d.code); if (d.state === 'adjust') return `ha canviat el comptador de la medalla <b>${esc(md ? md.name : d.code)}</b> ${d.year ? `(${esc(String(d.year))}) ` : ''}de ${fmtNum(d.from)} a ${fmtNum(d.to)} a ${user()}`; return `${d.state === 'grant' ? 'ha concedit' : d.state === 'revoke' ? 'ha retirat' : 'ha tornat al càlcul automàtic'} la medalla <b>${esc(md ? md.name : d.code)}</b> ${d.year ? `(${esc(String(d.year))}) ` : ''}a ${user()}`; }
    case 'export': return e.kind === 'ride' ? `ha descarregat la llista de persones inscrites de ${ride()}` : (e.label === 'usuaris' ? 'ha descarregat la llista de persones registrades' : 'ha descarregat les estadístiques');
    default: return esc(e.action);
  }
}
let logFilter = 'tot';
async function admHistory(my, box) {
  let items = await store.adminLog(null, 80).catch(() => null);
  if (my !== seq) return;
  if (!items) { box.innerHTML = `${admHead('Historial', '')}<div class="empty">No s’ha pogut carregar l’historial. Comprova que s’ha executat la migració del panell (migracio-panell.sql).</div>`; return; }
  let more = items.length === 80;
  box.innerHTML = `${admHead('Historial', 'Qui ha fet cada canvi d’administració, i quan. Es guarda dos anys i no es pot modificar.')}
    <div class="chips adm-chips" role="group" aria-label="Filtra l’historial">${LOG_GROUPS.map(([k, l]) => `<button type="button" class="chip" data-lf="${k}" aria-pressed="${logFilter === k}">${l}</button>`).join('')}</div>
    <div id="logList"></div>`;
  const dayName = (iso) => { const d = new Date(iso), t = new Date(); t.setHours(0, 0, 0, 0); const diff = Math.round((t - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
    return diff === 0 ? 'Avui' : diff === 1 ? 'Ahir' : `${WDL[d.getDay()]} ${d.getDate()} ${/^[aeiou]/.test(MONTHS[d.getMonth()]) ? 'd’' : 'de '}${MONTHS[d.getMonth()]}${d.getFullYear() !== t.getFullYear() ? ' de ' + d.getFullYear() : ''}`; };
  const draw = () => {
    const list = items.filter((e) => logFilter === 'tot' || logGroup(e) === logFilter);
    let last = '', html = '';
    list.forEach((e) => {
      const day = dayName(e.at);
      if (day !== last) { html += `${last ? '</ol>' : ''}<h3 class="lg-day">${esc(day)}</h3><ol class="loglist">`; last = day; }
      html += `<li class="lg lg-${logGroup(e)}"><span class="lg-dot" aria-hidden="true"></span><time datetime="${esc(e.at)}">${timeShort(e.at)}</time>
        <p><b>${esc(e.actor || 'Administració')}</b> ${logText(e)}</p></li>`;
    });
    html += last ? '</ol>' : `<p class="muted adm-empty">${items.length ? 'No hi ha cap acció d’aquest tipus a les últimes carregades.' : 'Encara no hi ha cap acció registrada. A partir d’ara, cada canvi de l’administració quedarà anotat aquí.'}</p>`;
    if (more) html += '<p class="adm-more"><button type="button" class="btn ghost small" id="logMore">Carrega’n més</button></p>';
    $('#logList').innerHTML = html;
  };
  draw();
  box.querySelector('.adm-chips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-lf]'); if (!c) return;
    logFilter = c.dataset.lf; $$('[data-lf]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === c))); draw();
  });
  $('#logList').addEventListener('click', async (e) => {
    const b = e.target.closest('#logMore'); if (!b) return;
    await busy(b, async () => {
      try { const next = await store.adminLog(items[items.length - 1].id, 80); items = items.concat(next); more = next.length === 80; draw(); } catch (err) { toast(errText(err)); }
    });
  });
}

/* ---------- Medalles: activar o desactivar-les per a tothom ---------- */
let mgYear = new Date().getFullYear(), mgQuery = '', mgFilter = 'tots';
async function admMedals(my, box) {
  const on = await medalsEnabled();
  if (my !== seq) return;
  box.innerHTML = `${admHead('Medalles', 'Les medalles anuals que surten al perfil de cada persona. Es calculen soles i es reinicien cada 1 de gener.')}
    <div class="mdl-admin">
      <div class="mdl-state ${on ? 'on' : 'off'}"><span class="mdl-dot" aria-hidden="true"></span><div><b>${on ? 'Visibles per a tothom' : 'Ocultes per a tothom'}</b>
        <p>${on ? 'Cada persona veu les seves medalles i les de la resta als perfils.' : 'Ningú no les veu. Només l’administració les continua veient als perfils, marcades com a ocultes. No es perd cap dada: en tornar-les a activar, tot torna a sortir tal com estava.'}</p></div></div>
      <button type="button" class="btn ${on ? 'ghost danger' : ''}" id="mdlToggle">${on ? `${EYE_OFF} Oculta les medalles` : `${EYE} Mostra les medalles`}</button>
      <ul class="mdl-list">${MEDALS.map((d) => `<li><span aria-hidden="true">${d.icon}</span><div><b>${esc(d.name)}</b><span>${esc(d.how)}</span></div></li>`).join('')}</ul>
      <p class="hint">Per concedir o retirar una medalla a una persona concreta, o corregir-ne el comptador (per exemple, de 3 a 4 sortides), obre el seu perfil: sota cada medalla hi ha les opcions només per a l’administració.</p>
    </div>
    <section class="mdl-grid-sec" aria-labelledby="mgT">
      <div class="mdl-grid-head"><h3 id="mgT">Estat de les medalles</h3>
        <label class="mg-year"><span class="sr">Any</span><select id="mgYear">${Array.from({ length: new Date().getFullYear() - 2025 + 1 }, (_, i) => new Date().getFullYear() - i).map((y) => `<option value="${y}" ${y === mgYear ? 'selected' : ''}>${y}</option>`).join('')}</select></label></div>
      <div class="adm-tools"><input class="search" id="mgQ" type="search" placeholder="Cerca per nom d’usuari o nom" value="${esc(mgQuery)}" aria-label="Cerca persones a la graella">
        <div class="chips" role="group" aria-label="Filtra la graella">${[['tots', 'Totes'], ['amb', 'Amb alguna medalla'], ['progres', 'Amb progrés']].map(([k, l]) => `<button type="button" class="chip" data-mgf="${k}" aria-pressed="${mgFilter === k}">${l}</button>`).join('')}</div></div>
      <p class="adm-count" id="mgCount" aria-live="polite">Carregant…</p>
      <div class="mdl-grid-wrap" tabindex="0" aria-label="Graella de medalles, es pot desplaçar horitzontalment"><table class="mg-table" id="mgTable"></table></div>
      <p class="hint">🏅 medalla aconseguida · el número és el progrés cap a l’objectiu · * corregida per l’administració. Només hi surten els comptes actius.</p>
    </section>`;
  const loadGrid = async () => {
    let rows;
    try { rows = await store.adminMedalsOverview(mgYear); } catch (err) { $('#mgCount').textContent = errText(err); $('#mgTable').innerHTML = ''; return; }
    if (my !== seq || !$('#mgTable')) return;
    const cell = (m, d) => {
      if (!m) return '<td class="mg-c">–</td>';
      const t = `${d.name}: ${m.earned ? 'aconseguida' : `${fmtNum(m.progress)} de ${fmtNum(m.goal)}`}${m.override ? ' (corregida per l’administració)' : ''}`;
      const star = m.override && m.override !== 'auto' ? '<sup>*</sup>' : '';
      if (m.earned) return `<td class="mg-c won" title="${esc(t)}"><span aria-hidden="true">🏅</span><span class="sr">${esc(t)}</span>${star}</td>`;
      return `<td class="mg-c${m.progress > 0 ? ' prog' : ''}" title="${esc(t)}">${m.progress > 0 ? `${fmtNum(Math.min(m.progress, m.goal))}<small>/${fmtNum(m.goal)}</small>` : '<span aria-hidden="true">·</span><span class="sr">sense progrés</span>'}${star}</td>`;
    };
    const draw = () => {
      const q = normTxt(mgQuery);
      const list = rows.filter((r) => (!q || normTxt(r.username).includes(q) || normTxt(r.name).includes(q))
        && (mgFilter !== 'amb' || r.earned > 0) && (mgFilter !== 'progres' || Object.values(r.medals).some((m) => m.progress > 0 || m.earned)));
      const tot = rows.filter((r) => r.earned > 0).length;
      $('#mgCount').textContent = `${fmtNum(list.length)} de ${fmtNum(rows.length)} persones actives · ${fmtNum(tot)} amb alguna medalla el ${mgYear}`;
      $('#mgTable').innerHTML = `<thead><tr><th scope="col" class="mg-u">Persona</th>${MEDALS.map((d) => `<th scope="col" title="${esc(d.name)}: ${esc(d.how)}"><span aria-hidden="true">${d.icon}</span><span class="mg-n">${esc(d.name)}</span></th>`).join('')}<th scope="col" class="mg-t">Total</th></tr></thead>
        <tbody>${list.map((r) => `<tr><th scope="row" class="mg-u"><a href="#perfil-${esc(r.username)}">${esc(r.username)}</a><span>${esc(r.name || '')}</span></th>${MEDALS.map((d) => cell(r.medals[d.code], d)).join('')}<td class="mg-t">${r.earned}</td></tr>`).join('')
          || `<tr><td colspan="${MEDALS.length + 2}" class="muted adm-empty">Cap persona coincideix amb la cerca o el filtre.</td></tr>`}</tbody>`;
    };
    draw();
    let qt; $('#mgQ').oninput = (e) => { mgQuery = e.target.value; clearTimeout(qt); qt = setTimeout(draw, 150); };
    box.querySelector('.mdl-grid-sec .chips').onclick = (e) => { const c = e.target.closest('[data-mgf]'); if (!c) return; mgFilter = c.dataset.mgf; $$('[data-mgf]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === c))); draw(); };
  };
  $('#mgYear').addEventListener('change', (e) => { mgYear = Number(e.target.value); $('#mgCount').textContent = 'Carregant…'; loadGrid(); });
  loadGrid();
  $('#mdlToggle').addEventListener('click', async (e) => {
    await busy(e.currentTarget, async () => {
      try { await store.setSetting('medals', { enabled: !on }); toast(on ? 'Medalles ocultes per a tothom.' : 'Medalles visibles per a tothom.'); route(true); }
      catch (err) { toast(errText(err)); }
    });
  });
}

/* ---------- Missatges a les persones inscrites (còpia per a l'administració) ---------- */
let msgFilter = 'tot';
async function admMessages(my, box) {
  let items = store.adminMessages ? await store.adminMessages(null, 40).catch(() => null) : null;
  if (my !== seq) return;
  if (!items) { box.innerHTML = `${admHead('Missatges', '')}<div class="empty">No s’han pogut carregar els missatges. Comprova que s’ha executat la migració dels missatges (migracio-missatges.sql).</div>`; return; }
  let more = items.length === 40;
  box.innerHTML = `${admHead('Missatges', 'Còpia dels correus que qui organitza (o l’administració) envia a les persones inscrites amb «Avisa les persones inscrites». Es guarden un any i no es poden modificar.')}
    <div class="adm-tools"><input class="search" type="search" id="msgQ" placeholder="Cerca per persona, sortida o text…" maxlength="60" aria-label="Cerca als missatges" autocomplete="off"></div>
    <div class="chips adm-chips" role="group" aria-label="Filtra els missatges">${[['tot', 'Tots'], ['organizer', 'De qui organitza'], ['admin', 'De l’administració']].map(([k, l]) => `<button type="button" class="chip" data-mf="${k}" aria-pressed="${msgFilter === k}">${l}</button>`).join('')}</div>
    <div id="msgList"></div>`;
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const draw = () => {
    const q = norm($('#msgQ').value.trim());
    const list = items.filter((m) => (msgFilter === 'tot' || m.role === msgFilter) && (!q || norm(`${m.sender} ${m.rideTitle} ${m.subject} ${m.body}`).includes(q)));
    let html = list.map((m) => `<details class="amsg">
        <summary><span class="amsg-top"><b>${m.sender ? `<a href="#perfil-${esc(m.sender)}">${esc(m.sender)}</a>` : 'Compte esborrat'}</b>${m.role === 'admin' ? '<span class="amsg-tag">Administració</span>' : ''}
          <time datetime="${esc(m.at)}">${dateShort(m.at)} · ${timeShort(m.at)}</time></span>
          <span class="amsg-subj">${esc(m.subject)}</span>
          <span class="amsg-meta">${m.slug ? `<a href="#sortida-${esc(m.slug)}">${esc(m.rideTitle)}</a>` : esc(m.rideTitle || 'Sortida esborrada')} · enviat a ${m.recipients} ${m.recipients === 1 ? 'persona' : 'persones'}</span></summary>
        <div class="amsg-body">${esc(m.body).replace(/\n/g, '<br>')}</div></details>`).join('');
    if (!list.length) html = `<p class="muted adm-empty">${items.length ? 'Cap missatge coincideix amb la cerca.' : 'Encara no s’ha enviat cap missatge a les persones inscrites.'}</p>`;
    if (more) html += '<p class="adm-more"><button type="button" class="btn ghost small" id="msgMore">Carrega’n més</button></p>';
    $('#msgList').innerHTML = html;
  };
  draw();
  box.querySelector('.adm-chips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-mf]'); if (!c) return;
    msgFilter = c.dataset.mf; $$('[data-mf]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === c))); draw();
  });
  $('#msgQ').addEventListener('input', draw);
  $('#msgList').addEventListener('click', async (e) => {
    const b = e.target.closest('#msgMore'); if (!b) return;
    await busy(b, async () => {
      try { const next = await store.adminMessages(items[items.length - 1].id, 40); items = items.concat(next); more = next.length === 40; draw(); } catch (err) { toast(errText(err)); }
    });
  });
}

/* ---------- Estat del sistema ---------- */
const HOUR = 36e5;
function statusChecks(s) {
  const age = (iso) => (iso ? Date.now() - new Date(iso) : Infinity);
  const cap = s.cap || 280, sent = Number(s.sent_today) || 0, pct = Math.min(100, Math.round((sent / cap) * 100));
  const out = [];
  out.push({ k: 'mail', t: 'Correus enviats avui', st: sent >= cap ? 'bad' : pct >= 80 ? 'warn' : 'ok', big: `${fmtNum(sent)} <small>de ${fmtNum(cap)}</small>`, bar: pct,
    sub: `${fmtNum(s.sent_7d || 0)} els últims 7 dies${s.last_sent ? ` · últim ${relTime(s.last_sent)}` : ''}${sent >= cap ? '. S’ha arribat al límit diari: la resta s’enviaran demà.' : ''}` });
  const waiting = age(s.oldest_pending);
  out.push({ k: 'queue', t: 'Correus a la cua', st: s.pending && waiting > 2 * HOUR ? 'warn' : 'ok', big: fmtNum(s.pending || 0),
    sub: s.pending ? `El més antic és del ${dateShort(s.oldest_pending)} a les ${timeShort(s.oldest_pending)}` : 'No n’hi ha cap pendent' });
  out.push({ k: 'fail', t: 'Correus que han fallat', st: s.failed ? 'bad' : (s.errors || []).length ? 'warn' : 'ok', big: fmtNum(s.failed || 0),
    sub: s.failed ? 'Últims 7 dies, després de 3 intents. Mira’n el motiu a sota.' : (s.errors || []).length ? 'Hi ha hagut errors puntuals que s’han tornat a provar.' : 'Cap error els últims 7 dies' });
  const c = s.cron;
  out.push({ k: 'cron', t: 'Avisos automàtics', st: !c ? 'warn' : c.status === 'failed' || age(c.at) > HOUR ? 'bad' : 'ok', big: !c ? '—' : c.status === 'failed' ? 'Error' : 'En marxa',
    sub: !c ? 'No s’ha pogut consultar la tasca programada (gravel-avisos).' : `Última execució ${relTime(c.at)}${c.status === 'failed' && c.message ? ` · ${c.message}` : ''}` });
  const partial = s.backup_partial && s.last_backup && new Date(s.backup_partial) >= new Date(s.last_backup);
  out.push({ k: 'backup', t: 'Còpia de seguretat', st: !s.last_backup ? 'warn' : age(s.last_backup) > 8 * 24 * HOUR ? 'bad' : partial ? 'warn' : 'ok',
    big: s.last_backup ? (relTime(s.last_backup).charAt(0).toUpperCase() + relTime(s.last_backup).slice(1)) : '—',
    sub: !s.last_backup ? 'Encara no hi ha dades. Puja el copia.sh nou al repositori de còpies.' : `${dateShort(s.last_backup)} a les ${timeShort(s.last_backup)}${partial ? ' · alguns fitxers no s’han pogut copiar' : age(s.last_backup) > 8 * 24 * HOUR ? ' · fa més d’una setmana: revisa l’acció de GitHub' : ''}` });
  const pagesOk = !s.pages_changed || (s.pages_done && new Date(s.pages_done) >= new Date(s.pages_changed));
  out.push({ k: 'pages', t: 'Pàgines per compartir', st: pagesOk || age(s.pages_changed) < HOUR ? 'ok' : 'warn', big: pagesOk ? 'Al dia' : 'Pendents',
    sub: pagesOk ? (s.pages_done ? `Última actualització ${relTime(s.pages_done)}` : '') : `Hi ha canvis de ${relTime(s.pages_changed)} que encara no s’han publicat` });
  if (s.surface) {
    const f = s.surface;
    out.push({ k: 'surf', t: 'Ferm dels recorreguts', st: f.error ? 'warn' : f.pending > 12 ? 'warn' : 'ok', big: f.pending ? `${fmtNum(f.pending)} <small>per calcular</small>` : 'Al dia',
      sub: `${fmtNum(f.done)} sortides calculades amb OpenStreetMap${f.error ? ` · ${f.error} no s’han pogut calcular` : ''}` });
  }
  const dbPct = Math.round(((s.db_bytes || 0) / 500e6) * 100);
  out.push({ k: 'db', t: 'Base de dades', st: dbPct >= 90 ? 'bad' : dbPct >= 75 ? 'warn' : 'ok', big: `${fmtBytes(s.db_bytes || 0)} <small>de 500 MB</small>`, bar: Math.min(100, dbPct), sub: 'Límit del pla gratuït de Supabase' });
  if (s.storage_bytes != null) {
    const stPct = Math.round((s.storage_bytes / 1e9) * 100);
    out.push({ k: 'files', t: 'Imatges i GPX', st: stPct >= 90 ? 'bad' : stPct >= 75 ? 'warn' : 'ok', big: `${fmtBytes(s.storage_bytes)} <small>d’1 GB</small>`, bar: Math.min(100, stPct), sub: 'Límit del pla gratuït de Supabase' });
  }
  return out;
}
const ST_LABEL = { ok: 'Correcte', warn: 'Cal revisar-ho', bad: 'Problema' };
async function admStatus(my, box) {
  const s = await store.systemStatus().catch(() => null);
  if (my !== seq) return;
  if (!s) { box.innerHTML = `${admHead('Estat', '')}<div class="empty">No s’ha pogut carregar l’estat. Comprova que s’ha executat la migració del panell (migracio-panell.sql).</div>`; return; }
  const checks = statusChecks(s), bad = checks.filter((c) => c.st !== 'ok').length;
  box.innerHTML = `${admHead('Estat', bad ? `${bad} aspecte${bad > 1 ? 's' : ''} a revisar` : 'Tot funciona correctament')}
    <div class="adm-tools end"><span class="muted">Consultat ${timeShort(new Date().toISOString())}</span><button type="button" class="btn ghost small" id="osmTest">Prova la connexió amb OpenStreetMap</button><button type="button" class="btn ghost small" id="stRefresh">Actualitza</button></div>
    <div id="osmRes" aria-live="polite"></div>
    <div class="sys-grid">${checks.map((c) => `<div class="sys sys-${c.st}">
      <p class="sys-t">${esc(c.t)}<span class="sys-st"><span aria-hidden="true">${c.st === 'ok' ? '✓' : c.st === 'warn' ? '!' : '✕'}</span>${ST_LABEL[c.st]}</span></p>
      <p class="sys-big">${c.big}</p>${c.bar != null ? `<span class="sys-bar" role="img" aria-label="${c.bar}% utilitzat"><span style="width:${c.bar}%"></span></span>` : ''}
      <p class="sys-sub">${esc(c.sub)}</p>${c.k === 'surf' && s.surface?.pending ? '<button type="button" class="btn ghost small" id="surfNow">Calcula-les ara</button>' : ''}</div>`).join('')}</div>
    ${(s.errors || []).length ? `<h3 class="lg-day">Últims errors d’enviament</h3><ul class="sys-errs">${s.errors.map((x) => `<li><time>${esc(dateShort(x.at))} ${esc(timeShort(x.at))}</time><span>${esc(x.kind)} · intent ${x.attempts}</span><code>${esc(x.error)}</code></li>`).join('')}</ul>
      <p class="muted adm-foot">Si l’error parla d’autenticació o d’IP, revisa la clau de l’API de Brevo als secrets de la funció «avisos» i que el bloqueig per IP estigui desactivat.</p>` : ''}`;
  $('#stRefresh').addEventListener('click', () => openAdmSection('estat', seq, false));
  // Comprova des d'aquest navegador si es pot arribar als servidors d'OpenStreetMap que calculen el ferm
  $('#osmTest').addEventListener('click', (e) => busy(e.currentTarget, async () => {
    $('#osmRes').innerHTML = '<p class="hint">Provant els servidors (pot trigar fins a 25 s)…</p>';
    const res = await GCTrack.testOverpass();
    const okN = res.filter((x) => x.ok).length;
    $('#osmRes').innerHTML = `<div class="sys ${okN ? 'sys-ok' : 'sys-bad'}" style="margin-bottom:12px"><p class="sys-t">Connexió amb OpenStreetMap<span class="sys-st"><span aria-hidden="true">${okN ? '✓' : '✕'}</span>${okN ? (res[0].ok ? 'El servei principal funciona' : `${okN} de ${res.length} responen`) : 'Cap respon'}</span></p>
      <ul class="sys-errs">${res.map((x) => `<li><span><b>${esc(x.host)}</b></span><span>${x.ok ? `✓ ${fmtNum(x.ms)} ms · ${x.n} camins` : '✕'}</span>${x.ok ? '' : `<code>${esc(x.error)}</code>`}</li>`).join('')}</ul>
      ${okN ? '' : '<p class="sys-sub">Si diu «no s’hi ha pogut connectar», el navegador o la pàgina ho estan bloquejant (comprova que has penjat l’index.html nou). Si diu «ha respost 429/504», els servidors van saturats.</p>'}</div>`;
  }));
  // Ferm de les sortides que encara no el tenen (les d'abans d'aquesta funció): es calcula aquí mateix, una rere l'altra
  $('#surfNow')?.addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true;
    let ids = [];
    try { ids = await store.surfacePending(); } catch (err) { toast(errText(err)); b.disabled = false; return; }
    let ok = 0, fail = 0;
    for (let i = 0; i < ids.length; i++) {
      if (!b.isConnected) return;
      b.textContent = `Calculant ${i + 1} de ${ids.length}…`;
      try {
        const r = await store.getRide(ids[i], true);
        if (r?.trackData) { await store.saveSurface(r.id, await GCTrack.surfaceAll(allTracks(r).map((t) => t.pts))); ok++; }
      } catch (err) { fail++; }
      await new Promise((res) => setTimeout(res, 1200)); // per no saturar el servei d'OpenStreetMap
    }
    toast(`Ferm calculat de ${ok} sortid${ok === 1 ? 'a' : 'es'}${fail ? ` (${fail} no s’han pogut calcular ara)` : ''}.`);
    if (b.isConnected) openAdmSection('estat', seq, false);
  });
}

/* ---------------- Difusió: imatges per a Instagram ----------------
   Publicació 3:4 (1080 × 1440) o història 9:16 (1080 × 1920), amb l'estil de l'app.
   Tot es dibuixa al navegador: no es puja res enlloc fins que la persona la publica. */
const PROMO_FMT = { post: { w: 1080, h: 1440, label: 'Publicació', sub: '3:4 · 1080 × 1440' }, story: { w: 1080, h: 1920, label: 'Història', sub: '9:16 · 1080 × 1920' } };
const PROMO_THEMES = {
  fosc: { name: 'Fosc', bg: '#14161D', bg2: '#232736', ink: '#FFFFFF', muted: '#A6ADBC', hi: '#2EE6D6', card: 'rgba(255,255,255,.07)', cardLine: 'rgba(255,255,255,.12)', pill: '#00BAAD', pillInk: '#0F1B1B', cta: '#00BAAD', ctaInk: '#0F1B1B', topo: '--svg-white', off: 'rgba(255,255,255,.18)', base: '#0A0E17', wash: 'rgba(10,14,23,.93)', fade: 'rgba(10,14,23,' },
  turquesa: { name: 'Turquesa', bg: '#00BAAD', bg2: '#00968B', ink: '#0F1B1B', muted: 'rgba(15,27,27,.72)', hi: '#0F1B1B', card: 'rgba(255,255,255,.24)', cardLine: 'rgba(15,27,27,.12)', pill: '#14161D', pillInk: '#FFFFFF', cta: '#14161D', ctaInk: '#FFFFFF', topo: '--svg-ink', off: 'rgba(15,27,27,.2)', base: '#00968B', wash: 'rgba(0,186,173,.92)', fade: 'rgba(0,186,173,' },
  clar: { name: 'Clar', bg: '#F4F6F7', bg2: '#FFFFFF', ink: '#14161D', muted: '#596170', hi: '#00857B', card: '#FFFFFF', cardLine: '#DDE3E7', pill: '#14161D', pillInk: '#FFFFFF', cta: '#00BAAD', ctaInk: '#0F1B1B', topo: '--svg-ink', off: '#DDE3E7', base: '#F4F6F7', wash: 'rgba(248,250,252,.95)', fade: 'rgba(248,250,252,' },
};
const PROMO_LEVC = ['#2E9E5B', '#2B76C0', '#D9970F', '#CF4A22', '#14161D'];
let promo = { kind: 'sortida', id: '', fmt: 'post', theme: 'fosc', align: 'left', zoom: 100, px: 50, py: 50, noPhoto: false, upload: null, showStats: true, showLevel: true, f: {} };
const promoImgCache = new Map();
function promoLoadImg(src, cors = true) {
  if (!src) return Promise.resolve(null);
  if (promoImgCache.has(src)) return promoImgCache.get(src);
  const p = new Promise((res) => {
    const im = new Image();
    if (cors && /^https?:/.test(src)) im.crossOrigin = 'anonymous';
    im.onload = () => res(im); im.onerror = () => res(null);
    im.src = src;
  });
  promoImgCache.set(src, p);
  return p;
}
const promoCssImg = (v) => { const m = /url\("?(data:image\/svg\+xml[^")]+)"?\)/.exec(getComputedStyle(document.documentElement).getPropertyValue(v)); return m ? m[1] : ''; };
async function promoLogo() {
  const im = await promoLoadImg($('#logo')?.src || 'https://www.gravelcatalunya.com/img/logo.png');
  if (im) return im;
  const svg = $('#brand svg.badge');   // insígnia de reserva (la mateixa de la capçalera)
  if (!svg) return null;
  const s = new XMLSerializer().serializeToString(svg).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" ');
  return promoLoadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s), false);
}
function promoDefaults(kind, x) {
  if (!x) return { pill: '', title: '', when: '', place: '', hi: '', cta: '', url: 'gravelcatalunya.com/sortides' };
  if (kind === 'establiment') {
    return { pill: 'Nou establiment', title: x.name || '', when: '', place: [x.town, x.province].filter(Boolean).filter((t, i, l) => l.indexOf(t) === i).join(' · '),
      hi: x.benefit || '', cta: 'Codi de descompte a l’app', url: 'gravelcatalunya.com/sortides' };
  }
  const d = new Date(x.date);
  const when = x.endDate ? rangeLong(x) : `${WDL[d.getDay()]} ${d.getDate()} ${deMonth(d.getMonth())} · ${hour(d)} h`;
  return { pill: kind === 'esdeveniment' ? 'Nou esdeveniment' : 'Nova sortida', title: x.title || '', when: when.charAt(0).toUpperCase() + when.slice(1),
    place: [x.start, x.province].filter(Boolean).filter((t, i, l) => l.indexOf(t) === i).join(' · '), hi: '',
    cta: kind === 'esdeveniment' ? 'Tota la informació a l’app' : 'Inscriu-t’hi a l’app', url: 'gravelcatalunya.com/sortides' };
}
// Parteix el text en línies que caben a l'amplada; redueix la mida fins que hi cap en «max» línies
function promoFit(x, text, font, w, size, min, max) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  for (let s = size; s >= min; s -= 2) {
    x.font = font(s);
    const lines = []; let cur = '';
    for (const wd of words) {
      const t = cur ? `${cur} ${wd}` : wd;
      if (x.measureText(t).width <= w || !cur) cur = t; else { lines.push(cur); cur = wd; }
    }
    if (cur) lines.push(cur);
    if (lines.length <= max && lines.every((l) => x.measureText(l).width <= w)) return { lines, size: s };
    if (s - 2 < min) {   // no hi cap: es talla amb punts suspensius
      const keep = lines.slice(0, max);
      while (keep.length && x.measureText(keep[keep.length - 1] + '…').width > w) keep[keep.length - 1] = keep[keep.length - 1].slice(0, -1);
      if (lines.length > max && keep.length) keep[keep.length - 1] += '…';
      return { lines: keep, size: s };
    }
  }
  return { lines: [], size: min };
}
function promoCover(x, im, X, Y, W, H, zoom, px, py) {
  const k = Math.max(W / im.width, H / im.height) * zoom, w = im.width * k, h = im.height * k;
  x.drawImage(im, X + (W - w) * px, Y + (H - h) * py, w, h);
}
async function drawPromo(cv, item) {
  const F = PROMO_FMT[promo.fmt], T = PROMO_THEMES[promo.theme], W = F.w, H = F.h, f = promo.f;
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const story = promo.fmt === 'story', P = 64, CW = W - 2 * P;
  const D = (s) => `italic 900 ${s}px Montserrat, "Arial Black", sans-serif`, B = (wt, s) => `${wt} ${s}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const TOPO = CFG.TOPO_URL || 'https://www.gravelcatalunya.com/img/topo.jpg';
  const [logo, topoJ, photo] = await Promise.all([promoLogo(), promoLoadImg(TOPO),
    promo.noPhoto ? null : promoLoadImg(promo.upload || safeImg(item?.image), !promo.upload)]);
  // Fons: topo.jpg de la web amb la mateixa capa de color que fa servir la web.
  // Si no es pot carregar, degradat amb corbes de nivell dibuixades (reserva).
  // Les corbes queden molt suaus i s'esvaeixen cap a baix, on hi ha el text.
  if (topoJ) {
    x.fillStyle = T.base; x.fillRect(0, 0, W, H);
    promoCover(x, topoJ, 0, 0, W, H, 1, 0.5, 0.5);
    x.fillStyle = T.wash; x.fillRect(0, 0, W, H);
  } else {
    x.fillStyle = T.bg; x.fillRect(0, 0, W, H);
    const topo = await promoLoadImg(promoCssImg(T.topo), false);
    if (topo) { x.save(); x.globalAlpha = 0.55; promoCover(x, topo, 0, 0, W, H, 1.6, 0.5, 0.2); x.restore(); }
  }
  const fade = x.createLinearGradient(0, H * 0.3, 0, H);
  fade.addColorStop(0, `${T.fade}0)`); fade.addColorStop(0.55, `${T.fade}.85)`); fade.addColorStop(1, `${T.fade}1)`);
  x.fillStyle = fade; x.fillRect(0, 0, W, H);
  const top = story ? 230 : 64, bottom = H - (story ? 280 : 64);
  // Capçalera: logo i etiqueta
  const LH = 128;
  if (logo) { const k = LH / logo.height; x.drawImage(logo, P, top, logo.width * k, LH); }
  if (f.pill) {
    x.font = B(800, 30); const t = f.pill.toUpperCase(), tw = x.measureText(t).width + 30 * 0.12 * t.length;
    const pw = tw + 60, ph = 64, pxx = W - P - pw, pyy = top + (LH - ph) / 2;
    x.fillStyle = T.pill; x.beginPath(); x.roundRect(pxx, pyy, pw, ph, 32); x.fill();
    x.fillStyle = T.pillInk; x.textBaseline = 'middle'; x.letterSpacing = '3.6px'; x.fillText(t, pxx + 30, pyy + ph / 2 + 1); x.letterSpacing = '0px';
  }
  // Mesura del text de sota la foto
  let title = promoFit(x, (f.title || '').toUpperCase(), D, CW, story ? 104 : 96, 48, 3);
  const kind = promo.kind, isShop = kind === 'establiment';
  const stats = [];
  if (!isShop && promo.showStats && item) {
    if (item.km) stats.push(['Distància', `${GCTrack.fmtKm(item.km)} km`]);
    if (item.up) stats.push(['Desnivell', `${Number(item.up).toLocaleString('ca')} m`]);
  }
  const showLevel = !isShop && promo.showLevel && item && item.level != null;
  if (showLevel) stats.push(['Nivell', LEV[item.level] || '', item.level]);
  let hiFit = f.hi ? promoFit(x, f.hi, (s) => B(800, s), CW - 80, 52, 34, 3) : null;
  const ctaH = 150, gap = 34, photoY = top + LH + 44, ctaY = bottom - ctaH, minPhoto = story ? 480 : 300;
  const contentOf = () => title.lines.length * title.size * 1.02 + 8 + (f.when ? 58 : 0) + (f.place ? 50 : 0) + (stats.length ? 26 + 150 : 0) + (hiFit ? 26 + hiFit.lines.length * hiFit.size * 1.18 + 64 : 0);
  const room = () => ctaY - gap - 52 - photoY - contentOf();
  // Si no hi cap tot: primer s'encongeix la foto (fins al mínim), després el títol i, si cal, el text destacat
  for (let ts = title.size; room() < minPhoto && ts > 48; ts -= 6) title = promoFit(x, (f.title || '').toUpperCase(), D, CW, ts - 6, 48, 3);
  for (let hs = hiFit ? hiFit.size : 0; hiFit && room() < minPhoto && hs > 28; hs -= 4) hiFit = promoFit(x, f.hi, (s) => B(800, s), CW - 80, hs - 4, 28, 2);
  const titleH = title.lines.length * title.size * 1.02;
  const photoH = Math.max(Math.min(room(), story ? 900 : 640), story ? 360 : 220);
  // Foto
  x.save(); x.beginPath(); x.roundRect(P, photoY, CW, photoH, 44); x.clip();
  if (photo) promoCover(x, photo, P, photoY, CW, photoH, promo.zoom / 100, promo.px / 100, promo.py / 100);
  else if (topoJ) { x.fillStyle = '#00968B'; x.fillRect(P, photoY, CW, photoH); promoCover(x, topoJ, P, photoY, CW, photoH, 1, 0.5, 0.5); const gg = x.createLinearGradient(P, photoY, P + CW, photoY + photoH); gg.addColorStop(0, 'rgba(46,230,214,.82)'); gg.addColorStop(1, 'rgba(0,150,139,.88)'); x.fillStyle = gg; x.fillRect(P, photoY, CW, photoH); }
  else { const gg = x.createLinearGradient(P, photoY, P + CW, photoY + photoH); gg.addColorStop(0, '#2EE6D6'); gg.addColorStop(1, '#00968B'); x.fillStyle = gg; x.fillRect(P, photoY, CW, photoH); const ti = await promoLoadImg(promoCssImg('--svg-ink'), false); if (ti) { promoCover(x, ti, P, photoY, CW, photoH, 1.6, 0.5, 0.5); promoCover(x, ti, P, photoY, CW, photoH, 2.4, 0.1, 0.9); } }
  const sh = x.createLinearGradient(0, photoY + photoH * 0.55, 0, photoY + photoH); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)');
  x.fillStyle = sh; x.fillRect(P, photoY, CW, photoH);
  x.restore();
  // Data destacada sobre la foto (sortides i esdeveniments)
  if (!isShop && item) {
    const WD2 = ['dg', 'dl', 'dt', 'dc', 'dj', 'dv', 'ds'];
    const d = new Date(item.date), e = item.endDate ? endDay(item) : null;
    const top = (e ? `${WD2[d.getDay()]} – ${WD2[e.getDay()]}` : WD2[d.getDay()]).toUpperCase();
    const big = e ? `${d.getDate()}–${e.getDate()}` : String(d.getDate());
    const small = (e && e.getMonth() !== d.getMonth() ? `${MSHORT[d.getMonth()]} – ${MSHORT[e.getMonth()]}` : MSHORT[d.getMonth()]).toUpperCase();
    const bigSize = e ? 66 : 84;
    x.font = D(bigSize); const wBig = x.measureText(big).width;
    x.font = B(800, 24); const wTop = x.measureText(top).width + top.length * 3, wSmall = x.measureText(small).width + small.length * 3;
    const bw = Math.max(150, Math.max(wBig, wTop, wSmall) + 52), ch = 172, cx0 = P + 28, cy0 = photoY + 28, mid = cx0 + bw / 2;
    x.fillStyle = 'rgba(20,22,29,.9)'; x.beginPath(); x.roundRect(cx0, cy0, bw, ch, 30); x.fill();
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#9AA3B2'; x.font = B(800, 24); x.letterSpacing = '3px'; x.fillText(top, mid + 1.5, cy0 + 42);
    x.fillStyle = '#2EE6D6'; x.letterSpacing = '0px'; x.font = D(bigSize); x.fillText(big, mid, cy0 + (e ? 113 : 120));
    x.fillStyle = '#FFFFFF'; x.font = B(800, 24); x.letterSpacing = '3px'; x.fillText(small, mid + 1.5, cy0 + 152);
    x.letterSpacing = '0px'; x.textAlign = 'left';
  }
  // Textos (alineats a l'esquerra o centrats); si sobra espai, el bloc es centra entre la foto i la crida
  const C = promo.align === 'center', TX = C ? W / 2 : P;
  let y = photoY + photoH + 52;
  const spare = ctaY - gap - y - contentOf();
  if (spare > 8) y += spare / 2;
  x.textAlign = C ? 'center' : 'left';
  x.fillStyle = T.ink; x.textBaseline = 'alphabetic'; x.font = D(title.size);
  title.lines.forEach((l, i) => x.fillText(l, TX, y + title.size * 0.84 + i * title.size * 1.02));
  y += titleH + 8;
  if (f.when) { x.fillStyle = T.hi; const w1 = promoFit(x, f.when, (s) => B(800, s), CW, 38, 26, 1); x.font = B(800, w1.size); x.fillText(w1.lines[0] || '', TX, y + 38); y += 58; }
  if (f.place) { x.fillStyle = T.muted; const p1 = promoFit(x, f.place, (s) => B(600, s), CW, 32, 24, 1); x.font = B(600, p1.size); x.fillText(p1.lines[0] || '', TX, y + 32); y += 50; }
  x.textAlign = 'left';
  if (stats.length) {
    y += 26; const n = stats.length, gw = 20, bw = (CW - gw * (n - 1)) / n, bh = 150;
    stats.forEach(([lab, val, lvl], i) => {
      const bx = P + i * (bw + gw);
      x.fillStyle = T.card; x.beginPath(); x.roundRect(bx, y, bw, bh, 28); x.fill();
      x.strokeStyle = T.cardLine; x.lineWidth = 2; x.stroke();
      x.fillStyle = T.muted; x.font = B(800, 22); x.letterSpacing = '3px';
      if (C) { x.textAlign = 'center'; x.fillText(lab.toUpperCase(), bx + bw / 2 + 1.5, y + 50); x.textAlign = 'left'; } else x.fillText(lab.toUpperCase(), bx + 28, y + 50);
      x.letterSpacing = '0px';
      let vx = bx + 28;
      if (C) {   // valor (i barres del nivell) centrats dins la casella
        const vf0 = promoFit(x, val, (s) => B(800, s), bw - 56 - (lvl != null ? 89 : 0), 46, 24, 1); x.font = B(800, vf0.size);
        const tw = x.measureText(vf0.lines[0] || '').width + (lvl != null ? 89 : 0);
        vx = bx + (bw - tw) / 2;
      }
      if (lvl != null) {
        for (let k = 0; k < 5; k++) { x.fillStyle = k <= lvl ? (lvl === 4 && promo.theme === 'fosc' ? '#F1F3F6' : PROMO_LEVC[lvl]) : T.off; x.beginPath(); x.roundRect(vx + k * 15, y + 82, 10, 38, 3); x.fill(); }
        vx += 5 * 15 + 14;
      }
      x.fillStyle = T.ink; const vf = promoFit(x, val, (s) => B(800, s), bx + bw - 24 - vx, 46, 24, 1);
      x.font = B(800, vf.size); x.fillText(vf.lines[0] || '', vx, y + 116);
    });
    y += 150;
  }
  if (hiFit) {
    y += 26; const hh = hiFit.lines.length * hiFit.size * 1.18 + 64;
    x.fillStyle = T.card; x.beginPath(); x.roundRect(P, y, CW, hh, 32); x.fill(); x.strokeStyle = T.hi; x.lineWidth = 4; x.stroke();
    x.fillStyle = T.ink; x.font = B(800, hiFit.size); x.textAlign = C ? 'center' : 'left';
    hiFit.lines.forEach((l, i) => x.fillText(l, C ? W / 2 : P + 40, y + 32 + hiFit.size * 0.92 + i * hiFit.size * 1.18));
    x.textAlign = 'left';
  }
  // Crida a l'acció
  if (f.cta || f.url) {
    x.fillStyle = T.cta; x.beginPath(); x.roundRect(P, ctaY, CW, ctaH, 40); x.fill();
    x.fillStyle = T.ctaInk;
    const c1 = promoFit(x, (f.cta || '').toUpperCase(), D, CW - 100, 50, 30, 1);
    const CX = C ? W / 2 : P + 50; x.textAlign = C ? 'center' : 'left';
    if (f.cta) { x.font = D(c1.size); x.fillText(c1.lines[0] || '', CX, ctaY + (f.url ? 70 : 92)); }
    if (f.url) { const u1 = promoFit(x, f.url, (s) => B(700, s), CW - 100, 32, 22, 1); x.font = B(700, u1.size); x.globalAlpha = 0.85; x.fillText(u1.lines[0] || '', CX, ctaY + (f.cta ? 118 : 88)); x.globalAlpha = 1; }
    x.textAlign = 'left';
  }
}
async function admPromo(my, box) {
  const [rides, shops] = await Promise.all([store.adminRides().catch(() => []), store.listShops(true).catch(() => [])]);
  if (my !== seq) return;
  const now = Date.now() - 864e5;
  const listOf = (kind) => {
    if (kind === 'establiment') return shops.filter((x) => x.active !== false).map((x) => ({ id: x.id, label: x.name, x }));
    const l = rides.filter((r) => !r.hidden && !!r.collab === (kind === 'esdeveniment'));
    const up = l.filter((r) => new Date(r.endDate || r.date) >= now).sort((a, b) => new Date(a.date) - new Date(b.date));
    const past = l.filter((r) => new Date(r.endDate || r.date) < now).slice(0, 30);
    const lab = (r) => `${new Date(r.date).toLocaleDateString('ca', { day: '2-digit', month: '2-digit' })} · ${r.title}${r.cancelled ? ' (anul·lada)' : ''}`;
    return [...up.map((r) => ({ id: r.id, label: lab(r), x: r, grp: 'Properes' })), ...past.map((r) => ({ id: r.id, label: lab(r), x: r, grp: 'Anteriors' }))];
  };
  const KINDS = [['sortida', 'Sortida'], ['esdeveniment', 'Esdeveniment'], ['establiment', 'Establiment']];
  box.innerHTML = `${admHead('Difusió', 'Imatges per publicar a Instagram amb l’estil de Gravel Catalunya. Tria què vols difondre, ajusta-ho i descarrega-la en PNG.')}
    <div class="promo">
      <div class="promo-ctl">
        <div class="promo-row"><span class="promo-lab">Què vols difondre</span><div class="chips" role="group" aria-label="Tipus">${KINDS.map(([k, l]) => `<button type="button" class="chip" data-pkind="${k}" aria-pressed="${promo.kind === k}">${l}</button>`).join('')}</div></div>
        <label class="promo-row"><span class="promo-lab">Quina</span><select id="pItem"></select></label>
        <div class="promo-row"><span class="promo-lab">Format</span><div class="promo-fmts" role="group" aria-label="Format">${Object.entries(PROMO_FMT).map(([k, v]) => `<button type="button" class="promo-fmt" data-pfmt="${k}" aria-pressed="${promo.fmt === k}"><i class="${k}" aria-hidden="true"></i><b>${v.label}</b><span>${v.sub}</span></button>`).join('')}</div></div>
        <div class="promo-row"><span class="promo-lab">Colors</span><div class="promo-themes" role="group" aria-label="Colors">${Object.entries(PROMO_THEMES).map(([k, v]) => `<button type="button" class="promo-theme" data-ptheme="${k}" aria-pressed="${promo.theme === k}" style="--a:${v.bg};--b:${v.cta}"><i aria-hidden="true"></i>${v.name}</button>`).join('')}</div></div>
        <div class="promo-row"><span class="promo-lab">Alineació dels textos</span><div class="chips" role="group" aria-label="Alineació">${[['left', 'Esquerra'], ['center', 'Centre']].map(([k, l]) => `<button type="button" class="chip" data-palign="${k}" aria-pressed="${promo.align === k}">${l}</button>`).join('')}</div></div>
        <details class="promo-fold" open><summary>Textos</summary>
          <label class="promo-row"><span class="promo-lab">Etiqueta</span><input id="pf-pill" maxlength="28"></label>
          <label class="promo-row"><span class="promo-lab">Títol</span><textarea id="pf-title" rows="2" maxlength="90"></textarea></label>
          <label class="promo-row" data-pnoshop><span class="promo-lab">Data</span><input id="pf-when" maxlength="70"></label>
          <label class="promo-row"><span class="promo-lab">Lloc</span><input id="pf-place" maxlength="70"></label>
          <label class="promo-row"><span class="promo-lab" id="pf-hi-lab">Text destacat (opcional)</span><textarea id="pf-hi" rows="2" maxlength="110" placeholder="Per exemple: Places limitades · Ritme tranquil"></textarea></label>
          <label class="promo-row"><span class="promo-lab">Crida</span><input id="pf-cta" maxlength="40"></label>
          <label class="promo-row"><span class="promo-lab">Adreça</span><input id="pf-url" maxlength="50"></label>
          <div class="promo-row promo-checks" data-pnoshop><label><input type="checkbox" id="pShowStats"> Distància i desnivell</label><label><input type="checkbox" id="pShowLevel"> Nivell</label></div>
          <button type="button" class="textlink" id="pReset">Torna als textos originals</button>
        </details>
        <details class="promo-fold" open><summary>Foto</summary>
          <label class="promo-row"><span class="promo-lab">Zoom <output id="pZoomO"></output></span><input type="range" id="pZoom" min="100" max="300" step="5"></label>
          <label class="promo-row"><span class="promo-lab">Posició horitzontal</span><input type="range" id="pPx" min="0" max="100"></label>
          <label class="promo-row"><span class="promo-lab">Posició vertical</span><input type="range" id="pPy" min="0" max="100"></label>
          <div class="promo-row promo-photo-btns">
            <label class="btn ghost small promo-up">Puja una altra foto<input type="file" id="pUpload" accept="image/jpeg,image/png,image/webp" hidden></label>
            <button type="button" class="btn ghost small" id="pOrig" hidden>Torna a la foto original</button>
            <label class="promo-checks"><input type="checkbox" id="pNoPhoto"> Sense foto</label>
          </div>
          <p class="hint">La foto que pugis només es fa servir per a aquesta imatge: no es desa enlloc.</p>
        </details>
      </div>
      <div class="promo-view">
        <div class="promo-canvas ${promo.fmt}"><canvas id="pCanvas" role="img" aria-label="Vista prèvia de la imatge"></canvas></div>
        <p class="promo-warn" id="pWarn" hidden></p>
        <div class="promo-actions"><button type="button" class="btn" id="pDown">Descarrega PNG</button><button type="button" class="btn ghost" id="pShare" hidden>Comparteix</button></div>
        <p class="hint" id="pSize"></p>
      </div>
    </div>`;
  const cv = $('#pCanvas');
  let items = [], item = null, rt = 0, ticket = 0;
  const fields = ['pill', 'title', 'when', 'place', 'hi', 'cta', 'url'];
  const paintFields = () => {
    fields.forEach((k) => { $(`#pf-${k}`).value = promo.f[k] || ''; });
    $('#pShowStats').checked = promo.showStats; $('#pShowLevel').checked = promo.showLevel;
    $('#pZoom').value = promo.zoom; $('#pPx').value = promo.px; $('#pPy').value = promo.py; $('#pZoomO').textContent = `${promo.zoom} %`;
    $('#pNoPhoto').checked = promo.noPhoto; $('#pOrig').hidden = !promo.upload;
    $$('[data-pnoshop]', box).forEach((el) => { el.hidden = promo.kind === 'establiment'; });
    $('#pf-hi-lab').textContent = promo.kind === 'establiment' ? 'Avantatge' : 'Text destacat (opcional)';
  };
  const render = () => {
    cancelAnimationFrame(rt);
    rt = requestAnimationFrame(async () => {
      const t = ++ticket;
      const off = document.createElement('canvas');
      await drawPromo(off, item);
      if (t !== ticket || !cv.isConnected) return;
      cv.width = off.width; cv.height = off.height; cv.getContext('2d').drawImage(off, 0, 0);
      $('.promo-canvas', box).className = `promo-canvas ${promo.fmt}`;
      $('#pSize').textContent = `${PROMO_FMT[promo.fmt].label} · ${off.width} × ${off.height} px · PNG`;
      let tainted = false; try { cv.getContext('2d').getImageData(0, 0, 1, 1); } catch (e) { tainted = true; }
      $('#pWarn').hidden = !tainted;
      if (tainted) $('#pWarn').textContent = 'Aquesta foto no es pot fer servir per descarregar la imatge. Puja-la des del teu dispositiu o tria «Sense foto».';
      $('#pDown').disabled = tainted;
    });
  };
  const pick = (id, reset = true) => {
    item = (items.find((o) => o.id === id) || items[0] || {}).x || null;
    promo.id = item?.id || '';
    if (reset) { promo.f = promoDefaults(promo.kind, item); promo.zoom = 100; promo.px = 50; promo.py = 50; promo.upload = null; promo.noPhoto = false; }
    paintFields(); render();
  };
  const fillItems = (keep) => {
    items = listOf(promo.kind);
    const sel = $('#pItem');
    if (!items.length) { sel.innerHTML = '<option value="">No n’hi ha cap</option>'; sel.disabled = true; }
    else {
      sel.disabled = false;
      const grps = [...new Set(items.map((o) => o.grp || ''))];
      sel.innerHTML = grps.map((gname) => { const opts = items.filter((o) => (o.grp || '') === gname).map((o) => `<option value="${esc(o.id)}">${esc(o.label)}</option>`).join(''); return gname ? `<optgroup label="${esc(gname)}">${opts}</optgroup>` : opts; }).join('');
      if (keep && items.some((o) => o.id === promo.id)) sel.value = promo.id;
    }
    pick(sel.value, !(keep && items.some((o) => o.id === promo.id) && Object.keys(promo.f).length));
  };
  box.onclick = (e) => {
    const k = e.target.closest('[data-pkind]'); if (k) { promo.kind = k.dataset.pkind; $$('[data-pkind]', box).forEach((b) => b.setAttribute('aria-pressed', String(b === k))); fillItems(false); return; }
    const fm = e.target.closest('[data-pfmt]'); if (fm) { promo.fmt = fm.dataset.pfmt; $$('[data-pfmt]', box).forEach((b) => b.setAttribute('aria-pressed', String(b === fm))); render(); return; }
    const al = e.target.closest('[data-palign]'); if (al) { promo.align = al.dataset.palign; $$('[data-palign]', box).forEach((b) => b.setAttribute('aria-pressed', String(b === al))); render(); return; }
    const th = e.target.closest('[data-ptheme]'); if (th) { promo.theme = th.dataset.ptheme; $$('[data-ptheme]', box).forEach((b) => b.setAttribute('aria-pressed', String(b === th))); render(); }
 };
  $('#pItem').addEventListener('change', (e) => pick(e.target.value));
  fields.forEach((k) => $(`#pf-${k}`).addEventListener('input', (e) => { promo.f[k] = e.target.value; render(); }));
  $('#pShowStats').addEventListener('change', (e) => { promo.showStats = e.target.checked; render(); });
  $('#pShowLevel').addEventListener('change', (e) => { promo.showLevel = e.target.checked; render(); });
  $('#pZoom').addEventListener('input', (e) => { promo.zoom = Number(e.target.value); $('#pZoomO').textContent = `${promo.zoom} %`; render(); });
  $('#pPx').addEventListener('input', (e) => { promo.px = Number(e.target.value); render(); });
  $('#pPy').addEventListener('input', (e) => { promo.py = Number(e.target.value); render(); });
  $('#pNoPhoto').addEventListener('change', (e) => { promo.noPhoto = e.target.checked; render(); });
  $('#pReset').addEventListener('click', () => { promo.f = promoDefaults(promo.kind, item); paintFields(); render(); });
  $('#pUpload').addEventListener('change', (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 15 * 1024 * 1024) { toast('Tria una imatge JPG, PNG o WebP de menys de 15 MB.'); return; }
    if (promo.upload) URL.revokeObjectURL(promo.upload);
    promo.upload = URL.createObjectURL(file); promo.noPhoto = false; promo.zoom = 100; promo.px = 50; promo.py = 50; paintFields(); render();
  });
  $('#pOrig').addEventListener('click', () => { if (promo.upload) URL.revokeObjectURL(promo.upload); promo.upload = null; paintFields(); render(); });
  const fileName = () => `gravel-catalunya-${promo.kind}-${String(item?.slug || item?.name || 'difusio').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50)}-${promo.fmt === 'story' ? 'historia' : 'publicacio'}.png`;
  const blob = () => new Promise((res, rej) => { try { cv.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'); } catch (e) { rej(e); } });
  $('#pDown').addEventListener('click', (e) => busy(e.currentTarget, async () => {
    try { const b = await blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fileName(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Imatge descarregada.'); }
    catch (err) { toast('No s’ha pogut generar la imatge. Prova-ho amb una altra foto o sense foto.'); }
  }));
  if (navigator.canShare && navigator.canShare({ files: [new File([new Blob([''], { type: 'image/png' })], 'x.png', { type: 'image/png' })] })) {
    $('#pShare').hidden = false;
    $('#pShare').addEventListener('click', (e) => busy(e.currentTarget, async () => {
      try { const b = await blob(); await navigator.share({ files: [new File([b], fileName(), { type: 'image/png' })] }); }
      catch (err) { if (err?.name !== 'AbortError') toast('No s’ha pogut compartir. Descarrega-la i publica-la des de la galeria.'); }
    }));
  }
  try { await Promise.all([document.fonts.load('italic 900 80px Montserrat'), document.fonts.load('800 40px "Plus Jakarta Sans"'), document.fonts.load('600 30px "Plus Jakarta Sans"')]); } catch (e) { /* tipografies de reserva */ }
  if (my !== seq) return;
  fillItems(true);
}

const ADM_SECS = { moderacio: admModeration, difusio: admPromo, sortides: admRides, usuaris: admUsers, estadistiques: admStatsPage, filtre: admWords, historial: admHistory, missatges: admMessages, medalles: admMedals, estat: admStatus };

/* ---------------- Perfil ---------------- */
const fmtNum = (n, d = 0) => Number(n || 0).toLocaleString('ca', { maximumFractionDigits: d });
// Contingut del perfil (capçalera, medalles i sortides): el fan servir el perfil i «El meu compte»
function profileBody(st, mine) {
  const since = new Date(st.since);
  const list = (rows, past) => rows.length ? `<ul class="plist">${rows.map((x) => { const d = new Date(x.date); return `<li><a href="#sortida-${esc(x.slug)}"><span class="pdate">${d.getDate()} ${MSHORT[d.getMonth()]}${past && d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}</span><span class="ptitle">${esc(x.title)}</span>${x.km ? `<span class="pkm">${GCTrack.fmtKm(Number(x.km))} km</span>` : ''}</a></li>`; }).join('')}</ul>` : `<p class="muted" style="margin:0">${past ? 'Encara no hi ha cap sortida feta.' : 'Cap sortida prevista.'}</p>`;
  const provs = Object.entries(st.provinces || {}).sort((a, b) => b[1] - a[1]);
  return `${medalsSection(st, since, provs, mine)}
    <div class="pcols">
      <section class="card"><h2>Properes sortides</h2>${list(st.upcoming || [], false)}</section>
      <section class="card"><h2>Darreres sortides</h2>${list(st.recent || [], true)}</section>
    </div>`;
}

async function profile(username, my) {
  if (!ME) {
    $('#app').innerHTML = `<div class="wrap"><div class="formcard"><h1>Perfil</h1><p>Els perfils de la comunitat només es poden veure amb un compte.</p><button class="btn" id="aLogin">Entra</button></div></div>`;
    $('#aLogin').addEventListener('click', () => openLogin()); return;
  }
  const st = await store.profileStats(username);
  if (my !== seq) return;
  if (!st) { $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty">Aquest perfil no existeix.</div></div>`; return; }
  document.title = `${st.username} | Sortides Gravel Catalunya`;
  const mine = st.username === ME.username;
  $('#app').innerHTML = `<div class="wrap">${profileBody(st, mine)}</div>`;
  loadMedals(st.username, my);
}

// Secció de medalles (perfil i «El meu compte»). Sense «st» no surt la targeta amb el nom.
const medalsSection = (st, since, provs = [], mine = false) => `
    <section class="mdl-sec" id="medals" aria-labelledby="mdlH">
      <div class="mdl-top${st ? '' : ' solo'}">
        ${st ? `<div class="mdl-who">
          <div class="mdl-who-h"><h1>${esc(st.username)}</h1>${mine ? '<a href="#compte" class="mdl-acc">El meu compte</a>' : ''}</div>
          <span class="mdl-chip">🚵 A la comunitat des ${deMonth(since.getMonth())} de ${since.getFullYear()}</span>
          <div class="mdl-stats">
            <div><b>${fmtNum(st.done)}</b><span>sortides fetes</span></div>
            <div><b>${fmtNum(st.km)}</b><span>quilòmetres</span></div>
            <div><b>${fmtNum(st.up)}</b><span>m de desnivell</span></div>
            <div><b>${fmtNum(st.organized)}</b><span>organitzades</span></div>
          </div>
          ${provs.length ? `<div class="mdl-prov">${provs.map(([p, n]) => `<span>${esc(p)} <b>${n}</b></span>`).join('')}</div>` : ''}
        </div>` : ''}
        <div class="mdl-hero"><h2 id="mdlH">Medalles ${new Date().getFullYear()}</h2>
          <div class="mdl-score"><div class="mdl-num"><b>–</b><span>aconseguides</span></div>
            <svg class="mdl-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" class="trk"/><circle cx="32" cy="32" r="27" class="val" stroke-dasharray="0 170"/><text x="32" y="37" text-anchor="middle">0%</text></svg></div>
          <span class="mdl-reset">📅 Es reinicien cada 1 de gener</span></div>
      </div>
      <div class="mdl-grid"><p class="muted">Carregant…</p></div>
    </section>`;

async function loadMedals(username, my) {
  const box = $('#medals .mdl-grid'); if (!box) return;
  const on = await medalsEnabled();
  if (my !== seq || !$('#medals')) return;
  if (!on && !isAdmin()) {
    // Medalles desactivades: al perfil només es queda la targeta de la persona
    if ($('#medals .mdl-who')) { $('#medals .mdl-hero')?.remove(); $('#medals .mdl-grid')?.remove(); $('#medals .mdl-top').classList.add('solo'); }
    else ($('#mdlFold') || $('#medals')).remove();
    return;
  }
  if (!on) $('#mdlH').insertAdjacentHTML('beforeend', ' <span class="mdl-off">Ocultes per a tothom</span>');
  let data;
  try { data = store.userMedals ? await store.userMedals(username) : null; } catch (e) { data = null; }
  if (my !== seq || !$('#medals')) return;
  if (!data?.medals) { box.innerHTML = '<p class="muted">Les medalles encara no estan disponibles.</p>'; return; }
  const byCode = Object.fromEntries(data.medals.map((m) => [m.code, m]));
  const won = data.medals.filter((m) => m.earned).length;
  const pct = Math.round(won / MEDALS.length * 100), circ = 2 * Math.PI * 27;
  $('#medals .mdl-num b').innerHTML = `${won} <small>de</small> ${MEDALS.length}`;
  $('#medals .mdl-ring .val').setAttribute('stroke-dasharray', `${(circ * pct / 100).toFixed(1)} ${circ.toFixed(1)}`);
  $('#medals .mdl-ring text').textContent = `${pct}%`;
  if ($('#mdlSum')) $('#mdlSum').textContent = ` · ${won} de ${MEDALS.length} medalles`;
  box.innerHTML = MEDALS.map((d) => {
    const m = byCode[d.code] || { progress: 0, goal: 1, earned: false };
    const prog = Math.min(Number(m.progress) || 0, Number(m.goal) || 1), goal = Number(m.goal) || 1;
    const unit = d.code === 'volta' ? 'km' : (goal === 1 ? d.unit[0] : d.unit[1]);
    return `<div class="mdl${m.earned ? ' won' : ''}">
      <div class="mdl-art" style="--rib:${['#00BAAD', '#1E2A44', '#00968B'][MEDALS.indexOf(d) % 3]}" aria-hidden="true"><span class="mdl-rib"></span><span class="mdl-disc"><span>${d.icon}</span></span></div>
      <div class="mdl-txt"><b>${esc(d.name)}</b>
        ${m.earned ? '<span class="mdl-ok">✓ Aconseguida</span>' : `<span class="mdl-bar" role="img" aria-label="${fmtNum(prog)} de ${fmtNum(goal)} ${unit}"><i style="width:${(prog / goal * 100).toFixed(0)}%"></i></span><span class="mdl-prog">${fmtNum(prog)} / ${fmtNum(goal)} ${unit}</span>`}
        <p>${esc(d.how)}</p>
        ${isAdmin() ? `<label class="mdl-adm"><span>Administració:</span><select data-mdl="${d.code}" aria-label="Correcció manual de la medalla ${esc(d.name)}">
          <option value="auto"${!m.override ? ' selected' : ''}>Automàtica</option><option value="grant"${m.override === 'grant' ? ' selected' : ''}>Concedida a mà</option><option value="revoke"${m.override === 'revoke' ? ' selected' : ''}>Retirada a mà</option></select></label>
          <label class="mdl-adm"><span>Comptador:</span><input type="number" inputmode="numeric" min="0" max="100000" step="1" value="${Number(m.progress) || 0}" data-mdladj="${d.code}" aria-label="Comptador de la medalla ${esc(d.name)}"><span>${unit}</span>${m.adjust ? `<em title="Calculat automàticament: ${fmtNum(m.base)}">${m.adjust > 0 ? '+' : ''}${fmtNum(m.adjust)} a mà</em>` : ''}</label>` : ''}
      </div></div>`;
  }).join('') + '<p class="mdl-foot"><span aria-hidden="true">ⓘ</span> Compten les sortides socials que ja s’han fet (no les d’Avantatges) i on la persona hi va anar. Les sortides organitzades compten si hi va anar almenys una altra persona.</p>';
  $$('[data-mdladj]', box).forEach((inp) => {
    const before = inp.value;
    const save = async () => {
      const v = Math.round(Number(inp.value));
      if (inp.value === '' || !Number.isFinite(v) || v < 0 || v > 100000) { inp.value = before; toast('Escriu un número entre 0 i 100.000.'); return; }
      if (String(v) === before) return;
      inp.disabled = true;
      try { await store.adjustMedal(username, data.year, inp.dataset.mdladj, v); toast('Comptador actualitzat.'); loadMedals(username, my); }
      catch (err) { toast(errText(err)); inp.disabled = false; inp.value = before; }
    };
    inp.addEventListener('change', save);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
  });
  $$('[data-mdl]', box).forEach((sel) => sel.addEventListener('change', async () => {
    sel.disabled = true;
    try { await store.setMedal(username, data.year, sel.dataset.mdl, sel.value); toast('Medalla actualitzada.'); loadMedals(username, my); }
    catch (err) { toast(errText(err)); sel.disabled = false; }
  }));
}

/* Gràfics de barres senzills (un sol color, sense llibreries) */
function barChart(rows, key, label) {
  const max = Math.max(1, ...rows.map((r) => r[key]));
  const peak = rows.findIndex((r) => r[key] === max);
  return `<figure class="bars" aria-label="${esc(label)}">
    <div class="bars-plot${rows.length > 14 ? ' dense' : ''}" style="grid-template-columns:repeat(${rows.length},minmax(0,${rows.length < 6 ? '110px' : '1fr'}));${rows.length < 6 ? 'justify-content:space-around;' : ''}">${rows.map((r, i) => {
      let lab, tip;
      if (r.year != null) { lab = String(r.year); tip = `${r.year}: ${fmtNum(r[key])}`; }
      else { const [y, m] = r.month.split('-').map(Number); lab = rows.length > 14 ? (m === 1 || i === 0 ? String(y) : '') : `${MSHORT[m - 1]}${m === 1 || i === 0 ? `<i>${String(y).slice(2)}</i>` : ''}`; tip = `${MONTHS[m - 1]} ${y}: ${fmtNum(r[key])}`; }
      return `<div class="vbar${i % 2 ? ' odd' : ''}" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}"><span class="fill" style="height:${(r[key] / max * 100).toFixed(1)}%">${i === peak && r[key] ? `<em>${fmtNum(r[key])}</em>` : ''}</span><span class="lab">${lab}</span></div>`; }).join('')}</div>
  </figure>`;
}
function hBars(rows, nameKey, valKey, one, many) {
  const max = Math.max(1, ...rows.map((r) => Number(r[valKey])));
  return `<div class="hbars">${rows.map((r) => `<div class="hrow"><span class="hname">${esc(r[nameKey])}</span><span class="htrack"><span class="hfill" style="width:${(Number(r[valKey]) / max * 100).toFixed(1)}%"></span></span><span class="hval">${fmtNum(r[valKey])} ${Number(r[valKey]) === 1 ? one : many}</span></div>`).join('')}</div>`;
}
let statsPeriod = '12m';
// Gràfics de l'apartat d'estadístiques (barres en HTML: es llegeixen bé a qualsevol mida i amb lector de pantalla)
const niceMax = (v) => { if (v <= 10) return Math.max(2, v + (v % 2)); const p = 10 ** Math.floor(Math.log10(v)); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
function colLabel(r, i, n) {
  if (r.year != null) return { lab: String(r.year), tip: String(r.year) };
  const [y, m] = r.month.split('-').map(Number);
  const lab = n > 14 ? (m === 1 || i === 0 ? String(y) : '') : `${MSHORT[m - 1]}${m === 1 || i === 0 ? `<i>${String(y).slice(2)}</i>` : ''}`;
  return { lab, tip: `${MONTHS[m - 1]} ${y}` };
}
function colChart(rows, key, unit) {
  const vals = rows.map((r) => Number(r[key]) || 0), max = Math.max(0, ...vals);
  if (!max) return `<div class="cc-empty"><span>Cap dada en aquest període</span></div>`;
  const top = niceMax(max), now = new Date(), curKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  return `<figure class="cc" role="img" aria-label="${esc(unit)}">
    <div class="cc-grid" aria-hidden="true"><span data-v="${fmtNum(top)}"></span><span data-v="${fmtNum(top / 2)}"></span><span data-v="0"></span></div>
    <div class="cc-plot${rows.length > 14 ? ' dense' : ''}" style="grid-template-columns:repeat(${rows.length},minmax(0,1fr))">
      ${rows.map((r, i) => { const v = vals[i], { lab, tip } = colLabel(r, i, rows.length);
        return `<div class="cc-col${i % 2 ? ' odd' : ''}${r.month === curKey ? ' cur' : ''}${v === max ? ' peak' : ''}" tabindex="0" data-tip="${esc(`${tip}: ${fmtNum(v)}`)}" aria-label="${esc(`${tip}: ${fmtNum(v)} ${unit}`)}">
          <span class="cc-bar${v ? '' : ' zero'}" style="height:${v ? Math.max(3, (v / top) * 100).toFixed(1) + '%' : '3px'}">${v ? `<b>${fmtNum(v)}</b>` : ''}</span><span class="cc-lab">${lab}</span></div>`; }).join('')}
    </div></figure>`;
}
function spark(vals) {
  if (vals.length < 3 || !Math.max(...vals)) return '';
  const max = Math.max(...vals), w = 80, h = 26, st = w / (vals.length - 1);
  const pts = vals.map((v, i) => `${(i * st).toFixed(1)},${(h - 2 - (v / max) * (h - 4)).toFixed(1)}`).join(' ');
  return `<svg class="kpi-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}
let lastStats = null;
function statsHTML(st) {
  if (!st) return '';
  lastStats = st;
  const t = st.totals || {};
  const per = st.period || '12m';
  const years = (st.available || []).map(Number);
  const opts = [['12m', 'Últims 12 mesos'], ...years.map((y) => [String(y), `Any ${y}`]), ['all', 'Des del principi']];
  // Amb més de dos anys de dades, els gràfics es fan per anys (i el detall per mesos queda a la taula)
  const byYear = st.months.length > 24 && (st.years || []).length > 1;
  const series = byYear ? st.years : st.months;
  const unit = byYear ? 'any' : 'mes';
  const col = (k) => series.map((r) => Number(r[k]) || 0);
  const kpi = (ico, n, label, k, extra = '') => `<div class="kpi kpi-${ico}"><span class="kpi-ico" aria-hidden="true">${admIcon(KPI_ICON[ico])}</span>
      <div class="kpi-txt"><b>${fmtNum(n)}</b><span>${label}</span>${extra}</div>${k ? spark(col(k)) : ''}</div>`;
  // Dades destacades
  const best = series.reduce((b, r) => ((Number(r.rides) || 0) > (Number(b?.rides) || 0) ? r : b), null);
  const bestTxt = best && best.rides ? (best.year != null ? `${best.year}` : (() => { const [y, m] = best.month.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; })()) : '';
  const avg = t.rides ? (Number(t.signups) || 0) / t.rides : 0;
  const totalProv = st.provinces.reduce((n, x) => n + Number(x.rides), 0) || 1;
  const medal = (i) => (i < 3 ? `<span class="medal m${i + 1}" aria-label="${i + 1}a posició">${i + 1}</span>` : `<span class="medal">${i + 1}</span>`);
  return `<section class="adm-stats" id="admStats">
    <div class="st-head"><h2 class="section-title">Estadístiques</h2>
      <button type="button" class="btn ghost small" id="stCsv">Descarrega CSV</button>
      <label class="st-period"><span class="sr">Període</span><select id="stPeriod">${opts.map(([v, l]) => `<option value="${v}"${v === per ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
    ${DEMO ? '<p class="muted st-demo">Mode demostració: els mesos sense sortides mostren xifres d’exemple.</p>' : ''}
    <div class="kpis">
      ${kpi('sortides', t.rides, 'sortides fetes o previstes', 'rides')}
      ${kpi('inscripcions', t.signups, 'inscripcions', 'signups', avg ? `<em>${fmtNum(avg, 1)} per sortida</em>` : '')}
      ${kpi('km', t.km, 'km de sortides fetes', '')}
      ${t.newUsers != null ? kpi('altes', t.newUsers, 'altes noves', 'newUsers') : ''}
      ${kpi('anul', t.cancelled, `sortid${Number(t.cancelled) === 1 ? 'a anul·lada' : 'es anul·lades'}`, '')}
    </div>
    ${bestTxt ? `<p class="st-insight">📈 ${byYear ? 'Any' : 'Mes'} amb més sortides: <b>${esc(bestTxt)}</b> (${fmtNum(best.rides)})</p>` : ''}
    <div class="chart-grid st-charts">
      <div class="card cc-card c-teal"><h3>Sortides per ${unit}</h3>${colChart(series, 'rides', 'sortides')}</div>
      <div class="card cc-card c-blue"><h3>Inscripcions per ${unit}</h3>${colChart(series, 'signups', 'inscripcions')}</div>
      <div class="card cc-card c-purple"><h3>Persones diferents per ${unit}</h3>${colChart(series, 'people', 'persones')}</div>
      <div class="card cc-card c-amber"><h3>Altes noves per ${unit}</h3>${colChart(series, 'newUsers', 'altes')}</div>
      <div class="card"><h3>Províncies més actives</h3>${st.provinces.length ? `<div class="hbars">${st.provinces.map((x) => { const pc = Math.round((Number(x.rides) / totalProv) * 100); return `<div class="hrow"><span class="hname">${esc(x.province)}</span><span class="htrack"><span class="hfill" style="width:${pc}%"></span></span><span class="hval">${fmtNum(x.rides)} · ${pc}%</span></div>`; }).join('')}</div>` : '<div class="cc-empty"><span>Encara no hi ha dades</span></div>'}</div>
      <div class="card"><h3>Qui organitza més</h3>${st.organizers.length ? `<ol class="rank">${st.organizers.slice(0, 8).map((x, i) => `<li>${medal(i)}<a href="#perfil-${esc(x.username)}">${esc(x.username)}</a><span>${fmtNum(x.rides)} sortid${Number(x.rides) === 1 ? 'a' : 'es'} · ${fmtNum(x.signups)} inscr.</span></li>`).join('')}</ol>` : '<div class="cc-empty"><span>Encara no hi ha dades</span></div>'}</div>
    </div>
    ${byYear ? `<details class="table-view"><summary>Veure les dades per any en una taula</summary>
      <div class="tablewrap"><table><thead><tr><th>Any</th><th>Sortides</th><th>Inscripcions</th><th>Persones diferents</th><th>Altes noves</th></tr></thead><tbody>
      ${st.years.map((r) => `<tr><td>${r.year}</td><td>${fmtNum(r.rides)}</td><td>${fmtNum(r.signups)}</td><td>${fmtNum(r.people)}</td><td>${fmtNum(r.newUsers)}</td></tr>`).join('')}
      </tbody></table></div></details>` : ''}
    <details class="table-view"><summary>Veure les dades per mes en una taula</summary>
      <div class="tablewrap"><table><thead><tr><th>Mes</th><th>Sortides</th><th>Inscripcions</th><th>Persones diferents</th><th>Altes noves</th></tr></thead><tbody>
      ${st.months.map((r) => { const [y, m] = r.month.split('-').map(Number); return `<tr><td>${MONTHS[m - 1]} ${y}</td><td>${r.rides}</td><td>${r.signups}</td><td>${r.people}</td><td>${r.newUsers}</td></tr>`; }).join('')}
      </tbody></table></div></details>
  </section>`;
}

/* ---------------- Privacitat ---------------- */
const PRIVACY_UPDATED = '19 de desembre de 2026';
function legalHTML() {
  const mail = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(CFG.CONTACT_EMAIL || '') ? CFG.CONTACT_EMAIL : '';
  const contact = mail ? `escrivint a <a href="mailto:${esc(mail)}">${esc(mail)}</a>` : 'a través del formulari de contacte de <a href="https://www.gravelcatalunya.com/" target="_blank" rel="noopener">www.gravelcatalunya.com</a>';
  const sec = (n, t, body) => `<section><h3>${n}. ${t}</h3>${body}</section>`;
  return `<div class="legal-in" tabindex="-1">
    <button type="button" class="legal-x" data-close aria-label="Tanca">✕</button>
    <h2 class="legal-h" id="legalTitle">Privacitat de l’app de sortides</h2>
    <p class="legal-lead">Aquesta política explica quines dades tractem quan crees un compte a l’app de sortides de Gravel Catalunya i què en fem. Complementa la informació legal de <a href="https://www.gravelcatalunya.com/" target="_blank" rel="noopener">www.gravelcatalunya.com</a>.</p>
    ${sec(1, 'Qui és responsable de les dades', `<p>La comunitat <strong>Gravel Catalunya</strong> és la responsable del tractament de les dades personals de l’app de sortides. Pots contactar-hi per a qualsevol qüestió de privacitat ${contact}.</p>`)}
    ${sec(2, 'Quines dades tractem', `<ul>
      <li><strong>Dades del compte:</strong> nom i cognoms, nom d’usuari (àlies), correu electrònic i contrasenya. La contrasenya es desa xifrada i ningú de l’organització la pot veure.</li>
      <li><strong>Activitat a l’app:</strong> les sortides que proposes (amb la imatge i el fitxer GPX que hi afegeixis), les sortides on t’apuntes i els comentaris que escrius. Del GPX només guardem les coordenades i l’altitud, sense hores ni altres dades del dispositiu.</li>
      <li><strong>Preferències d’avisos:</strong> quins correus opcionals vols rebre.</li>
      <li><strong>Consentiment:</strong> la data i l’hora en què vas acceptar aquesta política.</li>
      <li><strong>Dades tècniques de seguretat:</strong> registres d’accés al compte i la verificació antirobots que es fa en entrar o registrar-se.</li>
      <li><strong>Visites a les fitxes:</strong> comptem quantes vegades s’obre cada sortida, només com un total per dia. No guardem qui la visita ni cap dada que t’identifiqui.</li>
    </ul>`)}
    ${sec(3, 'Per a què les fem servir', `<p>Fem servir les dades només per gestionar el teu compte, organitzar les sortides de la comunitat (inscripcions, comentaris i propostes) i enviar-te correus relacionats amb el servei:</p>
    <ul>
      <li>Els del compte: confirmació del registre i recuperació de la contrasenya.</li>
      <li>Els de les sortides on t’apuntes: si s’anul·len o canvien de data, un recordatori el dia abans i els missatges que qui organitza o l’administració enviïn a les persones apuntades.</li>
      <li>Només si els actives a «El meu compte»: comentaris a les sortides que organitzes i sortides noves a les províncies que triïs.</li>
    </ul>
    <p>No les fem servir per a publicitat. A partir de les sortides que fas, calculem els quilòmetres acumulats que surten al teu perfil.</p>`)}
    ${sec(4, 'Base legal', `<p>Tractem les dades perquè ens demanes crear un compte i fer servir l’app (execució del servei que sol·licites, article 6.1.b del RGPD) i amb el consentiment que dones en registrar-te (article 6.1.a). Les dades tècniques de seguretat es tracten per l’interès legítim de protegir l’app i els comptes contra els abusos (article 6.1.f).</p>`)}
    ${sec(5, 'Què veuen les altres persones', `<ul>
      <li><strong>Qualsevol visitant</strong> veu el nom d’usuari de qui organitza cada sortida i quantes persones s’hi han apuntat.</li>
      <li><strong>Les persones registrades</strong> veuen, a més, el nom d’usuari de qui s’apunta a cada sortida, els comentaris amb el nom de qui els escriu i el perfil de cada persona: les sortides fetes i previstes, els quilòmetres i el desnivell acumulats i les sortides organitzades.</li>
      <li><strong>Quan comparteixes una sortida</strong>, l’enllaç mostra el títol, la data, el punt de sortida i la imatge, però cap dada de les persones inscrites.</li>
      <li><strong>El teu nom i cognoms i el teu correu</strong> no es mostren mai públicament. Només els veu l’administració de la comunitat, per gestionar els comptes i, quan cal, per preparar la llista de persones inscrites d’una sortida (per exemple, per a l’assegurança). Cada descàrrega d’aquesta llista queda registrada.</li>
    </ul>`)}
    ${sec(6, 'Durant quant de temps les guardem', `<p>Guardem les dades mentre el teu compte existeixi. Quan l’esborres, se suprimeixen de manera definitiva el compte, el nom, el correu, les inscripcions i els comentaris. Les sortides que hagis organitzat es mantenen al calendari sense el teu nom. Les còpies de seguretat del proveïdor de la base de dades s’eliminen automàticament al cap d’un temps limitat.</p>`)}
    ${sec(7, 'Qui ens ajuda a prestar el servei', `<p>No cedim les dades a ningú. Per fer funcionar l’app fem servir aquests proveïdors, que només hi accedeixen per prestar-nos el servei:</p>
    <ul>
      <li><strong>Supabase:</strong> base de dades, comptes i imatges allotjades.</li>
      <li><strong>GitHub Pages:</strong> allotjament de la pàgina. Quan l’obres, rep la teva adreça IP.</li>
      <li><strong>Cloudflare Turnstile:</strong> verificació anti-spam.</li>
      <li><strong>Brevo:</strong> proveïdor de correu que envia els missatges del compte i els avisos de les sortides. Només rep la teva adreça i el text del missatge.</li>
      <li><strong>OpenStreetMap i Google Maps:</strong> mostren els mapes, l’altimetria i el ferm de les fitxes. Quan es carrega un mapa, el teu navegador hi connecta directament i aquests serveis reben la teva adreça IP.</li>
      <li><strong>Open-Meteo:</strong> previsió meteorològica de les fitxes. El teu navegador hi envia les coordenades de l’inici del recorregut (o el nom de la població) i rep la teva adreça IP.</li>
    </ul>`)}
    ${sec(8, 'Els teus drets', `<p>Pots exercir els drets d’accés, rectificació, supressió, oposició, limitació del tractament i portabilitat de les teves dades:</p>
    <ul>
      <li>Pots <strong>canviar el nom i el nom d’usuari</strong> i <strong>esborrar el compte</strong> en qualsevol moment des de <a href="#compte">El meu compte</a>.</li>
      <li>Per a la resta de drets, o si vols una còpia de les teves dades, contacta-hi ${contact}.</li>
      <li>Si creus que no hem tractat bé les teves dades, pots presentar una reclamació a l’Agència Espanyola de Protecció de Dades (<a href="https://www.aepd.es" target="_blank" rel="noopener">www.aepd.es</a>).</li>
    </ul>`)}
    ${sec(9, 'Edat mínima', `<p>Per crear un compte cal tenir 14 anys o més, l’edat a partir de la qual la llei permet consentir el tractament de les dades personals.</p>`)}
    ${sec(10, 'Emmagatzematge al navegador', `<p>L’app desa al teu navegador la sessió iniciada perquè no hagis d’entrar cada vegada, i una còpia dels fitxers de l’app perquè s’obri més de pressa i funcioni amb mala cobertura, i, mentre la pestanya està oberta, quines fitxes ja has vist (perquè una visita no es compti dues vegades). Són dades tècniques imprescindibles i no s’utilitzen per fer seguiment. No fem servir galetes de publicitat ni d’analítica.</p>`)}
    ${sec(11, 'Canvis en aquesta política', `<p>Si canviem aquesta política, ho indicarem en aquesta pàgina amb la data d’actualització.</p>`)}
    <p class="legal-date">Última actualització: ${PRIVACY_UPDATED}</p>
    <div class="legal-foot"><button type="button" class="btn" data-close>D’acord / Tanca</button></div>
  </div>`;
}
// Finestra flotant amb la política (com a la web principal). Es pot obrir des de
// l’enllaç #privacitat, des del peu de pàgina o des del registre, sense perdre el formulari.
function openLegal() {
  const d = $('#legal');
  d.innerHTML = legalHTML();
  d.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => d.close()));
  d.querySelectorAll('a[href="#compte"]').forEach((a) => a.addEventListener('click', () => d.close()));
  d.onclick = (e) => { if (e.target === d) d.close(); };
  d.onclose = () => { if (location.hash === '#privacitat') history.replaceState(null, '', location.pathname + location.search + '#inici'); };
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  d.querySelector('.legal-in').focus({ preventScroll: true });
}

/* ---------------- El meu compte ---------------- */
async function account(my) {
  if (!ME) {
    $('#app').innerHTML = `<div class="wrap"><div class="formcard"><h1>El meu compte</h1><p>Entra per veure i gestionar el teu compte.</p><button class="btn" id="aLogin">Entra</button></div></div>`;
    $('#aLogin').addEventListener('click', () => openLogin()); return;
  }
  const [mineUnpub, myStats] = await Promise.all([store.myUnpublished(ME.id).catch(() => []), store.profileStats(ME.username).catch(() => null)]);
  if (my !== seq) return;
  $('#app').innerHTML = `<div class="wrap">
    <div class="pagehead"><h1>El meu compte</h1><p>Les teves dades a Gravel Catalunya.</p></div>
    <details class="card fold mdl-fold" id="mdlFold"><summary><h2>🏅 El meu historial i medalles</h2><span class="wx-hint">${myStats ? `${fmtNum(myStats.done)} sortides · ${fmtNum(myStats.km)} km` : 'Les teves sortides i medalles'}<span id="mdlSum"></span></span></summary>
      <div class="fold-body">${myStats ? profileBody(myStats, false) : medalsSection(null)}<p class="hint mdl-public">Les persones registrades veuen aquesta informació al teu <a href="#perfil-${esc(ME.username)}">perfil públic</a>.</p></div></details>
    ${mineUnpub.length ? `<section class="formcard myprop"><h2>Les meves propostes</h2><ul class="mod-list">${mineUnpub.map((r) => `<li class="mod-item ${r.reviewStatus}"><div class="mi-body"><a href="#sortida-${esc(rideKey(r))}"><b>${esc(r.title)}</b></a>
      <span>${r.reviewStatus === 'pending' ? 'Pendent de revisió per part de l’administració' : `No publicada${r.reviewNote ? ` · Motiu: ${esc(r.reviewNote)}` : ''} · edita-la i es tornarà a revisar`}</span></div>
      <div class="mi-acts"><a class="btn ghost small" href="#${r.reviewStatus === 'rejected' ? 'edita' : 'sortida'}-${esc(rideKey(r))}">${r.reviewStatus === 'rejected' ? 'Edita-la' : 'Mira-la'}</a></div></li>`).join('')}</ul></section>` : ''}
    <form class="formcard" id="pf" novalidate>
      <div class="grid2">
        ${usernameField(ME.username)}
        <div class="field"><label for="aName">Nom i cognoms</label><input type="text" id="aName" maxlength="60" autocomplete="name" value="${esc(ME.name)}"><span class="hint">Privat: només el veu l’administració.</span></div>
      </div>
      <div class="field"><label for="pMail">Correu electrònic</label><input type="email" id="pMail" value="${esc(ME.email || '')}" readonly></div>
      <p class="err" id="lErr" hidden></p>
      <div class="formactions">${DEMO ? '' : '<button type="button" class="btn ghost" id="pPass">Canvia la contrasenya</button>'}<button class="btn" type="submit" id="pSave">Desa els canvis</button></div>
    </form>
    <form class="formcard" id="nf" novalidate>
      <h2 class="section-title">Avisos per correu</h2>
      <p class="muted" style="margin:0 0 16px">Sempre reps l’avís si s’anul·la o canvia de data una sortida on estàs inscrit/a, i un recordatori el dia abans. A més, pots demanar:</p>
      <p class="hint" style="margin:-8px 0 14px">🔔 Les províncies que triïs aquí també decideixen quines sortides noves et surten a la campana de notificacions.</p>
      <label class="check" style="margin-bottom:16px"><input type="checkbox" id="nCom" ${ME.notifyComments ? 'checked' : ''}>Quan algú comenta una sortida que organitzo</label>
      <fieldset class="field" style="margin-bottom:8px"><legend>Quan es publica una sortida nova a:</legend>
        <div class="prov-checks">${PROV.map((p) => `<label class="check"><input type="checkbox" name="nProv" value="${esc(p)}" ${(ME.notifyProvinces || []).includes(p) ? 'checked' : ''}>${p}</label>`).join('')}</div></fieldset>
      <div class="formactions"><button class="btn" type="submit" id="nSave">Desa els avisos</button></div>
    </form>
    <section class="formcard" id="mfaBox"><h2 class="section-title">🔐 Verificació en dos passos</h2><p class="muted">Carregant…</p></section>
    <section class="formcard danger-zone">
      <h2 class="section-title">Esborra el compte</h2>
      <p>Si esborres el compte, se suprimeixen de manera definitiva el teu nom, el correu, les inscripcions i els comentaris. Les sortides que hagis organitzat es mantenen, sense el teu nom, perquè l’administració les pugui reassignar. Aquesta acció no es pot desfer.</p>
      <button class="btn danger" id="pDel">Esborra el meu compte</button>
    </section></div>`;
  loadMedals(ME.username, my);
  paintMfa();
  const userOk = wireUsername(ME.username);
  $('#pPass')?.addEventListener('click', () => openNewPassword());
  $('#pf').addEventListener('submit', (e) => {
    e.preventDefault(); $('#lErr').hidden = true;
    const name = $('#aName').value.trim(), username = $('#aUser').value;
    if (name.length < 2) return showLErr('Escriu el teu nom i cognoms.');
    const u = userOk(); if (u !== true) return showLErr(u);
    busy($('#pSave'), async () => {
      try { await store.updateProfile(ME.id, { name, username }); ME = await store.me(); toast('Dades desades.'); route(true); }
      catch (err) { showLErr(errText(err)); }
    });
  });
  $('#pDel').addEventListener('click', () => openDeleteAccount());
  $('#nf').addEventListener('submit', (e) => {
    e.preventDefault();
    const notifyProvinces = $$('input[name=nProv]:checked').map((x) => x.value), notifyComments = $('#nCom').checked;
    busy($('#nSave'), async () => {
      try { await store.updateProfile(ME.id, { notifyProvinces, notifyComments }); ME = await store.me(); toast('Avisos desats.'); }
      catch (err) { toast(errText(err)); }
    });
  });
}
function openDeleteUser(id, username) {
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg"><h2>Esborra el compte</h2>
    <p>S’esborraran de manera definitiva el compte de <b>${esc(username)}</b>, les seves inscripcions i els seus comentaris. Les sortides que organitzava es mantindran com a «Compte esborrat» perquè les puguis reassignar. Si només vols impedir que participi, és millor bloquejar el compte.</p>
    <form id="duF" novalidate>${field('duU', 'Escriu el nom d’usuari per confirmar-ho', 'text', 'autocomplete="off" autocapitalize="none" spellcheck="false"')}
    <p class="err" id="lErr" hidden></p>
    <div class="row"><button type="button" class="btn ghost" id="duNo">Cancel·la</button><button class="btn danger" type="submit" id="duYes" disabled>Esborra definitivament</button></div></form></div>`;
  dlg.showModal();
  const inp = $('#duU'), yes = $('#duYes');
  inp.addEventListener('input', () => { yes.disabled = inp.value.trim().toLowerCase() !== username; });
  $('#duNo').addEventListener('click', () => dlg.close());
  $('#duF').addEventListener('submit', (e) => {
    e.preventDefault(); if (yes.disabled) return;
    busy(yes, async () => {
      try { await store.adminDeleteUser(id); dlg.close(); toast(`S’ha esborrat el compte de ${username}.`); route(true); }
      catch (err) { showLErr(errText(err)); }
    });
  });
}
function openDeleteAccount() {
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg"><h2>Esborra el compte</h2>
    <p>Aquesta acció és definitiva. Per confirmar-ho, escriu el teu nom d’usuari: <b>${esc(ME.username)}</b></p>
    <form id="delF" novalidate>${field('delU', 'Nom d’usuari', 'text', 'autocomplete="off" autocapitalize="none" spellcheck="false"')}
    <p class="err" id="lErr" hidden></p>
    <div class="row"><button type="button" class="btn ghost" id="delNo">Cancel·la</button><button class="btn danger" type="submit" id="delYes" disabled>Esborra definitivament</button></div></form></div>`;
  dlg.showModal();
  const inp = $('#delU'), yes = $('#delYes');
  inp.addEventListener('input', () => { yes.disabled = inp.value.trim().toLowerCase() !== ME.username; });
  $('#delNo').addEventListener('click', () => dlg.close());
  $('#delF').addEventListener('submit', (e) => {
    e.preventDefault(); if (yes.disabled) return;
    busy(yes, async () => {
      try { await store.deleteAccount(); ME = null; dlg.close(); toast('El teu compte s’ha esborrat.'); location.hash = '#inici'; route(); }
      catch (err) { showLErr(errText(err)); }
    });
  });
}

/* ---------------- Diàlegs ---------------- */
const dlg = $('#dlg');
function confirmDlg(text, okLabel) {
  return new Promise((res) => {
    dlg.innerHTML = `<div class="dlg"><h2>Confirma-ho</h2><p></p><div class="row"><button class="btn ghost" id="cNo">Cancel·la</button><button class="btn danger" id="cYes"></button></div></div>`;
    dlg.querySelector('p').textContent = text; $('#cYes').textContent = okLabel;
    let done = false; const fin = (v) => { if (done) return; done = true; if (dlg.open) dlg.close(); res(v); };
    $('#cNo').onclick = () => fin(false); $('#cYes').onclick = () => fin(true); dlg.onclose = () => fin(false);
    dlg.showModal();
  });
}
/* ---------------- Verificació en dos passos (administració) ----------------
   Si el compte la té activada, després de la contrasenya es demana el codi de 6 xifres.
   Sense el codi, la base de dades no el tracta com a administració (migracio-dos-passos.sql). */
let mfaP = null;
function ensureMfa() {
  if (!store.mfaState) return Promise.resolve(true);
  if (mfaP) return mfaP;
  mfaP = (async () => {
    let st;
    try { st = await store.mfaState(); } catch (e) { return true; }
    if (!st.need) return true;
    const okCode = await askMfaCode(st.factorId);
    if (!okCode) { await store.signOut().catch(() => null); ME = null; toast('No has entrat: cal el codi de verificació.'); }
    return okCode;
  })().finally(() => { mfaP = null; });
  return mfaP;
}
const mfaCodeField = (id) => `<div class="field"><label for="${id}">Codi de 6 xifres</label><input type="text" id="${id}" class="mfa-code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" pattern="[0-9 ]{6,7}" required></div>`;
function askMfaCode(factorId) {
  // Finestra pròpia: la d'entrada es tanca just després d'entrar i no ha d'arrossegar aquesta
  let md = document.getElementById('mfaDlg');
  if (!md) { md = document.createElement('dialog'); md.id = 'mfaDlg'; document.body.appendChild(md); }
  return new Promise((res) => {
    md.innerHTML = `<div class="dlg"><h2>🔐 Codi de verificació</h2>
      <p>Obre l’app d’autenticació del mòbil i escriu el codi de <b>Gravel Catalunya</b>.</p>
      <form id="mfaF" novalidate>${mfaCodeField('mfaCode')}<p class="err" id="mErr" hidden></p>
      ${DEMO ? '<p class="hint">Demostració: el codi és 123456.</p>' : ''}
      <div class="row"><button type="button" class="btn ghost" id="mNo">Cancel·la i surt</button><button class="btn" type="submit">Verifica</button></div></form></div>`;
    let done = false, tries = 0;
    const fin = (v) => { if (done) return; done = true; md.oncancel = null; if (md.open) md.close(); res(v); };
    const err = (t) => { $('#mErr').textContent = t; $('#mErr').hidden = false; };
    $('#mNo').onclick = () => fin(false);
    $('#mfaF').addEventListener('submit', async (e) => {
      e.preventDefault(); $('#mErr').hidden = true;
      const code = $('#mfaCode').value.replace(/\s/g, '');
      if (!/^\d{6}$/.test(code)) { err('Escriu les 6 xifres del codi.'); return; }
      const b = e.submitter || $('#mfaF button[type=submit]'); b.disabled = true;
      try { await store.mfaVerify(factorId, code); fin(true); }
      catch (ex) {
        tries += 1;
        if (tries >= 5) { fin(false); return; }
        err(errText(ex)); $('#mfaCode').select();
      } finally { if (b.isConnected) b.disabled = false; }
    });
    md.oncancel = (ev) => { ev.preventDefault(); fin(false); };   // tecla Esc = cancel·lar
    if (dlg.open) dlg.close();
    md.showModal(); setTimeout(() => $('#mfaCode')?.focus(), 60);
  });
}
// Imatge del codi QR: Supabase el dona com a SVG (a vegades sense codificar); es torna a codificar perquè es vegi sempre
function qrSrc(qr) {
  const orig = String(qr || '').trim();
  let raw = orig;
  if (/^data:image\/svg\+xml/i.test(raw)) {
    const b64 = /^data:image\/svg\+xml[^,]*;base64,/i.test(raw);
    raw = raw.replace(/^data:image\/svg\+xml[^,]*,/i, '');
    try { raw = b64 ? atob(raw) : (/%3C/i.test(raw.slice(0, 40)) ? decodeURIComponent(raw) : raw); } catch (e) { raw = ''; }
  }
  const k = raw.search(/<svg[\s>]/i);           // pot començar amb <?xml …?> o espais
  if (k >= 0) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(raw.slice(k));
  if (/^data:image\/(png|gif|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(orig)) return orig;
  return '';
}
async function paintMfa() {
  const box = $('#mfaBox'); if (!box) return;
  let st = null;
  try { st = await store.mfaState(); } catch (e) { /* res */ }
  if (!$('#mfaBox')) return;
  const head = '<h2 class="section-title">🔐 Verificació en dos passos</h2>';
  if (!st) { box.innerHTML = `${head}<p class="muted">Ara mateix no s’ha pogut consultar. Torna-ho a provar d’aquí a una estona.</p>`; return; }
  box.innerHTML = st.enrolled
    ? `${head}<p><span class="wchip live">✓ Activada</span></p>
      <p class="muted">Cada cop que entris, després de la contrasenya et demanarem el codi de l’app d’autenticació. ${ME?.role === 'admin' ? 'Sense el codi, la base de dades no deixa fer cap acció d’administració, encara que algú sàpiga la teva contrasenya.' : 'Així, encara que algú sàpiga la teva contrasenya, no podrà entrar al teu compte.'}</p>
      <div class="formactions"><button type="button" class="btn ghost" id="mfaOff">Desactiva-la</button></div>`
    : `${head}<p class="muted">${ME?.role === 'admin' ? 'Protegeix el compte d’administració' : 'Opcional: protegeix més el teu compte'}: a més de la contrasenya, caldrà un codi de 6 xifres que canvia cada 30 segons, de l’app d’autenticació del mòbil (Google Authenticator, Microsoft Authenticator, 1Password, Bitwarden…).</p>
      <div class="formactions"><button type="button" class="btn" id="mfaOn">Activa-la</button></div>`;
  $('#mfaOn')?.addEventListener('click', startMfa);
  $('#mfaOff')?.addEventListener('click', async () => {
    if (!(await confirmDlg('El compte d’administració tornarà a quedar protegit només amb la contrasenya.', 'Desactiva-la'))) return;
    try {
      const f = await store.mfaFactor();
      if (f) await store.mfaDisable(f.id);
      toast('Verificació en dos passos desactivada.');
    } catch (e) { toast(errText(e)); }
    paintMfa();
  });
}
async function startMfa() {
  let en;
  try { en = await store.mfaEnroll(); } catch (e) { toast(errText(e)); return; }
  const src = qrSrc(en.qr);
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg mfa-dlg"><h2>Activa la verificació en dos passos</h2>
    <p><b>1.</b> Obre l’app d’autenticació del mòbil, tria «Afegeix un compte» i escaneja aquest codi:</p>
    ${src ? `<img class="mfa-qr" id="mfaQr" src="${esc(src)}" alt="Codi QR per afegir Gravel Catalunya a l’app d’autenticació" width="190" height="190">` : ''}
    <p class="hint">Si no el pots escanejar, escriu aquesta clau a l’app:<br><code class="mfa-secret">${esc(String(en.secret).replace(/(.{4})/g, '$1 ').trim())}</code> <button type="button" class="btn ghost small" id="mfaCopy">Copia la clau</button></p>
    <p><b>2.</b> Escriu el codi de 6 xifres que et mostra l’app:</p>
    <form id="mfaE" novalidate>${mfaCodeField('mfaNew')}<p class="err" id="mErr" hidden></p>
    ${DEMO ? '<p class="hint">Demostració: el codi és 123456.</p>' : ''}
    <div class="row"><button type="button" class="btn ghost" id="mNo">Cancel·la</button><button class="btn" type="submit">Activa</button></div></form></div>`;
  let done = false;
  const fin = async (okDone) => {
    if (done) return; done = true; dlg.onclose = null; if (dlg.open) dlg.close();
    if (!okDone) await store.mfaCancel(en.factorId);
    paintMfa();
  };
  $('#mNo').onclick = () => fin(false);
  dlg.onclose = () => fin(false);
  $('#mfaQr')?.addEventListener('error', () => { $('#mfaQr').hidden = true; });
  $('#mfaCopy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(String(en.secret)); toast('Clau copiada. Enganxa-la a l’app d’autenticació que vulguis.'); } catch (e) { toast('No s’ha pogut copiar: selecciona la clau i copia-la a mà.'); } });
  $('#mfaE').addEventListener('submit', async (e) => {
    e.preventDefault(); $('#mErr').hidden = true;
    const code = $('#mfaNew').value.replace(/\s/g, '');
    if (!/^\d{6}$/.test(code)) { $('#mErr').textContent = 'Escriu les 6 xifres del codi.'; $('#mErr').hidden = false; return; }
    const b = e.submitter || $('#mfaE button[type=submit]'); b.disabled = true;
    try {
      await store.mfaVerify(en.factorId, code);
      toast('Verificació en dos passos activada. La propera vegada que entris et demanarem el codi.');
      fin(true);
    } catch (ex) { $('#mErr').textContent = errText(ex); $('#mErr').hidden = false; $('#mfaNew').select(); }
    finally { if (b.isConnected) b.disabled = false; }
  });
  dlg.showModal(); setTimeout(() => $('#mfaNew')?.focus(), 60);
}
function field(id, label, type, extra = '') {
  return `<div class="field"><label for="${id}">${label}</label><input type="${type}" id="${id}" ${extra}></div>`;
}
/* Cloudflare Turnstile: protecció contra registres automàtics */
let tsP = null;
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve();
  if (tsP) return tsP;
  tsP = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    sc.async = true; sc.onload = () => res(); sc.onerror = () => { tsP = null; rej(new Error('turnstile')); };
    document.head.appendChild(sc);
  });
  return tsP;
}
function captcha(box) {
  const st = { token: '', id: null, waiters: [], failed: false, errors: 0 };
  const settle = () => { const w = st.waiters; st.waiters = []; w.forEach((f) => f(st.token)); };
  const hint = (txt) => {
    let h = box?.nextElementSibling?.classList?.contains('ts-hint') ? box.nextElementSibling : null;
    if (!txt) { h?.remove(); return; }
    if (!h) { h = document.createElement('p'); h.className = 'hint ts-hint'; box.after(h); }
    h.textContent = txt;
  };
  if (!CFG.TURNSTILE_SITE_KEY || DEMO || !box) return { need: false, get: () => '', wait: async () => '', reset() {} };
  loadTurnstile().then(() => {
    if (!box.isConnected) return;
    st.id = window.turnstile.render(box, {
      sitekey: CFG.TURNSTILE_SITE_KEY, language: 'ca', appearance: 'interaction-only', size: 'flexible',
      'refresh-expired': 'auto', 'refresh-timeout': 'auto',
      callback: (t) => { st.token = t; st.failed = false; st.errors = 0; hint(''); settle(); },
      'expired-callback': () => { st.token = ''; },
      'before-interactive-callback': () => hint('Marca la casella de sota per confirmar que no ets un robot.'),
      'after-interactive-callback': () => hint(''),
      // Els errors puntuals (xarxa del mòbil, pestanya en segon pla…) es reintenten sols
      // en lloc de fer prémer el botó una altra vegada
      'error-callback': () => {
        st.token = ''; st.errors += 1;
        if (st.errors <= 3) { setTimeout(() => { if (box.isConnected && st.id != null) window.turnstile.reset(st.id); }, 800 * st.errors); return true; }
        st.failed = true; settle(); return true;
      },
    });
  }).catch(() => { st.failed = true; settle(); box.innerHTML = '<p class="err">No s’ha pogut carregar la verificació. Revisa la connexió.</p>'; });
  return {
    need: true,
    get: () => st.token,
    // Espera que la verificació acabi en lloc de fer prémer el botó dues vegades.
    // Si Cloudflare demana marcar la casella, hi ha temps de sobres per fer-ho.
    wait: (ms = 90000) => (st.token ? Promise.resolve(st.token) : new Promise((res) => {
      if (st.failed && st.id != null && window.turnstile) { st.failed = false; st.errors = 0; window.turnstile.reset(st.id); }
      const t = setTimeout(() => { st.waiters = st.waiters.filter((f) => f !== done); res(''); }, ms);
      const done = (v) => { clearTimeout(t); res(v); };
      st.waiters.push(done);
    })),
    // Els codis només serveixen una vegada: després de cada intent se’n demana un de nou
    reset() { st.token = ''; st.errors = 0; if (st.id != null && window.turnstile) window.turnstile.reset(st.id); },
    remove() { if (st.id != null && window.turnstile) { try { window.turnstile.remove(st.id); } catch (e) { /* ja no hi és */ } } st.id = null; },
  };
}
let activeCaptcha = null;

function privacyCheck() {
  const url = safeUrl(CFG.PRIVACY_URL) || '#privacitat';
  return `<label class="check" style="margin-bottom:14px"><input type="checkbox" id="aPriv" required>
    <span>Tinc 14 anys o més i he llegit i accepto la <a href="${esc(url)}" target="_blank" rel="noopener">política de privacitat</a>.</span></label>`;
}
function usernameField(value = '') {
  return `<div class="field"><label for="aUser">Nom d’usuari</label><input type="text" id="aUser" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(value)}">
    <span class="hint" id="aUserHint">És el nom que veurà la resta de la comunitat. Entre 3 i 20 caràcters: lletres, números, punt o guió baix.</span></div>`;
}
// Normalitza i comprova si l’àlies està lliure mentre s’escriu
function wireUsername(currentOwn = '') {
  const inp = $('#aUser'), hint = $('#aUserHint'); if (!inp) return () => true;
  const base = hint.textContent; let state = currentOwn ? 'ok' : 'idle', t;
  const check = () => {
    clearTimeout(t); const v = inp.value;
    if (v === currentOwn && v) { state = 'ok'; hint.textContent = base; hint.className = 'hint'; return; }
    if (!USERNAME_RE.test(v)) { state = 'bad'; hint.textContent = base; hint.className = 'hint'; return; }
    state = 'checking'; hint.textContent = 'Comprovant…'; hint.className = 'hint';
    t = setTimeout(async () => {
      try {
        if (RESERVED_RE(v)) { state = 'taken'; hint.textContent = `«${v}» està reservat per a l’organització. Prova’n un altre.`; hint.className = 'err'; return; }
        const okU = await store.usernameAvailable(v);
        if (inp.value !== v) return;
        state = okU ? 'ok' : 'taken';
        hint.textContent = okU ? `✓ «${v}» està disponible.` : `«${v}» ja està agafat. Prova’n un altre.`;
        hint.className = okU ? 'hint okmsg' : 'err';
      } catch (e) { state = 'ok'; hint.textContent = base; hint.className = 'hint'; }
    }, 350);
  };
  inp.addEventListener('input', () => { const pos = inp.value.length; const n = toUsername(inp.value); if (n !== inp.value) { inp.value = n; inp.setSelectionRange(Math.min(pos, n.length), Math.min(pos, n.length)); } inp.dataset.touched = '1'; check(); });
  const name = $('#aName');
  name?.addEventListener('input', () => { if (!inp.dataset.touched && !currentOwn) { inp.value = toUsername(name.value); check(); } });
  if (inp.value) check();
  return () => {
    if (!USERNAME_RE.test(inp.value)) return 'El nom d’usuari ha de tenir entre 3 i 20 caràcters: lletres, números, punt o guió baix.';
    if (state === 'taken') return RESERVED_RE($('#aUser').value) ? 'Aquest nom d’usuari està reservat per a l’organització. Prova’n un altre.' : 'Aquest nom d’usuari ja existeix. Prova’n un altre.';
    return true;
  };
}

function openLogin(tab = 'in') {
  dlg.onclose = null;
  if (DEMO && tab === 'in') tab = 'demo';
  const tabs = `<div class="tabs" role="tablist"><button role="tab" data-tab="in" aria-selected="${tab === 'in' || tab === 'demo'}">Entra</button><button role="tab" data-tab="up" aria-selected="${tab === 'up'}">Crea un compte</button></div>`;
  const views = {
    demo: `<p class="muted" style="margin-top:0">En mode demostració, tria un compte de prova. Amb Supabase connectat, aquí hi haurà correu i contrasenya.</p>
      <div class="accounts">${DEMO ? store.demoAccounts().map((x) => `<button data-u="${esc(x.id)}" ${x.blocked ? 'disabled' : ''}><b>${esc(x.username)}</b><span>${x.blocked ? 'Compte bloquejat' : roleLabel(x.role)}</span></button>`).join('') : ''}</div>`,
    in: `<form id="authF" novalidate>${field('aMail', 'Correu electrònic', 'email', 'autocomplete="email" required')}${field('aPass', 'Contrasenya', 'password', 'autocomplete="current-password" required')}
      <div class="ts" id="ts"></div>
      <p class="err" id="lErr" hidden></p><div class="row" style="justify-content:space-between;align-items:center"><button type="button" class="textlink" id="forgot">He oblidat la contrasenya</button><button class="btn" type="submit">Entra</button></div></form>`,
    up: `<form id="authF" novalidate>
      ${field('aName', 'Nom i cognoms', 'text', 'maxlength="60" autocomplete="name" required')}<p class="hint" style="margin:-12px 0 16px">Privat: només el veu l’administració de la comunitat.</p>
      ${usernameField()}
      ${field('aMail', 'Correu electrònic', 'email', 'autocomplete="email" required')}
      ${DEMO ? '' : field('aPass', 'Contrasenya', 'password', 'autocomplete="new-password" minlength="10" required') + '<p class="hint" style="margin:-12px 0 16px">Mínim 10 caràcters, amb lletres i números.</p>'}
      ${privacyCheck()}
      <div class="ts" id="ts"></div>
      <p class="err" id="lErr" hidden></p><div class="row"><button class="btn" type="submit">Crea el compte</button></div></form>`,
    reset: `<form id="authF" novalidate><p class="muted" style="margin-top:0">T’enviarem un enllaç per triar una contrasenya nova.</p>${field('aMail', 'Correu electrònic', 'email', 'autocomplete="email" required')}
      <div class="ts" id="ts"></div>
      <p class="err" id="lErr" hidden></p><div class="row"><button type="button" class="btn ghost" id="toIn">Torna</button><button class="btn" type="submit">Envia l’enllaç</button></div></form>`,
  };
  dlg.innerHTML = `<div class="dlg"><button type="button" class="dlg-x" id="dlgX" aria-label="Tanca">×</button>
    <h2>${tab === 'up' ? 'Crea el teu compte' : tab === 'reset' ? 'Recupera l’accés' : 'Entra'}</h2>
    ${tab !== 'reset' ? tabs : ''}${views[tab]}</div>`;
  if (!dlg.open) dlg.showModal();
  $('#dlgX').addEventListener('click', () => dlg.close());
  $$('[data-tab]', dlg).forEach((b) => b.addEventListener('click', () => openLogin(b.dataset.tab)));
  $$('[data-u]', dlg).forEach((b) => b.addEventListener('click', async () => { await store.demoSignIn(b.dataset.u); dlg.close(); }));
  $('#forgot')?.addEventListener('click', () => openLogin('reset'));
  $('#toIn')?.addEventListener('click', () => openLogin('in'));
  const form = $('#authF'); if (!form) return;
  $$('a[href="#privacitat"]', dlg).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); openLegal(); }));
  activeCaptcha?.remove?.();
  const cap = activeCaptcha = captcha($('#ts'));
  const userOk = tab === 'up' ? wireUsername() : () => true;
  form.addEventListener('submit', (e) => {
    e.preventDefault(); $('#lErr').hidden = true;
    const mail = $('#aMail').value.trim(), pass = $('#aPass')?.value || '', name = $('#aName')?.value.trim(), username = $('#aUser')?.value;
    if (tab === 'up' && (!name || name.length < 2)) return showLErr('Escriu el teu nom i cognoms.');
    if (tab === 'up') { const u = userOk(); if (u !== true) return showLErr(u); }
    if (!/^\S+@\S+\.\S+$/.test(mail)) return showLErr('Escriu un correu electrònic vàlid.');
    if (tab === 'up' && !DEMO) { const w = weakPass(pass, mail, username); if (w) return showLErr(w); }
    if (tab === 'in' && !DEMO) { const wait = loginWait(); if (wait) return showLErr(`Massa intents seguits. Espera ${wait} segons i torna-ho a provar.`); }
    if (tab === 'in' && !pass) return showLErr('Escriu la contrasenya.');
    if (tab === 'up' && !$('#aPriv').checked) return showLErr('Per crear el compte has d’acceptar la política de privacitat.');
    busy(e.submitter, async () => {
      const btn = e.submitter, label = btn?.textContent;
      if (cap.need && !cap.get()) {
        if (btn) btn.textContent = 'Comprovant…';
        await cap.wait();
        if (btn && btn.isConnected) btn.textContent = label;
        if (!cap.get()) return showLErr('No s’ha pogut comprovar que no ets un robot. Revisa la connexió i torna-ho a provar.');
      }
      try {
        if (tab === 'in') {
          try { await store.signIn(mail, pass, cap.get()); loginOk(); } catch (err) { loginFail(); throw err; }
          dlg.close();
        }
        else if (tab === 'up') {
          const res = await store.signUp({ name, username, email: mail, password: pass, captchaToken: cap.get() });
          if (res.needsConfirmation) {
            dlg.querySelector('.dlg').innerHTML = `<h2>Revisa el correu</h2><p>T’hem enviat un enllaç a <b>${esc(mail)}</b>. Obre’l per confirmar el compte i ja podràs entrar.</p><div class="row"><button class="btn" id="okC">D’acord</button></div>`;
            $('#okC').addEventListener('click', () => dlg.close());
          } else dlg.close();
        } else {
          await store.resetPassword(mail, cap.get());
          dlg.querySelector('.dlg').innerHTML = `<h2>Revisa el correu</h2><p>Si hi ha un compte amb <b>${esc(mail)}</b>, hi rebràs un enllaç per canviar la contrasenya.</p><div class="row"><button class="btn" id="okC">D’acord</button></div>`;
          $('#okC').addEventListener('click', () => dlg.close());
        }
      } catch (err) { cap.reset(); showLErr(errText(err)); }
    });
  });
}
/* ---------------- Avantatges → Establiments ----------------
   Fitxes de botigues i locals amb un descompte per a la comunitat. La fitxa és pública;
   el codi només arriba (des de la base de dades) a les persones registrades. */
let shopsCache = [];
const shopF = { q: '', tag: '', prov: '', limit: 12, allTags: false };
// Paraules clau: en minúscules, sense símbols, màxim 8 i de 2 a 30 caràcters
const normTags = (v) => [...new Set(String(v || '').split(',').map((t) => t.trim().toLowerCase().replace(/\s+/g, ' ')).filter((t) => /^[a-zà-öø-ÿ0-9·'’ -]{2,30}$/.test(t)))].slice(0, 8);
async function loadShops(my) {
  let list = [];
  try { list = await store.listShops(!!active() || isAdmin()); } catch (e) { if (my === seq && !isAdmin() && /PGRST205|42P01/.test(String(e?.code))) { $('#shopList').innerHTML = '<div class="empty">Aviat hi trobaràs establiments amb avantatges.</div>'; return; } if (my === seq) $('#shopList').innerHTML = `<div class="empty">No s’han pogut carregar els establiments. ${esc(errText(e))}</div>`; return; }
  if (my !== seq || !$('#shopList')) return;
  shopsCache = list;
  // Paraules clau (de més a menys fets servir) i províncies presents
  const tagN = new Map(); list.forEach((x) => (x.tags || []).forEach((t) => tagN.set(t, (tagN.get(t) || 0) + 1)));
  const tags = [...tagN.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ca')).map(([t]) => t);
  const provN = (p) => list.filter((x) => x.province === p).length;
  const provs = PROV;
  if (shopF.tag && !tagN.has(shopF.tag)) shopF.tag = '';
  if (shopF.prov && !provs.includes(shopF.prov)) shopF.prov = '';
  const tools = list.length > 0;
  $('#shopList').innerHTML = `${isAdmin() ? '<div class="shops-admin"><button type="button" class="btn" id="shopAdd">➕ Afegeix un establiment</button></div>' : ''}
    ${list.length ? `${tools ? `<div class="shop-tools">
        <input class="search" id="shQ" type="search" placeholder="Cerca per nom, població o avantatge" value="${esc(shopF.q)}" aria-label="Cerca establiments">
        <span class="sel${shopF.prov ? ' on' : ''}" id="shProvW"><select id="shProv" aria-label="Filtra per província"><option value="">Totes les províncies</option>${provs.map((p) => `<option value="${esc(p)}" ${shopF.prov === p ? 'selected' : ''} ${provN(p) ? '' : 'disabled'}>${esc(p)} (${provN(p)})</option>`).join('')}</select></span>
      </div>
      ${tags.length ? `<div class="chips shop-tagbar" role="group" aria-label="Filtra per tipus"><button type="button" class="chip" data-shtag="" aria-pressed="${!shopF.tag}">Tots</button>${tags.map((t, i) => `<button type="button" class="chip${i >= 10 && !shopF.allTags ? ' more-tag' : ''}" data-shtag="${esc(t)}" aria-pressed="${shopF.tag === t}" ${i >= 10 && !shopF.allTags && shopF.tag !== t ? 'hidden' : ''}>${esc(t.charAt(0).toUpperCase() + t.slice(1))} <small>${tagN.get(t)}</small></button>`).join('')}${tags.length > 10 && !shopF.allTags ? `<button type="button" class="chip ghost" id="shAllTags">+ ${tags.length - 10} més</button>` : ''}</div>` : ''}
      <p class="adm-count" id="shCount" aria-live="polite"></p>` : ''}
      <div class="shop-grid" id="shGrid"></div>
      <div class="shop-more"><button type="button" class="btn ghost" id="shMore" hidden></button></div>`
    : '<div class="empty">Aviat hi trobaràs botigues i establiments amb descomptes per a la comunitat.</div>'}`;
  const draw = () => {
    const q = normTxt(shopF.q);
    const f = list.filter((x) => (!shopF.tag || (x.tags || []).includes(shopF.tag)) && (!shopF.prov || x.province === shopF.prov)
      && (!q || normTxt([x.name, x.town, x.province, x.benefit, x.description, ...(x.tags || [])].join(' ')).includes(q)));
    const shown = f.slice(0, shopF.limit);
    if ($('#shGrid')) $('#shGrid').innerHTML = shown.map(shopCard).join('') || '<div class="empty">Cap establiment coincideix amb la cerca o el filtre.</div>';
    if ($('#shCount')) $('#shCount').textContent = f.length === list.length ? `${fmtNum(list.length)} establiments` : `${fmtNum(f.length)} de ${fmtNum(list.length)} establiments`;
    const m = $('#shMore'); if (m) { m.hidden = f.length <= shown.length; m.textContent = `Mostra’n més (${fmtNum(f.length - shown.length)})`; }
  };
  if (list.length) draw();
  let qt; $('#shQ')?.addEventListener('input', (e) => { shopF.q = e.target.value; shopF.limit = 12; clearTimeout(qt); qt = setTimeout(draw, 150); });
  $('#shProv')?.addEventListener('change', (e) => { shopF.prov = e.target.value; $('#shProvW')?.classList.toggle('on', !!shopF.prov); shopF.limit = 12; draw(); });
  $('#shMore')?.addEventListener('click', () => { shopF.limit += 12; draw(); });
  $('#shAllTags')?.addEventListener('click', (e) => { shopF.allTags = true; $$('.shop-tagbar .more-tag').forEach((b) => { b.hidden = false; }); e.currentTarget.remove(); });
  $('#shopAdd')?.addEventListener('click', () => openShopForm(null));
  $('#shopList').onclick = async (e) => {
    const tg = e.target.closest('[data-shtag]');
    if (tg) { shopF.tag = tg.dataset.shtag; shopF.limit = 12; $$('[data-shtag]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shtag === shopF.tag))); draw(); return; }
    const c = e.target.closest('[data-shopcopy]');
    if (c) {
      const code = c.parentElement.querySelector('code');
      try { await navigator.clipboard.writeText(code.textContent); toast('Codi copiat.'); }
      catch (err) { const sel = getSelection(); const rg = document.createRange(); rg.selectNodeContents(code); sel.removeAllRanges(); sel.addRange(rg); toast('Selecciona’l i copia’l.'); }
      return;
    }
    if (e.target.closest('[data-shoplogin]')) { openLogin(); return; }
    const ed = e.target.closest('[data-shopedit]'); if (ed) { openShopForm(shopsCache.find((x) => x.id === ed.dataset.shopedit)); return; }
    const del = e.target.closest('[data-shopdel]');
    if (del) {
      const x = shopsCache.find((y) => y.id === del.dataset.shopdel);
      if (!await confirmDlg(`Vols esborrar l’establiment «${x.name}»? No es pot desfer.`, 'Esborra’l')) return;
      try { await store.deleteShop(x.id, x.imagePath); toast('Establiment esborrat.'); loadShops(seq); } catch (err) { toast(errText(err)); }
    }
  };
}
// Programació dels avantatges: visible des de / fins a (data i hora locals)
const fromLocalInput = (v) => { if (!v) return null; const d = new Date(v); return isNaN(d) ? undefined : d.toISOString(); };
function winState(x) {
  const now = Date.now(), a = x.startsAt ? new Date(x.startsAt).getTime() : null, b = x.endsAt ? new Date(x.endsAt).getTime() : null;
  if (a && a > now) return { k: 'soon', html: `<span class="wchip soon">⏳ Programat: es publicarà el ${esc(longDate(x.startsAt))}</span>` };
  if (b && b <= now) return { k: 'ended', html: `<span class="wchip ended">⌛ Retirat automàticament el ${esc(longDate(x.endsAt))}</span>` };
  return { k: 'live', html: b ? `<span class="wchip live">🗓️ Vàlid fins al ${esc(longDate(x.endsAt))}</span>` : '' };
}
const winFields = (pre, v) => `<fieldset class="win-set"><legend>📅 Programació (opcional)</legend>
  <div class="row2"><div class="field"><label for="${pre}From">Es publica el</label><input type="datetime-local" id="${pre}From" value="${v.startsAt ? esc(toLocalInput(new Date(v.startsAt))) : ''}"></div>
  <div class="field"><label for="${pre}To">Es retira el</label><input type="datetime-local" id="${pre}To" value="${v.endsAt ? esc(toLocalInput(new Date(v.endsAt))) : ''}"></div></div>
  <p class="hint">Deixa-ho en blanc per publicar-ho ara mateix i sense data de final. Fora d’aquest període només ho veu l’administració.</p></fieldset>`;
const readWin = (pre) => {
  const a = fromLocalInput($(`#${pre}From`).value), b = fromLocalInput($(`#${pre}To`).value);
  if (a === undefined || b === undefined) return { err: 'Revisa les dates de la programació.' };
  if (a && b && new Date(b) <= new Date(a)) return { err: 'La data de retirada ha de ser posterior a la de publicació.' };
  if (b && new Date(b) <= new Date() && !a) return { err: 'La data de retirada ja ha passat.' };
  return { startsAt: a, endsAt: b };
};
function shopCard(x) {
  const place = [x.town, x.province].filter(Boolean).filter((t, i, l) => l.indexOf(t) === i).join(' · ');
  const web = safeUrl(x.web);
  const addr = [x.address, x.town].filter(Boolean).join(', ');
  const ini = esc((x.name || '?').trim().slice(0, 1).toUpperCase());
  let codeBox;
  if (active() || isAdmin()) {
    codeBox = x.code ? `<div class="shop-code"><span class="perk-l">El teu codi</span><div class="perk-code"><code>${esc(x.code)}</code><button type="button" class="btn ghost small" data-shopcopy>Copia</button></div>${x.how ? `<p class="shop-how">${esc(x.how)}</p>` : ''}</div>`
      : x.how ? `<div class="shop-code"><span class="perk-l">Com aconseguir-lo</span><p class="shop-how">${esc(x.how)}</p></div>` : '';
  } else if (ME) {
    codeBox = '<div class="shop-lock">🔒 El teu compte està bloquejat i no pot veure els codis.</div>';
  } else {
    codeBox = '<div class="shop-lock"><span>🔒 El codi només el veuen les persones registrades.</span><button type="button" class="btn small" data-shoplogin>Entra o registra’t</button></div>';
  }
  return `<article class="shop${x.active && winState(x).k === 'live' ? '' : ' is-off'}">
    <div class="shop-pic">${x.image ? `<img src="${esc(safeImg(x.image))}" alt="" loading="lazy" decoding="async">` : `<span class="shop-ini" aria-hidden="true">${ini}</span>`}</div>
    <div class="shop-body">
      ${x.active ? '' : '<span class="st blocked">Amagat</span>'}${(() => { const w = winState(x); return w.k === 'live' || isAdmin() ? w.html : ''; })()}
      <h3>${esc(x.name)}</h3>
      ${place ? `<p class="shop-place">📍 ${esc(place)}</p>` : ''}
      <p class="shop-benefit">🎁 ${esc(x.benefit)}</p>
      ${x.description ? `<p class="shop-desc">${esc(x.description)}</p>` : ''}
      ${codeBox}
      <div class="shop-links">${addr ? `<a href="${esc(mapsLink(addr))}" target="_blank" rel="noopener">Com arribar-hi</a>` : ''}${web ? `<a href="${esc(web)}" target="_blank" rel="noopener">Web</a>` : ''}</div>
      ${isAdmin() ? `<div class="shop-adm"><button type="button" class="btn ghost small" data-shopedit="${esc(x.id)}">✏️ Edita</button><button type="button" class="btn danger small" data-shopdel="${esc(x.id)}">🗑️ Esborra</button></div>` : ''}
    </div></article>`;
}
function openShopForm(x) {
  const v = x || { name: '', benefit: '', description: '', town: '', province: '', address: '', web: '', code: '', how: '', image: '', imagePath: '', active: true };
  let blob = null;
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg"><button type="button" class="dlg-x" id="dlgX" aria-label="Tanca">×</button><h2>${x ? 'Edita l’establiment' : 'Nou establiment'}</h2>
    <form id="shopF" novalidate>
      ${field('shN', 'Nom de l’establiment', 'text', `maxlength="80" required value="${esc(v.name)}"`)}
      ${field('shB', 'Avantatge (curt)', 'text', `maxlength="120" required placeholder="10% de descompte en recanvis" value="${esc(v.benefit)}"`)}
      <div class="field"><label for="shD">Descripció (opcional)</label><textarea id="shD" maxlength="1000" style="min-height:90px" placeholder="Què és, què hi trobaràs, horaris…">${esc(v.description)}</textarea></div>
      <div class="row2">${field('shT', 'Població', 'text', `maxlength="80" value="${esc(v.town)}"`)}
        <div class="field"><label for="shP">Província</label><select id="shP"><option value="">—</option>${PROV.map((p) => `<option ${v.province === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div></div>
      ${field('shA', 'Adreça (opcional, per a «Com arribar-hi»)', 'text', `maxlength="160" value="${esc(v.address)}"`)}
      ${field('shW', 'Web (opcional, ha de començar per https://)', 'url', `maxlength="300" placeholder="https://" value="${esc(v.web)}"`)}
      <div class="field"><label for="shK">Paraules clau (separades per comes, fins a 8)</label><input id="shK" maxlength="260" placeholder="tallers, botigues, cafès i restaurants…" value="${esc((v.tags || []).join(', '))}">
        ${(() => { const all = [...new Set(shopsCache.flatMap((s) => s.tags || []))].sort((a, b) => a.localeCompare(b, 'ca')); return all.length ? `<div class="tag-sugg"><span class="hint">Ja fetes servir:</span> ${all.map((t) => `<button type="button" class="chip small" data-addtag="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>` : ''; })()}
        <p class="hint">Serveixen per filtrar la llista. Fes servir sempre les mateixes paraules (per exemple «tallers», no «taller» en un i «tallers» en un altre).</p></div>
      <fieldset class="shop-secret"><legend>🔒 Només per a persones registrades</legend>
        ${field('shC', 'Codi o cupó (opcional)', 'text', `maxlength="60" placeholder="GRAVELCAT10" value="${esc(v.code)}"`)}
        <div class="field"><label for="shH">Com fer-lo servir (opcional)</label><textarea id="shH" maxlength="400" style="min-height:60px" placeholder="Ensenya’l a la botiga o fes-lo servir a la botiga en línia.">${esc(v.how)}</textarea></div>
      </fieldset>
      <div class="field"><label>Imatge o logotip (opcional)</label>
        <div class="shop-imgrow"><span class="shop-pic sm" id="shImgPrev">${v.image ? `<img src="${esc(safeImg(v.image))}" alt="">` : '<span class="shop-ini">?</span>'}</span>
        <label class="btn ghost small filebtn">Tria una imatge<input type="file" id="shImg" accept="image/*" hidden></label></div></div>
      ${winFields('sh', v)}
      <label class="check"><input type="checkbox" id="shOn" ${v.active ? 'checked' : ''}><span>Visible a l’apartat Avantatges</span></label>
      <p class="err" id="lErr" hidden></p>
      <div class="row" style="justify-content:flex-end"><button class="btn" type="submit">${x ? 'Desa els canvis' : 'Afegeix l’establiment'}</button></div>
    </form></div>`;
  if (!dlg.open) dlg.showModal();
  $('#dlgX').addEventListener('click', () => dlg.close());
  $$('[data-addtag]').forEach((b) => b.addEventListener('click', () => { const cur = normTags($('#shK').value); if (!cur.includes(b.dataset.addtag)) $('#shK').value = [...cur, b.dataset.addtag].join(', '); b.disabled = true; }));
  $('#shImg').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { blob = await compressImage(f, 400, 400); $('#shImgPrev').innerHTML = `<img src="${URL.createObjectURL(blob)}" alt="">`; } catch (err) { showLErr('No s’ha pogut llegir la imatge.'); }
  });
  $('#shopF').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = { name: $('#shN').value.trim(), benefit: $('#shB').value.trim(), description: $('#shD').value.trim(), town: $('#shT').value.trim(), province: $('#shP').value,
      address: $('#shA').value.trim(), web: $('#shW').value.trim(), code: $('#shC').value.trim(), how: $('#shH').value.trim(), active: $('#shOn').checked, imagePath: v.imagePath || '',
      tags: normTags($('#shK').value), hadTags: !!(v.tags && v.tags.length) };
    const rawTags = $('#shK').value.split(',').map((t) => t.trim()).filter(Boolean);
    if (rawTags.length > 8) { showLErr('Com a màxim 8 paraules clau.'); $('#shK').focus(); return; }
    if (rawTags.length !== d.tags.length && rawTags.length <= 8) { showLErr('Alguna paraula clau no és vàlida: fes servir lletres, números i espais (de 2 a 30 caràcters), sense repetir-ne.'); $('#shK').focus(); return; }
    if (d.name.length < 2) { showLErr('Escriu el nom de l’establiment.'); $('#shN').focus(); return; }
    if (d.benefit.length < 2) { showLErr('Explica breument quin avantatge hi ha.'); $('#shB').focus(); return; }
    if (d.web && !safeUrl(d.web)) { showLErr('La web ha de començar per https://'); $('#shW').focus(); return; }
    const w = readWin('sh'); if (w.err) { showLErr(w.err); return; }
    Object.assign(d, { startsAt: w.startsAt, endsAt: w.endsAt, hadWindow: !!(v.startsAt || v.endsAt) });
    busy(e.submitter, async () => {
      try {
        let uploaded = null;
        if (blob) { uploaded = await store.uploadImage(blob); d.imagePath = uploaded; }
        await store.saveShop(d, x?.id);
        if (uploaded && v.imagePath) store.removeImage(v.imagePath).catch(() => {});
        dlg.close(); toast(x ? 'Establiment actualitzat.' : 'Establiment afegit.'); loadShops(seq);
      } catch (err) { showLErr(errText(err)); }
    });
  });
  $('#shN').focus();
}
/* ---------------- Avantatges de la sortida ----------------
   Esdeveniments amb empreses i entitats: codis de descompte, enllaços o condicions especials.
   Només l’administració els activa i els edita, i només els veuen les persones
   registrades (la base de dades no els envia a ningú més). */
const PERK_KINDS = [['code', 'Codi de descompte'], ['link', 'Enllaç (botó)'], ['text', 'Text']];
const PERK_PH = {
  code: ['Codi de descompte (10 %)', 'GRAVELCAT10'],
  link: ['Inscripció amb descompte', 'https://…'],
  text: ['Avituallament', 'Cafè gratuït al punt de sortida'],
};
function perksHTML(r) {
  if (r.perks && active()) {
    const p = r.perks;
    const items = p.items.map((it, i) => {
      if (it.kind === 'code') return `<div class="perk"><span class="perk-l">${esc(it.label)}</span><div class="perk-code"><code>${esc(it.value)}</code><button type="button" class="btn ghost small" data-copyperk="${i}">Copia</button></div></div>`;
      if (it.kind === 'link') { const u = safeUrl(it.value); return u ? `<a class="btn block" href="${esc(u)}" target="_blank" rel="noopener sponsored">${esc(it.label)}</a>` : ''; }
      return `<div class="perk"><span class="perk-l">${esc(it.label)}</span><p>${esc(it.value)}</p></div>`;
    }).join('');
    const w = winState(p);
    return `<div class="card perks${w.k === 'live' ? '' : ' off'}"><span class="perk-flag">Només per a la comunitat</span>${w.html}<h2>${esc(p.title)}</h2>
      ${p.partner ? `<p class="perk-by">Amb la col·laboració de <b>${esc(p.partner)}</b></p>` : ''}
      <div class="perk-list">${items}</div>${p.note ? `<p class="perk-note">${esc(p.note)}</p>` : ''}
      ${isAdmin() ? '<button type="button" class="btn ghost small" id="editPerks">Edita els avantatges</button>' : ''}</div>`;
  }
  if (r.hasPerks && !r.cancelled && !ME) {
    return `<div class="card perks teaser"><span class="perk-flag">Només per a la comunitat</span><h2>Avantatges</h2>
      <p>Aquesta sortida té avantatges per a les persones registrades, com descomptes o condicions especials.</p>
      <button type="button" class="btn block" id="needLogin3">Entra o registra’t per veure’ls</button></div>`;
  }
  if (isAdmin()) {
    return `<div class="card perks off"><h2>Avantatges</h2>
      <p class="muted">Codis de descompte, enllaços o condicions especials d’un esdeveniment. Només els veuran les persones registrades.</p>
      <button type="button" class="btn ghost small" id="editPerks">Activa els avantatges</button></div>`;
  }
  return '';
}
function openPerks(r) {
  dlg.onclose = null;
  const p = r.perks || { title: 'Avantatges per a la comunitat', partner: '', note: '', items: [{ kind: 'code', label: '', value: '' }] };
  let items = p.items.map((x) => ({ ...x }));
  dlg.innerHTML = `<div class="dlg perks-dlg"><button type="button" class="dlg-x" id="dlgX" aria-label="Tanca">×</button>
    <h2>Avantatges</h2><p>Només els veuran les persones registrades. Les persones que no hagin entrat només veuran que la sortida en té.</p>
    <form id="pkF" novalidate>
      ${field('pkTitle', 'Títol de l’apartat', 'text', 'maxlength="80"')}
      ${field('pkPartner', 'Empresa o entitat col·laboradora (opcional)', 'text', 'maxlength="80"')}
      <div class="field"><label for="pkNote">Condicions o nota (opcional)</label><textarea id="pkNote" maxlength="600" style="min-height:80px" placeholder="Vàlid fins al…, un sol ús per persona…"></textarea></div>
      ${winFields('pk', p)}
      <h3 class="pk-h">Elements</h3>
      <div id="pkRows"></div>
      <button type="button" class="btn ghost small" id="pkAdd">+ Afegeix un element</button>
      <p class="hint" style="margin-top:8px">Els codis surten amb un botó per copiar-los i els enllaços, com un botó. Fins a 8 elements.</p>
      <p class="err" id="lErr" hidden></p>
      <div class="row" style="justify-content:space-between">${r.perks ? '<button type="button" class="btn danger" id="pkOff">Desactiva</button>' : '<span></span>'}<button class="btn" type="submit">Desa</button></div>
    </form></div>`;
  $('#pkTitle').value = p.title; $('#pkPartner').value = p.partner || ''; $('#pkNote').value = p.note || '';
  const read = () => { items = $$('.perk-row', dlg).map((row) => ({ kind: row.querySelector('[data-f=kind]').value, label: row.querySelector('[data-f=label]').value, value: row.querySelector('[data-f=value]').value })); };
  const draw = () => {
    $('#pkRows').innerHTML = items.map((it, i) => `<div class="perk-row">
      <select data-f="kind" aria-label="Tipus de l’element ${i + 1}">${PERK_KINDS.map(([k, l]) => `<option value="${k}"${it.kind === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <input type="text" data-f="label" maxlength="60" aria-label="Nom de l’element ${i + 1}" placeholder="${esc(PERK_PH[it.kind][0])}" value="${esc(it.label)}">
      <input type="text" data-f="value" maxlength="400" aria-label="Valor de l’element ${i + 1}" placeholder="${esc(PERK_PH[it.kind][1])}" value="${esc(it.value)}"${it.kind === 'link' ? ' inputmode="url"' : ''}>
      <button type="button" class="linkbtn" data-del="${i}">Treu</button></div>`).join('') || '<p class="muted" style="margin:0 0 10px">Encara no hi ha cap element.</p>';
    $('#pkAdd').hidden = items.length >= 8;
    $$('[data-del]', dlg).forEach((b) => b.addEventListener('click', () => { read(); items.splice(Number(b.dataset.del), 1); draw(); }));
    $$('[data-f=kind]', dlg).forEach((sel) => sel.addEventListener('change', () => { read(); draw(); }));
  };
  draw();
  if (!dlg.open) dlg.showModal();
  $('#dlgX').addEventListener('click', () => dlg.close());
  $('#pkAdd').addEventListener('click', () => { read(); items.push({ kind: 'code', label: '', value: '' }); draw(); $$('.perk-row [data-f=label]', dlg).pop()?.focus(); });
  $('#pkOff')?.addEventListener('click', async () => {
    if (!(await confirmDlg('Els avantatges d’aquesta sortida es deixaran de mostrar i s’esborraran.', 'Desactiva'))) return openPerks(r);
    try { await store.savePerks(r.id, null); toast('Avantatges desactivats.'); route(true); } catch (err) { toast(errText(err)); }
  });
  $('#pkF').addEventListener('submit', (e) => {
    e.preventDefault(); $('#lErr').hidden = true; read();
    const title = $('#pkTitle').value.trim(), partner = $('#pkPartner').value.trim(), note = $('#pkNote').value.trim();
    const list = items.map((it) => ({ kind: it.kind, label: it.label.trim(), value: it.value.trim() })).filter((it) => it.label || it.value);
    if (!title) return showLErr('Posa un títol a l’apartat.');
    if (!list.length && !note) return showLErr('Afegeix almenys un element o una nota.');
    for (const it of list) {
      if (!it.label || !it.value) return showLErr('Cada element necessita un nom i un valor.');
      if (it.kind === 'link' && !/^https:\/\/[^\s<>"]+$/.test(it.value)) return showLErr(`L’enllaç «${it.label}» ha de començar per https://`);
    }
    const w = readWin('pk'); if (w.err) return showLErr(w.err);
    busy(e.submitter, async () => {
      try { await store.savePerks(r.id, { title, partner, note, items: list, startsAt: w.startsAt, endsAt: w.endsAt, hadWindow: !!(p.startsAt || p.endsAt) }); dlg.close(); toast(w.startsAt && new Date(w.startsAt) > new Date() ? 'Avantatges programats.' : 'Avantatges desats.'); route(true); }
      catch (err) { showLErr(errText(err)); }
    });
  });
}
/* ---------------- Moderació ---------------- */
function viewsHTML(v) {
  const days = v.days || [], max = Math.max(1, ...days.map((d) => d.views));
  const bars = days.length ? `<svg class="vspark" viewBox="0 0 ${days.length * 6} 20" aria-hidden="true">${days.map((d, i) => `<rect x="${i * 6}" y="${20 - Math.max(1, (d.views / max) * 20)}" width="4" height="${Math.max(1, (d.views / max) * 20)}" rx="1"><title>${esc(d.day)}: ${d.views}</title></rect>`).join('')}</svg>` : '';
  return `${bars}<b>${fmtNum(v.total)}</b> visites · ${fmtNum(v.last7)} els últims 7 dies · ${fmtNum(v.today)} avui`;
}
function openReject(r) {
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg"><button type="button" class="dlg-x" id="dlgX" aria-label="Tanca">×</button><h2>Rebutja la sortida</h2>
    <p>No es publicarà. Avisarem ${esc(orgName(r))} per correu amb el motiu, i si edita la sortida es tornarà a revisar.</p>
    <form id="rjF" novalidate><div class="field"><label for="rjNote">Motiu (opcional, el veurà qui l’organitza)</label><textarea id="rjNote" maxlength="500" style="min-height:90px" placeholder="Falta el punt de sortida, el track no és accessible…"></textarea></div>
    <p class="err" id="lErr" hidden></p><div class="row" style="justify-content:flex-end"><button class="btn danger" type="submit">Rebutja</button></div></form></div>`;
  if (!dlg.open) dlg.showModal();
  $('#dlgX').addEventListener('click', () => dlg.close());
  $('#rjF').addEventListener('submit', (e) => {
    e.preventDefault();
    busy(e.submitter, async () => {
      try { await store.reviewRide(r.id, false, $('#rjNote').value.trim()); dlg.close(); toast('Sortida rebutjada. S’ha avisat qui l’organitza.'); route(true); refreshPending(); }
      catch (err) { showLErr(errText(err)); }
    });
  });
}
// Avís al menú de l'administració amb les sortides pendents de revisió
async function refreshPending() {
  if (!isAdmin()) return;
  const n = await store.pendingCount().catch(() => 0);
  $$('#nav a[href="#administracio"], #menu a[href="#administracio"]').forEach((a) => {
    a.querySelector('.nbadge')?.remove();
    if (n > 0) a.insertAdjacentHTML('beforeend', ` <span class="nbadge" title="${n} sortides pendents de revisió">${n}</span>`);
  });
}

/* Contrasenyes i intents d’entrada.
   La protecció de veritat és al servidor (límits de Supabase per IP i la verificació de Cloudflare a cada intent);
   això només evita contrasenyes febles i fa esperar qui s’equivoca molts cops seguits. */
const COMMON_PASS = /^(1234567890|0123456789|contrasenya\d*|password\d*|qwerty\w*|gravel\w*|catalunya\d*|bicicleta\d*|ciclisme\d*|barcelona\d*|abc123\w*|iloveyou\d*|admin\d*)$/i;
function weakPass(p, mail = '', user = '') {
  if (p.length < 10) return 'La contrasenya ha de tenir almenys 10 caràcters.';
  if (p.length > 72) return 'La contrasenya pot tenir com a màxim 72 caràcters.';
  if (!/[a-zà-ÿ]/i.test(p) || !/\d/.test(p)) return 'La contrasenya ha de tenir lletres i números.';
  const low = p.toLowerCase(), local = String(mail).split('@')[0].toLowerCase();
  if (COMMON_PASS.test(p) || /^(.)\1+$/.test(p) || (local.length > 3 && low.includes(local)) || (user && user.length > 3 && low.includes(String(user).toLowerCase())))
    return 'Aquesta contrasenya és massa fàcil d’endevinar. Tria’n una altra.';
  return '';
}
const LOGIN_KEY = 'gc-login-fails';
function loginState() { try { return JSON.parse(localStorage.getItem(LOGIN_KEY)) || { n: 0, t: 0 }; } catch (e) { return { n: 0, t: 0 }; } }
function loginWait() { const st = loginState(); if (st.n < 5) return 0; const left = Math.ceil((st.t + Math.min(300, 30 * 2 ** (st.n - 5)) * 1000 - Date.now()) / 1000); return left > 0 ? left : 0; }
function loginFail() { const st = loginState(); try { localStorage.setItem(LOGIN_KEY, JSON.stringify({ n: Date.now() - st.t > 36e5 ? 1 : st.n + 1, t: Date.now() })); } catch (e) { /* res */ } }
function loginOk() { try { localStorage.removeItem(LOGIN_KEY); } catch (e) { /* res */ } }

function showLErr(m) { const e = $('#lErr'); if (e) { e.textContent = m; e.hidden = false; } }
function openNewPassword() {
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg"><h2>Contrasenya nova</h2><p>Tria una contrasenya nova per al teu compte.</p>
    <form id="npF" novalidate>${field('np', 'Contrasenya nova', 'password', 'autocomplete="new-password" minlength="10"')}<p class="err" id="lErr" hidden></p>
    <div class="row"><button class="btn" type="submit">Desa la contrasenya</button></div></form></div>`;
  if (!dlg.open) dlg.showModal();
  $('#npF').addEventListener('submit', (e) => {
    e.preventDefault(); const p = $('#np').value;
    { const w = weakPass(p, ME?.email || '', ME?.username || ''); if (w) return showLErr(w); }
    busy(e.submitter, async () => {
      try { await store.setPassword(p); dlg.close(); toast('Contrasenya desada.'); }
      catch (err) {
        if (store.reauthenticate && (err?.code === 'reauthentication_needed' || /reauthentication.*(needed|required)/i.test(String(err?.message || '')))) {
          try { await store.reauthenticate(); askReauthCode(p); } catch (e2) { showLErr(errText(e2)); }
        } else showLErr(errText(err));
      }
    });
  });
}
// Segon pas del canvi de contrasenya: codi de 6 xifres enviat al correu
function askReauthCode(p) {
  dlg.onclose = null;
  dlg.innerHTML = `<div class="dlg"><h2>Confirma que ets tu</h2>
    <p>Per seguretat, t’hem enviat un codi al correu del compte. Escriu-lo per desar la contrasenya nova. El codi caduca en pocs minuts.</p>
    <form id="raF" novalidate>${mfaCodeField('raCode')}<p class="err" id="lErr" hidden></p>
    <div class="row"><button type="button" class="btn ghost" id="raAgain">Torna a enviar el codi</button><button class="btn" type="submit">Desa la contrasenya</button></div></form></div>`;
  if (!dlg.open) dlg.showModal();
  setTimeout(() => $('#raCode')?.focus(), 60);
  $('#raAgain').addEventListener('click', (e) => busy(e.currentTarget, async () => {
    try { await store.reauthenticate(); toast('T’hem enviat un codi nou.'); } catch (err) { showLErr(errText(err)); }
  }));
  $('#raF').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = $('#raCode').value.replace(/\s/g, '');
    if (!/^\d{6}$/.test(code)) { showLErr('Escriu les 6 xifres del codi.'); return; }
    busy(e.submitter, async () => {
      try { await store.setPassword(p, code); dlg.close(); toast('Contrasenya desada.'); }
      catch (err) { showLErr(/reauthentication|nonce|otp/i.test(`${err?.code} ${err?.message}`) ? 'El codi no és correcte o ha caducat. Demana’n un de nou.' : errText(err)); }
    });
  });
}

/* ---------------- App instal·lable ---------------- */
let installEvt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function setupInstall() {
  const nav = $('#social');
  const a = document.createElement('a'); a.href = '#'; a.id = 'installApp'; a.textContent = 'Instal·la l’app'; a.hidden = true;
  nav.prepend(a);
  const show = () => { if (!isStandalone()) a.hidden = false; };
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; show(); });
  window.addEventListener('appinstalled', () => { a.hidden = true; installEvt = null; toast('App instal·lada.'); });
  if (isIOS()) show();
  a.addEventListener('click', async (e) => {
    e.preventDefault();
    if (installEvt) { installEvt.prompt(); await installEvt.userChoice.catch(() => null); installEvt = null; return; }
    dlg.onclose = null;
    dlg.innerHTML = `<div class="dlg"><button type="button" class="dlg-x" id="dlgX" aria-label="Tanca">×</button><h2>Instal·la l’app</h2>
      <p>${isIOS() ? 'A l’iPhone o l’iPad, des de Safari:' : 'Des del navegador del mòbil:'}</p>
      <ol class="steps">${isIOS()
        ? '<li>Toca el botó <b>Comparteix</b> (el quadrat amb la fletxa cap amunt).</li><li>Tria <b>Afegeix a la pantalla d’inici</b>.</li><li>Toca <b>Afegeix</b>. La icona de Gravel Catalunya apareixerà amb les altres apps.</li>'
        : '<li>Obre el menú del navegador (els tres punts).</li><li>Tria <b>Instal·la l’app</b> o <b>Afegeix a la pantalla d’inici</b>.</li>'}</ol></div>`;
    dlg.showModal(); $('#dlgX').addEventListener('click', () => dlg.close());
  });
}

/* ---------------- Encaminament ---------------- */
let seq = 0;
async function route(keepScroll = false, quiet = false) {
  const my = ++seq;
  document.title = 'Sortides | Gravel Catalunya';
  const h = currentRoute();
  // Si es navega des de l’adreça curta d’una sortida cap a una altra pàgina, es torna a l’adreça normal
  if (location.hash && PRETTY_RE.test(location.pathname)) history.replaceState(history.state, '', BASE + location.hash);
  lastHref = location.href;
  renderHeader();
  if (!quiet && !keepScroll) $('#app').innerHTML = '<div class="loading">Carregant…</div>';
  const y = window.scrollY;
  try {
    let m;
    if ((m = h.match(/^(?:sortida|esdeveniment)-([a-z0-9-]{1,100})$/i))) await detail(m[1].toLowerCase(), my);
    else if (h === 'proposa') await form(null, my);
    else if ((m = h.match(/^edita-([a-z0-9-]{1,100})$/i))) await form(m[1].toLowerCase(), my);
    else if ((m = h.match(/^duplica-([a-z0-9-]{1,100})$/i))) await form(m[1].toLowerCase(), my, true);
    else if (h === 'avantatges' || h === 'colaboracions') await home(my, true);
    else if (h === 'administracio' || h.startsWith('administracio-')) await admin(my, h.slice(14));
    else if (h === 'compte') await account(my);
    else if (h === 'missatges') await messagesPage(my);
    else if ((m = h.match(/^perfil-([a-z0-9_.]{3,20})$/i))) await profile(m[1].toLowerCase(), my);
    else if (h === 'privacitat') { await home(my); if (my === seq) openLegal(); }
    else await home(my);
  } catch (err) {
    if (my !== seq) return;
    $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty"><p>${esc(errText(err))}</p><button class="btn" id="retry">Torna-ho a provar</button></div></div>`;
    $('#retry').addEventListener('click', () => route());
  }
  if (my === seq) window.scrollTo(0, keepScroll ? y : 0);
}

async function init() {
  if (LOAD_FAIL) {
    $('#app').innerHTML = `<div class="wrap" style="padding-top:40px"><div class="empty"><p><b>No s’ha pogut connectar amb el servidor de les sortides.</b></p>
      <p>Comprova la connexió. Si tens un bloquejador de publicitat o una xarxa amb filtres (feina, escola…), pot ser que impedeixi carregar l’app: prova-ho des d’una altra xarxa o desactiva’l per a aquesta pàgina.</p>
      <button class="btn" id="retry">Torna-ho a provar</button></div></div>`;
    $('#retry').addEventListener('click', () => location.reload());
    return;
  }
  // L’app no es pot obrir dins d’una altra web (evita que la incrustin per enganyar clics)
  if (!DEMO && window.top !== window.self) {
    document.body.innerHTML = '<p style="padding:24px;font:16px system-ui">Obre l’app a <a href="https://www.gravelcatalunya.com/sortides/" target="_top">www.gravelcatalunya.com/sortides</a>.</p>';
    return;
  }
  if (CFG.HOME_URL && safeUrl(CFG.HOME_URL)) $('#brand').href = CFG.HOME_URL;
  if (CFG.TOPO_URL && safeUrl(CFG.TOPO_URL)) {
    const t = new Image();
    t.onload = () => { document.documentElement.style.setProperty('--topo-jpg', `url("${CFG.TOPO_URL}")`); document.documentElement.classList.add('topo-ok'); };
    t.src = CFG.TOPO_URL;
  }
  // El logotip ja ve a l’HTML perquè surti de seguida; aquí només es canvia si config.js en diu un altre
  const logo = $('#logo');
  const noLogo = () => { logo.hidden = true; $('#brand').classList.add('nologo'); };
  if (!CFG.LOGO_URL) noLogo();
  else {
    logo.onerror = noLogo;
    if (logo.getAttribute('src') !== CFG.LOGO_URL) logo.src = CFG.LOGO_URL;
    else if (logo.complete && !logo.naturalWidth) noLogo();
  }
  $('#social').innerHTML = (CFG.COMMUNITY_LINKS || []).filter(([, u]) => safeUrl(u)).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('') + '<a href="#privacitat" id="footLegal">Privacitat</a>';
  $('#footLegal').addEventListener('click', (e) => { e.preventDefault(); openLegal(); });
  setupInstall();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !DEMO) navigator.serviceWorker.register('sw.js').catch(() => {});
  $('#menuBtn').addEventListener('click', () => { const o = $('#bar').classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', String(o)); });
  // Supabase torna a avisar «SIGNED_IN» cada cop que la pestanya recupera el focus
  // (per exemple, en tornar de triar un fitxer). Només es redibuixa la pàgina si
  // realment ha canviat la persona connectada; així no es perd el que s’està escrivint.
  store.onAuth(async (ev) => {
    if (ev === 'INITIAL_SESSION' || ev === 'TOKEN_REFRESHED') return;
    if (ev === 'PASSWORD_RECOVERY') openNewPassword();
    if (ev === 'SIGNED_IN' && !(await ensureMfa())) return;
    const before = ME ? `${ME.id}|${ME.role}|${ME.blocked}` : '';
    let next = null;
    try { next = await store.me(); } catch (e) { next = ME; }
    const after = next ? `${next.id}|${next.role}|${next.blocked}` : '';
    ME = next;
    if (before === after && ev !== 'USER_UPDATED') return;
    if (ev === 'SIGNED_IN' && ME && !before) toast(`Hola, ${ME.username}!`);
    if (before === after) { renderHeader(); return; }
    route(true);
  });
  ridesEarly = store.listRides().then((v) => ({ v, t: Date.now() }), (e) => ({ e, t: Date.now() }));
  try { ME = await store.me(); } catch (e) { ME = null; }
  if (ME && !(await ensureMfa())) ME = null;
  if (/[?&](code|error)=/.test(location.search)) setTimeout(() => history.replaceState(null, '', location.pathname + location.hash), 1500);
  // Enrere i endavant: amb l’adreça curta no sempre hi ha «hashchange», per això també s’escolta «popstate»
  const onNav = () => { if (location.href !== lastHref) route(); };
  window.addEventListener('hashchange', onNav);
  window.addEventListener('popstate', onNav);
  route();
}
init();
})();
