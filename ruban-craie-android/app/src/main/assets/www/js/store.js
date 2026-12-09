/* Triza — données de l'atelier : sur la tablette (IndexedDB) ou sur le serveur (version web, window.FATY_WEB).
   Toutes les fiches portent l'identifiant d'atelier (prêt pour plusieurs ateliers en V4).
   Indépendant de l'affichage.

   Store.ouvrir() -> Promise ; Store.d = {atelier, clients, mesures, modeles, tissus, rouleaux, mouvements, commandes, patrons, rdv}
   Store.ajout(col, obj) / Store.maj(col, id, champs) / Store.suppr(col, id) / Store.get(col, id)
   Stock : Store.dispo(rouleau), Store.stockTissu(tissuId), Store.reserver(cmd, rouleauId, m), Store.liberer(cmd), Store.sortir(cmd), Store.mouvement(...)
   Photos : Store.photoAjout(blob) -> 'idb:<clé>', Store.photoUrl(ref) -> URL affichable
   Sauvegarde : Store.exporter() -> objet JSON complet (photos comprises), Store.importer(objet) */
(function (root) {
  'use strict';
  const NOM = 'faty-atelier', VERSION = 1, SCHEMA = 1;
  const COLS = ['clients', 'mesures', 'modeles', 'tissus', 'rouleaux', 'mouvements', 'commandes', 'patrons', 'rdv', 'retouches'];
  const d = {atelier: null};
  COLS.forEach(c => d[c] = []);
  const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });

  // ---------- stockage : sur la tablette (IndexedDB) ou sur le serveur (version web) ----------
  // Interface commune : init(), lire(st, k), ecrire(st, k, v), cles('photos'), toutEffacer(), urlPhoto(k)
  function stockageLocal() {
    let base = null;
    return {
      web: false,
      init: () => new Promise((ok, ko) => {
        const r = indexedDB.open(NOM, VERSION);
        r.onupgradeneeded = () => { const b = r.result; if (!b.objectStoreNames.contains('kv')) b.createObjectStore('kv'); if (!b.objectStoreNames.contains('photos')) b.createObjectStore('photos'); };
        r.onsuccess = () => { base = r.result; ok(); }; r.onerror = () => ko(r.error);
      }),
      lire: (st, k) => req(base.transaction(st).objectStore(st).get(k)),
      ecrire: (st, k, v) => new Promise((ok, ko) => { const t = base.transaction(st, 'readwrite'); t.objectStore(st).put(v, k); t.oncomplete = ok; t.onerror = () => ko(t.error); }),
      cles: st => req(base.transaction(st).objectStore(st).getAllKeys()),
      toutEffacer: () => new Promise((ok, ko) => { const t = base.transaction(['kv', 'photos'], 'readwrite'); t.objectStore('kv').clear(); t.objectStore('photos').clear(); t.oncomplete = ok; t.onerror = () => ko(t.error); }),
      urlPhoto: null
    };
  }
  function stockageWeb() {
    let cache = {}, versions = {};
    const file = {}; // une écriture à la fois par collection
    const api = async (url, opt = {}) => {
      const r = await fetch(url, {credentials: 'same-origin', ...opt, headers: {'X-Faty': '1', ...(opt.headers || {})}});
      if (r.status === 401) { location.href = '/connexion'; throw new Error('Session expirée.'); }
      if (!r.ok) { let m = ''; try { m = (await r.json()).erreur; } catch (e) { } const e = new Error(m || 'Erreur du serveur (' + r.status + ').'); e.code = r.status; throw e; }
      return r;
    };
    return {
      web: true,
      init: async () => { const j = await (await api('/api/donnees')).json(); cache = j.donnees || {}; versions = j.versions || {}; },
      lire: async (st, k) => st === 'kv' ? cache[k] : await (await fetch('/api/photos/' + encodeURIComponent(k), {credentials: 'same-origin'})).blob(),
      ecrire: (st, k, v) => {
        if (st === 'photos') return api('/api/photos/' + encodeURIComponent(k), {method: 'PUT', headers: {'Content-Type': v.type || 'image/jpeg'}, body: v});
        return file[k] = (file[k] || Promise.resolve()).catch(() => { }).then(async () => {
          const r = await api('/api/donnees/' + k, {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({version: versions[k] || 0, data: v})});
          versions[k] = (await r.json()).version; cache[k] = v;
        }).catch(e => { if (e.code === 409 && root.Store.surConflit) root.Store.surConflit(); throw e; });
      },
      cles: async () => (await (await api('/api/photos')).json()).cles,
      toutEffacer: async () => { await api('/api/reinitialiser', {method: 'POST'}); cache = {}; versions = {}; },
      urlPhoto: k => '/api/photos/' + encodeURIComponent(k)
    };
  }
  const B = root.FATY_WEB ? stockageWeb() : stockageLocal();
  const lire = (st, k) => B.lire(st, k), ecrire = (st, k, v) => B.ecrire(st, k, v);

  // écriture différée par collection
  const sales = new Set(); let minuterie = null, ecoute = [], enCours = 0;
  function sale(col) {
    sales.add(col);
    clearTimeout(minuterie);
    minuterie = setTimeout(vider, 150);
  }
  async function vider() {
    clearTimeout(minuterie);
    const cols = [...sales]; sales.clear(); enCours++;
    try {
    for (const c of cols) { try { await ecrire('kv', c, d[c]); } catch (e) { if (root.Store.surErreur) root.Store.surErreur(e); } }
    ecoute.forEach(f => { try { f(cols); } catch (e) { } });
    } finally { enCours--; }
  }
  const enAttente = () => sales.size > 0 || enCours > 0;

  const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const maintenant = () => new Date().toISOString();

  async function ouvrir(graine, atelierWeb) {
    await B.init();
    d.atelier = await lire('kv', 'atelier');
    for (const c of COLS) d[c] = (await lire('kv', c)) || [];
    if (!d.atelier && graine) { // premier lancement : données d'exemple
      const g = graine();
      if (atelierWeb) Object.assign(g.atelier, atelierWeb); // identifiant et nom de l'atelier donnés par le serveur
      d.atelier = g.atelier;
      for (const c of COLS) d[c] = (g[c] || []).map(x => ({atelier: g.atelier.id, ...x}));
      await ecrire('kv', 'atelier', d.atelier);
      for (const c of COLS) await ecrire('kv', c, d[c]);
    }
    return d;
  }
  const A = () => d.atelier.id;
  const get = (col, id) => d[col].find(x => x.id === id) || null;
  function ajout(col, obj) { const o = {id: obj.id || uid(), atelier: A(), cree: maintenant(), ...obj}; d[col].push(o); sale(col); return o; }
  function maj(col, id, champs) { const o = get(col, id); if (!o) return null; Object.assign(o, champs, {modifie: maintenant()}); sale(col); return o; }
  function suppr(col, id) { const i = d[col].findIndex(x => x.id === id); if (i >= 0) { d[col].splice(i, 1); sale(col); } }
  function majAtelier(champs) { Object.assign(d.atelier, champs); ecrire('kv', 'atelier', d.atelier).catch(e => root.Store.surErreur && root.Store.surErreur(e)); }

  // ---------- stock ----------
  const r1 = v => Math.round(v * 100) / 100;
  const dispo = rl => r1(rl.restant - rl.reserve);
  function stockTissu(tissuId) {
    const rs = d.rouleaux.filter(r => r.tissu === tissuId && r.restant > 0);
    return {rouleaux: rs, restant: r1(rs.reduce((s, r) => s + r.restant, 0)), reserve: r1(rs.reduce((s, r) => s + r.reserve, 0)),
      dispo: r1(rs.reduce((s, r) => s + dispo(r), 0)), maxRouleau: rs.reduce((m, r) => Math.max(m, dispo(r)), 0)};
  }
  // le plus petit rouleau qui suffit (pour ne pas entamer les grands rouleaux)
  function rouleauPour(tissuId, m) {
    return d.rouleaux.filter(r => r.tissu === tissuId && dispo(r) >= m - 1e-9).sort((a, b) => dispo(a) - dispo(b))[0] || null;
  }
  function mouvement(rouleau, type, qte, commande, note) {
    return ajout('mouvements', {rouleau, type, qte: r1(qte), date: maintenant(), commande: commande || null, note: note || ''});
  }
  function reserver(cmd, rouleauId, m) {
    liberer(cmd, true);
    const rl = get('rouleaux', rouleauId);
    if (!rl || dispo(rl) < m - 1e-9) throw new Error('Stock insuffisant sur ce rouleau.');
    rl.reserve = r1(rl.reserve + m); sale('rouleaux');
    mouvement(rl.id, 'réservation', m, cmd.id);
    Object.assign(cmd, {rouleau: rl.id, reserve: m}); sale('commandes');
  }
  function liberer(cmd, silencieux) {
    if (!cmd.rouleau || !cmd.reserve) return;
    const rl = get('rouleaux', cmd.rouleau);
    if (rl) { rl.reserve = r1(Math.max(0, rl.reserve - cmd.reserve)); sale('rouleaux'); mouvement(rl.id, 'annulation', -cmd.reserve, cmd.id, silencieux ? 'nouvelle réservation' : ''); }
    cmd.reserve = 0; sale('commandes');
  }
  function sortir(cmd, m) {
    const rl = get('rouleaux', cmd.rouleau); if (!rl) throw new Error('Aucun rouleau réservé.');
    const q = m ?? cmd.reserve;
    rl.reserve = r1(Math.max(0, rl.reserve - (cmd.reserve || 0)));
    rl.restant = r1(Math.max(0, rl.restant - q)); sale('rouleaux');
    mouvement(rl.id, 'sortie', -q, cmd.id);
    cmd.reserve = 0; cmd.sorti = q; sale('commandes');
  }
  function entree(tissuId, metres, emplacement, note) {
    const no = d.rouleaux.reduce((n, x) => Math.max(n, +(/^R(\d+)$/.exec(x.id) || [0, 0])[1]), 0) + 1;
    const rl = ajout('rouleaux', {id: 'R' + String(no).padStart(3, '0'), tissu: tissuId, initial: r1(metres), restant: r1(metres), reserve: 0, emplacement: emplacement || ''});
    mouvement(rl.id, 'entrée', metres, null, note || 'nouveau rouleau');
    return rl;
  }
  function inventaire(rouleauId, compte, note) {
    const rl = get('rouleaux', rouleauId); if (!rl) return;
    const ecart = r1(compte - rl.restant); if (!ecart) return;
    rl.restant = r1(compte); sale('rouleaux');
    mouvement(rl.id, 'correction', ecart, null, note || 'inventaire');
  }

  // ---------- photos ----------
  const urls = {};
  async function photoAjout(blob) { const k = uid('ph'); await ecrire('photos', k, blob); return 'idb:' + k; }
  async function photoUrl(ref) {
    if (!ref) return '';
    if (!ref.startsWith('idb:')) return ref;
    if (urls[ref]) return urls[ref];
    if (B.urlPhoto) return urls[ref] = B.urlPhoto(ref.slice(4));
    const b = await lire('photos', ref.slice(4));
    return b ? (urls[ref] = URL.createObjectURL(b)) : '';
  }
  const urlConnue = ref => !ref ? '' : ref.startsWith('idb:') ? (urls[ref] || '') : ref;
  async function precharger() { const refs = new Set(); d.modeles.forEach(m => (m.photos || []).forEach(p => refs.add(p))); d.tissus.forEach(t => t.photo && refs.add(t.photo)); await Promise.all([...refs].map(photoUrl)); }

  // ---------- sauvegarde ----------
  const enB64 = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
  async function exporter() {
    await vider();
    const photos = {};
    const keys = await B.cles('photos');
    for (const k of keys) { const b = await lire('photos', k); if (b) photos[k] = await enB64(b); }
    const out = {format: 'faty-atelier', schema: SCHEMA, exporte: maintenant(), atelier: d.atelier, photos};
    COLS.forEach(c => out[c] = d[c]);
    return out;
  }
  async function importer(o) {
    if (!o || o.format !== 'faty-atelier' || !o.atelier) throw new Error("Ce fichier n'est pas une sauvegarde de l'atelier.");
    await B.toutEffacer();
    for (const [k, u] of Object.entries(o.photos || {})) await ecrire('photos', k, await (await fetch(u)).blob());
    Object.keys(urls).forEach(k => delete urls[k]);
    d.atelier = B.web ? {...o.atelier, id: d.atelier.id} : o.atelier; await ecrire('kv', 'atelier', d.atelier);
    for (const c of COLS) { d[c] = (Array.isArray(o[c]) ? o[c] : []).map(x => ({...x, atelier: d.atelier.id})); await ecrire('kv', c, d[c]); }
  }
  const effacerTout = () => B.toutEffacer();

  root.Store = {d, COLS, web: B.web, enAttente, ouvrir, get, ajout, maj, suppr, majAtelier, uid, vider, surChange: f => ecoute.push(f),
    dispo, stockTissu, rouleauPour, reserver, liberer, sortir, entree, inventaire, mouvement,
    photoAjout, photoUrl, urlConnue, precharger, exporter, importer, effacerTout};
})(typeof window !== 'undefined' ? window : globalThis);
