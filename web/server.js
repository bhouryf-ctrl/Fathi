/* Triza — version web (V4) : un compte par tailleur, ses données séparées des autres.
   Sert l'application de l'atelier (le même code que l'app Android : ruban-craie-android/app/src/main/assets/www)
   et une API JSON. Données dans PostgreSQL (DATABASE_URL).

   Variables d'environnement :
     DATABASE_URL     connexion PostgreSQL (obligatoire)
     ADMIN_EMAIL      e-mail du compte administrateur (vous : création des comptes tailleurs)
     ADMIN_PASSWORD   mot de passe de l'administrateur, utilisé seulement s'il n'existe pas encore
     PORT             port HTTP (Render le fournit)
     WWW_DIR          dossier de l'application (par défaut : celui de l'app Android)
     ESSAI_JOURS      durée de l'essai gratuit d'un nouveau compte (par défaut 14) */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {Pool} = require('pg');

const PORT = +process.env.PORT || 3000;
const WWW = path.resolve(process.env.WWW_DIR || path.join(__dirname, '..', 'ruban-craie-android', 'app', 'src', 'main', 'assets', 'www'));
const PUB = path.join(__dirname, 'public');
const ESSAI = +process.env.ESSAI_JOURS || 14;
const COLS = new Set(['atelier', 'clients', 'mesures', 'modeles', 'tissus', 'rouleaux', 'mouvements', 'commandes', 'patrons', 'rdv', 'retouches']);
const SESSION_JOURS = 30;

const ssl = process.env.DATABASE_URL && !/localhost|127\.0\.0\.1|\/tmp|host=\//.test(process.env.DATABASE_URL) && process.env.PGSSL !== 'off' ? {rejectUnauthorized: false} : false;
const db = new Pool({connectionString: process.env.DATABASE_URL, ssl, max: 5});
const q = (text, params) => db.query(text, params);

// ---------- schéma ----------
async function migrer() {
  await q(`create table if not exists faty_ateliers (
    id text primary key, nom text not null, statut text not null default 'essai', essai_fin timestamptz,
    cree timestamptz not null default now(), notes text not null default '')`);
  await q(`create table if not exists faty_users (
    id text primary key, atelier_id text references faty_ateliers(id) on delete cascade, email text not null unique,
    hash text not null, role text not null default 'tailleur', cree timestamptz not null default now(), derniere_connexion timestamptz)`);
  await q(`create table if not exists faty_sessions (
    hash text primary key, user_id text not null references faty_users(id) on delete cascade, expire timestamptz not null)`);
  await q(`create table if not exists faty_donnees (
    atelier_id text not null references faty_ateliers(id) on delete cascade, col text not null, data jsonb not null,
    version int not null default 1, maj timestamptz not null default now(), primary key (atelier_id, col))`);
  await q(`create table if not exists faty_photos (
    atelier_id text not null references faty_ateliers(id) on delete cascade, cle text not null, mime text not null,
    data bytea not null, primary key (atelier_id, cle))`);
  const {ADMIN_EMAIL: em, ADMIN_PASSWORD: pw} = process.env;
  if (em && pw) {
    const mail = em.trim().toLowerCase(), empreinte = sha('faty-admin:' + mail + ':' + pw);
    await q(`create table if not exists faty_reglages (cle text primary key, valeur text not null)`);
    const r = await q('select id from faty_users where email = $1', [mail]);
    const avant = (await q(`select valeur from faty_reglages where cle = 'admin_env'`)).rows[0];
    if (!r.rowCount) { await q(`insert into faty_users (id, email, hash, role) values ($1, $2, $3, 'admin')`, [uid('u'), mail, await hacher(pw)]); console.log('Compte administrateur créé :', mail); }
    else if (!avant || avant.valeur !== empreinte) {
      // ADMIN_PASSWORD a changé dans l'hébergeur : il remplace le mot de passe de l'administrateur (secours en cas d'oubli)
      await q(`update faty_users set hash = $2, role = 'admin' where id = $1`, [r.rows[0].id, await hacher(pw)]);
      await q('delete from faty_sessions where user_id = $1', [r.rows[0].id]);
      console.log('Mot de passe administrateur réinitialisé depuis ADMIN_PASSWORD :', mail);
    }
    await q(`insert into faty_reglages (cle, valeur) values ('admin_env', $1) on conflict (cle) do update set valeur = $1`, [empreinte]);
  }
  // compte tailleur de démonstration (DEMO_EMAIL, DEMO_PASSWORD) : un atelier actif pour essayer l'application
  const {DEMO_EMAIL: de, DEMO_PASSWORD: dp} = process.env;
  if (de && dp) {
    const mail = de.trim().toLowerCase();
    const r = await q('select id from faty_users where email = $1', [mail]);
    if (!r.rowCount) {
      const id = uid('at');
      await q(`insert into faty_ateliers (id, nom, statut, notes) values ($1, 'Atelier de démonstration', 'actif', 'compte de démonstration')`, [id]);
      await q(`insert into faty_users (id, atelier_id, email, hash) values ($1, $2, $3, $4)`, [uid('u'), id, mail, await hacher(dp)]);
      console.log('Compte de démonstration créé :', mail);
    }
  }
}

// ---------- outils ----------
const uid = p => p + crypto.randomBytes(9).toString('base64url');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
function hacher(mdp) {
  return new Promise((ok, ko) => { const sel = crypto.randomBytes(16); crypto.scrypt(mdp, sel, 64, {N: 16384, r: 8, p: 1}, (e, k) => e ? ko(e) : ok('scrypt$' + sel.toString('hex') + '$' + k.toString('hex'))); });
}
function verifier(mdp, h) {
  return new Promise(ok => {
    const [algo, sel, ref] = String(h).split('$'); if (algo !== 'scrypt') return ok(false);
    crypto.scrypt(mdp, Buffer.from(sel, 'hex'), 64, {N: 16384, r: 8, p: 1}, (e, k) => ok(!e && crypto.timingSafeEqual(k, Buffer.from(ref, 'hex'))));
  });
}
const mdpValide = m => typeof m === 'string' && m.length >= 8 && m.length <= 200;
const emailValide = e => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200;

function envoyer(res, code, obj, entetes = {}) {
  const b = Buffer.from(JSON.stringify(obj));
  res.writeHead(code, {'Content-Type': 'application/json; charset=utf-8', 'Content-Length': b.length, 'Cache-Control': 'no-store', ...entetes});
  res.end(b);
}
const erreur = (res, code, msg) => envoyer(res, code, {erreur: msg});
function lireCorps(req, max) {
  return new Promise((ok, ko) => {
    const parts = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > max) { ko(Object.assign(new Error('Envoi trop volumineux.'), {code: 413})); req.destroy(); } else parts.push(c); });
    req.on('end', () => ok(Buffer.concat(parts))); req.on('error', ko);
  });
}
async function json(req, max = 8 << 20) { const b = await lireCorps(req, max); try { return JSON.parse(b.toString('utf8') || '{}'); } catch (e) { throw Object.assign(new Error('Requête illisible.'), {code: 400}); } }
const cookies = req => Object.fromEntries(String(req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(x => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
const securise = req => req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
const cookieSession = (req, val, age) => `faty_s=${val}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${securise(req) ? '; Secure' : ''}`;

// limite des essais de connexion : 8 échecs par quart d'heure, par adresse IP
const echecs = new Map();
const ip = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
function bloque(req) { const e = echecs.get(ip(req)); return e && e.n >= 8 && Date.now() - e.t < 15 * 60e3; }
function echec(req) { const k = ip(req), e = echecs.get(k); if (!e || Date.now() - e.t > 15 * 60e3) echecs.set(k, {n: 1, t: Date.now()}); else e.n++; }

async function session(req) {
  const t = cookies(req).faty_s; if (!t || t.length > 100) return null;
  const r = await q(`select u.id, u.email, u.role, u.atelier_id, a.nom, a.statut, a.essai_fin from faty_sessions s join faty_users u on u.id = s.user_id
    left join faty_ateliers a on a.id = u.atelier_id where s.hash = $1 and s.expire > now()`, [sha(t)]);
  return r.rows[0] || null;
}
// l'atelier peut-il travailler ? (abonnement actif, ou essai en cours)
function acces(u) {
  if (!u.atelier_id) return 'Ce compte n\'a pas d\'atelier.';
  if (u.statut === 'actif') return '';
  if (u.statut === 'essai' && (!u.essai_fin || new Date(u.essai_fin) > new Date())) return '';
  return u.statut === 'suspendu' ? 'Votre abonnement est suspendu. Contactez-nous pour le réactiver.' : 'Votre période d\'essai est terminée. Contactez-nous pour vous abonner.';
}
const moi = u => ({email: u.email, role: u.role, atelier: u.atelier_id ? {id: u.atelier_id, nom: u.nom, statut: u.statut, essaiFin: u.essai_fin} : null, acces: u.role === 'admin' && !u.atelier_id ? '' : acces(u)});

// ---------- API ----------
const routes = [];
const route = (m, re, f, opt = {}) => routes.push({m, re, f, ...opt});

route('GET', /^\/healthz$/, async (req, res) => { await q('select 1'); envoyer(res, 200, {ok: true}); }, {public: true});

route('POST', /^\/api\/connexion$/, async (req, res) => {
  if (bloque(req)) return erreur(res, 429, 'Trop d\'essais. Réessayez dans un quart d\'heure.');
  const {email, mdp} = await json(req, 10e3);
  const r = await q('select id, hash from faty_users where email = $1', [String(email || '').trim().toLowerCase()]);
  const u = r.rows[0];
  if (!u || !(await verifier(String(mdp || ''), u.hash))) { echec(req); return erreur(res, 401, 'E-mail ou mot de passe incorrect.'); }
  const t = crypto.randomBytes(32).toString('base64url');
  await q(`insert into faty_sessions (hash, user_id, expire) values ($1, $2, now() + interval '${SESSION_JOURS} days')`, [sha(t), u.id]);
  await q('update faty_users set derniere_connexion = now() where id = $1', [u.id]);
  await q('delete from faty_sessions where expire < now()');
  envoyer(res, 200, {ok: true}, {'Set-Cookie': cookieSession(req, t, SESSION_JOURS * 86400)});
}, {public: true});

route('POST', /^\/api\/deconnexion$/, async (req, res) => {
  const t = cookies(req).faty_s; if (t) await q('delete from faty_sessions where hash = $1', [sha(t)]);
  envoyer(res, 200, {ok: true}, {'Set-Cookie': cookieSession(req, '', 0)});
}, {public: true});

route('GET', /^\/api\/moi$/, async (req, res, u) => envoyer(res, 200, moi(u)));

route('POST', /^\/api\/motdepasse$/, async (req, res, u) => {
  const {ancien, nouveau} = await json(req, 10e3);
  const r = await q('select hash from faty_users where id = $1', [u.id]);
  if (!(await verifier(String(ancien || ''), r.rows[0].hash))) return erreur(res, 400, 'Mot de passe actuel incorrect.');
  if (!mdpValide(nouveau)) return erreur(res, 400, 'Le nouveau mot de passe doit faire au moins 8 caractères.');
  await q('update faty_users set hash = $1 where id = $2', [await hacher(nouveau), u.id]);
  const t = cookies(req).faty_s; await q('delete from faty_sessions where user_id = $1 and hash <> $2', [u.id, sha(t)]);
  envoyer(res, 200, {ok: true});
});

route('GET', /^\/api\/donnees$/, async (req, res, u) => {
  const r = await q('select col, data, version from faty_donnees where atelier_id = $1', [u.atelier_id]);
  const donnees = {}, versions = {};
  r.rows.forEach(x => { donnees[x.col] = x.data; versions[x.col] = x.version; });
  envoyer(res, 200, {donnees, versions});
}, {atelier: true});

route('PUT', /^\/api\/donnees\/([a-z]+)$/, async (req, res, u, [, col]) => {
  if (!COLS.has(col)) return erreur(res, 404, 'Collection inconnue.');
  const {version, data} = await json(req, 20 << 20);
  if (col === 'atelier' ? (typeof data !== 'object' || Array.isArray(data) || !data) : !Array.isArray(data)) return erreur(res, 400, 'Données invalides.');
  if (col === 'atelier') data.id = u.atelier_id; // un atelier ne peut pas changer d'identifiant
  const v = +version || 0, txt = JSON.stringify(data);
  const r = v === 0
    ? await q(`insert into faty_donnees (atelier_id, col, data) values ($1, $2, $3::jsonb) on conflict do nothing returning version`, [u.atelier_id, col, txt])
    : await q(`update faty_donnees set data = $3::jsonb, version = version + 1, maj = now() where atelier_id = $1 and col = $2 and version = $4 returning version`, [u.atelier_id, col, txt, v]);
  if (!r.rowCount) return erreur(res, 409, 'Ces données ont été modifiées sur un autre appareil.');
  envoyer(res, 200, {version: r.rows[0].version});
}, {atelier: true});

const CLE = /^[A-Za-z0-9_-]{1,64}$/;
route('GET', /^\/api\/photos$/, async (req, res, u) => {
  const r = await q('select cle from faty_photos where atelier_id = $1', [u.atelier_id]);
  envoyer(res, 200, {cles: r.rows.map(x => x.cle)});
}, {atelier: true, lecture: true});
route('PUT', /^\/api\/photos\/([^/]+)$/, async (req, res, u, [, cle]) => {
  if (!CLE.test(cle)) return erreur(res, 400, 'Nom de photo invalide.');
  const mime = String(req.headers['content-type'] || '');
  if (!/^image\/(jpeg|png|webp)$/.test(mime)) return erreur(res, 415, 'Format de photo non accepté (JPEG, PNG ou WebP).');
  const b = await lireCorps(req, 6 << 20);
  await q(`insert into faty_photos (atelier_id, cle, mime, data) values ($1, $2, $3, $4) on conflict (atelier_id, cle) do update set mime = $3, data = $4`, [u.atelier_id, cle, mime, b]);
  envoyer(res, 200, {ok: true});
}, {atelier: true});
route('GET', /^\/api\/photos\/([^/]+)$/, async (req, res, u, [, cle]) => {
  const r = await q('select mime, data from faty_photos where atelier_id = $1 and cle = $2', [u.atelier_id, cle]);
  if (!r.rowCount) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'Content-Type': r.rows[0].mime, 'Content-Length': r.rows[0].data.length, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff'});
  res.end(r.rows[0].data);
}, {atelier: true, lecture: true});

route('POST', /^\/api\/reinitialiser$/, async (req, res, u) => {
  await q('delete from faty_donnees where atelier_id = $1', [u.atelier_id]);
  await q('delete from faty_photos where atelier_id = $1', [u.atelier_id]);
  envoyer(res, 200, {ok: true});
}, {atelier: true});

// ---------- administration (vous) ----------
route('GET', /^\/api\/admin\/ateliers$/, async (req, res) => {
  const r = await q(`select a.id, a.nom, a.statut, a.essai_fin, a.cree, a.notes, u.email, u.derniere_connexion,
    (select count(*) from jsonb_array_elements(coalesce((select data from faty_donnees d where d.atelier_id = a.id and d.col = 'commandes'), '[]'::jsonb))) as commandes
    from faty_ateliers a left join faty_users u on u.atelier_id = a.id order by a.cree desc`);
  envoyer(res, 200, {ateliers: r.rows});
}, {admin: true});
route('POST', /^\/api\/admin\/ateliers$/, async (req, res) => {
  const {nom, email, mdp, statut, essaiJours} = await json(req, 10e3);
  const em = String(email || '').trim().toLowerCase();
  if (!nom || !emailValide(em)) return erreur(res, 400, 'Nom de l\'atelier et e-mail valides obligatoires.');
  if (!mdpValide(mdp)) return erreur(res, 400, 'Mot de passe : au moins 8 caractères.');
  if ((await q('select 1 from faty_users where email = $1', [em])).rowCount) return erreur(res, 409, 'Cet e-mail a déjà un compte.');
  const id = uid('at'), st = ['essai', 'actif', 'suspendu'].includes(statut) ? statut : 'essai';
  await q(`insert into faty_ateliers (id, nom, statut, essai_fin) values ($1, $2, $3, now() + ($4 || ' days')::interval)`, [id, String(nom).slice(0, 120), st, String(+essaiJours || ESSAI)]);
  await q(`insert into faty_users (id, atelier_id, email, hash) values ($1, $2, $3, $4)`, [uid('u'), id, em, await hacher(mdp)]);
  envoyer(res, 200, {id});
}, {admin: true});
route('PATCH', /^\/api\/admin\/ateliers\/([^/]+)$/, async (req, res, u, [, id]) => {
  const {statut, essaiFin, nom, notes} = await json(req, 10e3);
  if (statut && !['essai', 'actif', 'suspendu'].includes(statut)) return erreur(res, 400, 'Statut inconnu.');
  const r = await q(`update faty_ateliers set statut = coalesce($2, statut), essai_fin = coalesce($3::timestamptz, essai_fin), nom = coalesce($4, nom), notes = coalesce($5, notes) where id = $1`,
    [id, statut || null, essaiFin || null, nom || null, notes ?? null]);
  if (!r.rowCount) return erreur(res, 404, 'Atelier introuvable.');
  envoyer(res, 200, {ok: true});
}, {admin: true});
route('POST', /^\/api\/admin\/ateliers\/([^/]+)\/motdepasse$/, async (req, res, u, [, id]) => {
  const {mdp} = await json(req, 10e3);
  if (!mdpValide(mdp)) return erreur(res, 400, 'Mot de passe : au moins 8 caractères.');
  const r = await q('update faty_users set hash = $2 where atelier_id = $1 returning id', [id, await hacher(mdp)]);
  if (!r.rowCount) return erreur(res, 404, 'Atelier introuvable.');
  await q('delete from faty_sessions where user_id = $1', [r.rows[0].id]);
  envoyer(res, 200, {ok: true});
}, {admin: true});
route('DELETE', /^\/api\/admin\/ateliers\/([^/]+)$/, async (req, res, u, [, id]) => {
  await q('delete from faty_ateliers where id = $1', [id]);
  envoyer(res, 200, {ok: true});
}, {admin: true});

// ---------- photo réaliste par IA ----------
require('./rendu')({route, q, envoyer, erreur, json, WWW});

// ---------- fichiers ----------
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon'};
function fichier(res, racine, rel, transformer) {
  const f = path.normalize(path.join(racine, rel));
  if (!f.startsWith(racine + path.sep)) { res.writeHead(404); return res.end(); }
  fs.readFile(f, (e, b) => {
    if (e) { res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'}); return res.end('Page introuvable.'); }
    const ext = path.extname(f);
    if (transformer) b = Buffer.from(transformer(b.toString('utf8')));
    // scripts, styles et dessins : revalidés à chaque ouverture, pour voir tout de suite une nouvelle version
    const etag = '"' + crypto.createHash('sha1').update(b).digest('base64url').slice(0, 20) + '"';
    const cache = ext === '.html' ? 'no-store' : ['.js', '.css', '.svg', '.json'].includes(ext) ? 'no-cache' : 'public, max-age=86400';
    if (res.req && res.req.headers['if-none-match'] === etag) { res.writeHead(304, {'ETag': etag, 'Cache-Control': cache}); return res.end(); }
    res.writeHead(200, {'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': cache, 'ETag': etag});
    res.end(b);
  });
}
// l'application de l'atelier, en mode web
const versionWeb = html => html.replace('<script src="vendor/patron.js"></script>', '<script>window.FATY_WEB = true;</script>\n<script src="vendor/patron.js"></script>').replace('<head>', '<head>\n<base href="/app/">');

const serveur = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  const url = new URL(req.url, 'http://x'), p = decodeURIComponent(url.pathname);
  try {
    if (p.startsWith('/api/') || p === '/healthz') {
      const r = routes.find(x => x.m === req.method && x.re.test(p));
      if (!r) return erreur(res, 404, 'Adresse inconnue.');
      // protection contre les requêtes venues d'autres sites : en-tête maison obligatoire pour écrire
      if (req.method !== 'GET' && req.headers['x-faty'] !== '1') return erreur(res, 403, 'Requête refusée.');
      let u = null;
      if (!r.public) {
        u = await session(req);
        if (!u) return erreur(res, 401, 'Connectez-vous.');
        if (r.admin && u.role !== 'admin') return erreur(res, 403, 'Réservé à l\'administrateur.');
        if (r.atelier) { const a = acces(u); if (a && !(r.lecture && u.atelier_id)) return erreur(res, 402, a); }
      }
      return await r.f(req, res, u, p.match(r.re));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (p === '/' || p === '/app') { res.writeHead(302, {Location: '/app/'}); return res.end(); }
    if (p === '/connexion') return fichier(res, PUB, 'connexion.html');
    if (p === '/admin') { const u = await session(req); if (!u || u.role !== 'admin') { res.writeHead(302, {Location: '/connexion?suite=/admin'}); return res.end(); } return fichier(res, PUB, 'admin.html'); }
    if (p.startsWith('/public/')) return fichier(res, PUB, p.slice(8));
    if (p.startsWith('/app/')) {
      const rel = p.slice(5) || 'index.html';
      if (rel === 'index.html') {
        const u = await session(req);
        if (!u) { res.writeHead(302, {Location: '/connexion'}); return res.end(); }
        if (!u.atelier_id) { res.writeHead(302, {Location: '/admin'}); return res.end(); }
        return fichier(res, WWW, 'index.html', versionWeb);
      }
      return fichier(res, WWW, rel);
    }
    res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'}); res.end('Page introuvable.');
  } catch (e) {
    if (e.code === 413 || e.code === 400) return erreur(res, e.code, e.message);
    console.error(e);
    if (!res.headersSent) erreur(res, 500, 'Erreur du serveur.');
  }
});

if (!process.env.DATABASE_URL) { console.error('Démarrage impossible : la variable DATABASE_URL (adresse de la base PostgreSQL) n\'est pas renseignée.'); process.exit(1); }
migrer().then(() => serveur.listen(PORT, () => console.log('Triza web sur le port', PORT, '· application :', WWW)))
  .catch(e => { console.error('Démarrage impossible :', e.message || e.code || e); process.exit(1); });
