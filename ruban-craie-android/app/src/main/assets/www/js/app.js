/* Triza — application de l'atelier (tablette du tailleur). Affichage seulement :
   les données sont dans store.js, les calculs dans commande.js, metrage.js et vendor/patron.js. */
(function () {
  'use strict';
  const S = window.Store, C = window.Catalogue, K = window.Calcul, D = S.d;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const f1 = v => (Math.round((+v || 0) * 10) / 10).toLocaleString('fr-FR');
  const f2 = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('fr-FR');
  const money = n => Math.round(+n || 0).toLocaleString('fr-FR') + ' ' + (D.atelier.devise || '€');
  const dateFr = iso => iso ? new Date(iso).toLocaleDateString('fr-FR', {day: '2-digit', month: '2-digit', year: 'numeric'}) : '—';
  const heureFr = iso => iso ? new Date(iso).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}) : '';
  const num = C.num;
  const WEB = !!window.FATY_WEB; // version web : un compte par atelier, données sur le serveur
  const OU = WEB ? 'dans le dossier de l\'atelier' : 'sur cette tablette';
  const ui = {verrou: !WEB, compte: null, pres: false, f: {type: '', occ: '', coupe: ''}, mag: 0, mes: null, q: '', toast: '', tf: {col: '', mot: '', prix: ''}, pat: null, modal: null, apres: null, pin: ''};

  // ---------- utilitaires ----------
  let toastT = null;
  function toast(msg) { ui.toast = msg; const t = $('toast'); if (t) { t.textContent = msg; t.hidden = !msg; } clearTimeout(toastT); toastT = setTimeout(() => { ui.toast = ''; const t2 = $('toast'); if (t2) t2.hidden = true; }, 3800); }
  const go = h => { if (location.hash === '#/' + h) render(); else location.hash = '#/' + h; };
  const hachePin = p => { let h = 2166136261; for (const c of 'faty:' + p) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  const statutPill = s => `<span class="pill s-${esc((s || '').replace(/\s/g, '-'))}">${esc(s)}</span>`;
  const modele = id => S.get('modeles', id), tissu = id => S.get('tissus', id), client = id => S.get('clients', id);
  const photoModele = m => S.urlConnue((m && m.photos || [])[0]) || 'photos/hero.jpg';
  // croquis du modèle, dans le tissu choisi (ou le premier tissu conseillé)
  const dessin = (m, opts, t, cls = 'ph', dos = false) => {
    if (!window.Dessin || !m) return `<div class="${cls}" style="background-image:url('${esc(photoModele(m))}')"></div>`;
    t = t || (m.conseilles || []).map(tissu).find(Boolean) || null;
    return `<div class="${cls} dessin">${window.Dessin.svg(m, opts || defautsOptions(m), t, {urlTissu: x => S.urlConnue(x.photo), dos})}</div>`;
  };
  const swatch = t => t ? `background-image:url('${esc(S.urlConnue(t.photo))}')` : '';
  const dernierePrise = clId => D.mesures.filter(x => x.client === clId).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
  const icone = n => ({
    accueil: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', clients: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3.4-6 6.5-6s5.7 2 6.5 6"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14c2 .8 3.2 2.8 3.5 6"/>',
    magazine: '<path d="M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1z"/><path d="M21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1z"/>', stock: '<rect x="3" y="9" width="18" height="11" rx="1"/><ellipse cx="7" cy="9" rx="3" ry="5"/><path d="M7 4h11a3 5 0 0 1 0 10"/>',
    reglages: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    sms: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>', oeil: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', tissu: '<path d="M4 4h16v16H4z"/><path d="M4 10l6-6M4 16L16 4M8 20 20 8M14 20l6-6"/>', ciseaux: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5 20 17M8.5 16.5 20 7"/>', pinceau: '<path d="M20 3c-4 2-9 7-11 10l2 2c3-2 8-7 10-11z"/><path d="M9 13c-2 0-4 1.5-4 4 0 1.5-1 2.5-2 3 3 .5 7-.5 8-4z"/>', agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', plus: '<path d="M12 5v14M5 12h14"/>', poche: '<path d="M5 6h14v8a7 7 0 0 1-14 0z"/><path d="M5 9h14"/>', menu: '<path d="M3 7h18M3 12h18M3 17h18"/>', silh: '<circle cx="12" cy="4.5" r="2"/><path d="M6 9h12M12 9v6M12 15l-3 6M12 15l3 6"/>', cadenas: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'}[n] || '');
  const svgI = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${icone(n)}</svg>`;

  // ---------- sortie des PDF (pont Android ou téléchargement) ----------
  function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return btoa(s); }
  const bridge = () => window.FatyApp || null;
  function sortie(bytes, nom, mode, page) {
    const B = bridge(), fichier = nom.replace(/[\\/:*?"<>|]/g, '-');
    if (B && mode === 'imprimer' && B.printPdf) return B.printPdf(b64(bytes), fichier, page || 'A4') ? `Choisissez l'imprimante, format ${page}, échelle 100 %.` : "L'impression n'a pas pu démarrer.";
    if (B && mode === 'partager' && B.shareFile) return B.shareFile(b64(bytes), fichier + '.pdf', 'application/pdf') ? 'Choisissez où envoyer le fichier (e-mail, WhatsApp, ordinateur…).' : "Le partage n'a pas pu démarrer.";
    if (B && B.saveFile) { const r = B.saveFile(b64(bytes), fichier + '.pdf', 'application/pdf'); return r ? 'Enregistré dans ' + r : "L'enregistrement a échoué."; }
    const u = URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'})), a = document.createElement('a');
    a.href = u; a.download = fichier + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4);
    return 'PDF téléchargé : ' + fichier + '.pdf';
  }

  // ---------- sauvegarde (ENF-08) ----------
  const jourIso = () => new Date().toISOString().slice(0, 10);
  async function sauvegarder(auto) {
    const o = await S.exporter(), txt = JSON.stringify(o), nom = 'triza-sauvegarde-' + jourIso() + '.json', B = bridge();
    let msg;
    if (B && B.saveFile) { const bytes = new TextEncoder().encode(txt); const r = B.saveFile(b64(bytes), nom, 'application/json'); msg = r ? 'Sauvegarde enregistrée dans ' + r : 'La sauvegarde a échoué.'; if (!r) return msg; }
    else if (auto) return null; // dans un navigateur, pas de sauvegarde silencieuse : le bandeau de l'accueil le rappelle
    else { const u = URL.createObjectURL(new Blob([txt], {type: 'application/json'})), a = document.createElement('a'); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); msg = 'Sauvegarde téléchargée : ' + nom; }
    S.majAtelier({sauvegarde: new Date().toISOString()});
    return msg;
  }
  async function sauvegardeAuto() {
    if (WEB) return; // en ligne, les données sont déjà sur le serveur
    const s = D.atelier.sauvegarde;
    if (s && s.slice(0, 10) === jourIso()) return;
    try { const m = await sauvegarder(true); if (m) toast('Sauvegarde du jour : ' + m.replace(/^Sauvegarde /, '').toLowerCase()); } catch (e) { }
  }

  // ---------- PIN et présentation ----------
  const PRES_OK = /^(magazine|modele|cmd\/[^/]+\/(tissu|recap))/;
  function verrouHtml() {
    const cree = !D.atelier.pin, titre = cree ? (ui.pin1 ? 'Confirmez le code' : WEB ? 'Choisissez un code du tailleur' : 'Choisissez un code PIN') : ui.apres ? 'Code du tailleur pour continuer' : 'Atelier verrouillé';
    return `<div class="lock"><div class="lockbox"><p class="logo"><img src="img/logo-triza.svg" alt="Triza"></p><h1>${titre}</h1>
      <p class="lead">${cree ? (WEB ? 'Quatre chiffres. Il sera demandé pour reprendre la tablette quand le client a fini de regarder.' : 'Quatre chiffres. Il protège les données de vos clients sur cette tablette.') : ui.apres ? 'La suite se fait sans le client : le tailleur saisit son code.' : 'Saisissez votre code pour ouvrir l\'atelier.'}</p>
      <div class="dots" aria-label="${ui.pin.length} chiffres saisis">${[0, 1, 2, 3].map(i => `<i class="${i < ui.pin.length ? 'on' : ''}"></i>`).join('')}</div>
      <p class="warn" id="pinmsg" role="alert"></p>
      <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="pin" data-v="${n}">${n}</button>`).join('')}<button data-act="pin" data-v="x" aria-label="Effacer">⌫</button><button data-act="pin" data-v="0">0</button>${ui.apres || ui.ancienPin ? '<button data-act="pinAnnule" class="small">Annuler</button>' : '<span></span>'}</div></div></div>`;
  }
  function pinTouche(v) {
    if (v === 'x') ui.pin = ui.pin.slice(0, -1); else if (ui.pin.length < 4) ui.pin += v;
    if (ui.pin.length === 4) {
      if (!D.atelier.pin && !ui.pin1) { ui.pin1 = ui.pin; ui.pin = ''; render(); return; }
      if (!D.atelier.pin && ui.pin !== ui.pin1) { ui.pin1 = null; ui.pin = ''; render(); const m = $('pinmsg'); if (m) m.textContent = 'Les deux codes sont différents. Recommencez.'; return; }
      if (!D.atelier.pin) { ui.pin1 = null; ui.ancienPin = null; S.majAtelier({pin: hachePin(ui.pin)}); ui.pin = ''; ui.verrou = false; toast(WEB ? 'Code enregistré. Il sera demandé pour reprendre la tablette au client.' : 'Code enregistré. Il vous sera demandé à chaque ouverture.'); const a = ui.apres; ui.apres = null; if (a) { ui.pres = false; a(); } render(); sauvegardeAuto(); return; }
      if (hachePin(ui.pin) === D.atelier.pin) { ui.pin = ''; ui.verrou = false; const a = ui.apres; ui.apres = null; if (a) { ui.pres = false; a(); } render(); sauvegardeAuto(); return; }
      ui.pin = ''; render(); const m = $('pinmsg'); if (m) m.textContent = 'Code incorrect.'; return;
    }
    render();
  }
  function rendreTablette(titre, txt, apres) {
    ui.apresRendre = apres;
    ui.modal = `<div class="rendre"><img src="img/logo-triza.svg" alt="" class="rlogo"><h2>${titre}</h2><p>${txt}</p><button class="btn p big w" data-act="rendreOk">Rendre la tablette au tailleur</button><button class="btn ghost w" data-act="fermer">Continuer à regarder</button></div>`; render();
  }
  function demanderPin(apres) { ui.apres = apres; ui.verrou = true; ui.pin = ''; render(); }
  let inactif = null;
  const reveil = () => { clearTimeout(inactif); inactif = setTimeout(() => { if (!WEB && !ui.verrou && D.atelier.pin) { ui.verrou = true; ui.pres = false; render(); } }, 10 * 60e3); };
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, reveil, {passive: true}));

  // ---------- coquille ----------
  const TITRES = {accueil: 'Tableau de bord', agenda: 'Agenda', clients: 'Clients', client: 'Fiche client', mesures: 'Prise de mesures', magazine: 'Modèles', modele: 'Configurateur', cmd: 'Commande', stock: 'Stock de tissus', tissu: 'Stock de tissus', reglages: 'Réglages'};
  function shell(route, contenu) {
    const r0 = route.split('/')[0];
    const actif = k => r0 === k || (k === 'clients' && r0 === 'client') || (k === 'stock' && r0 === 'tissu') || (k === 'magazine' && r0 === 'modele');
    const lien = (k, n) => `<a href="#/${k}" class="${actif(k) ? 'on' : ''}">${svgI(k)}<span>${n}</span></a>`;
    const tiroir = !ui.pres ? `${ui.tiroir ? '<div class="voile" data-act="tiroir"></div>' : ''}<aside class="tiroir ${ui.tiroir ? 'open' : ''}" aria-label="Menu"><div class="trh"><a href="#/accueil"><img src="img/logo-triza-ligne.svg" alt="Triza"></a><button class="ibtn x" data-act="tiroir" aria-label="Fermer">✕</button></div>
      <button class="btn p w trn" data-act="nouvelleCommande">${svgI('plus')} Nouvelle commande</button>
      <nav><p class="trg">Atelier</p>${lien('accueil', 'Tableau de bord')}${lien('agenda', 'Agenda')}${lien('clients', 'Clients')}<p class="trg">Catalogue</p>${lien('magazine', 'Modèles')}${lien('stock', 'Stock de tissus')}<p class="trg">Compte</p>${lien('reglages', 'Réglages')}</nav>
      <div class="trb"><button class="btn ghost w" data-act="${WEB ? 'deconnexion' : 'verrouiller'}">${svgI('cadenas')} ${WEB ? 'Se déconnecter' : 'Verrouiller'}</button></div></aside>` : '';
    return `<div class="app ${ui.pres ? 'pres' : ''}">
      <div class="main"><header class="top">${ui.pres ? '' : `<button class="ibtn nu" data-act="tiroir" aria-label="Menu">${svgI('menu')}</button>`}<a class="logo" href="#/accueil" aria-label="Accueil"><img src="img/logo-triza-ligne.svg" alt="Triza"></a><p class="ptitre">${TITRES[r0] || ''}</p><div class="sp"></div>
        ${ui.pres ? `<span class="presTag">${svgI('oeil')}<span class="tl">Écran du client</span></span><button class="btn ghost" data-act="finPres">Reprendre</button>`
          : `<button class="btn ghost sm pclient" data-act="presentation" title="Cache les prix d'achat, le stock et les autres clients">${svgI('oeil')}<span class="tl">Montrer au client</span></button>`}
      </header><main id="vue">${contenu}</main></div>
      ${tiroir}</div>
      ${ui.modal ? `<div class="modal" role="dialog" aria-modal="true"><div class="mbox">${ui.modal}</div></div>` : ''}
      <div id="toast" class="toast" role="status" ${ui.toast ? '' : 'hidden'}>${esc(ui.toast)}</div>`;
  }

  // ---------- routeur ----------
  function render() {
    document.documentElement.dir = D.atelier.dir || 'ltr';
    if (ui.verrou) { document.body.innerHTML = verrouHtml(); return; }
    let route = decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'accueil';
    if (ui.pres && !PRES_OK.test(route)) { demanderPin(() => {}); return; }
    const p = route.split('/');
    let html = '';
    try {
      switch (p[0]) {
        case 'accueil': html = vAccueil(); break;
        case 'clients': html = vClients(); break;
        case 'client': html = vClient(p[1]); break;
        case 'mesures': html = '<div class="band">' + vMesures(null, p[1]) + '</div>'; break;
        case 'magazine': html = vMagazine(p[1]); break;
        case 'modele': html = vModele(p[1], p[2]); break;
        case 'cmd': html = vCommande(p[1], p[2]); break;
        case 'stock': html = vStock(); break;
        case 'agenda': html = vAgenda(); break;
        case 'tissu': html = vTissuAdmin(p[1]); break;
        case 'reglages': html = p[1] === 'modele' ? vModeleAdmin(p[2]) : vReglages(); break;
        default: html = vAccueil();
      }
    } catch (e) { console.error(e); html = `<div class="band"><h1>Oups</h1><p class="warn">${esc(e.message)}</p><a class="btn" href="#/accueil">Retour à l'accueil</a></div>`; }
    document.body.innerHTML = shell(route, html);
    apresRendu(route);
  }
  addEventListener('hashchange', () => { ui.modal = null; ui.tiroir = false; render(); scrollTo(0, 0); const v = $('vue'); if (v) v.scrollTop = 0; });

  // ---------- E1 Accueil ----------
  // Prochaine chose à faire pour une commande : libellé et lien.
  function suite(c) {
    const e = etapeCourante(c), id = esc(c.id);
    if (e === 'modele') return ['Choisir le modèle', `#/magazine/${id}`];
    if (e === 'mesures') return ['Prendre les mesures', `#/cmd/${id}/mesures`];
    if (e === 'tissu') return ['Choisir le tissu', `#/cmd/${id}/tissu`];
    if (e === 'recap') return ['Valider la commande', `#/cmd/${id}/recap`];
    if (e === 'patron') return ['Imprimer le patron', `#/cmd/${id}/patron`];
    if (!c.sorti) return ['Couper le tissu', `#/cmd/${id}/coupe`];
    return [{coupé: 'Passer à l\'essayage', essayage: 'Marquer terminé', terminé: 'Marquer livré'}[c.statut] || 'Ouvrir', `#/cmd/${id}/coupe`];
  }
  const ETAPE_ATELIER = {'brouillon': 'Mesures', 'mesures prises': 'Tissu', 'tissu réservé': 'Patron', 'patron imprimé': 'Coupe', 'coupé': 'Essayage', 'essayage': 'Essayage', 'terminé': 'À livrer'};
  function prixCmd(c) { try { const ctx = K.contexte(c), t = tissu(c.tissu); if (!t || !ctx.modele) return 0; return K.prix(c.metrageRetenu || K.metrage(ctx, t).metres, t, ctx.modele, D.atelier, c.options).client || 0; } catch (e) { return 0; } }
  function vAccueil() {
    const actives = D.commandes.filter(c => !['livré', 'annulée'].includes(c.statut)).sort((a, b) => (b.modifie || b.cree).localeCompare(a.modifie || a.cree));
    const alertes = D.tissus.filter(t => S.stockTissu(t.id).dispo < (+t.seuil || 0));
    const sv = D.atelier.sauvegarde, vieille = !WEB && (!sv || (Date.now() - new Date(sv)) > 36e5 * 24 * 2);
    const F = {tout: [actives, 'En cours'], essai: [actives.filter(c => c.statut === 'coupé' || c.statut === 'essayage'), 'Essayages'], livrer: [actives.filter(c => c.statut === 'terminé'), 'À livrer']};
    const hf = F[ui.homeF] ? ui.homeF : 'tout', [liste] = F[hf];
    const auj = aujourdhui(), fin = ajoutJours(auj, 7), semaine = D.rdv.filter(r => !r.fait && r.debut.slice(0, 10) >= auj && r.debut.slice(0, 10) < fin).sort((a, b) => a.debut.localeCompare(b.debut));
    const valides = actives.filter(c => !['brouillon', 'mesures prises'].includes(c.statut)), ca = valides.reduce((a, c) => a + prixCmd(c), 0);
    const tuile = (k, ic) => `<button class="tile ${hf === k ? 'on' : ''}" data-act="homeF" data-v="${k}"><em>${svgI(ic)}</em><b>${F[k][0].length}</b><span>${F[k][1]}</span></button>`;
    const nSt = C.STATUTS.length - 1;
    const ligne = c => { const cl = client(c.client), m = modele(c.modele), [lib, href] = suite(c), k = Math.max(0, C.STATUTS.indexOf(c.statut));
      return `<div class="todo"><span class="av">${esc((cl ? cl.nom : '?').trim().charAt(0).toUpperCase())}</span><a class="todoi" href="#/cmd/${esc(c.id)}"><b>${esc(cl ? cl.nom : 'Client supprimé')}</b><small>${esc(m ? m.nom : 'Modèle à choisir')} · ${esc(ETAPE_ATELIER[c.statut] || c.statut)}</small><span class="prog"><i style="width:${Math.round(k / nSt * 100)}%"></i></span></a><a class="btn" href="${href}">${lib}</a></div>`; };
    const recents = [...D.clients].sort((a, b) => (b.modifie || b.cree || '').localeCompare(a.modifie || a.cree || '')).slice(0, 6);
    const etapes = ['Mesures', 'Tissu', 'Patron', 'Coupe', 'Essayage', 'À livrer'], cpt = etapes.map(e => actives.filter(c => ETAPE_ATELIER[c.statut] === e).length), mx = Math.max(1, ...cpt);
    const heure = new Date().getHours(), salut = heure < 5 || heure >= 18 ? 'Bonsoir' : 'Bonjour';
    return `<div class="band home"><div class="hhead"><div><p class="kick">${new Date().toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'})}</p><h1>${salut}, ${esc(D.atelier.tailleur)}</h1></div>
      <div class="hacts"><button class="btn" data-act="nouveauClient">${svgI('clients')} Nouveau client</button><button class="btn" data-act="rdvNouveau">${svgI('agenda')} Rendez-vous</button><button class="hero1" data-act="nouvelleCommande">${svgI('plus')}<span>Nouvelle commande</span></button></div></div>
      ${(() => { const tard = actives.filter(c => c.evenement && (c.livraison || ajoutJours(aujourdhui(), 7 * (D.atelier.delai || 4))) > c.evenement); return tard.length ? `<div class="alerte">${tard.map(c => `<a href="#/cmd/${esc(c.id)}/recap"><b>${esc(client(c.client)?.nom || 'Client')}</b> : livraison prévue après l'événement du ${esc(jourLong(c.evenement).toLowerCase())}</a>`).join('')}</div>` : ''; })()}
      <div class="tiles">${tuile('tout', 'ciseaux')}${tuile('essai', 'oeil')}${tuile('livrer', 'tissu')}
        <a class="tile" href="#/agenda"><em>${svgI('agenda')}</em><b>${semaine.length}</b><span>RDV · 7 jours</span></a>
        ${ui.pres ? '' : `<div class="tile"><em>${svgI('stock')}</em><b>${money(ca)}</b><span>Commandes validées</span></div>`}
        <a class="tile ${alertes.length ? 'alerte' : ''}" href="#/stock"><em>${svgI('stock')}</em><b>${alertes.length}</b><span>Tissus en stock bas</span></a></div>
      <div class="dash"><section>
        <div class="panel"><div class="phd"><h2>Atelier</h2><small>${actives.length} commande${actives.length > 1 ? 's' : ''} en cours</small></div>
          <div class="pipe">${etapes.map((e, i) => `<div><span>${e}</span><i><b style="width:${cpt[i] / mx * 100}%"></b></i><em>${cpt[i]}</em></div>`).join('')}</div></div>
        <div class="panel"><div class="phd"><h2>${F[hf][1]}</h2>${hf !== 'tout' ? '<button class="link" data-act="homeF" data-v="tout">Tout voir</button>' : ''}</div>
          ${liste.length ? `<div class="todol">${liste.map(ligne).join('')}</div>` : `<div class="vide">${svgI('ciseaux')}<p>${hf === 'tout' ? 'Aucune commande en cours.' : 'Aucune pour le moment.'}</p>${hf === 'tout' ? '<button class="btn p" data-act="nouvelleCommande">Créer une commande</button>' : ''}</div>`}</div>
      </section><aside>
        <div class="panel"><div class="phd"><h2>7 prochains jours</h2><a class="link" href="#/agenda">Agenda</a></div>
          ${semaine.length ? `<div class="rvl">${semaine.slice(0, 6).map(r => ligneRdv(r, r.debut.slice(0, 10) !== auj)).join('')}</div>` : `<div class="vide">${svgI('agenda')}<p>Aucun rendez-vous prévu.</p><button class="btn" data-act="rdvNouveau">Planifier un rendez-vous</button></div>`}</div>
        <div class="panel"><div class="phd"><h2>Clients récents</h2><a class="link" href="#/clients">Tous</a></div>
          ${recents.length ? `<div class="recents">${recents.map(c => `<a class="rc" href="#/client/${esc(c.id)}"><i>${esc((c.nom || '?').trim().charAt(0).toUpperCase())}</i><span>${esc(c.nom)}</span></a>`).join('')}</div>` : '<div class="vide"><p>Aucun client.</p></div>'}</div>
        <div class="panel"><div class="phd"><h2>Retouches</h2><button class="link" data-act="retNouveau">Nouvelle</button></div>
          ${D.retouches.filter(r => r.statut !== 'livrée').length ? `<div class="retl">${D.retouches.filter(r => r.statut !== 'livrée').sort((a, b) => (a.livraison || '9').localeCompare(b.livraison || '9')).slice(0, 6).map(r => ligneRet(r, true)).join('')}</div>` : '<div class="vide"><p>Aucune retouche en cours.</p></div>'}</div>
        ${alertes.length ? `<div class="panel"><div class="phd"><h2>Stock bas</h2><a class="link" href="#/stock">Stock</a></div><div class="recents">${alertes.map(t => `<a class="rc" href="#/tissu/${esc(t.id)}"><i class="sw" style="${swatch(t)}"></i><span>${esc(t.nom)}</span></a>`).join('')}</div></div>` : ''}
      </aside></div>
      ${vieille ? `<p class="note">${sv ? 'Dernière sauvegarde le ' + dateFr(sv) + '.' : 'Aucune sauvegarde.'} <button class="link" data-act="sauver">Sauvegarder</button></p>` : ''}</div>`;
  }


  // ---------- Rendez-vous ----------
  const TYPES_RDV = ['Mesures', 'Essayage', 'Livraison', 'Retouche', 'Autre'];
  const p2 = n => String(n).padStart(2, '0');
  const jourDe = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const aujourdhui = () => jourDe(new Date());
  const ajoutJours = (j, n) => { const d = new Date(j + 'T12:00'); d.setDate(d.getDate() + n); return jourDe(d); };
  const jourLong = j => { const t = new Date(j + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}); return t.charAt(0).toUpperCase() + t.slice(1); };
  const rdvDu = j => D.rdv.filter(r => r.debut.slice(0, 10) === j).sort((a, b) => a.debut.localeCompare(b.debut));
  const rdvClient = id => D.rdv.filter(r => r.client === id && r.debut.slice(0, 10) >= aujourdhui()).sort((a, b) => a.debut.localeCompare(b.debut));
  function smsRdv(r) {
    const cl = client(r.client); if (!cl || !cl.tel) return '';
    const txt = `Bonjour ${cl.nom}, nous vous rappelons votre rendez-vous (${r.type.toLowerCase()}) le ${jourLong(r.debut.slice(0, 10)).toLowerCase()} à ${r.debut.slice(11, 16).replace(':', 'h')}. ${D.atelier.nom || ''}`.trim();
    return `sms:${encodeURIComponent(cl.tel.replace(/\s/g, ''))}?body=${encodeURIComponent(txt)}`;
  }
  function ligneRdv(r, avecJour) {
    const cl = client(r.client), sms = smsRdv(r);
    return `<div class="rv t-${esc(r.type.toLowerCase())} ${r.fait ? 'fait' : ''}"><time>${avecJour ? `<small>${esc(jourLong(r.debut.slice(0, 10)).replace(/ \d{4}$/, ''))}</small>` : ''}${r.debut.slice(11, 16)}<small>${r.duree} min</small></time>
      <button class="rvi" data-act="rdvEdit" data-id="${esc(r.id)}"><b>${esc(cl ? cl.nom : 'Client supprimé')}</b><small><span class="rtype">${esc(r.type)}</span>${r.commande ? ' · ' + esc(r.commande) : ''}${r.note ? ' · ' + esc(r.note) : ''}</small></button>
      <span class="rva">${sms && !r.fait ? `<a class="ibtn" href="${esc(sms)}" title="Envoyer un rappel par SMS" aria-label="Rappel SMS">${svgI('sms')}</a>` : ''}<button class="ibtn ${r.fait ? 'on' : ''}" data-act="rdvFait" data-id="${esc(r.id)}" title="${r.fait ? 'Fait' : 'Marquer comme fait'}" aria-label="Fait">✓</button></span></div>`;
  }
  function vAgenda() {
    const j = ui.ag || aujourdhui(), auj = aujourdhui();
    const d0 = new Date(j + 'T12:00'), lundi = ajoutJours(j, -((d0.getDay() + 6) % 7));
    const jours = [...Array(7)].map((_, i) => ajoutJours(lundi, i));
    const liste = rdvDu(j), suite = D.rdv.filter(r => r.debut.slice(0, 10) > j && !r.fait).sort((a, b) => a.debut.localeCompare(b.debut)).slice(0, 8);
    return `<div class="band agenda"><div class="hrow"><h1>Agenda</h1><button class="btn p big" data-act="rdvNouveau">${svgI('plus')} Rendez-vous</button></div>
      <div class="week"><button class="ibtn" data-act="agSem" data-v="-7" aria-label="Semaine précédente">‹</button>
        ${jours.map(x => { const n = rdvDu(x).length, dd = new Date(x + 'T12:00'); return `<button class="day ${x === j ? 'on' : ''} ${x === auj ? 'auj' : ''}" data-act="agJour" data-v="${x}"><small>${dd.toLocaleDateString('fr-FR', {weekday: 'short'}).replace('.', '')}</small><b>${dd.getDate()}</b><i>${n ? '•'.repeat(Math.min(n, 3)) : ''}</i></button>`; }).join('')}
        <button class="ibtn" data-act="agSem" data-v="7" aria-label="Semaine suivante">›</button></div>
      ${j !== auj ? `<button class="link" data-act="agJour" data-v="${auj}">Revenir à aujourd'hui</button>` : ''}
      <h2>${j === auj ? "Aujourd'hui" : jourLong(j)}</h2>
      ${liste.length ? `<div class="rvl">${liste.map(r => ligneRdv(r)).join('')}</div>` : `<div class="empty">Aucun rendez-vous. <button class="link" data-act="rdvNouveau">En ajouter un</button></div>`}
      ${suite.length ? `<h2>Ensuite</h2><div class="rvl">${suite.map(r => ligneRdv(r, true)).join('')}</div>` : ''}</div>`;
  }
  function modalRdv(r) {
    const neuf = !r.id, cls = [...D.clients].sort((a, b) => a.nom.localeCompare(b.nom));
    const optsCmd = clId => D.commandes.filter(c => c.client === clId && !['livré', 'annulée'].includes(c.statut)).map(c => `<option value="${esc(c.id)}" ${r.commande === c.id ? 'selected' : ''}>${esc(c.id)} · ${esc(modele(c.modele)?.nom || 'modèle à choisir')}</option>`).join('');
    ui.modal = `<h2>${neuf ? 'Nouveau rendez-vous' : 'Rendez-vous'}</h2>
      ${cls.length ? '' : '<p class="warn">Créez d\'abord une fiche client.</p>'}
      <div class="form"><label class="w">Client<select id="rvCl"><option value="">Choisir…</option>${cls.map(c => `<option value="${esc(c.id)}" ${r.client === c.id ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label>
      <div class="w rchips">${TYPES_RDV.map(t => `<label class="rchip t-${t.toLowerCase()}"><input type="radio" name="rvT" value="${t}" ${(r.type || 'Essayage') === t ? 'checked' : ''}>${t}</label>`).join('')}</div>
      <label>Jour<input id="rvJ" type="date" value="${esc((r.debut || '').slice(0, 10) || ui.ag || aujourdhui())}"></label>
      <label>Heure<input id="rvH" type="time" step="900" value="${esc((r.debut || '').slice(11, 16) || '10:00')}"></label>
      <label>Durée<select id="rvD">${[15, 30, 45, 60, 90, 120].map(m => `<option value="${m}" ${(r.duree || 30) == m ? 'selected' : ''}>${m < 60 ? m + ' min' : (m / 60 + ' h').replace('.5 h', ' h 30')}</option>`).join('')}</select></label>
      <label>Commande <small>(facultatif)</small><select id="rvC"><option value="">Aucune</option>${r.client ? optsCmd(r.client) : ''}</select></label>
      <label class="w">Note<input id="rvN" value="${esc(r.note || '')}" placeholder="Ex. apporter la chemise"></label></div>
      <div class="acts">${neuf ? '' : `<button class="btn danger" data-act="rdvSuppr" data-id="${esc(r.id)}">Supprimer</button>`}<span class="sp"></span><button class="btn" data-act="fermer">Annuler</button><button class="btn p big" data-act="rdvSave" data-id="${esc(r.id || '')}">Enregistrer</button></div>`;
    ui.rdvCmd = optsCmd; render();
  }

  // ---------- E4 Clients ----------
  function vClients() {
    const q = ui.q.toLowerCase(), list = D.clients.filter(c => !q || (c.nom + ' ' + c.tel + ' ' + c.email).toLowerCase().includes(q)).sort((a, b) => a.nom.localeCompare(b.nom));
    return `<div class="band"><div class="hrow"><h1>Clients</h1><button class="btn p big" data-act="nouveauClient">${svgI('plus')} Nouveau client</button></div>
      <input class="search" id="q" placeholder="Rechercher un nom, un téléphone…" value="${esc(ui.q)}" aria-label="Rechercher">
      <div class="grid3">${list.map(c => { const cs = D.commandes.filter(x => x.client === c.id), last = cs.sort((a, b) => b.cree.localeCompare(a.cree))[0];
        return `<a class="card cl" href="#/client/${esc(c.id)}"><b>${esc(c.nom)}</b><small>${esc(c.tel || '—')}</small><small>${cs.length} commande(s)${last ? ' · ' + esc(last.statut) : ''}</small></a>`; }).join('') || '<div class="empty">Aucun client.</div>'}</div></div>`;
  }
  function vClient(id) {
    const c = client(id); if (!c) return '<div class="band"><div class="empty">Client introuvable.</div></div>';
    const prises = D.mesures.filter(m => m.client === id).sort((a, b) => b.date.localeCompare(a.date)), cmds = D.commandes.filter(x => x.client === id).sort((a, b) => b.cree.localeCompare(a.cree));
    const codes = C.MESURES.filter(m => prises.some(p => num(p.v[m.k])));
    return `<div class="band"><div class="hrow"><div><p class="kick">Fiche client</p><h1>${esc(c.nom || 'Nouveau client')}</h1></div>
      <div class="acts"><button class="btn p big" data-act="nouvelleCmd" data-id="${esc(id)}">${svgI('plus')} Nouvelle commande</button><a class="btn big" href="#/mesures/${esc(id)}">Prendre les mesures</a><button class="btn big" data-act="retNouveau" data-cl="${esc(id)}">${svgI('ciseaux')} Retouche</button></div></div>
      <div class="cols2"><section class="card pad"><h2>Coordonnées</h2>
        <div class="form">${[['nom', 'Nom et prénom'], ['tel', 'Téléphone', 'tel'], ['email', 'E-mail (facultatif)', 'email']].map(([k, n, t]) => `<label>${n}<input data-cl="${k}" type="${t || 'text'}" value="${esc(c[k])}"></label>`).join('')}
        <label class="w">Morphologie <small>(épaules tombantes, cambrure, ventre…)</small><textarea data-cl="morpho" rows="2">${esc(c.morpho)}</textarea></label>
        <label class="w">Notes<textarea data-cl="notes" rows="2">${esc(c.notes)}</textarea></label>
        <label class="chk w"><input type="checkbox" data-act="consent" data-id="${esc(id)}" ${c.consentement ? 'checked' : ''}> Le client accepte que ses coordonnées et ses mesures soient enregistrées ${OU}${c.consentement ? ' <small>(depuis le ' + dateFr(c.consentement) + ')</small>' : ''}.</label></div>
        <p class="small">Droit de suppression : <button class="link danger" data-act="supprClient" data-id="${esc(id)}">supprimer ce client et toutes ses mesures</button>.</p></section>
      <section><div class="chead"><h2>Rendez-vous</h2><button class="btn" data-act="rdvNouveau" data-cl="${esc(id)}">${svgI('plus')} Rendez-vous</button></div>${rdvClient(id).length ? `<div class="rvl">${rdvClient(id).map(r => ligneRdv(r, true)).join('')}</div>` : '<div class="empty">Aucun rendez-vous à venir.</div>'}
      ${D.retouches.some(r => r.client === id) ? `<h2>Retouches</h2><div class="retl">${D.retouches.filter(r => r.client === id).sort((a, b) => (b.cree || '').localeCompare(a.cree || '')).map(r => ligneRet(r, false)).join('')}</div>` : ''}
      <h2>Commandes</h2>${cmds.length ? `<div class="ordl">${cmds.map(x => { const m = modele(x.modele); return `<a class="ord" href="#/cmd/${esc(x.id)}"><span class="sw" style="${swatch(tissu(x.tissu))}"></span><span><b>${esc(x.id)}</b><small>${esc(m ? m.nom : 'modèle à choisir')} · ${dateFr(x.cree)}</small></span>${statutPill(x.statut)}</a>`; }).join('')}</div>` : '<div class="empty">Aucune commande.</div>'}
      <h2>Historique des mesures</h2>${prises.length ? `<div class="tscroll"><table class="tbl"><thead><tr><th>Mesure</th>${prises.map(p => `<th>${dateFr(p.date)}<small>${esc(p.auteur || '')}</small></th>`).join('')}</tr></thead>
        <tbody>${prises.some(p => p.morpho) ? `<tr><td>Silhouette</td>${prises.map(p => `<td class="small">${esc(morphoTexte(p.morpho)) || '—'}</td>`).join('')}</tr>` : ''}${codes.map(m => `<tr><td>${m.n}</td>${prises.map(p => `<td class="n ${(p.estimees || []).includes(m.k) ? 'est' : ''}" ${(p.estimees || []).includes(m.k) ? 'title="Estimée, non mesurée au ruban"' : ''}>${num(p.v[m.k]) ? f1(p.v[m.k]) : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">Aucune prise de mesures.</div>'}</section></div></div>`;
  }

  // ---------- E2 Magazine ----------
  function modelesFiltres() {
    return D.modeles.filter(m => m.actif !== false && (!ui.f.type || m.type === ui.f.type) && (!ui.f.occ || (m.occasions || []).includes(ui.f.occ)) && (!ui.f.coupe || m.coupe === ui.f.coupe));
  }
  function vMagazine(cmdId) {
    const list = modelesFiltres(), cmd = cmdId && S.get('commandes', cmdId), cl = cmd && client(cmd.client);
    if (ui.mag >= list.length) ui.mag = Math.max(0, list.length - 1);
    const m = list[ui.mag];
    const chips = (k, vals) => `<div class="chips">${[['', 'Tous'], ...vals].map(([v, n]) => `<button data-act="filtre" data-k="${k}" data-v="${esc(v)}" aria-pressed="${ui.f[k] === v}">${esc(n)}</button>`).join('')}</div>`;
    const plus = ui.plusMag || ui.f.occ || ui.f.coupe;
    return `<div class="mag"><div class="magf">${chips('type', C.TYPES.map(t => [t.id, t.n]))}<button class="link" data-act="plusMag">${plus ? 'Moins de filtres' : 'Plus de filtres'}</button>
      ${plus ? chips('occ', C.OCCASIONS.map(o => [o, o])) + chips('coupe', C.COUPES.map(o => [o, o])) : ''}</div>
      ${m ? `<article class="page" id="page">${dessin(m, cmd && cmd.modele === m.id ? cmd.options : null, cmd && tissu(cmd.tissu))}
        <div class="txt"><p class="kick">${esc(C.TYPES.find(t => t.id === m.type)?.n || '')} · ${esc(m.coupe)}</p><h1>${esc(m.nom)}</h1><p class="lead">${esc(m.description)}</p>
        <p class="occ">${(m.occasions || []).map(o => `<span>${esc(o)}</span>`).join('')}</p>
        ${(() => { const px = prixDepuis(m, null, cmd); return px ? `<p class="magprix"><small>À partir de</small> ${money(px)}<span>· prêt en ${D.atelier.delai || 4} semaines environ</span></p>` : ''; })()}
        <div class="acts"><a class="btn big" href="#/modele/${esc(m.id)}${cmd ? '/' + esc(cmd.id) : ''}">Détails</a><button class="btn p big" data-act="choisirModele" data-id="${esc(m.id)}" data-cmd="${esc(cmdId || '')}"><b>Choisir ›</b></button></div>
        ${cl && !ui.pres ? `<p class="small">Pour ${esc(cl.nom)} · ${esc(cmd.id)}</p>` : ''}</div>
        <button class="pg prev" data-act="mag" data-v="-1" aria-label="Page précédente" ${ui.mag ? '' : 'disabled'}>‹</button><button class="pg next" data-act="mag" data-v="1" aria-label="Page suivante" ${ui.mag < list.length - 1 ? '' : 'disabled'}>›</button></article>
        <p class="folio">${ui.mag + 1} / ${list.length}</p>` : '<div class="empty">Aucun modèle pour ces filtres.</div>'}</div>`;
  }
  // ---------- E3 Configurateur du modèle : options à gauche, dessin au centre, prix et suite à droite ----------
  const GLOSS = {revers: 'Le rabat du col de la veste : cranté (classique), en pointe (habillé), châle (arrondi, soirée).', boutons: 'Nombre de boutons sur le devant de la veste.', poches: 'Passepoilée : poche fine en fente ; à rabat : couverte d\'un rabat ; plaquée : cousue dessus, plus décontractée.', fentes: 'Ouverture au bas du dos de la veste, pour l\'aisance en marchant et assis.', pinces: 'Plis cousus à la taille du pantalon qui donnent de l\'ampleur aux hanches.', ceinture: 'Finition de la taille du pantalon : passants pour ceinture ou pattes de serrage (réglage sans ceinture).', gboutons: 'Nombre de boutons du gilet.', lrevers: 'Revers étroit : allure moderne et ajustée ; large : plus classique et affirmé.', epaules: 'Structurées : épaulette, carrure nette ; naturelles : épaulette fine, plus souple ; sans épaulette : veste très décontractée.', ppoitrine: 'La petite poche en haut à gauche, où l\'on glisse la pochette.', pticket: 'Petite poche supplémentaire au-dessus de la poche droite, héritée des vestes d\'équitation.', manchebt: 'Boutonnières fonctionnelles : les boutons de manche s\'ouvrent vraiment, signe d\'une veste sur mesure.', btcouleur: 'Matière et couleur des boutons de la veste.', boutonniere: 'Le fil de la boutonnière du revers gauche ; en couleur, c\'est une signature discrète.', surpiqures: '', surpiq: 'Couture apparente le long des revers et du devant : discrète (habillé) ou visible (plus décontracté).', coudieres: 'Pièces de daim cousues aux coudes : style tweed et campagne.', doublure: 'Le tissu intérieur de la veste. Assortie : même ton que le tissu ; en couleur, elle se voit quand la veste s\'ouvre.', monogramme: 'Vos initiales brodées à l\'intérieur de la veste.', parriere: 'Poches passepoilées au dos du pantalon, avec bouton.', gdos: 'Le dos du gilet, caché sous la veste : doublure satinée (léger) ou même tissu que le devant.', ppoches: 'Italiennes : en biais sur le côté ; droites : dans la couture de côté.', bas: 'Le revers est un repli de tissu au bas de la jambe, plus classique.'};
  const ONGLETS = {style: ['revers', 'lrevers', 'boutons', 'epaules', 'gboutons', 'pinces', 'ceinture'], extras: ['poches', 'ppoitrine', 'pticket', 'fentes', 'ppoches', 'parriere', 'bas', 'gdos'], details: ['btcouleur', 'manchebt', 'boutonniere', 'surpiq', 'coudieres', 'doublure', 'monogramme']};
  const STYLE_K = ONGLETS.style;
  const SANS_VIG = ['epaules', 'monogramme', 'lrevers_'];
  const VUE_DOS = ['fentes', 'gdos', 'coudieres', 'parriere'];
  const CROQUIS = {couleur: 'Blanc', motif: 'uni'}; // tissu blanc : les vignettes ressemblent à des croquis
  const CADRE = {v: '67 -6 166 250', g: '85 30 130 190', p: '70 196 160 250'}; // vignette recadrée sur la pièce concernée
  // vignettes en images (data:) : rendu fiable et léger sur les tablettes Android, même nombreuses dans une liste qui défile
  const VIGS = new Map();
  const vignette = (m, opts, pc, dos) => { if (!window.Dessin) return '';
    const k = JSON.stringify([m.id, m.type, opts, pc, !!dos]); if (VIGS.has(k)) return VIGS.get(k);
    const svg = window.Dessin.svg(m, opts, CROQUIS, {dos, vignette: true}).replace(/ filter="url\(#[^)]*\)"/g, '').replace(/viewBox="[^"]*"/, v => dos ? `viewBox="${pc === 'g' ? '85 20 130 240' : '72 120 156 180'}"` : CADRE[pc] ? `viewBox="${CADRE[pc]}"` : v);
    const h = `<img alt="" decoding="async" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`;
    if (VIGS.size > 400) VIGS.clear(); VIGS.set(k, h); return h; };
  // ---------- photo réaliste par IA (version en ligne uniquement : le serveur garde la clé et met les images en cache) ----------
  const PHOTOS = {};
  const iaDispo = () => !!window.FATY_WEB;
  function cleIA(m, opts, t, dos) {
    return JSON.stringify({modele: {type: m.type, nom: m.nom, coupe: m.coupe, smoking: !!(m.smoking || /smoking/i.test(m.nom || ''))}, options: {...defautsOptions(m), ...(opts || {})},
      tissu: t ? {nom: t.nom, couleur: t.couleur, motif: t.motif, composition: t.composition, photo: t.photo} : null, dos: !!dos});
  }
  function contenuIA(k, m, opts, t, dos) {
    const e = PHOTOS[k];
    if (e && e.img) return `<img src="${e.img}" alt="Photo réaliste du modèle ${esc(m.nom)}">`;
    const fond = `<div class="iafond">${window.Dessin ? window.Dessin.svg(m, opts, t, {urlTissu: x => S.urlConnue(x.photo), dos}) : ''}</div>`;
    if (e && e.charge) return fond + `<div class="iabox"><span class="spin" aria-hidden="true"></span><b>Photo en préparation…</b><small>Environ 30 secondes. Vous pouvez continuer à choisir.</small></div>`;
    if (e && e.err) return fond + `<div class="iabox"><b>Photo indisponible</b><small>${esc(e.err)}</small><button class="btn" data-act="cfgIA">Réessayer</button></div>`;
    return fond + `<div class="iabox"><b>Photo réaliste</b><small>${t ? 'Le costume avec ce tissu et ces options, porté par un modèle.' : 'Choisissez d\'abord un tissu pour une photo fidèle.'}</small><button class="btn p" data-act="cfgIA">Créer la photo</button></div>`;
  }
  async function lancerIA(k) {
    if (PHOTOS[k] && (PHOTOS[k].charge || PHOTOS[k].img)) return;
    PHOTOS[k] = {charge: true}; majIA(k);
    try {
      const r = await fetch('/api/rendu', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json', 'X-Faty': '1'}, body: k});
      const j = await r.json().catch(() => ({}));
      PHOTOS[k] = r.ok && j.image ? {img: j.image} : {err: j.erreur || 'Erreur du serveur (' + r.status + ').'};
    } catch (e) { PHOTOS[k] = {err: 'Pas de connexion internet.'}; }
    majIA(k);
  }
  function majIA(k) { const el = document.getElementById('cfgphoto'); if (el && el.dataset.k === k && ui.cfgIActx) { const [m, opts, t, dos] = ui.cfgIActx; el.innerHTML = contenuIA(k, m, opts, t, dos); } }
  function cfgEtat(m, cmd) {
    if (cmd && cmd.modele === m.id) return {opts: cmd.options, tissu: tissu(cmd.tissu)};
    ui.cfg = ui.cfg || {}; const e = ui.cfg[m.id] = ui.cfg[m.id] || {opts: {...defautsOptions(m)}, tissu: null};
    return {opts: e.opts, tissu: tissu(e.tissu)};
  }
  // Même calcul que le récapitulatif (métrage selon les mesures connues) ; sans tissu : le moins cher des tissus proposés.
  function prixDepuis(m, t, cmd) {
    if (!t) { const ps = D.tissus.map(x => prixDepuis(m, x, cmd)).filter(Boolean); return ps.length ? Math.min(...ps) : null; }
    try { const c = {...(cmd || {}), modele: m.id, tissu: t.id, options: (cmd && cmd.options) || {}}; return K.prix(K.metrage(K.contexte(c), t).metres, t, m, D.atelier, c.options).client; } catch (e) { return null; }
  }
  function vModele(id, cmdId) {
    const m = modele(id); if (!m) return '<div class="band"><div class="empty">Modèle introuvable.</div></div>';
    const type = C.TYPES.find(t => t.id === m.type), cmd = cmdId && S.get('commandes', cmdId);
    const {opts, tissu: t} = cfgEtat(m, cmd), tab = ui.cfgTab || 'style';
    const groupes = C.optionsPour(type.pc).filter(o => (ONGLETS[tab] || []).includes(o.k)).sort((a, b) => ONGLETS[tab].indexOf(a.k) - ONGLETS[tab].indexOf(b.k));
    let panneau;
    if (tab === 'tissu') {
      const q = (ui.cfgQ || '').toLowerCase(), list = D.tissus.filter(x => !q || (x.nom + ' ' + x.composition + ' ' + x.motif + ' ' + (x.couleur || '')).toLowerCase().includes(q))
        .sort((a, b) => ((m.conseilles || []).includes(b.id) - (m.conseilles || []).includes(a.id)) || a.nom.localeCompare(b.nom));
      panneau = `<input class="search" id="cfgQ" placeholder="Rechercher un tissu…" value="${esc(ui.cfgQ || '')}" aria-label="Rechercher un tissu"><p class="cfgn">${list.length} / ${D.tissus.length}</p>
        <div class="cfgtis">${list.map(x => `<button class="${t && t.id === x.id ? 'on' : ''}" data-act="cfgTissu" data-id="${esc(x.id)}" data-m="${esc(m.id)}" data-cmd="${esc(cmdId || '')}"><span class="sw" style="${swatch(x)}"></span><span class="cfgl"><b>${esc(x.nom)}</b>${ui.pres ? '' : `<i>${money(x.prixVente)}/m</i>`}</span><small>${esc(x.composition)} · ${esc(x.motif)}</small></button>`).join('') || '<div class="empty">Aucun tissu.</div>'}</div>`;
    } else panneau = groupes.length ? groupes.map(o => `<h3>${esc(o.n)}${GLOSS[o.k] ? `<button class="aide" data-act="aide" data-k="${o.k}" aria-label="Explication">?</button>` : ''}</h3>${ui.aide === o.k ? `<p class="aidet">${esc(GLOSS[o.k])}</p>` : ''}<div class="cfgo ${o.couleur ? 'coul' : ''} ${SANS_VIG.includes(o.k) ? 'txt' : ''}">${o.v.map(v => { const sel = (opts[o.k] || o.v[0]) === v, px = (o.px || {})[v], cc = (o.c || {})[v];
        const vis = SANS_VIG.includes(o.k) ? '' : o.couleur ? `<span class="pastille ${cc ? '' : 'vide'} ${cc === 'paisley' ? 'paisley' : ''}" style="${cc && cc !== 'paisley' ? 'background:' + cc : ''}"></span>` : `<span class="vg">${vignette(m, {...opts, [o.k]: v}, o.pc, VUE_DOS.includes(o.k))}</span>`;
        return `<button class="${sel ? 'on' : ''}" data-act="cfgOpt" data-m="${esc(m.id)}" data-cmd="${esc(cmdId || '')}" data-k="${o.k}" data-v="${esc(v)}" aria-pressed="${sel}">${vis}<span>${esc(v)}${px ? ` <em class="sup">+${money(px)}</em>` : ''}</span></button>`; }).join('')}</div>${o.k === 'monogramme' && opts.monogramme === 'Avec' && cmd ? `<label class="mono">Initiales brodées<input data-cf="monogramme" data-id="${esc(cmd.id)}" maxlength="4" value="${esc(cmd.monogramme || '')}" placeholder="J.D."></label>` : ''}`).join('')
      : '<div class="empty">Pas d\'option ici pour ce modèle.</div>';
    const pr = prixDepuis(m, t, {...(cmd || {}), options: opts});
    const suivant = cmd ? `<button class="btn p big cfgnext" data-act="choisirModele" data-id="${esc(m.id)}" data-cmd="${esc(cmdId)}">Suivant ›</button>`
      : `<button class="btn p big cfgnext" data-act="choisirModele" data-id="${esc(m.id)}" data-cmd="">Choisir ›</button>`;
    return `<div class="cfg">
      <aside class="cfgp">${panneau}</aside>
      <nav class="cfgt" aria-label="Personnaliser">${[['tissu', 'Tissu', 'tissu'], ['style', 'Style', 'ciseaux'], ['extras', 'Poches', 'poche'], ['details', 'Détails', 'pinceau']].map(([k, n, ic]) => `<button class="${tab === k ? 'on' : ''}" data-act="cfgTab" data-v="${k}">${svgI(ic)}<span>${n}</span></button>`).join('')}</nav>
      <div class="cfgv">${ui.cfgIA && iaDispo() ? (() => { const k = cleIA(m, opts, t, !!ui.cfgDos); ui.cfgIAk = k; ui.cfgIActx = [m, opts, t, !!ui.cfgDos]; return `<div class="cfgd cfgphoto" id="cfgphoto" data-k="${esc(k)}">${contenuIA(k, m, opts, t, !!ui.cfgDos)}</div>`; })() : dessin(m, opts, t, 'cfgd', !!ui.cfgDos)}${iaDispo() ? `<div class="cfgmode" role="group" aria-label="Rendu"><button class="${ui.cfgIA ? '' : 'on'}" data-act="cfgMode" data-v="">Croquis</button><button class="${ui.cfgIA ? 'on' : ''}" data-act="cfgMode" data-v="1">Photo</button></div>` : ''}<div class="cfgface" role="group" aria-label="Vue"><button class="${ui.cfgDos ? '' : 'on'}" data-act="cfgDos" data-v="">Face</button><button class="${ui.cfgDos ? 'on' : ''}" data-act="cfgDos" data-v="1">Dos</button></div>${pr ? `<span class="cfgbadge">${t ? '' : 'dès '}${money(pr)}</span>` : ''}
        <a class="cfgback" href="#/magazine${cmd ? '/' + esc(cmd.id) : ''}" aria-label="Retour au magazine">‹</a></div>
      <div class="cfgi"><p class="kick">${esc(type?.n || '')} · ${esc(m.coupe)}</p><h1>${esc(m.nom)}</h1>
        ${pr ? `<p class="cfgprix"><small>${t ? 'Prix indicatif' : 'À partir de'}</small>${money(pr)}</p><p class="cfgdel">Prêt en ${D.atelier.delai || 4} semaines environ · ${D.atelier.essayages ?? 2} essayages</p>` : ''}
        ${suivant}
        ${(() => { const def = defautsOptions(m), ch = C.optionsPour(type.pc).filter(o => opts[o.k] && opts[o.k] !== def[o.k]); return ch.length ? `<div class="cfgchoix"><b>Vos choix</b>${ch.map(o => `<span>${esc(o.n.replace(/ \(.*\)/, ''))} : ${esc(opts[o.k])}</span>`).join('')}</div>` : `<p class="cfgdesc">${esc(m.description)}</p>`; })()}
        ${t ? `<p class="cfgsel"><span class="sw sm" style="${swatch(t)}"></span>${esc(t.nom)}</p>` : `<button class="link" data-act="cfgTab" data-v="tissu">Choisir le tissu</button>`}
        ${cmd && client(cmd.client) && !ui.pres ? `<p class="small">Pour ${esc(client(cmd.client).nom)} · ${esc(cmd.id)}</p>` : ''}</div></div>`;
  }
  function defautsOptions(m) { const t = C.TYPES.find(x => x.id === m.type); return Object.fromEntries(C.optionsPour(t ? t.pc : []).map(o => [o.k, (m.defauts || {})[o.k] || o.v[0]])); }

  // ---------- commande ----------
  const ETAPES = [['modele', 'Modèle'], ['mesures', 'Mesures'], ['tissu', 'Tissu'], ['recap', 'Valider'], ['patron', 'Patron'], ['coupe', 'Coupe']];
  function etapeCourante(c) {
    if (!c.modele) return 'modele';
    if (!c.mesure) return 'mesures';
    if (!c.tissu) return 'tissu';
    if (c.statut === 'mesures prises' || c.statut === 'brouillon') return 'recap';
    if (c.statut === 'tissu réservé') return 'patron';
    return 'coupe';
  }
  function stepper(c, et) {
    const i0 = ETAPES.findIndex(e => e[0] === etapeCourante(c)), ic = ETAPES.findIndex(e => e[0] === (et === 'metrage' ? 'recap' : et));
    const groupe = ic >= 4 ? [4, 6] : [0, 4], tot = groupe[1] - groupe[0];
    return `<p class="stepn">${ic >= 4 ? 'Atelier' : 'Commande'} · étape ${ic - groupe[0] + 1} sur ${tot}</p><ol class="steps">${ETAPES.map(([k, n], i) => { if (i < groupe[0] || i >= groupe[1]) return ''; const href = k === 'modele' ? `#/magazine/${c.id}` : `#/cmd/${c.id}/${k}`, cls = i === ic ? 'on' : i < i0 ? 'ok' : '';
      return `<li class="${cls}">${i <= Math.max(i0, ic) ? `<a href="${href}">` : '<span>'}<i>${i < i0 && i !== ic ? '✓' : i - groupe[0] + 1}</i>${n}${i <= Math.max(i0, ic) ? '</a>' : '</span>'}</li>`; }).join('')}</ol>`;
  }
  // Barre du bas : retour et action suivante, toujours au même endroit.
  function barre(retour, action) {
    return `<div class="nextbar">${retour ? `<a class="btn big" href="${retour}">‹ Retour</a>` : '<span></span>'}${action || ''}</div>`;
  }
  // Annulation possible tant que le patron n'a pas été imprimé (ni le tissu coupé)
  const annulable = c => ['brouillon', 'mesures prises', 'tissu réservé'].includes(c.statut) && !c.sorti && !D.patrons.some(p => p.commande === c.id);
  function vCommande(id, et) {
    const c = S.get('commandes', id); if (!c) return '<div class="band"><div class="empty">Commande introuvable.</div></div>';
    if (!et) { const e = etapeCourante(c); if (e === 'modele') { setTimeout(() => go('magazine/' + id)); return ''; } et = e; }
    const cl = client(c.client), m = modele(c.modele);
    const tete = `<div class="chead"><h1>${esc(cl ? cl.nom : '')}${m ? ' <small>· ' + esc(m.nom) + '</small>' : ''}</h1>${ui.pres ? '' : `<span class="acts" style="margin:0"><button class="btn ghost" data-act="rdvNouveau" data-cl="${esc(c.client)}" data-cmd="${esc(c.id)}" data-t="${['coupé', 'essayage'].includes(c.statut) ? 'Essayage' : c.statut === 'terminé' ? 'Livraison' : 'Mesures'}">${svgI('agenda')}<span class="tl">Rendez-vous</span></button><a class="btn ghost" href="#/client/${esc(c.client)}">Fiche client</a>${annulable(c) ? `<button class="btn ghost danger" data-act="annuler" data-id="${esc(c.id)}">Annuler la commande</button>` : ''}</span>`}</div>${c.statut === 'annulée' ? '<p class="avert">Commande annulée.</p>' : ''}${stepper(c, et)}`;
    const corps = {mesures: () => vMesures(c), tissu: () => vTissus(c), recap: () => vRecap(c), metrage: () => vMetrage(c), patron: () => vPatron(c), coupe: () => vCoupe(c)}[et];
    return `<div class="band cmd">${tete}${corps ? corps() : ''}</div>`;
  }


  // ---------- Ajustement parfait : morphologie illustrée ----------
  const MORPHO = [
    {k: 'epaules', n: 'Épaules', v: ['Tombantes', 'Normales', 'Carrées']},
    {k: 'ventre', n: 'Ventre', v: ['Plat', 'Normal', 'Rond']},
    {k: 'posture', n: 'Dos', v: ['Droit', 'Normal', 'Voûté']},
    {k: 'poitrine', n: 'Poitrine', v: ['Fine', 'Normale', 'Forte']},
    {k: 'fessier', n: 'Fessier', v: ['Plat', 'Normal', 'Rebondi']}];
  // petites silhouettes au trait : de face pour épaules et poitrine, de profil pour le reste
  function morphoSvg(k, i) {
    const L = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
    let d;
    if (k === 'epaules') { const y = [26, 18, 13][i]; d = `M40 4c-6 0-9 5-9 10s3 9 9 9 9-4 9-9-3-10-9-10zM34 23v4M46 23v4M34 27C24 ${y + 1} 14 ${y} 10 ${y + 4}L8 70M46 27c10 ${y - 26} 20 ${y - 27} 24 ${y - 23}L72 70M22 ${y + 8}L24 76h32l2-${76 - y - 8}`; }
    else if (k === 'poitrine') { const w = [10, 14, 19][i]; d = `M40 4c-6 0-9 5-9 10s3 9 9 9 9-4 9-9-3-10-9-10zM34 23v4M46 23v4M34 27c-9 0-16 1-20 4L12 70M46 27c9 0 16 1 20 4l2 39M${40 - w - 6} 34c2 ${w} 4 ${w + 6} ${w + 6} ${w + 8}M${40 + w + 6} 34c-2 ${w} -4 ${w + 6} -${w + 6} ${w + 8}M26 76h28`; }
    else { // profil : la face avant à droite
      const b = k === 'ventre' ? [0, 5, 12][i] : 2, f = k === 'fessier' ? [0, 5, 11][i] : 3, dos = k === 'posture' ? [0, 4, 10][i] : 3;
      d = `M42 4c-6 0-9 4-9 9 0 6 4 10 9 10 5 0 8-3 9-8l-1-6c-1-3-4-5-8-5zM38 23c-${dos} 4-${6 + dos} 10-${6 + dos} 20 0 8 1 12 2 16-1 4-${3 + f} 8-${3 + f} 14 0 3 1 5 3 7M38 23c4 2 8 4 9 9 1 4 0 7 1 10 ${b} 4 ${b} 9 ${b / 2} 14-${b / 2} 3-2 6-2 10M30 78l2-8M46 78l-1-8`;
    }
    return `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="${d}" ${L}/></svg>`;
  }
  // Profil corporel : taille, poids, âge -> mensurations estimées (le tailleur corrige ensuite au ruban).
  const AJUST = {ventre: ['taille', [-4, 0, 7]], poitrine: ['poitrine', [-4, 0, 5]], fessier: ['bassin', [-3, 0, 4]]};
  function estimer(mo) {
    const H = +mo.taille || 175, W = +mo.poids || 75, A = +mo.age || 35, r = x => Math.round(x * 2) / 2;
    const e = {cou: .18 * W + .06 * H + 12, carrureDos: .1 * W + .15 * H + 9, epaule: .06 * H + .03 * W + 2.5,
      poitrine: .42 * W + .2 * H + .08 * A + 27, taille: .75 * W + .25 * A + 7 + .05 * H, bassin: .45 * W + .25 * H + 18,
      brasLong: .365 * H - .5, brasTour: .3 * W + 6, poignet: .06 * W + .03 * H + 6, veste: .42 * H + 1, hauteurTaille: .245 * H,
      cuisse: .45 * W + .07 * H + 8, pantalon: .6 * H - 2, entrejambe: .46 * H - 1, bas: 42 + (W - 75) * .05};
    e.carrureDevant = e.carrureDos - 3; e.genou = .15 * W + .12 * H + 5; e.longTailleDevant = .25 * H + 2;
    for (const g of MORPHO) if (AJUST[g.k] && mo[g.k]) e[AJUST[g.k][0]] += AJUST[g.k][1][g.v.indexOf(mo[g.k])] || 0;
    e.ventre = e.taille + 4 + (mo.ventre === 'Rond' ? 4 : mo.ventre === 'Plat' ? -3 : 0);
    for (const k in e) e[k] = r(e[k]);
    return e;
  }
  function appliquerEstimation(M) { // remplace seulement les valeurs vides ou déjà estimées
    const e = estimer(M.morpho); M.est = M.est || [];
    for (const m of C.mesuresPour(M.pcs)) if (!num(M.v[m.k]) || M.est.includes(m.k)) { M.v[m.k] = e[m.k]; if (!M.est.includes(m.k)) M.est.push(m.k); }
  }
  const corpsPoints = cls => `<svg class="pts ${cls || ''}" viewBox="20 0 160 410" aria-hidden="true"><defs><pattern id="ptn" width="4.2" height="4.2" patternUnits="userSpaceOnUse"><circle cx="2.1" cy="2.1" r="1.05" fill="#1b1b1d"/></pattern></defs><g class="body"><ellipse cx="100" cy="32" rx="17" ry="21"/><path d="M108,58C112.0,59.3 112.3,64.0 116,66C119.7,68.0 125.7,68.3 130,70C134.3,71.7 138.8,72.7 142,76C145.2,79.3 147.2,82.7 149,90C150.8,97.3 151.8,108.3 153,120C154.2,131.7 154.8,146.7 156,160C157.2,173.3 158.7,188.3 160,200C161.3,211.7 162.8,222.3 164,230C165.2,237.7 167.5,242.3 167,246C166.5,249.7 163.0,253.0 161,252C159.0,251.0 156.8,247.8 155,240C153.2,232.2 151.8,217.5 150,205C148.2,192.5 145.8,177.8 144,165C142.2,152.2 140.5,136.8 139,128C137.5,119.2 135.8,110.3 135,112C134.2,113.7 134.8,128.7 134,138C133.2,147.3 130.3,158.0 130,168C129.7,178.0 131.2,189.7 132,198C132.8,206.3 134.8,207.3 135,218C135.2,228.7 134.3,244.7 133,262C131.7,279.3 128.7,302.7 127,322C125.3,341.3 123.0,365.0 123,378C123.0,391.0 127.2,395.3 127,400C126.8,404.7 125.5,405.2 122,406C118.5,406.8 109.0,409.3 106,405C103.0,400.7 104.0,393.8 104,380C104.0,366.2 106.0,341.7 106,322C106.0,302.3 105.0,277.3 104,262C103.0,246.7 101.3,230.0 100,230C98.7,230.0 97.0,246.7 96,262C95.0,277.3 94.0,302.3 94,322C94.0,341.7 96.0,366.2 96,380C96.0,393.8 97.0,400.7 94,405C91.0,409.3 81.5,406.8 78,406C74.5,405.2 73.2,404.7 73,400C72.8,395.3 77.0,391.0 77,378C77.0,365.0 74.7,341.3 73,322C71.3,302.7 68.3,279.3 67,262C65.7,244.7 64.8,228.7 65,218C65.2,207.3 67.2,206.3 68,198C68.8,189.7 70.3,178.0 70,168C69.7,158.0 66.8,147.3 66,138C65.2,128.7 65.8,113.7 65,112C64.2,110.3 62.5,119.2 61,128C59.5,136.8 57.8,152.2 56,165C54.2,177.8 51.8,192.5 50,205C48.2,217.5 46.8,232.2 45,240C43.2,247.8 41.0,251.0 39,252C37.0,253.0 33.5,249.7 33,246C32.5,242.3 34.8,237.7 36,230C37.2,222.3 38.7,211.7 40,200C41.3,188.3 42.8,173.3 44,160C45.2,146.7 45.8,131.7 47,120C48.2,108.3 49.2,97.3 51,90C52.8,82.7 54.8,79.3 58,76C61.2,72.7 65.7,71.7 70,70C74.3,68.3 80.3,68.0 84,66C87.7,64.0 88.0,59.3 92,58C96.0,56.7 104.0,56.7 108,58Z"/></g></svg>`;
  const CURS = [['taille', 'Taille', 140, 210, 175, 'cm'], ['poids', 'Poids', 40, 150, 75, 'kg'], ['age', 'Âge', 14, 90, 35, 'ans']];
  function vMorpho(M, cl) {
    const mo = M.morpho, prenom = esc(cl.nom.split(' ')[0]);
    if (!M.estime) return `<div class="profil"><div class="pscene"><h2>Créons le profil corporel de ${prenom}</h2>${corpsPoints()}</div>
      <div class="psheet"><p class="pq">D'abord, parlez-nous un peu du client :</p>
      ${CURS.map(([k, n, a, b, d, u]) => `<label class="curs"><span>${n}</span><output id="o-${k}">${esc(mo[k] || d)} ${u}</output><input type="range" id="mo-${k}" min="${a}" max="${b}" step="1" value="${esc(mo[k] || d)}" data-u="${u}"></label>`).join('')}
      <button class="btn p big w" data-act="profilEstime">Estimer les mensurations</button>
      <button class="link" data-act="mesNav" data-v="1">Passer et mesurer directement au ruban</button></div></div>`;
    const v = M.v, carte = (k, n) => { const x = num(v[k]); const [e, d] = x ? String(x).split('.') : ['—']; return `<button class="mcarte" data-act="mesAller" data-k="${k}"><span>${n}${x ? `<i class="${M.est.includes(k) ? 'es' : 'ru'}">${M.est.includes(k) ? 'estimée' : 'au ruban'}</i>` : ''}</span><b>${e}${d ? `<small>,${d}</small>` : ''}${x ? ' cm' : ''}</b></button>`; };
    return `<div class="profil estime"><div class="pres2"><div><h2>Mensurations estimées de ${prenom}</h2>
      <p class="tip">${esc([mo.taille && mo.taille + ' cm', mo.poids && mo.poids + ' kg', mo.age && mo.age + ' ans'].filter(Boolean).join(' · '))}. ${M.est.length < C.mesuresPour(M.pcs).length ? ' Les mesures déjà prises au ruban sont gardées.' : ''} Touchez une carte pour corriger.</p>
      <div class="mcartes">${carte('brasLong', 'Longueur bras')}${carte('carrureDos', 'Carrure dos')}${carte('poitrine', 'Poitrine')}${carte('taille', 'Taille')}${carte('ventre', 'Ventre')}${carte('bassin', 'Hanches')}<button class="mcarte plus" data-act="mesNav" data-v="1"><span>Voir plus</span><b>→</b></button></div></div>
      ${corpsPoints('grand')}</div>
      <h3 class="affine">Affiner la silhouette</h3>
      ${MORPHO.map(g => `<h3>${g.n}</h3><div class="mochoix">${g.v.map((x, i) => `<button class="${(mo[g.k] || g.v[1]) === x ? 'on' : ''}" data-act="morpho" data-k="${g.k}" data-v="${esc(x)}" aria-pressed="${(mo[g.k] || g.v[1]) === x}">${morphoSvg(g.k, i)}<span>${esc(x)}</span></button>`).join('')}</div>`).join('')}
      <div class="pbar"><button class="btn big" data-act="profilRetour">${svgI('silh')} Taille / Poids</button><button class="btn p big" data-act="mesNav" data-v="1">Mettre à jour les mensurations →</button></div></div>`;
  }
  const morphoTexte = mo => mo ? [mo.taille && mo.taille + ' cm', mo.poids && mo.poids + ' kg', ...MORPHO.map(g => mo[g.k] && mo[g.k] !== g.v[1] ? g.n.toLowerCase() + ' ' + mo[g.k].toLowerCase() : '')].filter(Boolean).join(' · ') : '';

  // ---------- E5 Mesures ----------
  function initMes(cl, c) {
    const pcs = c ? C.TYPES.find(t => t.id === modele(c.modele)?.type)?.pc || ['v', 'g', 'p'] : ['v', 'g', 'p'];
    const ref = c && c.mesure ? S.get('mesures', c.mesure) : dernierePrise(cl.id);
    try { const b = JSON.parse(localStorage.getItem('triza-mes') || 'null'); if (b && b.cle === (c ? c.id : '') + '|' + cl.id && Object.keys(b.v || {}).length) { ui.mes = {...b, fraiche: true, saisie: ''}; ui.toast = 'Prise de mesures en cours reprise.'; return; } } catch (e) { }
    ui.mes = {fraiche: true, cle: (c ? c.id : '') + '|' + cl.id, cl: cl.id, cmd: c ? c.id : null, pcs, v: {...(ref ? ref.v : {})}, morpho: {...(ref && ref.morpho || {})}, i: -1, estime: !!(ref && ref.morpho && ref.morpho.taille), est: [], depuis: ref ? ref.date : null, com: '', saisie: ''};
  }
  function vMesures(c, clId) {
    const cl = client(c ? c.client : clId); if (!cl) return '<div class="empty">Client introuvable.</div>';
    if (!ui.mes || ui.mes.cle !== (c ? c.id : '') + '|' + cl.id) initMes(cl, c);
    const M = ui.mes, list = C.mesuresPour(M.pcs), n = list.length, fin = M.i >= n, x = list[Math.max(0, Math.min(M.i, n - 1))];
    const ctl = C.controles(M.v, M.pcs), ctlK = new Set(ctl.filter(e => !e.manque).map(e => e.k));
    const side = `<ol class="mlist"><li><button data-act="mesI" data-v="-1" class="${M.i === -1 ? 'on' : ''} ${M.morpho.epaules ? 'ok' : ''}"><span>Profil</span><b>${M.morpho.taille ? esc(M.morpho.taille) : '—'}</b></button></li>${list.map((m, i) => `<li><button data-act="mesI" data-v="${i}" class="${i === M.i ? 'on' : ''} ${ctlK.has(m.k) ? 'bad' : num(M.v[m.k]) ? 'ok' : ''}"><span>${m.n}${m.opt ? ' <small>(facultatif)</small>' : ''}</span><b>${num(M.v[m.k]) ? f1(M.v[m.k]) : '—'}</b></button></li>`).join('')}
      <li><button data-act="mesI" data-v="${n}" class="${fin ? 'on' : ''}"><span>Récapitulatif</span><b>✓</b></button></li></ol>`;
    const entete = c ? '' : `<div class="hrow"><div><p class="kick">Prise de mesures</p><h1>${esc(cl.nom)}</h1></div><a class="btn ghost" href="#/client/${esc(cl.id)}">Fiche client</a></div>`;
    if (!cl.consentement) return entete + `<div class="card pad"><h2>Consentement du client</h2><p>Avant d'enregistrer des mesures, le client doit accepter qu'elles soient gardées ${OU}.</p><button class="btn p big" data-act="consent" data-id="${esc(cl.id)}" data-v="1">Le client accepte</button></div>`;
    let centre;
    if (M.i === -1) centre = vMorpho(M, cl);
    else if (fin) {
      const aisM = c ? modele(c.modele)?.aisances || {} : {}, aisC = c ? c.aisances || {} : {};
      centre = `<div class="mfin"><h2>Récapitulatif</h2>${morphoTexte(M.morpho) ? `<p><b>Silhouette :</b> ${esc(morphoTexte(M.morpho))}</p>` : ''}${M.depuis ? `<p class="small">Valeurs reprises de la prise du ${dateFr(M.depuis)}, modifiables.</p>` : ''}
        ${ctl.length ? `<ul class="alerts">${ctl.map(e => `<li class="${e.grave ? 'grave' : ''}">${esc(e.msg)}</li>`).join('')}</ul>` : '<p class="okmsg">Toutes les mesures sont cohérentes.</p>'}
        ${c && M.pcs.includes('p') ? `<h3>Aisances de ce client <small>(cm, ajoutées aux valeurs par défaut du modèle)</small></h3><div class="form">${[['taille', 'Aisance à la taille'], ['bassin', 'Aisance au bassin']].map(([k, nn]) => `<label>${nn} <small>(modèle : ${f1(aisM[k] || 0)})</small><input data-ais="${k}" inputmode="decimal" value="${esc(aisC[k] ?? '')}" placeholder="0"></label>`).join('')}</div>` : ''}
        <label class="w">Commentaire<textarea id="mescom" rows="2">${esc(M.com)}</textarea></label>
        <div class="acts"><button class="btn p big" data-act="mesSave" ${ctl.some(e => e.manque || e.grave) ? 'disabled' : ''}>Enregistrer la prise de mesures</button></div>
        ${ctl.some(e => e.manque) ? '<p class="small">Complétez les mesures obligatoires pour enregistrer.</p>' : ctl.some(e => e.grave) ? '<p class="small warn">Corrigez l\'incohérence signalée en rouge pour enregistrer.</p>' : ''}</div>`;
    } else {
      const val = M.saisie !== '' ? M.saisie : num(M.v[x.k]) ? String(M.v[x.k]).replace('.', ',') : '';
      const bad = C.controles({...M.v}, M.pcs).filter(e => e.k === x.k && !e.manque);
      centre = `<div class="mone"><div class="fig"><svg viewBox="0 0 200 410" aria-hidden="true">${C.SILHOUETTE}<g class="mk on">${x.sh}</g></svg></div>
        <div class="mval"><p class="kick">Mesure ${M.i + 1} sur ${n}</p><h2>${x.n}</h2><p class="tip">${esc(x.tip)}</p>
        <div class="disp ${bad.length ? 'bad' : ''}"><span id="mdisp">${esc(val) || '<i>…</i>'}</span> cm</div>
        <p class="warn" id="mwarn">${bad.map(e => esc(e.msg)).join('<br>')}</p>
        <div class="keys np">${['7', '8', '9', '4', '5', '6', '1', '2', '3', ',5', '0', 'x'].map(k => `<button data-act="mesK" data-v="${k}">${k === 'x' ? '⌫' : k === ',5' ? '½' : k}</button>`).join('')}</div>
        <div class="acts"><button class="btn big" data-act="mesNav" data-v="-1" ${M.i ? '' : 'disabled'}>‹ Précédente</button><button class="btn p big" data-act="mesNav" data-v="1">${M.i < n - 1 ? 'Suivante ›' : 'Récapitulatif ›'}</button></div></div></div>`;
    }
    return entete + `<div class="mes">${side}${centre}</div>`;
  }
  function morphoLire() { if (!ui.mes) return; for (const [k] of CURS) { const x = $('mo-' + k); if (x && x.dataset.touche) ui.mes.morpho[k] = x.value; } }
  const ctlGrave = M => C.controles(M.v, M.pcs).some(e => e.grave);
  function brouillonMes(M) { try { if (M) localStorage.setItem('triza-mes', JSON.stringify(M)); else localStorage.removeItem('triza-mes'); } catch (e) { } }
  function mesValide() { // enregistre la saisie en cours dans ui.mes.v
    const M = ui.mes; if (!M || M.saisie === '') return;
    const list = C.mesuresPour(M.pcs), x = list[M.i]; if (!x) return;
    const v = num(M.saisie); if (v) { M.v[x.k] = v; if (M.est) M.est = M.est.filter(k => k !== x.k); } else delete M.v[x.k];
    M.saisie = '';
  }
  function mesTouche(k) {
    const M = ui.mes, list = C.mesuresPour(M.pcs), x = list[M.i];
    let s = M.saisie !== '' ? M.saisie : num(M.v[x.k]) ? String(M.v[x.k]).replace('.', ',') : '';
    if (M.fraiche && /^\d$/.test(k)) s = '';
    M.fraiche = false;
    if (k === 'x') s = s.slice(0, -1);
    else if (k === ',5') s = (s.replace(/,.*$/, '') || '0') + ',5';
    else if (s.includes(',')) return; // demi-centimètre au plus
    else if (s.length < 3) s = (s === '0' ? '' : s) + k;
    M.saisie = s || '';
    if (!s) { delete M.v[x.k]; M.saisie = ''; } else { M.v[x.k] = num(s); if (M.est) M.est = M.est.filter(e => e !== x.k); }
    M.saisie = '';
    render();
  }

  // ---------- E6 Tissus ----------
  // cartes tissu : estimation rapide ; calcul exact pour le tissu choisi et avant d'annoncer un stock insuffisant
  function besoin(c, t, dispo = Infinity) {
    const ctx = K.contexte(c), b = K.metrage(ctx, t, D.atelier, true);
    return c.tissu === t.id || b.metres > dispo ? K.metrage(ctx, t, D.atelier) : b;
  }
  function vTissus(c) {
    const ctx = K.contexte(c), m = ctx.modele;
    const list = D.tissus.map(t => { const st = S.stockTissu(t.id), b = besoin(c, t, st.maxRouleau); return {t, b, st, ok: st.maxRouleau >= b.metres, cons: (m.conseilles || []).includes(t.id)}; })
      .filter(x => (!ui.tf.col || x.t.couleur === ui.tf.col) && (!ui.tf.mot || x.t.motif === ui.tf.mot) && (!ui.tf.prix || (ui.tf.prix === 'bas' ? x.t.prixVente <= 50 : x.t.prixVente > 50)))
      .sort((a, b) => (b.ok - a.ok) || (b.cons - a.cons) || a.t.nom.localeCompare(b.t.nom));
    const cols = [...new Set(D.tissus.map(t => t.couleur).filter(Boolean))], mots = [...new Set(D.tissus.map(t => t.motif))];
    const chips = (k, vals) => `<div class="chips">${[['', 'Tous'], ...vals].map(([v, n]) => `<button data-act="tf" data-k="${k}" data-v="${esc(v)}" aria-pressed="${ui.tf[k] === v}">${esc(n)}</button>`).join('')}</div>`;
    const sel = tissu(c.tissu);
    const plus = ui.plusTis || ui.tf.col || ui.tf.prix;
    return `<div class="tis"><div><div class="magf">${chips('mot', mots.map(x => [x, x]))}<button class="link" data-act="plusTis">${plus ? 'Moins de filtres' : 'Couleur, prix…'}</button>
      ${plus ? chips('col', cols.map(x => [x, x])) + chips('prix', [['bas', 'Jusqu\'à 50 ' + (D.atelier.devise || '€') + '/m'], ['haut', 'Plus de 50 ' + (D.atelier.devise || '€') + '/m']]) : ''}</div>
      <div class="tgrid">${list.map(({t, b, st, ok, cons}) => `<button class="tcard ${ok ? '' : 'off'} ${c.tissu === t.id ? 'sel' : ''}" data-act="${ok ? 'choisirTissu' : ''}" data-id="${esc(t.id)}" ${ok ? '' : 'aria-disabled="true"'}>
        <span class="sw" style="${swatch(t)}"></span>${cons ? '<span class="badge">Conseillé</span>' : ''}
        <b>${esc(t.nom)}</b><small>${esc(t.composition)} · ${esc(t.motif)}${t.poids ? ' · ' + t.poids + ' g/m²' : ''}</small>
        <small>${money(t.prixVente)} le mètre${ui.pres ? '' : ` · laize ${t.laize} cm`}</small>
        <small class="${ok ? 'okc' : 'ko'}">${ok ? (ui.pres ? 'Disponible' : `Besoin ≈ ${f1(b.metres)} m · ${f1(st.dispo)} m dispo`) : 'Stock insuffisant'}</small></button>`).join('') || '<div class="empty">Aucun tissu pour ces filtres.</div>'}</div></div>
      <aside class="apercu"><h2>Aperçu</h2><div class="pview">${ui.vue === 'etoffe' && sel ? `<div class="etoffe" style="${swatch(sel)}"></div>` : dessin(m, c.options, sel, 'croquis')}</div>
        <div class="chips"><button data-act="vue" data-v="porte" aria-pressed="${ui.vue !== 'etoffe'}">Sur le modèle</button><button data-act="vue" data-v="etoffe" aria-pressed="${ui.vue === 'etoffe'}">Tissu de près</button></div>
        ${sel ? `<p><b>${esc(sel.nom)}</b><br><small>${esc(sel.composition)}</small></p>` : '<p class="small">Touchez un tissu pour le voir sur le modèle.</p>'}</aside></div>
      ${barre(ui.pres ? '' : `#/cmd/${esc(c.id)}/mesures`, sel ? `<a class="btn p big" href="#/cmd/${esc(c.id)}/recap">Continuer avec ce tissu ›</a>` : '<button class="btn p big" disabled>Choisissez un tissu</button>')}`;
  }
  // ---------- E7 Récapitulatif ----------
  function conditions(c, prix, valide) {
    const sem = D.atelier.delai || 4, liv = c.livraison || ajoutJours(aujourdhui(), 7 * sem), ac = c.acompte ?? Math.round(prix * (D.atelier.acompteTaux ?? 30) / 100), ess = D.atelier.essayages ?? 2;
    const tard = c.evenement && liv > c.evenement;
    const champ = (k, n, type, v, extra = '') => `<label>${n}<input type="${type}" data-cf="${k}" data-id="${esc(c.id)}" value="${esc(v ?? '')}" ${extra}></label>`;
    return `<div class="conds"><ul class="cond">
        <li>${svgI('agenda')}<span><b>Livraison ${valide || c.livraison ? 'prévue le ' + esc(jourLong(liv).toLowerCase()) : `vers le ${esc(jourLong(liv).toLowerCase())}`}</b><small>${valide || c.livraison ? '' : `Soit ${sem} semaines environ. `}${ess} essayage${ess > 1 ? 's' : ''} : après la coupe, puis avant la finition</small></span></li>
        <li>${svgI('stock')}<span><b>Acompte ${money(ac)} ${c.acompteRecu ? 'versé' : 'à la commande'}</b><small>Solde ${money(Math.max(0, prix - ac))} à la livraison</small></span></li>
        ${c.evenement ? `<li class="${tard && !ui.pres ? 'ko' : ''}">${svgI('oeil')}<span><b>Événement le ${esc(jourLong(c.evenement).toLowerCase())}</b><small>${!tard ? 'Le costume sera prêt à temps.' : ui.pres ? 'Votre tailleur va organiser un calendrier resserré pour que tout soit prêt à temps.' : 'Attention : la livraison prévue est après l’événement. Avancez la date de livraison.'}</small></span></li>` : ''}</ul>
      <div class="form condf">${champ('evenement', 'Date de l’événement (mariage…)', 'date', c.evenement)}${ui.pres ? '' : champ('livraison', 'Date de livraison', 'date', liv) + champ('prixConvenu', 'Prix convenu (€)', 'number', c.prixConvenu || prix, 'inputmode="decimal" min="0"') + champ('acompte', 'Acompte demandé (€)', 'number', ac, 'inputmode="decimal" min="0"') + `<label class="chk"><input type="checkbox" data-cf="acompteRecu" data-id="${esc(c.id)}" ${c.acompteRecu ? 'checked' : ''}> Acompte encaissé${c.acompteRecu ? ' le ' + esc(dateFr(c.acompteRecu)) : ''}</label>`}</div></div>`;
  }
  function pdfA4(dessine) {
    const P = window.Patron.bas, PT = P.PT, H = 29.7, pages = []; let s = [];
    const N = v => (Math.round(v * 100) / 100).toString(), X = x => N(x * PT), Y = y => N((H - y) * PT);
    const coul = o => o.grey ? '0.42 0.42 0.45' : o.rouge ? '0.61 0.14 0.21' : '0.09 0.09 0.11';
    const api = {
      t: (x, y, size, str, o = {}) => { str = String(str ?? ''); const w = P.textW(str) * size / PT * (o.bold ? 1.06 : 1), xx = o.right ? x - w : o.mid ? x - w / 2 : x; s.push(`${coul(o)} rg BT /${o.bold ? 'F2' : 'F1'} ${N(size)} Tf ${X(xx)} ${Y(y)} Td (${P.pdfStr(str)}) Tj ET`); },
      l: (x1, y1, x2, y2, g = .82, w = .5) => s.push(`${g} ${g} ${g} RG ${w} w ${X(x1)} ${Y(y1)} m ${X(x2)} ${Y(y2)} l S`),
      r: (x, y, w, h, g = .96) => s.push(`${g} ${g} ${g} rg ${X(x)} ${Y(y + h)} ${N(w * PT)} ${N(h * PT)} re f`),
      box: (x, y, w, h, g = .8) => s.push(`${g} ${g} ${g} RG 0.6 w ${X(x)} ${Y(y + h)} ${N(w * PT)} ${N(h * PT)} re S`),
      page: () => { pages.push(s.join('\n')); s = []; }};
    dessine(api); if (s.length) pages.push(s.join('\n'));
    return P.build(pages, 21 * PT, H * PT);
  }
  const coupe = (str, n) => { const out = []; let l = ''; for (const w of String(str || '').split(/\s+/)) { if ((l + ' ' + w).trim().length > n) { if (l) out.push(l); l = w; } else l = (l + ' ' + w).trim(); } if (l) out.push(l); return out; };
  function enteteA4(d, titre, c) {
    const a = D.atelier;
    d.r(0, 0, 21, .5, .38); d.t(1.6, 2.1, 17, a.nom || 'Atelier', {bold: true}); d.t(1.6, 2.75, 9, [a.adresse, a.telAtelier].filter(Boolean).join(' · '), {grey: true});
    d.t(19.4, 2.0, 15, titre, {bold: true, right: true, rouge: true}); d.t(19.4, 2.7, 9.5, 'N° ' + c.id + ' · ' + dateFr(new Date().toISOString()), {right: true, grey: true});
    d.l(1.6, 3.4, 19.4, 3.4, .75, .8);
  }
  function bonPdf(c, fiche) {
    const ctx = K.contexte(c), m = ctx.modele, t = tissu(c.tissu), cl = client(c.client), opts = C.optionsPour(ctx.pcs);
    const pr = t && m ? K.prix(c.metrageRetenu || K.metrage(ctx, t).metres, t, m, D.atelier, c.options) : {client: 0}, prix = c.prixConvenu || pr.client;
    const ac = c.acompte ?? Math.round(prix * (D.atelier.acompteTaux ?? 30) / 100), liv = c.livraison || ajoutJours(aujourdhui(), 7 * (D.atelier.delai || 4)), ess = D.atelier.essayages ?? 2;
    const jourAn = j => { const x = new Date(j + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}); return x.charAt(0).toUpperCase() + x.slice(1); };
    const sups = opts.map(o => [o, c.options?.[o.k] || o.v[0]]).filter(([o, v]) => (o.px || {})[v]);
    return pdfA4(d => {
      enteteA4(d, fiche ? 'FICHE DE TRAVAIL' : 'BON DE COMMANDE', c);
      let y = 4.5; const sect = n => { d.t(1.6, y, 8, n.toUpperCase(), {bold: true, grey: true}); y += .55; };
      sect('Client'); d.t(1.6, y, 12, cl ? cl.nom : '—', {bold: true}); d.t(1.6, y + .55, 9.5, [cl?.tel, cl?.email].filter(Boolean).join(' · '), {grey: true});
      d.t(11, y - .55, 8, 'DATES', {bold: true, grey: true});
      [['Commande', dateFr(c.valide || c.cree)], ['Événement', c.evenement ? jourAn(c.evenement) : '—'], ['Livraison prévue', jourAn(liv)]].forEach(([a, b], i) => { d.t(11, y + i * .5, 9.5, a, {grey: true}); d.t(14.2, y + i * .5, 9.5, b, {bold: true}); });
      y += 2.1; d.l(1.6, y - .5, 19.4, y - .5);
      sect('Article'); d.t(1.6, y, 13, m ? m.nom : 'Modèle à choisir', {bold: true}); d.t(1.6, y + .55, 9.5, [C.TYPES.find(x => x.id === m?.type)?.n, m?.coupe].filter(Boolean).join(' · '), {grey: true});
      y += 1.3;
      opts.forEach((o, i) => { const col = i % 2, yy = y + Math.floor(i / 2) * .5; d.t(1.6 + col * 9.2, yy, 9, o.n.replace(/ \(.*\)$/, ''), {grey: true}); d.t(10.2 + col * 9.2, yy, 9, (o.k === 'monogramme' && c.monogramme && c.options?.monogramme === 'Avec' ? 'Avec : ' + c.monogramme : c.options?.[o.k] || o.v[0]), {bold: true, right: true}); });
      y += Math.ceil(opts.length / 2) * .5 + .3;
      d.t(1.6, y, 9.5, 'Tissu', {grey: true}); d.t(6, y, 9.5, t ? `${t.nom}${t.composition ? ' · ' + t.composition : ''}` : '—', {bold: true});
      if (fiche) { y += .5; d.t(1.6, y, 9.5, 'Métrage retenu', {grey: true}); d.t(6, y, 9.5, (c.metrageRetenu ? f1(c.metrageRetenu) + ' m' : '—') + (c.rouleau ? ' · rouleau ' + c.rouleau : ''), {bold: true}); }
      y += 1.1; d.l(1.6, y - .5, 19.4, y - .5);
      if (!fiche) {
        sect('Montants');
        if (sups.length) { sups.forEach(([o, v]) => { d.t(1.9, y, 9, `dont option ${o.n.replace(/ \(.*\)$/, '').toLowerCase()} : ${v}`, {grey: true}); d.t(19.1, y, 9, '+' + money(o.px[v]), {grey: true, right: true}); y += .48; }); y += .2; }
        [['Prix convenu', money(prix)], [c.acompteRecu ? 'Acompte versé le ' + dateFr(c.acompteRecu) : 'Acompte demandé à la commande', money(ac)], ['Solde à la livraison', money(Math.max(0, prix - ac))]].forEach(([a, b], i) => { if (i === 2) d.r(1.6, y + i * .62 - .42, 17.8, .6, .95); d.t(1.9, y + i * .62, 10.5, a, {bold: i === 2}); d.t(19.1, y + i * .62, 10.5, b, {bold: true, right: true}); });
        y += 2.4;
        sect('Conditions');
        coupe(`Délai indicatif de ${D.atelier.delai || 4} semaines à compter de la prise de mesures, avec ${ess} essayage${ess > 1 ? 's' : ''} (après la coupe, puis avant la finition). Les retouches d'ajustement liées aux essayages sont comprises. L'acompte reste acquis en cas d'annulation une fois le tissu coupé. Le solde est dû à la livraison.`, 128).forEach(l => { d.t(1.6, y, 9, l, {grey: true}); y += .45; });
        y += .9;
        d.box(1.6, y, 8.6, 3); d.box(10.8, y, 8.6, 3); d.t(1.9, y + .55, 9, 'Le client (lu et approuvé)', {grey: true}); d.t(11.1, y + .55, 9, "L'atelier", {grey: true});
      } else {
        sect('Mesures (cm)'); const v = ctx.mes, list = C.mesuresPour(ctx.pcs).filter(x => num(v[x.k]));
        list.forEach((x, i) => { const col = i % 2, yy = y + Math.floor(i / 2) * .52; if (Math.floor(i / 2) % 2 === 0) d.r(1.6 + col * 9.1, yy - .38, 8.7, .52, .965); d.t(1.8 + col * 9.1, yy, 9.5, x.n); const es = (ctx.prise?.estimees || []).includes(x.k); d.t(10.1 + col * 9.1, yy, 9.5, f1(v[x.k]) + (es ? ' *' : ''), {bold: true, right: true, rouge: es}); });
        if ((ctx.prise?.estimees || []).some(k => list.some(x => x.k === k))) { y += Math.ceil(list.length / 2) * .52 + .1; d.t(1.6, y, 8.5, '* Mesure estimée (profil corporel), non prise au ruban : à vérifier avant la coupe.', {rouge: true}); y -= Math.ceil(list.length / 2) * .52 - .45; }
        y += Math.ceil(list.length / 2) * .52 + .35;
        const mo = morphoTexte(ctx.prise?.morpho); if (mo) { d.t(1.6, y, 9.5, 'Silhouette : ' + mo, {grey: true}); y += .5; }
        const ais = Object.entries(ctx.ais || {}).filter(([, a]) => +a); if (ais.length) { d.t(1.6, y, 9.5, 'Aisances : ' + ais.map(([k, a]) => k + ' ' + f1(a) + ' cm').join(', '), {grey: true}); y += .5; }
        if (ctx.prise?.commentaire) { coupe('Note : ' + ctx.prise.commentaire, 105).forEach(l => { d.t(1.6, y, 9.5, l, {grey: true}); y += .45; }); }
        y += .5; d.l(1.6, y - .5, 19.4, y - .5);
        sect('Essayages');
        const essais = c.essais || [];
        for (let i = 0; i < Math.max(ess, essais.length) && y < 26; i++) { const e = essais[i] || {}; d.box(1.6, y - .2, 17.8, 2.6); d.t(1.9, y + .35, 9.5, `Essayage ${i + 1} · date : ${e.date ? jourAn(e.date) : '............................'}${e.fait ? ' · fait' : ''}`, {bold: true}); d.t(1.9, y + .95, 9, 'Corrections :', {grey: true}); coupe(e.notes || '', 95).slice(0, 3).forEach((l, j) => d.t(4.2, y + .95 + j * .45, 9, l)); y += 2.9; }
      }
      d.t(10.5, 28.9, 7.5, `${D.atelier.nom || 'Atelier'} · ${c.id}`, {mid: true, grey: true});
    });
  }
  // ---------- retouches ----------
  const ST_RET = ['à faire', 'faite', 'livrée'];
  function ligneRet(r, avecClient) {
    const cl = client(r.client), i = ST_RET.indexOf(r.statut);
    return `<div class="ret st${i}"><button class="rvi" data-act="retEdit" data-id="${esc(r.id)}"><b>${esc(avecClient ? (cl ? cl.nom : 'Client supprimé') : r.desc)}</b><small>${avecClient ? esc(r.desc) + ' · ' : ''}${r.livraison ? 'pour le ' + esc(jourLong(r.livraison).toLowerCase()) : 'sans date'}${r.prix ? ' · ' + money(r.prix) : ''}</small></button>
      <button class="btn sm" data-act="retSuite" data-id="${esc(r.id)}">${r.statut === 'à faire' ? 'Marquer faite' : r.statut === 'faite' ? 'Livrer' : 'Livrée ✓'}</button></div>`;
  }
  function modalRet(r) {
    const neuf = !r.id;
    ui.modal = `<h2>${neuf ? 'Nouvelle retouche' : 'Retouche'}</h2><div class="form">
      ${r.client ? `<input type="hidden" id="reCl" value="${esc(r.client)}">` : `<label class="w">Client<select id="reCl">${[...D.clients].sort((a, b) => a.nom.localeCompare(b.nom)).map(c => `<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('')}</select></label>`}
      <label class="w">Travail à faire<textarea id="reD" rows="2" placeholder="Ourlet pantalon, reprise taille veste −2 cm…">${esc(r.desc || '')}</textarea></label>
      <label>Prix (€)<input id="reP" inputmode="decimal" value="${esc(r.prix || '')}"></label><label>À rendre le<input id="reL" type="date" value="${esc(r.livraison || ajoutJours(aujourdhui(), 7))}"></label></div>
      <div class="acts">${neuf ? '' : `<button class="btn danger" data-act="retSuppr" data-id="${esc(r.id)}">Supprimer</button>`}<span class="sp"></span><button class="btn" data-act="fermer">Annuler</button><button class="btn p" data-act="retSave" data-id="${esc(r.id || '')}">Enregistrer</button></div>`;
    render();
  }
  // ---------- essayages ----------
  function vEssais(c) {
    const es = c.essais || [], n = D.atelier.essayages ?? 2;
    return `<section class="essais"><div class="phd"><h2>Essayages</h2><small>${es.filter(e => e.fait).length} / ${Math.max(n, es.length)} faits</small></div>
      ${es.map((e, i) => `<div class="essai ${e.fait ? 'fait' : ''}"><div class="eh"><b>Essayage ${i + 1}</b><input type="date" data-es="date" data-i="${i}" data-id="${esc(c.id)}" value="${esc(e.date || '')}"><label class="chk"><input type="checkbox" data-es="fait" data-i="${i}" data-id="${esc(c.id)}" ${e.fait ? 'checked' : ''}> Fait</label></div>
        <textarea rows="2" data-es="notes" data-i="${i}" data-id="${esc(c.id)}" placeholder="Corrections : épaules, longueur de manche, taille, ourlet…">${esc(e.notes || '')}</textarea></div>`).join('')}
      <div class="acts"><button class="btn" data-act="essaiAjout" data-id="${esc(c.id)}">${svgI('plus')} Ajouter un essayage</button><button class="btn" data-act="rdvNouveau" data-cl="${esc(c.client)}" data-cmd="${esc(c.id)}" data-t="Essayage">${svgI('agenda')} Prendre rendez-vous</button></div></section>`;
  }
  function vRecap(c) {
    const ctx = K.contexte(c), m = ctx.modele, t = tissu(c.tissu);
    if (!t) return '<div class="empty">Choisissez d\'abord un tissu.</div>';
    const b = K.metrage(ctx, t), pr = K.prix(c.metrageRetenu || b.metres, t, m, D.atelier, c.options), valide = c.statut !== 'brouillon' && c.statut !== 'mesures prises';
    const opts = C.optionsPour(ctx.pcs);
    return `<div class="recap">${dessin(m, c.options, t)}<div>
      <h2>${esc(m.nom)}</h2>
      <div class="prix"><span>${c.prixConvenu ? 'Prix convenu' : 'Prix'}</span><b>${money(c.prixConvenu || pr.client)}</b><small>${D.atelier.prixClient === 'tissu' ? 'tissu seul' : `tissu ${money(pr.tissu)} + façon ${money(pr.facon)}`}${c.prixConvenu && c.prixConvenu !== pr.client ? ` · calculé ${money(pr.client)}` : ''}</small></div>
      ${conditions(c, c.prixConvenu || pr.client, valide)}
      <dl class="dl">${opts.map(o => `<dt>${o.n}</dt><dd>${esc(c.options[o.k] || o.v[0])}</dd>`).join('')}
      <dt>Tissu</dt><dd><span class="sw sm" style="${swatch(t)}"></span> ${esc(t.nom)}</dd>
      ${ui.pres ? '' : `<dt>Métrage</dt><dd>${f1(c.metrageRetenu || b.metres)} m ${valide ? `<a class="link" href="#/cmd/${esc(c.id)}/metrage">plan de coupe et correction</a>` : ''}</dd>`}</dl>
      ${valide ? `<p class="okmsg">✓ Commande validée le ${dateFr(c.valide)}. Le tissu est réservé.</p>` : '<p class="small">En validant, le tissu est mis de côté dans le stock.</p>'}
      ${ui.pres ? '' : `<div class="acts pdfs"><button class="btn" data-act="pdfBon" data-id="${esc(c.id)}">${svgI('sms')} Bon de commande (PDF)</button><button class="btn" data-act="pdfFiche" data-id="${esc(c.id)}">${svgI('ciseaux')} Fiche de travail (PDF)</button></div>`}
      ${valide && !ui.pres ? vEssais(c) : ''}
      </div></div>
      ${barre(valide ? '' : `#/cmd/${esc(c.id)}/tissu`, valide ? (ui.pres ? '<button class="btn p big" data-act="finPres">Terminer avec le client</button>' : `<a class="btn p big" href="#/cmd/${esc(c.id)}/patron">Suivant : le patron ›</a>`)
        : `<button class="btn p big" data-act="valider" data-id="${esc(c.id)}">Valider la commande</button>`)}`;
  }

  // ---------- E8 Métrage et plan de coupe ----------
  function vMetrage(c) {
    const ctx = K.contexte(c), t = tissu(c.tissu); if (!t) return '<div class="empty">Pas encore de tissu.</div>';
    const b = K.metrage(ctx, t), rl = S.get('rouleaux', c.rouleau), autres = D.rouleaux.filter(r => r.tissu === t.id && (r.id === c.rouleau || S.dispo(r) > 0));
    const p = b.plan;
    return `<div class="cols2 wide"><section>${p ? `<h2>Plan de coupe du pantalon</h2><div class="plan">${window.Metrage.svg(p)}</div>
        <p class="small">Pièces posées sur une épaisseur, endroit dessus. ↔ : pièce de la paire (retournée). ↻ : pièce tournée de 180°${t.sens ? ' (interdit ici : tissu avec sens)' : ''}. Trait rouge : fin de la longueur posée.</p>
        <div class="acts"><button class="btn" data-act="pdfPlan" data-id="${esc(c.id)}">Imprimer le plan de coupe (A4)</button></div>` : '<div class="empty">Plan de coupe disponible pour le pantalon (veste et gilet : estimation en attendant leurs gabarits, V2).</div>'}</section>
      <section class="card pad"><h2>Métrage</h2><table class="tbl"><tbody>${b.detail.map(x => `<tr><td>${C.PIECES[x.pc]}</td><td class="n">${f1(x.m)} m</td><td><small>${x.methode === 'placement' ? 'placement automatique' : 'estimation (tableau)'}</small></td></tr>`).join('')}
        <tr class="tot"><td>Calculé</td><td class="n">${f1(b.metres)} m</td><td></td></tr></tbody></table>
        ${p ? `<dl class="dl sm"><dt>Laize</dt><dd>${t.laize} cm</dd><dt>Longueur posée</dt><dd>${f1(p.longueur)} cm + ${f1(p.opts.marge)} cm de sécurité</dd><dt>Surface</dt><dd>${f2(p.surface)} m²</dd><dt>Chute</dt><dd>${Math.round(p.chute * 100)} %</dd><dt>Raccord</dt><dd>${t.raccord ? t.raccord + ' cm' : 'aucun'}</dd></dl>` : ''}
        <label>Métrage retenu (m)<input id="retenu" inputmode="decimal" value="${esc(String(c.metrageRetenu ?? b.metres).replace('.', ','))}"></label>
        <label>Rouleau<select id="rouleau">${autres.map(r => `<option value="${esc(r.id)}" ${r.id === c.rouleau ? 'selected' : ''}>${esc(r.id)} · ${esc(r.emplacement || '—')} · ${f1(S.dispo(r) + (r.id === c.rouleau ? c.reserve || 0 : 0))} m dispo</option>`).join('')}</select></label>
        <button class="btn p big w" data-act="retenir" data-id="${esc(c.id)}" ${c.sorti ? 'disabled' : ''}>Enregistrer et réserver</button>
        <p class="small">Calculé : ${f1(c.metrageCalc ?? b.metres)} m · retenu : ${f1(c.metrageRetenu ?? b.metres)} m${rl ? ' · réservé sur ' + esc(rl.id) + ' : ' + f1(c.reserve) + ' m' : ''}${c.sorti ? ' · sorti : ' + f1(c.sorti) + ' m' : ''}.</p>
        </section></div>${barre(`#/cmd/${esc(c.id)}/recap`, `<a class="btn p big" href="#/cmd/${esc(c.id)}/patron">Suivant : le patron ›</a>`)}`;
  }

  // ---------- E9 Patron ----------
  const VET = {p: 'pantalon', v: 'veste'};
  const vetsPatron = ctx => ctx.pcs.filter(p => C.GABARITS[p] && (p !== 'v' || window.Patron.veste));
  function patInit(c, vet) {
    const ctx = K.contexte(c), base = C.optionsPantalon(c.options, ctx.modele, ctx.mes), vs = vetsPatron(ctx);
    vet = vs.includes(vet) ? vet : vs.includes('p') ? 'p' : vs[0];
    ui.pat = {cmd: c.id, vet, ...base, couture: D.atelier.couture || 1, ...(c.patronOpts || {}), aisance: 10, ...(vet === 'v' ? c.patronVeste || {} : {}), mode: ui.pat && ui.pat.cmd === c.id ? ui.pat.mode : 'imp', piece: 0, step: 0, sortie: ui.pat && ui.pat.cmd === c.id ? ui.pat.sortie : 'traceur'};
  }
  function patCalc(c) {
    const ctx = K.contexte(c), P = ui.pat, m = ctx.mes;
    if (P.vet === 'v') {
      if (!K.mesuresOk(ctx, 'v')) return null;
      return window.Patron.veste(m, {...C.optionsVeste(c.options, ctx.modele), couture: +P.couture, aisance: +P.aisance || 10});
    }
    if (!K.mesuresOk(ctx, 'p')) return null;
    return window.Patron.pantalon({taille: num(m.taille) + (+ctx.ais.taille || 0), bassin: num(m.bassin) + (+ctx.ais.bassin || 0), pantalon: num(m.pantalon), entrejambe: num(m.entrejambe), cuisse: num(m.cuisse)},
      {pinces: +P.pinces, revers: +P.revers, bas: +P.bas, ceinture: +P.ceinture, couture: +P.couture});
  }
  function vPatron(c) {
    const ctx = K.contexte(c), vs = vetsPatron(ctx);
    if (!vs.length) return `<div class="empty">Le patron de ce modèle (${esc(ctx.type.n.toLowerCase())}) n'est pas encore disponible : le gilet arrive bientôt.</div>${barre(`#/cmd/${esc(c.id)}/recap`, `<a class="btn p big" href="#/cmd/${esc(c.id)}/coupe">Suivant : la coupe ›</a>`)}`;
    if (!ui.pat || ui.pat.cmd !== c.id || !vs.includes(ui.pat.vet)) patInit(c);
    const P = ui.pat, veste = P.vet === 'v', pat = patCalc(c), sel = (id, v, opts) => `<select data-pat="${id}">${opts.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
    const autres = ctx.pcs.filter(p => !vs.includes(p)).map(p => C.PIECES[p].toLowerCase());
    const gen = D.patrons.filter(x => x.commande === c.id && (x.piece || 'p') === P.vet).sort((a, b) => b.date.localeCompare(a.date));
    const sorties = [['traceur', 'Traceur', 'rouleau ' + (D.atelier.traceur || 91) + ' cm'], ['A0', 'Traceur', 'feuilles A0'], ['A4', 'Imprimante', 'pages A4'], ['A3', 'Imprimante', 'pages A3']];
    const traceur = P.sortie === 'traceur' || P.sortie === 'A0', ov = veste ? C.optionsVeste(c.options, ctx.modele) : null;
    const form = `<form class="patf" onsubmit="return false">
      ${vs.length > 1 ? `<div class="pmode" role="tablist">${vs.map(k => `<button role="tab" data-act="pvet" data-v="${k}" aria-selected="${P.vet === k}">${C.PIECES[k]}</button>`).join('')}</div>` : ''}
      <div class="pmode" role="tablist">${[['imp', 'Patron à imprimer'], ['pas', 'Tracé à la main']].map(([k, n]) => `<button role="tab" data-act="pmode" data-v="${k}" aria-selected="${P.mode === k}">${n}</button>`).join('')}</div>
      ${P.mode === 'imp' ? `<p class="lbl">Où imprimer ?</p><div class="outs">${sorties.map(([k, a, b]) => `<button data-act="psortie" data-v="${k}" aria-pressed="${P.sortie === k}"><b>${a}</b><small>${b}</small></button>`).join('')}</div>
        <button class="btn p big w" data-act="imprimerPatron" data-id="${esc(c.id)}" ${pat ? '' : 'disabled'}>${traceur ? 'Enregistrer pour le traceur' : 'Imprimer le patron'}</button>
        ${traceur ? `<button class="btn w" data-act="partagerPatron" data-id="${esc(c.id)}" ${pat ? '' : 'disabled'}>Envoyer vers l'ordinateur…</button>` : ''}
        <p class="small">Imprimez à 100 %, puis vérifiez le carré de 10 cm.</p>`
        : `<button class="btn p big w" data-act="imprimerFiche" data-id="${esc(c.id)}" ${pat ? '' : 'disabled'}>Imprimer la fiche de cotes</button>`}
      <details ${ui.patRegl ? 'open' : ''} data-act-toggle="patRegl"><summary>Régler le patron</summary>
        ${veste ? `<label>Aisance de poitrine${sel('aisance', P.aisance, [[8, '8 cm (près du corps)'], [10, '10 cm (classique)'], [12, '12 cm (ample)']])}</label>
        <label>Valeurs de couture${sel('couture', P.couture, [[1, '1 cm'], [1.5, '1,5 cm']])}</label>
        <p class="small">Revers ${esc(ov.revers.toLowerCase())} ${esc(ov.lrevers.toLowerCase())}, ${esc(ov.boutons)}, ${esc(ov.fentes.toLowerCase())}, épaules ${esc(ov.epaules.toLowerCase())} : repris du configurateur (<a href="#/modele/${esc(c.modele)}">modifier</a>).</p>`
        : `<label>Pinces${sel('pinces', P.pinces, [[0, 'Sans pince'], [1, 'Une pince'], [2, 'Deux pinces']])}</label>
        <label>Bas${sel('revers', P.revers, [[0, 'Sans revers'], [4, 'Revers 4 cm']])}</label>
        <label>Tour du bas (cm)<input data-pat="bas" inputmode="decimal" value="${esc(P.bas)}"></label>
        <label>Hauteur de ceinture${sel('ceinture', P.ceinture, [[3.5, '3,5 cm'], [4, '4 cm'], [5, '5 cm (taille haute)']])}</label>
        <label>Valeurs de couture${sel('couture', P.couture, [[1, '1 cm'], [1.5, '1,5 cm']])}</label>
        <p class="small">Aisances du client : taille ${f1(ctx.ais.taille)} cm, bassin ${f1(ctx.ais.bassin)} cm (<a href="#/cmd/${esc(c.id)}/mesures">modifier</a>).</p>`}</details>
      ${autres.length ? `<p class="small">${esc(autres.join(' et '))} : patron pas encore disponible.</p>` : ''}
      ${gen.length ? `<p class="small">Déjà imprimé le ${dateFr(gen[0].date)} à ${heureFr(gen[0].date)} (${esc(gen[0].format)}).</p>` : ''}</form>`;
    let vue;
    if (!pat) vue = `<div class="empty">Mesures ${veste ? 'de la veste' : 'du pantalon'} incomplètes ou incohérentes. <a href="#/cmd/${esc(c.id)}/mesures">Revoir les mesures</a>.</div>`;
    else if (P.mode === 'pas') vue = pasApas(pat);
    else if (veste) { const k = pat.checks;
      vue = `<div class="patsvg">${window.Patron.svg(pat, {grid: true, client: client(c.client)?.nom, ref: c.id})}</div>
        <details class="ctl"><summary>Contrôles du patron</summary><dl class="dl sm"><dt>Poitrine du patron</dt><dd>${f1(k.poitrine)} cm <small>aisance ${f1(k.aisancePoitrine)} cm</small></dd>
        <dt>Taille du patron</dt><dd>${f1(k.taille)} cm <small>mesure ${f1(k.tailleMesure)} cm</small></dd><dt>Bassin du patron</dt><dd>${f1(k.bassin)} cm <small>aisance ${f1(k.aisanceBassin)} cm</small></dd>
        <dt>Emmanchure</dt><dd>${f1(k.emmanchure)} cm</dd><dt>Tête de manche</dt><dd>${f1(k.teteManche)} cm <small>embu ${f1(k.embu)} cm</small></dd>
        <dt>Épaule</dt><dd>dos ${f1(k.epaule[0])} · devant ${f1(k.epaule[1])} cm</dd><dt>Couture dos</dt><dd>dos ${f1(k.coutureDos[0])} · petit côté ${f1(k.coutureDos[1])} cm</dd>
        <dt>Couture de côté</dt><dd>petit côté ${f1(k.coutureCote[0])} · devant ${f1(k.coutureCote[1])} cm</dd><dt>Manche, couture arrière</dt><dd>dessus ${f1(k.coutureArriereManche[0])} · dessous ${f1(k.coutureArriereManche[1])} cm</dd></dl></details>
        <p class="small">Patron de base : faites une toile d'essayage avant de couper le tissu.</p>`; }
    else { const k = pat.checks;
      vue = `<div class="patsvg">${window.Patron.svg(pat, {grid: true, client: client(c.client)?.nom, ref: c.id})}</div>
        <details class="ctl"><summary>Contrôles du patron</summary><dl class="dl sm"><dt>Bassin du patron</dt><dd>${f1(k.bassin)} cm <small>aisance ${f1(k.aisanceBassin)} cm</small></dd><dt>Cuisse du patron</dt><dd>${f1(k.cuisse)} cm ${k.cuisseMesure ? `<small>aisance ${f1(k.aisanceCuisse)} cm</small>` : ''}</dd>
        <dt>Montant</dt><dd>${f1(k.montant)} cm</dd><dt>Couture de côté</dt><dd>devant ${f1(k.cote[0])} · dos ${f1(k.cote[1])} cm</dd><dt>Entrejambe</dt><dd>devant ${f1(k.entrejambe[0])} · dos ${f1(k.entrejambe[1])} cm</dd></dl></details>
        ${k.elargi ? `<p class="small">La fourche a été élargie de ${f1(k.elargi)} cm pour respecter le tour de cuisse.</p>` : ''}`; }
    return `<div class="patw">${form}<div class="patv">${vue}</div></div>${barre(`#/cmd/${esc(c.id)}/recap`, `<a class="btn p big" href="#/cmd/${esc(c.id)}/coupe">Suivant : la coupe ›</a>`)}`;
  }
  function pasApas(pat) {
    const P = ui.pat, E = window.Patron.etapes(pat), pc = E[P.piece] || E[0], n = pc.steps.length, k = Math.min(P.step, n), st = pc.steps[k];
    return `<div class="chips">${E.map((x, i) => `<button data-act="ppiece" data-v="${i}" aria-pressed="${i === P.piece}">${x.nom}</button>`).join('')}</div>
      <div class="pstep"><div class="psch">${window.Patron.etapeSvg(pc, k)}</div><div><p class="kick">${k < n ? `Étape ${k + 1} sur ${n}` : 'Récapitulatif'}</p><h3>${k < n ? esc(st.titre) : esc(pc.nom) + ' : toutes les cotes'}</h3>
      ${k < n ? `<p>${esc(st.texte).replace(/\b([a-z]) = ([\d,]+ cm)/g, '<b class="lt">$1</b> = <b>$2</b>')}</p>` : `<table class="tbl"><tbody>${pc.cotes.map(x => `<tr><td><b class="lt">${x.l}</b></td><td class="n">${f1(x.v)} cm</td><td>${esc(x.d)}</td></tr>`).join('')}</tbody></table>`}
      <div class="acts"><button class="btn big" data-act="pstep" data-v="-1" ${k === 0 ? 'disabled' : ''}>‹ Précédente</button><button class="btn p big" data-act="pstep" data-v="1">${k < n - 1 ? 'Suivante ›' : k === n - 1 ? 'Récapitulatif ›' : P.piece < E.length - 1 ? E[P.piece + 1].nom + ' ›' : 'Revoir ' + E[0].nom.toLowerCase()}</button></div></div></div>`;
  }
  function genererPatron(c, partage) {
    const pat = patCalc(c); if (!pat) return;
    const P = ui.pat, cl = client(c.client), veste = P.vet === 'v', gab = veste ? 'veste-1' : window.Patron.version, info = {client: cl ? cl.nom : '', ref: c.id, titre: 'Patron de ' + VET[P.vet] + ' · ' + (modele(c.modele)?.nom || '')};
    let bytes, msg;
    if (P.sortie === 'traceur') {
      const larg = +D.atelier.traceur || 91;
      const r = window.Metrage.placer(pat.pieces.map(p => ({id: p.id, nom: p.nom, poly: p.cut, n: 1})), {laize: larg, lisiere: 1, ecart: 1.5, marge: 0, arrondi: 1, sens: true});
      if (r.horsLaize.length) { toast('Pièce trop large pour le rouleau de ' + larg + ' cm : ' + r.horsLaize.join(', ') + '. Choisissez les feuilles A0.'); return; }
      bytes = window.Patron.pdfRoll(window.Patron.place(pat, r.places), {...info, largeur: larg, gabarit: gab});
      msg = sortie(bytes, `Patron ${c.id} ${info.client} traceur ${larg}cm`, partage ? 'partager' : 'enregistrer');
    } else if (P.sortie === 'A0') {
      bytes = window.Patron.pdf(pat, {...info, page: 'A0'});
      msg = sortie(bytes, `Patron ${c.id} ${info.client} A0`, partage ? 'partager' : 'enregistrer');
    } else {
      bytes = window.Patron.pdf(pat, {...info, page: P.sortie});
      msg = sortie(bytes, `Patron ${c.id} ${info.client}`, 'imprimer', P.sortie);
    }
    const params = veste ? {aisance: P.aisance, couture: P.couture, ...C.optionsVeste(c.options, modele(c.modele))} : {pinces: P.pinces, revers: P.revers, bas: P.bas, ceinture: P.ceinture, couture: P.couture};
    S.ajout('patrons', {commande: c.id, piece: P.vet, gabarit: gab, date: new Date().toISOString(), format: P.sortie === 'traceur' ? 'traceur ' + (D.atelier.traceur || 91) + ' cm' : P.sortie,
      params, mesure: c.mesure, aisances: K.contexte(c).ais});
    S.maj('commandes', c.id, veste ? {patronVeste: {aisance: P.aisance, couture: P.couture}} : {patronOpts: {pinces: P.pinces, revers: P.revers, bas: P.bas, ceinture: P.ceinture, couture: P.couture}});
    if (c.statut === 'tissu réservé') statut(c, 'patron imprimé');
    toast(msg); render();
  }

  // ---------- Coupe ----------
  function vCoupe(c) {
    const rl = S.get('rouleaux', c.rouleau), t = tissu(c.tissu), i = C.STATUTS.indexOf(c.statut);
    return `<div class="cols2"><section class="card pad"><h2>Coupe du tissu</h2>
      ${c.sorti ? `<p class="okmsg">Tissu coupé : ${f1(c.sorti)} m sortis du rouleau ${esc(c.rouleau)} le ${dateFr(c.coupe)}.</p>`
        : rl ? `<dl class="dl sm"><dt>Tissu</dt><dd>${esc(t?.nom)}</dd><dt>Rouleau</dt><dd>${esc(rl.id)} · ${esc(rl.emplacement || '—')}</dd><dt>Réservé</dt><dd>${f1(c.reserve)} m</dd></dl>
          <label>Métrage réellement coupé (m)<input id="coupeQ" inputmode="decimal" value="${esc(String(c.metrageRetenu ?? c.reserve).replace('.', ','))}"></label>
          <button class="btn p big w" data-act="couper" data-id="${esc(c.id)}">Tissu coupé : sortir du stock</button>` : '<div class="empty">Aucun tissu réservé : validez d\'abord la commande.</div>'}</section>
      <section class="card pad"><h2>Suivi</h2><p>Où en est la commande : <b>${esc(c.statut)}</b></p>
      ${{coupé: 'essayage', essayage: 'terminé', terminé: 'livré'}[c.statut] ? `<button class="btn p big w" data-act="statut" data-id="${esc(c.id)}" data-v="${{coupé: 'essayage', essayage: 'terminé', terminé: 'livré'}[c.statut]}">Passer à : ${{coupé: 'essayage', essayage: 'terminé', terminé: 'livré'}[c.statut]}</button>` : c.statut === 'livré' ? '<p class="okmsg">✓ Commande livrée.</p>' : '<p class="small">Coupez d\'abord le tissu.</p>'}
      ${annulable(c) ? `<button class="link danger" data-act="annuler" data-id="${esc(c.id)}">Annuler la commande${c.reserve ? ' (libère le tissu réservé)' : ''}</button>` : ''}</section></div>`;
  }
  function statut(c, s) { S.maj('commandes', c.id, {statut: s, historique: [...(c.historique || []), {statut: s, date: new Date().toISOString()}]}); }

  // ---------- E10 Stock ----------
  function vStock() {
    return `<div class="band"><div class="hrow"><h1>Tissus et stock</h1><button class="btn p big" data-act="nouveauTissu">${svgI('plus')} Nouveau tissu</button></div>
      <div class="tscroll"><table class="tbl stock"><thead><tr><th></th><th>Tissu</th><th>Laize</th><th>Motif</th><th>Rouleaux</th><th class="n">Restant</th><th class="n">Réservé</th><th class="n">Disponible</th><th class="n">Vente / achat</th></tr></thead><tbody>
      ${D.tissus.map(t => { const s = S.stockTissu(t.id), bas = s.dispo < (+t.seuil || 0);
        return `<tr data-act="ouvrirTissu" data-id="${esc(t.id)}" class="clk"><td><span class="sw sm" style="${swatch(t)}"></span></td><td><b>${esc(t.nom)}</b><br><small>${esc(t.ref)} · ${esc(t.composition)}</small></td><td>${t.laize} cm</td><td>${esc(t.motif)}${t.raccord ? ' · ' + t.raccord + ' cm' : ''}${t.sens ? ' · sens' : ''}</td>
          <td>${s.rouleaux.length}</td><td class="n">${f1(s.restant)} m</td><td class="n">${f1(s.reserve)} m</td><td class="n ${bas ? 'ko' : ''}">${f1(s.dispo)} m${bas ? ' ⚠' : ''}</td><td class="n">${money(t.prixVente)} / ${money(t.prixAchat)}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  }
  function vTissuAdmin(id) {
    const t = id === 'nouveau' ? null : tissu(id); if (id !== 'nouveau' && !t) return '<div class="band"><div class="empty">Tissu introuvable.</div></div>';
    const v = t || {ref: '', nom: '', composition: '', poids: '', laize: 150, motif: 'uni', raccord: 0, sens: false, prixVente: '', prixAchat: '', couleur: '', seuil: 3};
    const rs = t ? D.rouleaux.filter(r => r.tissu === t.id) : [], mv = t ? D.mouvements.filter(m => rs.some(r => r.id === m.rouleau)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30) : [];
    const champ = (k, n, type = 'text', ex = '') => `<label>${n}<input name="${k}" type="${type}" ${type === 'number' ? 'step="any" inputmode="decimal"' : ''} value="${esc(v[k])}" ${ex}></label>`;
    return `<div class="band"><a class="back" href="#/stock">‹ Tissus</a><h1>${t ? esc(t.nom) : 'Nouveau tissu'}</h1>
      <div class="cols2 wide"><form class="card pad form" id="ftissu" onsubmit="return false">
        <div class="phedit"><span class="sw xl" style="${swatch(t)}"></span><label class="btn">Photo du tissu<input type="file" accept="image/*" id="tphoto" hidden></label></div>
        ${champ('ref', 'Référence', 'text', 'required')}${champ('nom', 'Nom', 'text', 'required')}${champ('composition', 'Composition')}${champ('couleur', 'Couleur')}
        ${champ('poids', 'Poids (g/m²)', 'number')}${champ('laize', 'Laize (cm)', 'number', 'required')}
        <label>Motif<select name="motif">${['uni', 'rayé', 'carreaux'].map(x => `<option ${v.motif === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${champ('raccord', 'Raccord du motif (cm)', 'number')}
        <label class="chk"><input type="checkbox" name="sens" ${v.sens ? 'checked' : ''}> Tissu avec sens (velours, flanelle brossée…)</label>
        ${champ('prixVente', 'Prix de vente au mètre', 'number')}${champ('prixAchat', 'Prix d\'achat au mètre', 'number')}${champ('seuil', 'Seuil d\'alerte (m)', 'number')}
        <button class="btn p big w" data-act="enregTissu" data-id="${esc(t ? t.id : '')}">Enregistrer</button></form>
      ${t ? `<section><h2>Rouleaux</h2><table class="tbl"><thead><tr><th>Rouleau</th><th>Emplacement</th><th class="n">Initial</th><th class="n">Restant</th><th class="n">Réservé</th><th>Inventaire</th></tr></thead><tbody>
        ${rs.map(r => `<tr><td>${esc(r.id)}</td><td>${esc(r.emplacement)}</td><td class="n">${f1(r.initial)} m</td><td class="n">${f1(r.restant)} m</td><td class="n">${f1(r.reserve)} m</td><td><span class="inl"><input data-inv="${esc(r.id)}" inputmode="decimal" placeholder="compté" aria-label="Métrage compté"><button class="btn" data-act="inventaire" data-id="${esc(r.id)}">Corriger</button></span></td></tr>`).join('') || '<tr><td colspan="6">Aucun rouleau.</td></tr>'}</tbody></table>
        <h3>Entrée de stock (nouveau rouleau)</h3><div class="inl"><input id="nrM" inputmode="decimal" placeholder="Métrage (m)"><input id="nrE" placeholder="Emplacement"><button class="btn p" data-act="entree" data-id="${esc(t.id)}">Ajouter le rouleau</button></div>
        <h3>Mouvements</h3><table class="tbl"><tbody>${mv.map(m => `<tr><td>${dateFr(m.date)}</td><td>${esc(m.rouleau)}</td><td>${esc(m.type)}</td><td class="n">${m.qte > 0 ? '+' : ''}${f1(m.qte)} m</td><td><small>${esc(m.commande || m.note)}</small></td></tr>`).join('') || '<tr><td>Aucun mouvement.</td></tr>'}</tbody></table></section>` : ''}</div></div>`;
  }

  // ---------- E11 Réglages ----------
  function vReglages() {
    const a = D.atelier;
    return `<div class="band"><h1>Réglages</h1><div class="cols2 wide">
      <section class="card pad form"><h2>Atelier</h2>
        ${[['nom', 'Nom de l\'atelier'], ['tailleur', 'Nom du tailleur (auteur des mesures)'], ['adresse', 'Adresse de l\'atelier'], ['telAtelier', 'Téléphone de l\'atelier'], ['devise', 'Devise']].map(([k, n]) => `<label>${n}<input data-at="${k}" value="${esc(a[k])}"></label>`).join('')}
        <h2>Commandes</h2>
        <label>Délai de fabrication (semaines)<input data-at="delai" inputmode="numeric" value="${esc(a.delai ?? 4)}"></label>
        <label>Acompte demandé (%)<input data-at="acompteTaux" inputmode="numeric" value="${esc(a.acompteTaux ?? 30)}"></label>
        <label>Nombre d'essayages<input data-at="essayages" inputmode="numeric" value="${esc(a.essayages ?? 2)}"></label>
        <label>Largeur du rouleau du traceur<select data-at="traceur">${[61, 91, 107, 110, 152].map(w => `<option value="${w}" ${+a.traceur === w ? 'selected' : ''}>${w} cm</option>`).join('')}</select></label>
        <label>Valeurs de couture<select data-at="couture">${[1, 1.5].map(w => `<option value="${w}" ${+a.couture === w ? 'selected' : ''}>${f1(w)} cm</option>`).join('')}</select></label>
        <label>Marge de sécurité du métrage (cm)<input data-at="marge" inputmode="decimal" value="${esc(a.marge)}"></label>
        <label>Lisière perdue, chaque bord (cm)<input data-at="lisiere" inputmode="decimal" value="${esc(a.lisiere)}"></label>
        <label>Prix montré au client<select data-at="prixClient"><option value="tissu+façon" ${a.prixClient !== 'tissu' ? 'selected' : ''}>Tissu + façon</option><option value="tissu" ${a.prixClient === 'tissu' ? 'selected' : ''}>Tissu seul</option></select></label>
        <label>Sens d'écriture<select data-at="dir"><option value="ltr" ${a.dir !== 'rtl' ? 'selected' : ''}>Gauche à droite (français)</option><option value="rtl" ${a.dir === 'rtl' ? 'selected' : ''}>Droite à gauche (arabe, essai)</option></select></label>
        <button class="btn w" data-act="changerPin">Changer le code ${WEB ? 'du tailleur' : 'PIN'}</button></section>
      ${WEB && ui.compte ? vCompte() : ''}
      <section><div class="card pad"><h2>Modèles du magazine</h2><div class="ordl">${D.modeles.map(m => `<a class="ord" href="#/reglages/modele/${esc(m.id)}">${dessin(m, null, null, 'sw')}<span><b>${esc(m.nom)}</b><small>${esc(C.TYPES.find(t => t.id === m.type)?.n)} · façon ${money(m.facon)}${m.actif === false ? ' · retiré' : ''}</small></span></a>`).join('')}</div>
        <button class="btn p w" data-act="nouveauModele">${svgI('plus')} Nouveau modèle</button></div>
        <div class="card pad"><h2>${WEB ? 'Copie des données' : 'Sauvegarde'}</h2>${WEB ? '<p>Vos données sont enregistrées en ligne, sur votre compte. Vous pouvez aussi en garder une copie sur cet appareil.</p>' : `<p>Dernière sauvegarde : ${a.sauvegarde ? dateFr(a.sauvegarde) + ' à ' + heureFr(a.sauvegarde) : 'jamais'}. ${bridge() ? 'Sauvegarde automatique chaque jour dans Téléchargements/Triza.' : ''}</p>`}
        <div class="acts"><button class="btn p" data-act="sauver">Exporter toutes les données</button><label class="btn">Importer une sauvegarde<input type="file" accept="application/json,.json" id="imp" hidden></label></div>
        <p class="small">L'export contient les clients, les mesures, les commandes, le stock et les photos, dans un seul fichier.</p>
        <button class="link danger" data-act="reset">Effacer toutes les données ${WEB ? 'du compte' : 'de la tablette'}</button></div></section></div></div>`;
  }
  function vCompte() {
    const c = ui.compte, a = c.atelier || {};
    const st = a.statut === 'actif' ? 'Abonnement actif' : a.statut === 'essai' ? 'Essai gratuit' + (a.essaiFin ? ' jusqu\'au ' + dateFr(a.essaiFin) : '') : 'Abonnement suspendu';
    return `<section class="card pad form"><h2>Mon compte</h2><p>${esc(c.email)}<br><small>${esc(st)}</small></p>
      <label>Mot de passe actuel<input type="password" id="mdpA" autocomplete="current-password"></label>
      <label>Nouveau mot de passe (8 caractères ou plus)<input type="password" id="mdpN" autocomplete="new-password"></label>
      <div class="acts"><button class="btn" data-act="changerMdp">Changer le mot de passe</button><button class="btn ghost" data-act="deconnexion">Se déconnecter</button></div></section>`;
  }
  function vModeleAdmin(id) {
    const m = modele(id); if (!m) return '<div class="band"><div class="empty">Modèle introuvable.</div></div>';
    const type = C.TYPES.find(t => t.id === m.type);
    return `<div class="band"><a class="back" href="#/reglages">‹ Réglages</a><h1>${esc(m.nom)}</h1><div class="cols2 wide">
      <form class="card pad form" id="fmod" onsubmit="return false">
        <label>Nom<input name="nom" value="${esc(m.nom)}"></label>
        <label>Type<select name="type">${C.TYPES.map(t => `<option value="${t.id}" ${m.type === t.id ? 'selected' : ''}>${t.n}</option>`).join('')}</select></label>
        <label>Coupe<select name="coupe">${C.COUPES.map(t => `<option ${m.coupe === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <fieldset class="w"><legend>Occasions</legend>${C.OCCASIONS.map(o => `<label class="chk"><input type="checkbox" name="occ" value="${o}" ${(m.occasions || []).includes(o) ? 'checked' : ''}> ${o}</label>`).join('')}</fieldset>
        <label class="w">Description<textarea name="description" rows="3">${esc(m.description)}</textarea></label>
        <label>Prix de façon<input name="facon" inputmode="decimal" value="${esc(m.facon)}"></label>
        <label>Aisance taille par défaut (cm)<input name="aisT" inputmode="decimal" value="${esc(m.aisances?.taille ?? 0)}"></label><label>Aisance bassin par défaut (cm)<input name="aisB" inputmode="decimal" value="${esc(m.aisances?.bassin ?? 0)}"></label>
        <label class="chk"><input type="checkbox" name="tailleHaute" ${m.tailleHaute ? 'checked' : ''}> Pantalon taille haute (ceinture 5 cm, bas 46 cm)</label>
        <fieldset class="w"><legend>Tissus conseillés</legend>${D.tissus.map(t => `<label class="chk"><input type="checkbox" name="cons" value="${esc(t.id)}" ${(m.conseilles || []).includes(t.id) ? 'checked' : ''}> ${esc(t.nom)}</label>`).join('')}</fieldset>
        <label class="chk"><input type="checkbox" name="actif" ${m.actif !== false ? 'checked' : ''}> Visible dans le magazine</label>
        <p class="small">Gabarits : ${type.pc.map(p => C.PIECES[p] + (C.GABARITS[p] ? ' (patron ' + C.GABARITS[p] + ')' : ' (pas encore de gabarit)')).join(', ')}.</p>
        <button class="btn p big w" data-act="enregModele" data-id="${esc(m.id)}">Enregistrer</button></form>
      <section class="card pad"><h2>Photos</h2><div class="gal sm">${(m.photos || []).map((p, i) => `<div class="ph" style="background-image:url('${esc(S.urlConnue(p))}')"><button class="rm" data-act="rmPhoto" data-id="${esc(m.id)}" data-v="${i}" aria-label="Retirer la photo">×</button></div>`).join('')}</div>
        <label class="btn p">Ajouter une photo<input type="file" accept="image/*" id="mphoto" data-id="${esc(m.id)}" hidden></label><p class="small">Photos portrait, personne portant le costume. Utilisez vos propres photos ou des photos libres de droits.</p></section></div></div>`;
  }

  // ---------- après rendu : champs liés ----------
  function apresRendu(route) {
    if (ui.mes && /^(mesures|cmd\/[^/]+\/mesures)/.test(route)) brouillonMes(ui.mes);
    const p = route.split('/');
    const st = document.querySelector('.steps'), sto = st && st.querySelector('li.on'); if (sto && st.scrollWidth > st.clientWidth) st.scrollLeft = sto.offsetLeft - 14;
    const rc = $('rvCl'); if (rc) rc.onchange = () => { $('rvC').innerHTML = '<option value="">Aucune</option>' + (rc.value ? ui.rdvCmd(rc.value) : ''); };
    const cq = $('cfgQ'); if (cq) cq.oninput = () => { ui.cfgQ = cq.value; render(); const n = $('cfgQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    const q = $('q'); if (q) q.oninput = () => { ui.q = q.value; render(); const n = $('q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    document.querySelectorAll('[data-cl]').forEach(i => i.onchange = () => { S.maj('clients', p[1], {[i.dataset.cl]: i.value.trim()}); if (i.dataset.cl === 'nom') render(); });
    document.querySelectorAll('[data-at]').forEach(i => i.onchange = () => { const k = i.dataset.at, BORNES = {delai: [1, 52], acompteTaux: [0, 100], essayages: [0, 6], marge: [0, 100], couture: [0, 5], lisiere: [0, 10]}; let n = ['traceur', 'couture', 'marge', 'lisiere', 'delai', 'acompteTaux', 'essayages'].includes(k) ? (num(i.value) || 0) : i.value; if (BORNES[k] && (n < BORNES[k][0] || n > BORNES[k][1])) { toast(`Valeur hors limites : entre ${BORNES[k][0]} et ${BORNES[k][1]}.`); render(); return; } S.majAtelier({[k]: n}); toast('Réglage enregistré.'); render(); });
    document.querySelectorAll('[data-ais]').forEach(i => i.onchange = () => { const c = S.get('commandes', p[1]); const v = String(i.value).trim().replace(',', '.'); S.maj('commandes', c.id, {aisances: {...(c.aisances || {}), [i.dataset.ais]: v === '' ? undefined : +v || 0}}); });
    document.querySelectorAll('details[data-act-toggle]').forEach(d => d.ontoggle = () => { ui[d.dataset.actToggle] = d.open; });
    const mq = $('mq'); if (mq) mq.oninput = () => { const v = mq.value.toLowerCase().trim(); document.querySelectorAll('[data-q]').forEach(b => b.hidden = !!v && !b.dataset.q.includes(v)); };
    document.querySelectorAll('.curs input').forEach(r => r.oninput = () => { r.dataset.touche = 1; $('o-' + r.id.slice(3)).textContent = r.value + ' ' + r.dataset.u; });
    document.querySelectorAll('[data-es]').forEach(i => i.onchange = () => { const c = S.get('commandes', i.dataset.id), es = [...(c.essais || [])], k = i.dataset.es; es[+i.dataset.i] = {...es[+i.dataset.i], [k]: k === 'fait' ? i.checked : i.value}; S.maj('commandes', c.id, {essais: es}); if (k === 'fait') render(); });
    document.querySelectorAll('[data-cf]').forEach(i => i.onchange = () => { const v = i.type === 'checkbox' ? (i.checked ? new Date().toISOString() : null) : i.type === 'number' ? (num(i.value) || null) : (i.value || null); S.maj('commandes', i.dataset.id, {[i.dataset.cf]: v}); render(); });
    const com = $('mescom'); if (com) com.oninput = () => ui.mes.com = com.value;
    document.querySelectorAll('[data-pat]').forEach(i => i.onchange = () => { const k = i.dataset.pat; ui.pat[k] = k === 'sortie' ? i.value : num(i.value) || (k === 'pinces' || k === 'revers' ? 0 : ui.pat[k]); render(); });
    const imp = $('imp'); if (imp) imp.onchange = async () => { const f = imp.files[0]; if (!f) return; if (!confirm('Remplacer toutes les données de la tablette par cette sauvegarde ?')) return;
      try { await S.importer(JSON.parse(await f.text())); await S.precharger(); toast('Sauvegarde importée.'); render(); } catch (e) { toast(e.message || 'Import impossible.'); } };
    const tp = $('tphoto'); if (tp) tp.onchange = async () => { const f = tp.files[0]; if (!f || p[1] === 'nouveau') { if (p[1] === 'nouveau') toast('Enregistrez d\'abord le tissu.'); return; } const ref = await S.photoAjout(await reduire(f, 1200)); await S.photoUrl(ref); S.maj('tissus', p[1], {photo: ref}); render(); };
    const mp = $('mphoto'); if (mp) mp.onchange = async () => { const f = mp.files[0]; if (!f) return; const ref = await S.photoAjout(await reduire(f, 1800)); await S.photoUrl(ref); const m = modele(mp.dataset.id); S.maj('modeles', m.id, {photos: [...(m.photos || []), ref]}); toast('Photo ajoutée.'); render(); };
    const page = $('page'); if (page) { let x0 = null; page.ontouchstart = e => x0 = e.touches[0].clientX; page.ontouchend = e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) feuilleter((dx < 0) === (D.atelier.dir !== 'rtl') ? 1 : -1); }; }
  }
  function feuilleter(d) { const n = modelesFiltres().length; ui.mag = Math.max(0, Math.min(n - 1, ui.mag + d)); render(); }
  async function reduire(file, max) {
    const bmp = await createImageBitmap(file), r = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * r); c.height = Math.round(bmp.height * r); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86));
  }
  function nouvelleCommande(clId, modeleId) {
    const a = D.atelier, seq = a.seq || 1; S.majAtelier({seq: seq + 1});
    const id = 'C-' + new Date().getFullYear() + '-' + String(seq).padStart(4, '0');
    const m = modeleId && modele(modeleId);
    const cf = m && ui.cfg && ui.cfg[m.id];
    S.ajout('commandes', {id, client: clId, modele: m ? m.id : null, options: m ? {...defautsOptions(m), ...(cf ? cf.opts : {})} : {}, mesure: null, tissu: cf ? cf.tissu : null, rouleau: null, reserve: 0, statut: 'brouillon', historique: [{statut: 'brouillon', date: new Date().toISOString()}]});
    return id;
  }
  function modalClient(apres) {
    ui.modal = `<h2>Nouveau client</h2><div class="form"><label class="w">Nom et prénom<input id="ncNom" autofocus></label><label>Téléphone<input id="ncTel" type="tel"></label>
      <label class="chk w"><input type="checkbox" id="ncOk"> Le client accepte que ses coordonnées et ses mesures soient enregistrées ${OU}.</label></div>
      <div class="acts"><button class="btn" data-act="fermer">Annuler</button><button class="btn p big" data-act="creerClient">Créer la fiche</button></div>`;
    ui.apresClient = apres; render(); setTimeout(() => $('ncNom')?.focus(), 30);
  }
  function modalChoixClient(modeleId) {
    const cl = [...D.clients].sort((a, b) => (b.modifie || b.cree || '').localeCompare(a.modifie || a.cree || ''));
    ui.modal = `<h2>Pour qui ?</h2>
      ${cl.length ? `<button class="btn big w" id="ncTog" data-act="ncMontrer">${svgI('plus')} Nouveau client</button>` : ''}
      <div class="ncbox" id="ncbox" ${cl.length ? 'hidden' : ''}><div class="form"><label class="w">Nom et prénom<input id="ncNom"></label><label>Téléphone<input id="ncTel" type="tel"></label>
      <label class="chk w"><input type="checkbox" id="ncOk"> Le client accepte que ses coordonnées et ses mesures soient enregistrées ${OU}.</label></div>
      <button class="btn p big w" data-act="pourNouveau" data-m="${esc(modeleId || '')}">Créer et continuer ›</button></div>
      ${cl.length ? `<p class="lbl">Client déjà venu</p><input class="search" id="mq" placeholder="Rechercher un nom…" aria-label="Rechercher un client">
      <div class="ordl scroll">${cl.map(c => `<button class="ord" data-act="pourClient" data-id="${esc(c.id)}" data-m="${esc(modeleId || '')}" data-q="${esc((c.nom + ' ' + (c.tel || '')).toLowerCase())}"><span class="av">${esc((c.nom || '?').trim().charAt(0).toUpperCase())}</span><span><b>${esc(c.nom)}</b><small>${esc(c.tel || '')}</small></span><span>›</span></button>`).join('')}</div>` : ''}
      <div class="acts"><button class="btn" data-act="fermer">Annuler</button></div>`;
    render();
  }

  // ---------- actions ----------
  const ACT = {
    pin: e => pinTouche(e.dataset.v),
    rendreOk: () => { const f = ui.apresRendre; ui.apresRendre = null; ui.modal = null; demanderPin(f || (() => { })); },
    pinAnnule: () => { if (ui.ancienPin) { S.majAtelier({pin: ui.ancienPin}); ui.ancienPin = null; ui.pin1 = null; ui.verrou = false; ui.pin = ''; render(); return; } ui.apres = null; ui.verrou = false; ui.pin = ''; if (!PRES_OK.test(location.hash.slice(2))) history.back(); render(); },
    tiroir: () => { ui.tiroir = !ui.tiroir; render(); },
    verrouiller: () => { ui.verrou = true; ui.pres = false; render(); },
    presentation: () => { ui.tiroir = false; ui.pres = true; ui.f = {type: '', occ: '', coupe: ''}; ui.mag = 0; ui.plusMag = false; const h = location.hash.slice(2); if (!PRES_OK.test(h)) go('magazine'); else render(); },
    finPres: () => { const h = location.hash.slice(2); demanderPin(() => { const m = h.match(/^cmd\/([^/]+)/) || h.match(/^(?:magazine|modele\/[^/]+)\/([^/]+)/); if (m && S.get('commandes', m[1])) location.hash = '#/cmd/' + m[1]; }); },
    fermer: () => { ui.modal = null; render(); },
    nouveauClient: () => modalClient(id => go('client/' + id)),
    creerClient: () => { const nom = $('ncNom').value.trim(); if (!nom) { $('ncNom').focus(); return; } const c = S.ajout('clients', {nom, tel: $('ncTel').value.trim(), email: '', morpho: '', notes: '', consentement: $('ncOk').checked ? new Date().toISOString() : null}); ui.modal = null; const f = ui.apresClient; ui.apresClient = null; f(c.id); },
    consent: e => { const c = client(e.dataset.id); S.maj('clients', c.id, {consentement: e.type === 'checkbox' ? (e.checked ? new Date().toISOString() : null) : new Date().toISOString()}); render(); },
    supprClient: e => { const c = client(e.dataset.id), act = D.commandes.filter(x => x.client === c.id && !['brouillon', 'livré', 'annulée'].includes(x.statut));
      if (act.length) { toast(`${c.nom} a ${act.length} commande${act.length > 1 ? 's' : ''} en cours (${act.map(x => x.id).join(', ')}) : livrez-la ou annulez-la avant de supprimer le client.`); return; } if (!confirm(`Supprimer ${c.nom}, ses mesures et ses coordonnées ? Les commandes sont gardées, sans le nom du client.`)) return;
      D.mesures.filter(m => m.client === c.id).forEach(m => S.suppr('mesures', m.id)); D.retouches.filter(r => r.client === c.id).forEach(r => S.suppr('retouches', r.id));
      D.rdv.filter(r => r.client === c.id).forEach(r => S.suppr('rdv', r.id));
      D.commandes.filter(x => x.client === c.id).forEach(x => S.maj('commandes', x.id, {client: null, mesure: null, anonyme: true}));
      S.suppr('clients', c.id); toast('Client supprimé.'); go('clients'); },
    nouvelleCmd: e => { const id = nouvelleCommande(e.dataset.id); go('magazine/' + id); },
    filtre: e => { ui.f[e.dataset.k] = e.dataset.v; ui.mag = 0; render(); },
    mag: e => feuilleter(+e.dataset.v),
    choisirModele: e => { const mid = e.dataset.id, cid = e.dataset.cmd;
      if (!cid) { if (ui.pres) { rendreTablette('Excellent choix', `« ${esc(modele(mid)?.nom || '')} » est retenu. Votre tailleur va maintenant prendre vos mesures et préparer la commande avec vous.`, () => modalChoixClient(mid)); return; } modalChoixClient(mid); return; }
      const c = S.get('commandes', cid), m = modele(mid);
      if (c.modele !== mid) S.maj('commandes', cid, {modele: mid, options: defautsOptions(m), tissu: (m.conseilles || []).includes(c.tissu) ? c.tissu : c.tissu});
      if (location.hash.startsWith('#/magazine')) { go('modele/' + mid + '/' + cid); return; }
      go('cmd/' + cid + '/' + (c.mesure ? 'tissu' : 'mesures')); },
    pourClient: e => { ui.modal = null; const mid = e.dataset.m, id = nouvelleCommande(e.dataset.id, mid); go(mid ? 'modele/' + mid + '/' + id : 'magazine/' + id); },
    pourNouveau: e => { const nom = $('ncNom').value.trim(); if (!nom) { $('ncNom').focus(); toast('Indiquez le nom du client.'); return; }
      const cl = S.ajout('clients', {nom, tel: $('ncTel').value.trim(), email: '', morpho: '', notes: '', consentement: $('ncOk').checked ? new Date().toISOString() : null});
      ui.modal = null; const mid = e.dataset.m, id = nouvelleCommande(cl.id, mid); go(mid ? 'modele/' + mid + '/' + id : 'magazine/' + id); },
    nouvelleCommande: () => { ui.tiroir = false; modalChoixClient(''); },
    homeF: e => { ui.homeF = e.dataset.v; render(); },
    cfgTab: e => { ui.cfgTab = e.dataset.v; render(); const p = document.querySelector('.cfgp'); if (p) p.scrollTop = 0; },
    cfgOpt: e => { if (VUE_DOS.includes(e.dataset.k)) ui.cfgDos = true; else if (['revers', 'boutons', 'poches', 'gboutons'].includes(e.dataset.k)) ui.cfgDos = false; const m = modele(e.dataset.m), c = e.dataset.cmd && S.get('commandes', e.dataset.cmd);
      if (c) { if (c.modele !== m.id) S.maj('commandes', c.id, {modele: m.id, options: defautsOptions(m)}); S.maj('commandes', c.id, {options: {...c.options, [e.dataset.k]: e.dataset.v}}); }
      else cfgEtat(m).opts[e.dataset.k] = e.dataset.v;
      const y = document.querySelector('.cfgp')?.scrollTop; render(); const p = document.querySelector('.cfgp'); if (p && y) p.scrollTop = y; },
    cfgTissu: e => { const m = modele(e.dataset.m), c = e.dataset.cmd && S.get('commandes', e.dataset.cmd);
      if (c) S.maj('commandes', c.id, {tissu: e.dataset.id}); else { cfgEtat(m); ui.cfg[m.id].tissu = e.dataset.id; }
      const y = document.querySelector('.cfgp')?.scrollTop; render(); const p = document.querySelector('.cfgp'); if (p && y) p.scrollTop = y; },
    agJour: e => { ui.ag = e.dataset.v; ui.modal = null; render(); },
    agSem: e => { ui.ag = ajoutJours(ui.ag || aujourdhui(), +e.dataset.v); render(); },
    rdvNouveau: e => modalRdv({client: e.dataset.cl || '', commande: e.dataset.cmd || '', type: e.dataset.t || ''}),
    rdvEdit: e => modalRdv(S.get('rdv', e.dataset.id)),
    rdvFait: e => { const r = S.get('rdv', e.dataset.id); S.maj('rdv', r.id, {fait: !r.fait}); render(); },
    rdvSuppr: e => { if (!confirm('Supprimer ce rendez-vous ?')) return; S.suppr('rdv', e.dataset.id); ui.modal = null; render(); toast('Rendez-vous supprimé.'); },
    rdvSave: e => {
      const cl = $('rvCl').value, j = $('rvJ').value, h = $('rvH').value;
      if (!cl) { $('rvCl').focus(); toast('Choisissez le client.'); return; }
      if (!j || !h) { toast('Indiquez le jour et l\'heure.'); return; }
      const v = {client: cl, debut: j + 'T' + h, duree: +$('rvD').value, type: (document.querySelector('[name=rvT]:checked') || {}).value || 'Autre', commande: $('rvC').value || null, note: $('rvN').value.trim()};
      const fin = r => { const d = new Date(r.debut); d.setMinutes(d.getMinutes() + r.duree); return d; };
      const gene = D.rdv.find(r => r.id !== e.dataset.id && !r.fait && new Date(r.debut) < fin(v) && fin(r) > new Date(v.debut));
      if (e.dataset.id) S.maj('rdv', e.dataset.id, v); else S.ajout('rdv', {...v, fait: false});
      ui.modal = null; ui.ag = j;
      toast(gene ? `Enregistré. Attention : ${client(gene.client)?.nom || 'un autre client'} a déjà rendez-vous à ${gene.debut.slice(11, 16)}.` : 'Rendez-vous enregistré.');
      render(); },
    ncMontrer: () => { const b = $('ncbox'); b.hidden = false; $('ncTog').hidden = true; $('ncNom').focus(); },
    plusMag: () => { ui.plusMag = !(ui.plusMag || ui.f.occ || ui.f.coupe); if (!ui.plusMag) { ui.f.occ = ''; ui.f.coupe = ''; } render(); },
    plusTis: () => { ui.plusTis = !(ui.plusTis || ui.tf.col || ui.tf.prix); if (!ui.plusTis) { ui.tf.col = ''; ui.tf.prix = ''; } render(); },
    psortie: e => { ui.pat.sortie = e.dataset.v; render(); },
    option: e => { const c = S.get('commandes', e.dataset.cmd); if (!c) return; if (c.modele !== e.dataset.m) S.maj('commandes', c.id, {modele: e.dataset.m, options: defautsOptions(modele(e.dataset.m))}); S.maj('commandes', c.id, {options: {...c.options, [e.dataset.k]: e.dataset.v}}); render(); },
    morpho: e => { morphoLire(); ui.mes.morpho[e.dataset.k] = e.dataset.v; if (ui.mes.est && ui.mes.est.length) appliquerEstimation(ui.mes); render(); },
    profilEstime: () => { document.querySelectorAll('.curs input').forEach(r => r.dataset.touche = 1); morphoLire(); appliquerEstimation(ui.mes); ui.mes.estime = true; render(); window.scrollTo(0, 0); },
    profilRetour: () => { ui.mes.estime = false; render(); },
    mesAller: e => { const i = C.mesuresPour(ui.mes.pcs).findIndex(m => m.k === e.dataset.k); if (i >= 0) { ui.mes.i = i; ui.mes.fraiche = true; render(); } },
    mesI: e => { morphoLire(); mesValide(); ui.mes.i = +e.dataset.v; ui.mes.fraiche = true; render(); },
    mesNav: e => { morphoLire(); mesValide(); const n = C.mesuresPour(ui.mes.pcs).length; ui.mes.i = Math.max(-1, Math.min(n, ui.mes.i + +e.dataset.v)); ui.mes.fraiche = true; render(); },
    mesK: e => mesTouche(e.dataset.v),
    mesSave: () => { const M = ui.mes, cl = client(M.cl);
      if (!cl.consentement) { toast('Le consentement du client est nécessaire.'); return; }
      const v = Object.fromEntries(Object.entries(M.v).filter(([, x]) => num(x)));
      const mo = Object.fromEntries(Object.entries(M.morpho).filter(([, x]) => x)); if (ctlGrave(M)) { toast('Une incohérence grave reste à corriger avant d\'enregistrer.'); return; }
      const pr = S.ajout('mesures', {client: cl.id, date: new Date().toISOString(), auteur: D.atelier.tailleur, v, morpho: Object.keys(mo).length ? mo : null, estimees: (M.est || []).filter(k => num(v[k])), commentaire: M.com || ''}); brouillonMes(null);
      if (M.cmd) { const c = S.get('commandes', M.cmd); S.maj('commandes', c.id, {mesure: pr.id}); if (c.statut === 'brouillon') statut(c, 'mesures prises'); ui.mes = null; toast('Mesures enregistrées.'); go('cmd/' + c.id + '/' + (c.tissu ? 'recap' : 'tissu')); }
      else { ui.mes = null; toast('Mesures enregistrées.'); go('client/' + cl.id); } },
    tf: e => { ui.tf[e.dataset.k] = e.dataset.v; render(); },
    choisirTissu: e => { const id = location.hash.split('/')[2]; S.maj('commandes', id, {tissu: e.dataset.id}); render(); },
    vue: e => { ui.vue = e.dataset.v; render(); },
    valider: e => { const id = e.dataset.id;
      if (ui.pres) { rendreTablette('Votre commande est prête', 'Votre tailleur va la relire avec vous et la valider.', () => { go('cmd/' + id + '/recap'); }); return; }
      const c = S.get('commandes', id), ctx0 = K.contexte(c), manque = C.controles(ctx0.mes, ctx0.pcs).filter(x => x.manque || x.grave);
      if (manque.length) { toast('Mesures incomplètes ou incohérentes pour ce modèle : ' + manque.slice(0, 3).map(x => x.msg.replace(/ : à saisir\./, '')).join(', ') + (manque.length > 3 ? '…' : '') + '.'); go('cmd/' + id + '/mesures'); return; }
      const oblig = C.mesuresPour(ctx0.pcs).filter(x => !x.opt).map(x => x.k), est = ((ctx0.prise && ctx0.prise.estimees) || []).filter(k => oblig.includes(k));
      const liv0 = c.livraison || ajoutJours(aujourdhui(), 7 * (D.atelier.delai || 4)), tard = c.evenement && liv0 > c.evenement;
      if ((est.length || tard) && !e.dataset.ok) {
        const noms = est.map(k => (C.mesuresPour(ctx0.pcs).find(x => x.k === k) || {}).n).filter(Boolean);
        ui.modal = `<h2>Avant de valider</h2>${est.length ? `<p class="avert">${noms.length} mesure${noms.length > 1 ? 's' : ''} obligatoire${noms.length > 1 ? 's sont estimées' : ' est estimée'} et non prise${noms.length > 1 ? 's' : ''} au ruban : <b>${esc(noms.slice(0, 6).join(', '))}${noms.length > 6 ? '…' : ''}</b>. Le patron serait tracé sur des valeurs approximatives.</p>` : ''}${tard ? `<p class="avert">La livraison prévue (${esc(jourLong(liv0).toLowerCase())}) tombe <b>après l'événement</b> (${esc(jourLong(c.evenement).toLowerCase())}). Avancez la date de livraison ou prévenez le client.</p>` : ''}
          <div class="acts">${est.length ? `<button class="btn p" data-act="allerMes" data-id="${esc(id)}">Prendre les mesures au ruban</button>` : ''}<button class="btn ${est.length ? '' : 'p'}" data-act="valider" data-id="${esc(id)}" data-ok="1">Valider quand même</button><button class="btn ghost" data-act="fermer">Annuler</button></div>`;
        render(); return; }
      ui.modal = null;
      const t = tissu(c.tissu), b = K.metrage(ctx0, t), m = c.metrageRetenu || b.metres;
      const rl = S.rouleauPour(t.id, m); if (!rl) { toast('Stock insuffisant pour ' + f1(m) + ' m : choisissez un autre tissu.'); return; }
      try { S.reserver(c, rl.id, m); } catch (x) { toast(x.message); return; }
      const pr = K.prix(m, t, modele(c.modele), D.atelier, c.options);
      S.maj('commandes', c.id, {metrageCalc: b.metres, metrageRetenu: m, prix: pr, prixConvenu: c.prixConvenu || pr.client, acompte: c.acompte ?? Math.round((c.prixConvenu || pr.client) * (D.atelier.acompteTaux ?? 30) / 100), livraison: c.livraison || ajoutJours(aujourdhui(), 7 * (D.atelier.delai || 4)), valide: new Date().toISOString()}); statut(c, 'tissu réservé');
      toast(ui.pres ? 'Commande validée. Merci !' : `Commande validée : ${f1(m)} m réservés sur le rouleau ${rl.id}.`); render(); },
    retenir: e => { const c = S.get('commandes', e.dataset.id), v = num($('retenu').value), r = $('rouleau').value; if (!v) { toast('Métrage retenu invalide.'); return; }
      try { if (c.statut !== 'brouillon' && c.statut !== 'mesures prises') S.reserver(c, r, v); } catch (x) { toast(x.message); render(); return; }
      S.maj('commandes', c.id, {metrageRetenu: v, prix: K.prix(v, tissu(c.tissu), modele(c.modele), D.atelier, c.options)}); toast('Métrage retenu : ' + f1(v) + ' m.'); render(); },
    pdfBon: e => { const c = S.get('commandes', e.dataset.id); toast(sortie(bonPdf(c, false), 'Bon de commande ' + c.id, 'partager', 'A4')); },
    pdfFiche: e => { const c = S.get('commandes', e.dataset.id); toast(sortie(bonPdf(c, true), 'Fiche de travail ' + c.id, 'imprimer', 'A4')); },
    cfgDos: e => { ui.cfgDos = !!e.dataset.v; render(); },
    allerMes: e => { ui.modal = null; go('cmd/' + e.dataset.id + '/mesures'); },
    cfgMode: e => { ui.cfgIA = !!e.dataset.v; render(); },
    cfgIA: () => { if (ui.cfgIAk) { if (PHOTOS[ui.cfgIAk] && PHOTOS[ui.cfgIAk].err) delete PHOTOS[ui.cfgIAk]; lancerIA(ui.cfgIAk); } },
    aide: e => { ui.aide = ui.aide === e.dataset.k ? null : e.dataset.k; render(); },
    retNouveau: e => { if (!D.clients.length) { toast('Créez d\'abord un client.'); return; } modalRet({client: e.dataset.cl || ''}); },
    retEdit: e => modalRet(S.get('retouches', e.dataset.id)),
    retSave: e => { const desc = $('reD').value.trim(); if (!desc) { $('reD').focus(); return; } const o = {client: $('reCl').value, desc, prix: num($('reP').value) || null, livraison: $('reL').value || null};
      if (e.dataset.id) S.maj('retouches', e.dataset.id, o); else S.ajout('retouches', {...o, statut: 'à faire'}); ui.modal = null; toast('Retouche enregistrée.'); render(); },
    retSuite: e => { const r = S.get('retouches', e.dataset.id), i = ST_RET.indexOf(r.statut); if (i < 2) S.maj('retouches', r.id, {statut: ST_RET[i + 1]}); render(); },
    retSuppr: e => { if (!confirm('Supprimer cette retouche ?')) return; S.suppr('retouches', e.dataset.id); ui.modal = null; render(); },
    essaiAjout: e => { const c = S.get('commandes', e.dataset.id); S.maj('commandes', c.id, {essais: [...(c.essais || []), {date: '', notes: '', fait: false}]}); render(); },
    pdfPlan: e => { const c = S.get('commandes', e.dataset.id), t = tissu(c.tissu), b = K.metrage(K.contexte(c), t), cl = client(c.client);
      toast(sortie(window.Patron.pdfPlan(b.plan, {titre: 'Plan de coupe · pantalon', client: cl?.nom, ref: c.id, tissu: t.nom, retenu: c.metrageRetenu}), 'Plan de coupe ' + c.id, 'imprimer', 'A4')); },
    pmode: e => { ui.pat.mode = e.dataset.v; render(); },
    ppiece: e => { ui.pat.piece = +e.dataset.v; ui.pat.step = 0; render(); },
    pstep: e => { const c = S.get('commandes', ui.pat.cmd), E = window.Patron.etapes(patCalc(c)), n = E[ui.pat.piece].steps.length, d = +e.dataset.v;
      if (d < 0) ui.pat.step = Math.max(0, ui.pat.step - 1); else if (ui.pat.step < n) ui.pat.step++; else { ui.pat.piece = ui.pat.piece < E.length - 1 ? ui.pat.piece + 1 : 0; ui.pat.step = 0; } render(); },
    imprimerPatron: e => genererPatron(S.get('commandes', e.dataset.id), false),
    partagerPatron: e => genererPatron(S.get('commandes', e.dataset.id), true),
    imprimerFiche: e => { const c = S.get('commandes', e.dataset.id), pat = patCalc(c), v = ui.pat.vet === 'v';
      toast(sortie(window.Patron.fiche(window.Patron.etapes(pat), {client: client(c.client)?.nom, titre: (v ? 'Veste ' : 'Pantalon ') + c.id, repere: v ? 'cotes en centimètres, depuis le milieu dos (vertical) et la ligne de nuque (horizontal)' : ''}), 'Fiche de cotes ' + c.id, 'imprimer', 'A4')); },
    pvet: e => { patInit(S.get('commandes', ui.pat.cmd), e.dataset.v); render(); },
    couper: e => { const c = S.get('commandes', e.dataset.id), q = num($('coupeQ').value); if (!q) { toast('Indiquez le métrage coupé.'); return; }
      if (!confirm(`Sortir ${f1(q)} m du rouleau ${c.rouleau} ?`)) return;
      try { S.sortir(c, q); } catch (x) { toast(x.message); return; } S.maj('commandes', c.id, {coupe: new Date().toISOString()}); statut(c, 'coupé'); toast('Tissu sorti du stock.'); render(); },
    statut: e => { statut(S.get('commandes', e.dataset.id), e.dataset.v); render(); },
    annuler: e => { const c = S.get('commandes', e.dataset.id);
      if (!annulable(c)) { toast("Le patron est déjà imprimé : la commande ne peut plus être annulée."); return; }
      if (!confirm('Annuler la commande ' + c.id + ' ?' + (c.reserve ? '\nLe tissu réservé (' + f1(c.reserve) + ' m) retournera en stock.' : ''))) return;
      S.liberer(c); statut(c, 'annulée'); toast('Commande annulée.'); go('accueil'); },
    ouvrirTissu: e => go('tissu/' + e.dataset.id),
    nouveauTissu: () => go('tissu/nouveau'),
    enregTissu: e => { const f = $('ftissu'); if (!f.reportValidity()) return; const g = n => f.elements[n].value.trim(), n = k => num(g(k));
      const v = {ref: g('ref'), nom: g('nom'), composition: g('composition'), couleur: g('couleur'), poids: n('poids'), laize: n('laize'), motif: g('motif'), raccord: n('raccord'), sens: f.elements.sens.checked, prixVente: n('prixVente'), prixAchat: n('prixAchat'), seuil: n('seuil')};
      if (e.dataset.id) { S.maj('tissus', e.dataset.id, v); toast('Tissu enregistré.'); render(); } else { const t = S.ajout('tissus', {...v, id: S.uid('t'), photo: ''}); toast('Tissu créé. Ajoutez sa photo et ses rouleaux.'); go('tissu/' + t.id); } },
    entree: e => { const m = num($('nrM').value); if (!m) { toast('Indiquez le métrage du rouleau.'); return; } const r = S.entree(e.dataset.id, m, $('nrE').value.trim()); toast('Rouleau ' + r.id + ' ajouté.'); render(); },
    inventaire: e => { const i = document.querySelector(`[data-inv="${e.dataset.id}"]`), v = String(i.value).trim(); if (v === '') return; S.inventaire(e.dataset.id, num(v) || 0); toast('Stock corrigé.'); render(); },
    nouveauModele: () => { const m = S.ajout('modeles', {id: S.uid('m'), nom: 'Nouveau modèle', type: 'pantalon', occasions: [], coupe: 'Droite', description: '', photos: [], facon: 0, conseilles: [], aisances: {taille: 0, bassin: 0}, actif: false, defauts: {}}); go('reglages/modele/' + m.id); },
    enregModele: e => { const f = $('fmod'), g = n => f.elements[n].value.trim(), all = n => [...f.querySelectorAll(`[name="${n}"]:checked`)].map(x => x.value);
      S.maj('modeles', e.dataset.id, {nom: g('nom'), type: g('type'), coupe: g('coupe'), occasions: all('occ'), description: g('description'), facon: num(g('facon')), aisances: {taille: +g('aisT').replace(',', '.') || 0, bassin: +g('aisB').replace(',', '.') || 0},
        tailleHaute: f.elements.tailleHaute.checked, conseilles: all('cons'), actif: f.elements.actif.checked}); toast('Modèle enregistré.'); render(); },
    rmPhoto: e => { const m = modele(e.dataset.id), ph = [...m.photos]; ph.splice(+e.dataset.v, 1); S.maj('modeles', m.id, {photos: ph}); render(); },
    sauver: async () => { toast(await sauvegarder(false)); render(); },
    deconnexion: async () => { await S.vider(); await fetch('/api/deconnexion', {method: 'POST', headers: {'X-Faty': '1'}}).catch(() => { }); location.href = '/connexion'; },
    changerMdp: async () => { const ancien = $('mdpA').value, nouveau = $('mdpN').value;
      if (nouveau.length < 8) { toast('Le nouveau mot de passe doit faire au moins 8 caractères.'); return; }
      const r = await fetch('/api/motdepasse', {method: 'POST', headers: {'X-Faty': '1', 'Content-Type': 'application/json'}, body: JSON.stringify({ancien, nouveau})});
      const j = await r.json().catch(() => ({})); toast(r.ok ? 'Mot de passe changé.' : j.erreur || 'Changement impossible.'); if (r.ok) { $('mdpA').value = ''; $('mdpN').value = ''; } },
    changerPin: () => demanderPin(() => { ui.ancienPin = D.atelier.pin; S.majAtelier({pin: null}); ui.verrou = true; ui.pin = ''; render(); }),
    reset: async () => { if (!confirm('Effacer toutes les données (clients, mesures, stock, commandes) ? Faites d\'abord une sauvegarde.')) return; if (!confirm('Vraiment tout effacer ?')) return; try { await S.effacerTout(); location.reload(); } catch (e) { toast(e.message); } }
  };
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    const f = ACT[el.dataset.act]; if (!f) return;
    if (el.type !== 'checkbox') ev.preventDefault();
    f(el, ev);
  });
  document.addEventListener('keydown', ev => {
    if (ui.verrou && /^[0-9]$/.test(ev.key)) pinTouche(ev.key);
    else if (ui.verrou && ev.key === 'Backspace') pinTouche('x');
    else if (ui.mes && location.hash.includes('mesures') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
      if (/^[0-9]$/.test(ev.key)) mesTouche(ev.key); else if (ev.key === 'Backspace') mesTouche('x'); else if (ev.key === ',' || ev.key === '.') mesTouche(',5'); else if (ev.key === 'Enter') ACT.mesNav({dataset: {v: 1}});
    }
  });

  // ---------- démarrage ----------
  S.surConflit = () => { ui.modal = `<h2>Données modifiées ailleurs</h2><p>Ce compte a été modifié sur un autre appareil. Rechargez pour voir la dernière version.</p><div class="acts"><button class="btn p big" onclick="location.reload()">Recharger</button></div>`; render(); };
  S.surErreur = e => { if (e && e.code === 409) return; toast((e && e.message) || 'Enregistrement impossible. Vérifiez la connexion internet.'); };
  async function demarrer() {
    if (!WEB) return S.ouvrir(C.graine);
    const r = await fetch('/api/moi', {credentials: 'same-origin'});
    if (r.status === 401) { location.href = '/connexion'; return new Promise(() => { }); }
    ui.compte = await r.json();
    if (ui.compte.acces) { document.body.innerHTML = `<div class="band"><h1>Accès suspendu</h1><p>${esc(ui.compte.acces)}</p><p><button class="btn" onclick="fetch('/api/deconnexion',{method:'POST',headers:{'X-Faty':'1'}}).then(()=>location.href='/connexion')">Se déconnecter</button></p></div>`; return new Promise(() => { }); }
    const a = ui.compte.atelier;
    return S.ouvrir(C.graine, {id: a.id, nom: a.nom});
  }
  if (WEB) addEventListener('beforeunload', ev => { if (S.enAttente && S.enAttente()) { S.vider(); ev.preventDefault(); ev.returnValue = ''; } });
  demarrer().then(async () => {
    await S.precharger();
    if (!location.hash) history.replaceState(null, '', '#/accueil');
    render(); reveil();
  }).catch(e => { document.body.innerHTML = `<div class="band"><h1>Impossible d'ouvrir les données</h1><p>${esc(e && e.message)}</p></div>`; });
  window.FatyUI = {render, ui};
})();
