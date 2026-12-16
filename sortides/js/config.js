// Configuració de l’app de sortides de Gravel Catalunya.
// Les dues claus de Supabase es troben a: Project Settings > API.
// La clau «anon public» es pot publicar: la seguretat la donen les regles de schema.sql.
// Si SUPABASE_URL és buit, l’app funciona en mode demostració (dades al navegador).
window.GC_CONFIG = {
  SUPABASE_URL: 'https://xivxawgnakqsdnqvqjfa.supabase.co',          // p. ex. 'https://abcdefgh.supabase.co'
  SUPABASE_ANON_KEY: 'sb_publishable_F_M60igrwViOESHpb0JaFw_iCZVP4WP',     // la clau llarga «anon public»
  LOGO_URL: 'https://www.gravelcatalunya.com/img/logo.png',
  TOPO_URL: 'https://www.gravelcatalunya.com/img/topo.jpg',   // fons de corbes de nivell
  HOME_URL: 'https://www.gravelcatalunya.com/',               // on porta el logotip
  EMBED_MAP: true,           // mostra el mapa de Google Maps del punt de sortida a la fitxa
  REAL_MAP: true,            // mapa real d’OpenStreetMap sota el track a la fitxa
  TILE_URL: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  PRIVACY_URL: '',           // buit = la pàgina de privacitat de l’app (#privacitat)
  CONTACT_EMAIL: '',         // correu per a qüestions de privacitat (surt a la política); buit = formulari de la web
  TURNSTILE_SITE_KEY: '0x4AAAAAAGy-2p0tzj0bBbXY',    // clau pública (site key) de Cloudflare Turnstile; buida = sense verificació
  COMMUNITY_LINKS: [
    ['Strava', 'https://www.strava.com/clubs/640698'],
    ['Komoot', 'https://www.komoot.com/es-es/user/2075181927542'],
    ['Telegram', 'https://t.me/gravelcatalunya'],
    ['Instagram', 'https://www.instagram.com/gravelcatalunya'],
  ],
};
