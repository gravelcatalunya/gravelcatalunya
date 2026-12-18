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
  const imgUrl = (p) => (p ? sb.storage.from(BUCKET).getPublicUrl(p).data.publicUrl : '');
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  const PAST_DAYS = 120; // sortides passades que es mostren a la portada

  const mapRide = (r) => ({
    id: r.id, slug: r.slug || '', date: r.date, title: r.title, description: r.description || '',
    imagePath: r.image_path, image: imgUrl(r.image_path),
    organizerId: r.organizer_id, organizerName: r.organizer?.username || '',
    track: r.track_url || '', trackSoon: !!r.track_soon, thumb: r.track_thumb || '', start: r.start_place || '', province: r.province,
    level: r.difficulty, count: r.signups_count || 0, cancelled: !!r.cancelled, cancelReason: r.cancel_reason || '',
    km: r.distance_km != null ? Number(r.distance_km) : null, up: r.elevation_gain ?? null,
    gpxPath: r.gpx_path || null, hasPerks: !!r.has_perks,
    gpxUrl: r.gpx_path ? sb.storage.from(GPX).getPublicUrl(r.gpx_path, { download: `${r.slug || 'sortida'}.gpx` }).data.publicUrl : '',
    trackData: r.track_points ? { ...r.track_points, km: Number(r.distance_km) || 0, up: r.elevation_gain || 0 } : null,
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
    async setPassword(password) { ok(await sb.auth.updateUser({ password })); },
    async signOut() { await sb.auth.signOut(); },

    async listRides() {
      const since = new Date(Date.now() - PAST_DAYS * 864e5).toISOString();
      const rows = ok(await sb.from('rides')
        .select('id,slug,cancelled,cancel_reason,date,title,image_path,organizer_id,track_url,start_place,description,track_soon,track_thumb,province,difficulty,signups_count,distance_km,elevation_gain,has_perks,organizer:profiles!rides_organizer_id_fkey(username)')
        .gte('date', since).order('date', { ascending: true }));
      return rows.map(mapRide);
    },
    async getRide(key, loggedIn) {
      const byId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
      const sel = '*,organizer:profiles!rides_organizer_id_fkey(username)';
      let r = ok(await sb.from('rides').select(sel).eq(byId ? 'id' : 'slug', key).maybeSingle());
      // Enllaços d’abans del format curt (6-febrer-2027-…): es busquen per l’identificador antic
      if (!r && !byId) r = ok(await sb.from('rides').select(sel).eq('slug_old', key).maybeSingle());
      if (!r) return null;
      const ride = mapRide(r);
      ride.participants = []; ride.comments = []; ride.perks = null;
      if (loggedIn) {
        const [s, c, pk] = await Promise.all([
          sb.from('signups').select('user_id,created_at,profile:profiles!signups_user_id_fkey(username)').eq('ride_id', r.id).order('created_at'),
          sb.from('comments').select('id,body,created_at,edited_at,user_id,profile:profiles!comments_user_id_fkey(username)').eq('ride_id', r.id).order('created_at'),
          // Avantatges: la base de dades només els torna a persones registrades amb el compte actiu
          sb.from('ride_perks').select('title,partner,note,items').eq('ride_id', r.id).maybeSingle(),
        ]);
        const p = pk.error ? null : pk.data;
        if (p) ride.perks = { title: p.title, partner: p.partner || '', note: p.note || '', items: Array.isArray(p.items) ? p.items : [] };
        ride.participants = ok(s).map((x) => ({ id: x.user_id, name: x.profile?.username || '' }));
        ride.comments = ok(c).map((x) => ({ id: x.id, userId: x.user_id, name: x.profile?.username || '', text: x.body, at: x.created_at, editedAt: x.edited_at }));
      }
      return ride;
    },
    async uploadImage(blob) {
      const { data: { user } } = await sb.auth.getUser();
      const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      ok(await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false }));
      return path;
    },
    async removeImage(path) { if (path) await sb.storage.from(BUCKET).remove([path]); },
    async uploadGpx(text) {
      const { data: { user } } = await sb.auth.getUser();
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.gpx`;
      const blob = new Blob([text], { type: 'application/gpx+xml' });
      ok(await sb.storage.from(GPX).upload(path, blob, { contentType: 'application/gpx+xml', cacheControl: '31536000', upsert: false }));
      return path;
    },
    async removeGpx(path) { if (path) await sb.storage.from(GPX).remove([path]); },
    async adminStats() { return ok(await sb.rpc('admin_stats')); },
    async profileStats(username) { return ok(await sb.rpc('profile_stats', { p_username: username })); },
    async saveRide(d, id, meId) {
      const row = {
        date: new Date(d.date).toISOString(), title: d.title, description: d.description,
        image_path: d.imagePath, organizer_id: d.organizerId, track_url: d.trackSoon ? null : d.track, track_soon: !!d.trackSoon,
        track_thumb: d.trackData ? window.GCTrack.thumbPath(d.trackData) : null,
        start_place: d.start || null, province: d.province, difficulty: d.level,
        track_points: d.trackData ? { pts: d.trackData.pts, loop: !!d.trackData.loop, down: d.trackData.down || 0 } : null,
        distance_km: d.trackData ? d.trackData.km : null,
        elevation_gain: d.trackData ? d.trackData.up : null,
        gpx_path: d.trackData ? d.gpxPath || null : null,
      };
      if (id) return ok(await sb.from('rides').update(row).eq('id', id).select('slug').single()).slug;
      const r = ok(await sb.from('rides').insert(row).select('id,slug').single());
      if (d.organizerId === meId) await sb.from('signups').insert({ ride_id: r.id, user_id: meId });
      return r.slug;
    },
    // Avantatges (només administració). perks = null els desactiva.
    async savePerks(rideId, perks) {
      if (!perks) { ok(await sb.from('ride_perks').delete().eq('ride_id', rideId).select('ride_id')); return; }
      ok(await sb.from('ride_perks').upsert({ ride_id: rideId, title: perks.title, partner: perks.partner || null, note: perks.note || null, items: perks.items }).select('ride_id').single());
    },
    async setCancelled(id, cancelled, reason) {
      ok(await sb.from('rides').update({ cancelled, cancel_reason: cancelled ? (reason || null) : null }).eq('id', id).select('id').single());
    },
    async deleteRide(id, imagePath, gpxPath) {
      ok(await sb.from('rides').delete().eq('id', id));
      try { await this.removeImage(imagePath); await this.removeGpx(gpxPath); } catch (e) { /* els fitxers òrfens no són crítics */ }
    },
    async join(rideId, userId) { ok(await sb.from('signups').insert({ ride_id: rideId, user_id: userId })); },
    async leave(rideId, userId) { ok(await sb.from('signups').delete().eq('ride_id', rideId).eq('user_id', userId)); },
    async addComment(rideId, userId, text) { ok(await sb.from('comments').insert({ ride_id: rideId, user_id: userId, body: text })); },
    async editComment(id, text) { ok(await sb.from('comments').update({ body: text }).eq('id', id).select('id').single()); },
    async deleteComment(id) { ok(await sb.from('comments').delete().eq('id', id)); },
    async adminUsers() {
      return ok(await sb.rpc('admin_list_users')).map((u) => ({
        id: u.id, name: u.name, username: u.username, email: u.email, role: u.role, blocked: u.blocked, rides: Number(u.rides_count) || 0,
      }));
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
