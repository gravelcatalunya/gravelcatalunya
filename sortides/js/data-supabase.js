// Capa de dades connectada a Supabase.
// Totes les funcions retornen dades en el mateix format que data-demo.js.
window.createSupabaseStore = function (cfg) {
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
    auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
  });
  const BUCKET = 'ride-images';
  const GPX = 'ride-gpx';
  // Adreça de tornada dels correus (confirmació i contrasenya): sempre la de l’app,
  // encara que s’estigui mirant una sortida amb l’adreça curta (/sortides/sortida-…)
  const back = () => location.origin + location.pathname.replace(/[^/]*$/, '');
  // Els punts dels tracks es tornen a validar en llegir-los: només números finits i en un rang possible
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const cleanTrack = (t, km, up) => {
    if (!t || typeof t !== 'object' || !Array.isArray(t.pts)) return null;
    const pts = t.pts.slice(0, 2000).filter((p) => Array.isArray(p)).map((p) => [num(p[0]), num(p[1]), num(p[2])])
      .filter((p) => p[0] !== null && p[1] !== null && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180)
      .map((p) => (p[2] === null ? [p[0], p[1]] : [p[0], p[1], Math.max(-500, Math.min(9000, p[2]))]));
    if (pts.length < 2) return null;
    const n = (v) => Math.max(0, Number(v) || 0);
    return { pts, loop: !!t.loop, down: n(t.down), km: n(t.km ?? km), up: n(t.up ?? up) };
  };
  // Ferm calculat amb OpenStreetMap: només metres numèrics de cada categoria
  const cleanSurface = (v) => {
    if (!v || typeof v !== 'object' || !v.total || !Array.isArray(v.tracks)) return null;
    const one = (o) => { const x = {}; for (const k of ['asfalt', 'pista', 'corriol', 'nd']) x[k] = Math.max(0, Number(o?.[k]) || 0); return x; };
    return { at: v.at || null, total: one(v.total), tracks: v.tracks.slice(0, 15).map(one) };
  };
  const LIST_COLS = 'id,slug,cancelled,cancel_reason,date,title,image_path,organizer_id,track_url,start_place,description,track_soon,track_thumb,province,difficulty,signups_count,distance_km,elevation_gain,has_perks,end_day,is_collab,review_status,hidden,organizer:profiles!rides_organizer_id_fkey(username)';
  const slugify = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'track';
  const imgUrl = (p) => (p ? sb.storage.from(BUCKET).getPublicUrl(p).data.publicUrl : '');
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  // Pujades rebutjades per la quota diària de fitxers (o per un compte bloquejat)
  const okUp = (res) => { if (res.error && /row-level security|security policy|403|Unauthorized/i.test(`${res.error.message} ${res.error.statusCode || ''}`)) throw new Error('upload_quota'); return ok(res); };
  const PAST_DAYS = 120; // sortides passades que es mostren a la portada

  const mapRide = (r) => ({
    id: r.id, slug: r.slug || '', date: r.date, title: r.title, description: r.description || '',
    imagePath: r.image_path, image: imgUrl(r.image_path),
    organizerId: r.organizer_id, organizerName: r.organizer?.username || '',
    track: r.track_url || '', trackSoon: !!r.track_soon, trackOnlyHere: !!r.track_only_here, thumb: r.track_thumb || '', start: r.start_place || '', province: r.province,
    level: r.difficulty, count: r.signups_count || 0, cancelled: !!r.cancelled, cancelReason: r.cancel_reason || '',
    km: r.distance_km != null ? Number(r.distance_km) : null, up: r.elevation_gain ?? null,
    gpxPath: r.gpx_path || null, hasPerks: !!r.has_perks, endDate: r.end_day || null, collab: !!r.is_collab,
    // Comentaris: per defecte activats a les sortides i desactivats als esdeveniments (l'administració ho pot canviar a cada fitxa)
    commentsOn: r.comments_on == null ? !r.is_collab : !!r.comments_on,
    reviewStatus: r.review_status || 'published', reviewNote: r.review_note || '', hidden: !!r.hidden,
    gpxUrl: r.gpx_path ? sb.storage.from(GPX).getPublicUrl(r.gpx_path, { download: `${r.slug || 'sortida'}.gpx` }).data.publicUrl : '',
    // Primer track (els km i el desnivell propis van dins de track_points; distance_km és el total de tots els tracks)
    trackData: cleanTrack(r.track_points, r.distance_km, r.elevation_gain),
    trackTitle: r.track_title || '',
    surface: cleanSurface(r.surface), surfaceState: r.surface_state || 'none',
    extraTracks: Array.isArray(r.extra_tracks) ? r.extra_tracks.map((x) => (x && typeof x === 'object' ? { ...cleanTrack(x, x.km, x.up), raw0: x } : null)).filter((x) => x && x.pts.length > 1).map(({ raw0: x, ...t }) => ({
      ...t, title: typeof x.title === 'string' ? x.title.slice(0, 60) : '',
      gpxPath: x.gpx_path || null, gpxUrl: x.gpx_path ? sb.storage.from(GPX).getPublicUrl(x.gpx_path, { download: `${r.slug || 'sortida'}-${slugify(x.title || 'track')}.gpx` }).data.publicUrl : '',
    })) : [],
  });

  return {
    mode: 'supabase',
    async me() {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const rows = ok(await sb.rpc('get_my_profile'));
      const p = Array.isArray(rows) ? rows[0] : rows;
      return p ? { id: p.id, name: p.name, username: p.username, role: p.role, blocked: p.blocked, email: session.user.email,
        notifyProvinces: p.notify_provinces || [], notifyComments: p.notify_comments !== false, since: p.created_at } : null;
    },
    onAuth(cb) { sb.auth.onAuthStateChange((event) => setTimeout(() => cb(event), 0)); },
    async usernameAvailable(u) { return !!ok(await sb.rpc('username_available', { candidate: u })); },
    async signUp({ name, username, email, password, captchaToken }) {
      const data = ok(await sb.auth.signUp({
        email, password,
        options: { captchaToken, emailRedirectTo: back(), data: { name, username, privacy_accepted_at: new Date().toISOString() } },
      }));
      return { needsConfirmation: !data.session };
    },
    async signIn(email, password, captchaToken) { ok(await sb.auth.signInWithPassword({ email, password, options: { captchaToken } })); },
    async resetPassword(email, captchaToken) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: back(), captchaToken })); },
    async updateProfile(id, patch) {
      const MAP = { name: 'name', username: 'username', notifyProvinces: 'notify_provinces', notifyComments: 'notify_comments' };
      const row = {}; Object.keys(patch).forEach((k) => { if (MAP[k]) row[MAP[k]] = patch[k]; });
      const err = (await sb.from('profiles').update(row).eq('id', id)).error;
      if (err) { if (err.code === '23505') throw new Error('username_taken'); throw err; }
    },
    async deleteAccount() {
      const { error } = await sb.rpc('delete_my_account');
      if (error) { if (/last_admin/.test(error.message)) throw new Error('last_admin'); throw error; }
      await sb.auth.signOut();
    },
    // Amb «Secure password change» actiu, si fa estona que s'ha entrat cal un codi enviat per correu (nonce)
    async setPassword(password, nonce = '') { ok(await sb.auth.updateUser(nonce ? { password, nonce } : { password })); },
    async reauthenticate() { ok(await sb.auth.reauthenticate()); },
    async signOut() { await sb.auth.signOut(); },
    // Verificació en dos passos (TOTP). «need» = cal el codi per completar l'entrada.
    async mfaState() {
      const { data, error } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (error || !data) return { enrolled: false, need: false, factorId: null };
      // Els factors es consulten al servidor: si s'ha activat en un altre dispositiu, la sessió d'aquí encara no ho sap
      let factors = null;
      try { const u = await sb.auth.getUser(); if (!u.error) factors = u.data?.user?.factors || []; } catch (e) { /* sense xarxa: es fa servir la sessió */ }
      if (!factors) { const { data: { session } } = await sb.auth.getSession(); factors = session?.user?.factors || []; }
      const f = factors.find((x) => x.factor_type === 'totp' && x.status === 'verified');
      return { enrolled: !!f, need: !!f && data.currentLevel !== 'aal2', factorId: f?.id || null };
    },
    async mfaFactor() {
      const f = ok(await sb.auth.mfa.listFactors());
      return (f.totp || []).find((x) => x.status === 'verified') || null;
    },
    async mfaEnroll() {
      // No s'esborren els intents a mitges (Supabase enviaria un correu de «desactivada» per cada un):
      // els neteja ell mateix quan se'n verifica un. Només si n'hi ha massa, es netegen i es torna a provar.
      const enroll = () => sb.auth.mfa.enroll({ factorType: 'totp', issuer: 'Gravel Catalunya', friendlyName: `Gravel Catalunya ${new Date().toISOString().slice(0, 10)} ${Math.random().toString(36).slice(2, 6)}` });
      let res = await enroll();
      if (res.error && /too_many|maximum number/i.test(`${res.error.code} ${res.error.message}`)) {
        const f = ok(await sb.auth.mfa.listFactors());
        for (const x of (f.all || [])) if (x.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: x.id }).catch(() => null);
        res = await enroll();
      }
      const d = ok(res);
      return { factorId: d.id, qr: d.totp?.qr_code || '', secret: d.totp?.secret || '', uri: d.totp?.uri || '' };
    },
    async mfaVerify(factorId, code) {
      if (!factorId) { const f = ok(await sb.auth.mfa.listFactors()); factorId = (f.totp || []).find((x) => x.status === 'verified')?.id; }
      ok(await sb.auth.mfa.challengeAndVerify({ factorId, code }));
    },
    async mfaCancel() { /* res: l'intent a mitges no s'esborra (vegeu mfaEnroll) */ },
    async mfaDisable(factorId) { ok(await sb.auth.mfa.unenroll({ factorId })); await sb.auth.refreshSession().catch(() => null); },

    async listRides() {
      const since = new Date(Date.now() - PAST_DAYS * 864e5).toISOString();
      const rows = ok(await sb.from('rides').select(LIST_COLS)
        .gte('date', since).order('date', { ascending: true }));
      // La base de dades també torna les pendents o amagades a qui les pot veure (organització i administració),
      // però al calendari només hi surten les publicades
      return rows.map(mapRide).filter((r) => r.reviewStatus === 'published' && !r.hidden);
    },
    // Panell de moderació: pendents, rebutjades i amagades
    async moderation() {
      const rows = ok(await sb.from('rides').select(LIST_COLS + ',review_note,reviewed_at')
        .or('review_status.neq.published,hidden.eq.true').order('date', { ascending: true }));
      return rows.map(mapRide);
    },
    // Les meves sortides pendents o rebutjades (El meu compte)
    async myUnpublished(userId) {
      const rows = ok(await sb.from('rides').select(LIST_COLS + ',review_note').eq('organizer_id', userId)
        .neq('review_status', 'published').order('date', { ascending: true }));
      return rows.map(mapRide);
    },
    async pendingCount() { try { return ok(await sb.rpc('admin_pending_count')) || 0; } catch (e) { return 0; } },
    async reviewRide(id, approve, note) {
      ok(await sb.from('rides').update({ review_status: approve ? 'published' : 'rejected', review_note: approve ? null : (note || null) }).eq('id', id).select('id').single());
    },
    async setHidden(id, hidden) {
      const r = ok(await sb.from('rides').update({ hidden: !!hidden }).eq('id', id).select('hidden').single());
      if (!!r.hidden !== !!hidden) throw new Error('Només l’administració pot canviar-ho.');
    },
    // Visites (només administració). Les compta la base de dades, sense dades de qui visita.
    async trackView(id) { try { await sb.rpc('track_view', { rid: id }); } catch (e) { /* no és crític */ } },
    async rideViews(id) { const rows = ok(await sb.rpc('admin_ride_views', { rid: id })); return rows[0] || { total: 0, last7: 0, today: 0, days: [] }; },
    async allViews() { const rows = ok(await sb.rpc('admin_ride_views')); return Object.fromEntries(rows.map((x) => [x.ride_id, x])); },
    // Filtre de comentaris
    async listWords() { return ok(await sb.from('moderation_words').select('word').order('word')).map((x) => x.word); },
    async addWord(w) { ok(await sb.from('moderation_words').insert({ word: w })); },
    async removeWord(w) { ok(await sb.from('moderation_words').delete().eq('word', w)); },
    async getRide(key, loggedIn) {
      const byId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
      const sel = '*,organizer:profiles!rides_organizer_id_fkey(username)';
      let r = ok(await sb.from('rides').select(sel).eq(byId ? 'id' : 'slug', key).maybeSingle());
      // Enllaços d’abans del format curt (6-febrer-2027-…): es busquen per l’identificador antic
      // Enllaços amb un identificador anterior (format antic o data canviada)
      if (!r && !byId) r = ok(await sb.from('rides').select(sel).contains('slug_aliases', [key]).limit(1).maybeSingle());
      if (!r) return null;
      const ride = mapRide(r);
      ride.participants = []; ride.comments = []; ride.perks = null;
      if (loggedIn) {
        const [s, c, pk] = await Promise.all([
          sb.from('signups').select('user_id,created_at,absent,profile:profiles!signups_user_id_fkey(username)').eq('ride_id', r.id).order('created_at')
            // Si encara no s'ha executat la migració de les medalles, es llegeixen sense l'assistència
            .then((res) => (res.error?.code === '42703' ? sb.from('signups').select('user_id,created_at,profile:profiles!signups_user_id_fkey(username)').eq('ride_id', r.id).order('created_at') : res)),
          sb.from('comments').select('id,body,created_at,edited_at,user_id,parent_id,profile:profiles!comments_user_id_fkey(username)').eq('ride_id', r.id).order('created_at')
            // Si encara no s'ha executat la migració de les respostes, es llegeixen sense
            .then((res) => (res.error?.code === '42703' ? sb.from('comments').select('id,body,created_at,edited_at,user_id,profile:profiles!comments_user_id_fkey(username)').eq('ride_id', r.id).order('created_at') : res)),
          // Avantatges: la base de dades només els torna a persones registrades amb el compte actiu
          sb.from('ride_perks').select('title,partner,note,items,starts_at,ends_at').eq('ride_id', r.id).maybeSingle()
            .then((res) => (res.error?.code === '42703' ? sb.from('ride_perks').select('title,partner,note,items').eq('ride_id', r.id).maybeSingle() : res)),
        ]);
        const p = pk.error ? null : pk.data;
        if (p) ride.perks = { title: p.title, partner: p.partner || '', note: p.note || '', items: Array.isArray(p.items) ? p.items : [], startsAt: p.starts_at || null, endsAt: p.ends_at || null };
        ride.participants = ok(s).map((x) => ({ id: x.user_id, name: x.profile?.username || '', absent: !!x.absent }));
        // Sense la columna de respostes (migració pendent) no s'ofereix el botó de respondre
        ride.noReplies = !!(c.data && c.data.length && !('parent_id' in c.data[0]));
        ride.comments = ok(c).map((x) => ({ id: x.id, parentId: x.parent_id || null, userId: x.user_id, name: x.profile?.username || '', text: x.body, at: x.created_at, editedAt: x.edited_at }));
        // Medalles de l'any de cada persona (icona 🏅 al costat del nom). Si falla o estan desactivades, no surt res.
        ride.medalCounts = {};
        const ids = [...new Set([...ride.participants.map((x) => x.id), ...ride.comments.map((x) => x.userId)].filter(Boolean))].slice(0, 300);
        if (ids.length) {
          const mc = await sb.rpc('medal_counts', { p_ids: ids });
          if (!mc.error) (mc.data || []).forEach((x) => { ride.medalCounts[x.user_id] = x.medals; });
        }
      }
      return ride;
    },
    async uploadImage(blob) {
      const { data: { user } } = await sb.auth.getUser();
      const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      okUp(await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false }));
      return path;
    },
    async removeImage(path) { if (path) await sb.storage.from(BUCKET).remove([path]); },
    async uploadGpx(text) {
      const { data: { user } } = await sb.auth.getUser();
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.gpx`;
      const blob = new Blob([text], { type: 'application/gpx+xml' });
      okUp(await sb.storage.from(GPX).upload(path, blob, { contentType: 'application/gpx+xml', cacheControl: '31536000', upsert: false }));
      return path;
    },
    async removeGpx(path) { if (path) await sb.storage.from(GPX).remove([path]); },
    // period: '12m' (últims 12 mesos), un any ('2026') o 'all' (des del principi)
    async adminStats(period = '12m') { return ok(await sb.rpc('admin_stats', { period })); },
    // Campana de notificacions (només les pròpies; les crea la base de dades)
    async notifCounts() { return ok(await sb.rpc('notif_counts')); },
    async notifList(limit = 40) {
      return ok(await sb.from('notifications').select('id,kind,title,actor,link,info,created_at,read_at').order('id', { ascending: false }).limit(limit))
        .map((x) => ({ id: x.id, kind: x.kind, title: x.title, actor: x.actor, link: x.link, info: x.info || {}, at: x.created_at, read: !!x.read_at }));
    },
    async notifRead(ids = null, kind = null) { ok(await sb.rpc('notif_read', { p_ids: ids, p_kind: kind })); },
    async medalsCheck() { return ok(await sb.rpc('medals_check')); },
    // Missatges de les sortides on estic inscrit/a o que organitzo (la base de dades només deixa llegir aquests)
    async myRideMessages(meId) {
      const [s, o] = await Promise.all([sb.from('signups').select('ride_id').eq('user_id', meId), sb.from('rides').select('id').eq('organizer_id', meId)]);
      const ids = [...new Set([...ok(s).map((x) => x.ride_id), ...ok(o).map((x) => x.id)])].slice(0, 300);
      if (!ids.length) return [];
      return ok(await sb.from('ride_messages').select('id,at,ride_id,ride_title,sender_name,sender_role,subject,body,ride:rides(slug,title,date)').in('ride_id', ids).order('id', { ascending: false }).limit(200))
        .map((x) => ({ id: x.id, at: x.at, rideId: x.ride_id, slug: x.ride?.slug || '', rideTitle: x.ride?.title || x.ride_title, rideDate: x.ride?.date || null,
          sender: x.sender_name, role: x.sender_role, subject: x.subject, body: x.body }));
    },
    // Medalles de l'any (calculades a la base de dades) i correccions manuals de l'administració
    async userMedals(username, year = null) { return ok(await sb.rpc('user_medals', { p_username: username, p_year: year })); },
    async adjustMedal(username, year, code, progress) { ok(await sb.rpc('medal_adjust', { p_username: username, p_year: year, p_code: code, p_progress: progress })); },
    async setMedal(username, year, code, state, note = null) { ok(await sb.rpc('medal_set', { p_username: username, p_year: year, p_code: code, p_state: state, p_note: note })); },
    // Assistència: només qui organitza o l'administració, i un cop començada la sortida (ho comprova la base de dades)
    async setAbsent(rideId, userId, absent) {
      const r = ok(await sb.from('signups').update({ absent: !!absent }).eq('ride_id', rideId).eq('user_id', userId).select('user_id'));
      if (!r.length) throw new Error('No permès.');
    },
    async profileStats(username) { return ok(await sb.rpc('profile_stats', { p_username: username })); },
    async saveRide(d, id, meId) {
      const row = {
        date: new Date(d.date).toISOString(), end_day: d.endDate || null, title: d.title, description: d.description,
        image_path: d.imagePath, organizer_id: d.organizerId, track_url: d.trackSoon || d.trackOnlyHere ? null : d.track, track_soon: !!d.trackSoon, track_only_here: !!d.trackOnlyHere,
        track_thumb: d.trackData ? window.GCTrack.thumbPath(d.trackData) : null,
        start_place: d.start || null, province: d.province, difficulty: d.level,
        track_points: d.trackData ? { pts: d.trackData.pts, loop: !!d.trackData.loop, down: d.trackData.down || 0, km: d.trackData.km, up: d.trackData.up || 0 } : null,
        gpx_path: d.trackData ? d.gpxPath || null : null,
        track_title: d.trackData && d.trackTitle ? d.trackTitle : null,
        ...(typeof d.collab === 'boolean' ? { is_collab: d.collab } : {}),
        ...(typeof d.hidden === 'boolean' ? { hidden: d.hidden } : {}),   // només l’administració (la base de dades ho comprova)
        extra_tracks: d.trackData ? (d.extraTracks || []).map((x) => ({ title: x.title, pts: x.pts, loop: !!x.loop, down: x.down || 0, km: x.km, up: x.up || 0, gpx_path: x.gpxPath || null })) : [],
        // Total de tots els tracks (és el que surt a les targetes i a les estadístiques)
        distance_km: d.trackData ? Math.round([d.trackData, ...(d.extraTracks || [])].reduce((n, x) => n + (Number(x.km) || 0), 0) * 10) / 10 : null,
        elevation_gain: d.trackData ? [d.trackData, ...(d.extraTracks || [])].reduce((n, x) => n + (Number(x.up) || 0), 0) : null,
        ...(d.trackData && d.surface ? { surface: d.surface } : {}),   // ferm calculat al navegador (la base de dades en comprova el format)
      };
      // Si a la base de dades encara li falta alguna migració recent (columna nova), es torna a provar
      // sense les columnes noves que no fan falta per a aquesta sortida
      const send = async (x) => (id ? sb.from('rides').update(x).eq('id', id).select('id,slug').single() : sb.from('rides').insert(x).select('id,slug').single());
      let res = await send(row);
      if (res.error?.code === 'PGRST204' && !row.track_only_here) {
        const { track_only_here, surface, ...rest } = row;
        res = await send(rest);
      }
      const r = ok(res);
      if (id) return r.slug;
      if (d.organizerId === meId && !d.collab) await sb.from('signups').insert({ ride_id: r.id, user_id: meId });
      return r.slug;
    },
    // Avantatges (només administració). perks = null els desactiva.
    async savePerks(rideId, perks) {
      if (!perks) { ok(await sb.from('ride_perks').delete().eq('ride_id', rideId).select('ride_id')); return; }
      ok(await sb.from('ride_perks').upsert({ ride_id: rideId, title: perks.title, partner: perks.partner || null, note: perks.note || null, items: perks.items,
        ...(perks.startsAt || perks.endsAt || perks.hadWindow ? { starts_at: perks.startsAt || null, ends_at: perks.endsAt || null } : {}) }).select('ride_id').single());
    },
    async setCollab(id, collab) {
      const r = ok(await sb.from('rides').update({ is_collab: !!collab }).eq('id', id).select('is_collab').single());
      if (!!r.is_collab !== !!collab) throw new Error('Només l’administració pot canviar-ho.');
    },
    async setComments(id, on) {
      const r = ok(await sb.from('rides').update({ comments_on: !!on }).eq('id', id).select('comments_on').single());
      if (!!r.comments_on !== !!on) throw new Error('Només l’administració pot canviar-ho.');
    },
    async setCancelled(id, cancelled, reason) {
      ok(await sb.from('rides').update({ cancelled, cancel_reason: cancelled ? (reason || null) : null }).eq('id', id).select('id').single());
    },
    async deleteRide(id, imagePath, gpxPath, extraGpx = []) {
      // Si la base de dades no ho permet (hi ha gent apuntada), no s'esborra res i no dona error: es comprova
      if (!ok(await sb.from('rides').delete().eq('id', id).select('id')).length) throw new Error('delete_denied');
      try { await this.removeImage(imagePath); await this.removeGpx(gpxPath); for (const g of extraGpx) await this.removeGpx(g); } catch (e) { /* els fitxers òrfens no són crítics */ }
    },
    async join(rideId, userId) { ok(await sb.from('signups').insert({ ride_id: rideId, user_id: userId })); },
    async leave(rideId, userId) { ok(await sb.from('signups').delete().eq('ride_id', rideId).eq('user_id', userId)); },
    async addComment(rideId, userId, text, parentId = null) { ok(await sb.from('comments').insert({ ride_id: rideId, user_id: userId, body: text, ...(parentId ? { parent_id: parentId } : {}) })); },
    async editComment(id, text) { ok(await sb.from('comments').update({ body: text }).eq('id', id).select('id').single()); },
    async deleteComment(id) { ok(await sb.from('comments').delete().eq('id', id)); },
    // Persones interessades en esdeveniments (només l'administració ho pot consultar)
    async adminInterestCounts(ids) {
      if (!ids.length) return {};
      const { data, error } = await sb.rpc('admin_interest_counts', { p_ids: ids.slice(0, 300) });
      if (error) return {};
      return Object.fromEntries((data || []).map((x) => [x.ride_id, Number(x.n) || 0]));
    },
    async adminUsers() {
      return ok(await sb.rpc('admin_list_users')).map((u) => ({
        id: u.id, name: u.name, username: u.username, email: u.email, role: u.role, blocked: u.blocked, rides: Number(u.rides_count) || 0,
        signups: Number(u.signups_count) || 0, since: u.created_at, lastSignIn: u.last_sign_in_at || null, mfa: !!u.mfa,
      }));
    },
    async adminMfaReset(id) { ok(await sb.rpc('admin_mfa_reset', { p_user: id })); },
    async adminMedalsOverview(year) {
      return ok(await sb.rpc('admin_medals_overview', { p_year: year })).map((x) => ({
        id: x.user_id, username: x.username, name: x.name, earned: Number(x.earned) || 0,
        medals: Object.fromEntries((x.medals || []).map((m) => [m.code, { goal: Number(m.goal) || 0, progress: Number(m.progress) || 0, earned: !!m.earned, override: m.override || null }])),
      }));
    },
    // Panell: totes les sortides publicades (també les passades i les amagades), per cercar i filtrar
    async adminRides() {
      const rows = ok(await sb.from('rides').select(LIST_COLS).eq('review_status', 'published').order('date', { ascending: false }).limit(5000));
      return rows.map(mapRide);
    },
    // Inscrits amb nom i correu (només administració; la base de dades ho deixa anotat a l'historial)
    async adminRideSignups(id) {
      return ok(await sb.rpc('admin_ride_signups', { rid: id })).map((x) => ({ username: x.username, name: x.name, email: x.email, at: x.signed_up_at }));
    },
    async noteExport(what) { try { await sb.rpc('admin_note_export', { what }); } catch (e) { /* no és crític */ } },
    // Missatge per correu a les persones apuntades (administració o qui organitza). Torna quantes el rebran.
    async messageRide(id, subject, body) { return Number(ok(await sb.rpc('ride_message', { rid: id, subj: subject, msg: body }))) || 0; },
    // Còpia dels missatges enviats a les persones inscrites (la base de dades només els torna a l'administració)
    async adminMessages(before = null, limit = 40) {
      let q = sb.from('ride_messages').select('id,at,ride_id,ride_title,sender_name,sender_role,subject,body,recipients,ride:rides(slug)').order('id', { ascending: false }).limit(limit);
      if (before) q = q.lt('id', before);
      return ok(await q).map((x) => ({ id: x.id, at: x.at, rideId: x.ride_id, slug: x.ride?.slug || x.ride_id || '', rideTitle: x.ride_title, sender: x.sender_name, role: x.sender_role,
        subject: x.subject, body: x.body, recipients: x.recipients }));
    },
    async adminLog(before = null, limit = 60) {
      let q = sb.from('admin_log').select('id,at,actor_name,action,target_kind,target_id,target_label,detail').order('id', { ascending: false }).limit(limit);
      if (before) q = q.lt('id', before);
      return ok(await q).map((x) => ({ id: x.id, at: x.at, actor: x.actor_name, action: x.action, kind: x.target_kind, targetId: x.target_id, label: x.target_label, detail: x.detail || {} }));
    },
    // ---------- Ajustos de l'app (només l'administració els pot canviar) ----------
    async getSetting(key) { const { data, error } = await sb.from('app_settings').select('value').eq('key', key).maybeSingle(); if (error) throw error; return data?.value || null; },
    async setSetting(key, value) { ok(await sb.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() })); },
    // ---------- Establiments (Avantatges) ----------
    // La fitxa és pública; el codi només el retorna la base de dades a persones registrades
    async listShops(withCodes = false) {
      const base = 'id,name,benefit,description,town,province,address,web,image_path,active,sort';
      let res = await sb.from('shops').select(base + ',starts_at,ends_at,tags').order('sort').order('name');
      if (res.error?.code === '42703') res = await sb.from('shops').select(base + ',starts_at,ends_at').order('sort').order('name');   // falta la migració de les paraules clau
      if (res.error?.code === '42703') res = await sb.from('shops').select(base).order('sort').order('name');   // falta la migració de la programació
      const rows = ok(res);
      let codes = {};
      if (withCodes) {
        const c = await sb.from('shop_codes').select('shop_id,code,how');
        if (!c.error) (c.data || []).forEach((x) => { codes[x.shop_id] = { code: x.code, how: x.how }; });
      }
      return rows.map((x) => ({ id: x.id, name: x.name, benefit: x.benefit, description: x.description, town: x.town, province: x.province, address: x.address,
        web: x.web || '', imagePath: x.image_path || '', image: imgUrl(x.image_path), active: x.active, startsAt: x.starts_at || null, endsAt: x.ends_at || null, tags: Array.isArray(x.tags) ? x.tags : [], code: codes[x.id]?.code || '', how: codes[x.id]?.how || '' }));
    },
    async saveShop(d, id) {
      const row = { name: d.name, benefit: d.benefit, description: d.description, town: d.town, province: d.province, address: d.address,
        web: d.web || null, image_path: d.imagePath || null, active: d.active, sort: d.sort || 0,
        ...(d.startsAt || d.endsAt || d.hadWindow ? { starts_at: d.startsAt || null, ends_at: d.endsAt || null } : {}),
        ...(d.tags && d.tags.length ? { tags: d.tags } : d.hadTags ? { tags: [] } : {}) };
      const send = (r) => (id ? sb.from('shops').update(r).eq('id', id).select('id').single() : sb.from('shops').insert(r).select('id').single());
      let res = await send(row);
      if (res.error?.code === 'PGRST204' && 'tags' in row) { const { tags, ...rest } = row; res = await send(rest); }   // falta la migració de les paraules clau
      const saved = ok(res);
      ok(await sb.from('shop_codes').upsert({ shop_id: saved.id, code: d.code || '', how: d.how || '' }));
      return saved.id;
    },
    async deleteShop(id, imagePath) {
      if (!ok(await sb.from('shops').delete().eq('id', id).select('id')).length) throw new Error('delete_denied');
      try { await this.removeImage(imagePath); } catch (e) { /* no és crític */ }
    },
    async saveSurface(id, surface) { ok(await sb.from('rides').update({ surface }).eq('id', id)); },
    async surfacePending() { return ok(await sb.from('rides').select('id').in('surface_state', ['pending', 'error']).limit(60)).map((x) => x.id); },
    async systemStatus() {
      const [st, sf] = await Promise.all([sb.rpc('admin_system_status'), sb.rpc('admin_surface_status')]);
      return { ...ok(st), surface: sf.error ? null : sf.data };
    },
    async adminDeleteUser(id) {
      const { error } = await sb.rpc('admin_delete_user', { target: id });
      if (error) { if (/target_admin|self_delete/.test(error.message)) throw new Error(error.message.match(/target_admin|self_delete/)[0]); throw error; }
    },
    async adminSetUser(id, patch) {
      ok(await sb.rpc('admin_set_user', { target: id, new_role: patch.role ?? null, new_blocked: patch.blocked ?? null }));
    },
  };
};
