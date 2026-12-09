/* Triza — référentiel de l'atelier : mesures, types de modèles, options, contrôles, estimations,
   et données d'exemple du premier lancement. Indépendant de l'affichage. */
(function (root) {
  'use strict';

  // Pièces : v veste, p pantalon, g gilet
  const PIECES = {v: 'Veste', p: 'Pantalon', g: 'Gilet'};
  // Gabarits de patron disponibles (vendor/patron.js, vendor/patron-veste.js), par pièce. Le gilet arrive ensuite.
  const GABARITS = {p: 'pantalon-1', v: 'veste-1'};

  const TYPES = [
    {id: '2p', n: 'Costume 2 pièces', pc: ['v', 'p']},
    {id: '3p', n: 'Costume 3 pièces', pc: ['v', 'g', 'p']},
    {id: 'veste', n: 'Veste seule', pc: ['v']},
    {id: 'pantalon', n: 'Pantalon seul', pc: ['p']},
    {id: 'gilet', n: 'Gilet', pc: ['g']}];
  const OCCASIONS = ['Mariage', 'Travail', 'Cérémonie'];
  const COUPES = ['Droite', 'Cintrée', 'Croisée'];

  // Mesures de base (EF-12), en cm. sh : repère sur la silhouette (viewBox 200×410). opt : pas obligatoire.
  const MESURES = [
    {k: 'cou', n: 'Tour de cou', min: 32, max: 52, pc: 'g', opt: true, tip: 'Ruban à la base du cou, là où se pose le col de chemise. Un doigt sous le ruban.', sh: '<ellipse cx="100" cy="70" rx="13" ry="4"/>'},
    {k: 'carrureDos', n: 'Carrure dos', min: 36, max: 58, pc: 'v g', tip: "D'une pointe d'omoplate à l'autre, à mi-hauteur du dos, bras le long du corps.", sh: '<path d="M62 92 Q100 84 138 92"/>'},
    {k: 'carrureDevant', n: 'Carrure devant', min: 32, max: 55, pc: 'v g', tip: "D'un pli de bras à l'autre, sur le devant, à hauteur des aisselles hautes.", sh: '<path d="M68 104 Q100 98 132 104"/>'},
    {k: 'epaule', n: "Largeur d'épaule", min: 11, max: 20, pc: 'v', tip: "Du pied du cou jusqu'à la pointe de l'épaule (l'os).", sh: '<path d="M108 74 L138 86"/>'},
    {k: 'poitrine', n: 'Tour de poitrine', min: 80, max: 150, pc: 'v g', tip: 'Ruban horizontal sous les aisselles, à la partie la plus forte. Respiration normale.', sh: '<ellipse cx="100" cy="115" rx="41" ry="6"/>'},
    {k: 'taille', n: 'Tour de taille', min: 60, max: 150, pc: 'v g p', tip: 'Là où se porte le pantalon (en général au nombril), sans rentrer le ventre.', sh: '<ellipse cx="100" cy="160" rx="35" ry="5"/>'},
    {k: 'ventre', n: 'Tour de ventre', min: 60, max: 160, pc: 'v g p', opt: true, tip: 'Au plus fort du ventre, souvent un peu sous le nombril, sans le rentrer.', sh: '<ellipse cx="100" cy="176" rx="38" ry="5"/>'},
    {k: 'bassin', n: 'Tour de bassin', min: 80, max: 150, pc: 'v p', tip: 'À la partie la plus forte des fesses, pieds joints.', sh: '<ellipse cx="100" cy="198" rx="43" ry="6"/>'},
    {k: 'brasLong', n: 'Longueur de bras', min: 52, max: 75, pc: 'v', tip: "De la pointe de l'épaule à l'os du poignet, bras légèrement plié.", sh: '<path d="M140 88 L153 150 L158 212"/>'},
    {k: 'brasTour', n: 'Tour de bras', min: 22, max: 50, pc: 'v', opt: true, tip: 'Au plus fort du bras, sous l\'aisselle, bras relâché.', sh: '<ellipse cx="146" cy="120" rx="9" ry="3"/>'},
    {k: 'poignet', n: 'Tour de poignet', min: 14, max: 24, pc: 'v', opt: true, tip: "Juste au-dessus de l'os du poignet.", sh: '<ellipse cx="45" cy="210" rx="8" ry="3"/>'},
    {k: 'veste', n: 'Longueur de veste', min: 66, max: 90, pc: 'v', tip: 'De la base du col, dans le dos, jusqu\'à la longueur voulue (en général mi-fesses).', sh: '<path d="M100 72 L100 228"/>'},
    {k: 'hauteurTaille', n: 'Hauteur de taille', min: 36, max: 55, pc: 'v g', tip: 'Dans le dos, de la base du col jusqu\'à la ligne de taille.', sh: '<path d="M112 72 L112 160"/>'},
    {k: 'longTailleDevant', n: 'Longueur taille devant', min: 36, max: 58, pc: 'v g', opt: true, tip: 'Devant, du pied du cou (creux de la clavicule) jusqu\'à la ligne de taille.', sh: '<path d="M88 74 L88 160"/>'},
    {k: 'cuisse', n: 'Tour de cuisse', min: 44, max: 85, pc: 'p', tip: "En haut de la cuisse, juste sous l'entrejambe.", sh: '<ellipse cx="80" cy="232" rx="19" ry="4"/>'},
    {k: 'genou', n: 'Tour de genou', min: 30, max: 55, pc: 'p', opt: true, tip: 'Autour du genou, jambe tendue.', sh: '<ellipse cx="82" cy="305" rx="12" ry="3"/>'},
    {k: 'pantalon', n: 'Longueur de pantalon', min: 90, max: 120, pc: 'p', tip: 'Sur le côté, de la taille jusqu\'au sol, sans chaussures.', sh: '<path d="M138 166 L130 400"/>'},
    {k: 'entrejambe', n: 'Entrejambe', min: 65, max: 95, pc: 'p', tip: "De l'entrejambe jusqu'au sol, sans chaussures.", sh: '<path d="M98 214 L93 398"/>'},
    {k: 'bas', n: 'Tour du bas', min: 34, max: 60, pc: 'p', opt: true, tip: 'Largeur voulue du bas du pantalon, en tour complet (souvent 40 à 46 cm).', sh: '<ellipse cx="117" cy="396" rx="13" ry="3"/>'}];
  const SILHOUETTE = '<g class="body"><circle cx="100" cy="38" r="22"/><rect x="92" y="56" width="16" height="18"/><path d="M62 86 Q100 74 138 86 L134 160 Q142 195 140 214 L60 214 Q58 195 66 160 Z"/><path d="M62 86 L47 150 L40 214 L50 216 L59 155 L67 112 Z M138 86 L153 150 L160 214 L150 216 L141 155 L133 112 Z"/><path d="M60 214 L99 214 L95 402 L72 402 Z M101 214 L140 214 L128 402 L105 402 Z"/></g>';

  const mesuresPour = pcs => MESURES.filter(m => m.pc.split(' ').some(p => pcs.includes(p)));
  const num = v => { const n = +String(v ?? '').replace(',', '.'); return isFinite(n) && n > 0 ? n : 0; };

  // Contrôles de cohérence (EF-13) : liste de {k, msg, grave}
  function controles(v, pcs) {
    const out = [], n = k => num(v[k]);
    for (const m of mesuresPour(pcs)) {
      const x = n(m.k);
      if (!x) { if (!m.opt) out.push({k: m.k, msg: m.n + ' : à saisir.', manque: true}); continue; }
      if (x < m.min || x > m.max) out.push({k: m.k, msg: `${m.n} : ${x} cm sort des valeurs habituelles (${m.min} à ${m.max} cm). À vérifier.`});
    }
    const r = (cond, k, msg, grave) => { if (cond) out.push({k, msg, grave}); };
    if (n('pantalon') && n('entrejambe')) {
      r(n('entrejambe') >= n('pantalon'), 'entrejambe', "L'entrejambe est plus grand que la longueur de pantalon.", true);
      const mt = n('pantalon') - n('entrejambe');
      r(n('entrejambe') < n('pantalon') && (mt < 18 || mt > 40), 'entrejambe', `Montant (longueur − entrejambe) de ${mt} cm : habituellement entre 18 et 40 cm.`, true);
    }
    r(n('bassin') && n('taille') && n('bassin') < n('taille') - 15, 'bassin', 'Bassin nettement plus petit que la taille : vérifiez les deux mesures.');
    r(n('cuisse') && n('bassin') && n('cuisse') > n('bassin') * .75, 'cuisse', 'Tour de cuisse très fort par rapport au bassin.');
    r(n('carrureDevant') && n('carrureDos') && n('carrureDevant') > n('carrureDos') + 4, 'carrureDevant', 'Carrure devant plus large que la carrure dos : souvent une inversion.');
    r(n('poignet') && n('brasTour') && n('poignet') >= n('brasTour'), 'poignet', 'Le poignet est plus fort que le bras.');
    r(n('veste') && n('hauteurTaille') && n('veste') <= n('hauteurTaille'), 'veste', 'La veste est plus courte que la hauteur de taille.', true);
    r(n('poitrine') && n('carrureDos') && n('carrureDos') > n('poitrine') * .55, 'carrureDos', 'Carrure dos large par rapport au tour de poitrine.');
    return out;
  }

  // Options des modèles (EF-03). patron : effet sur le gabarit.
  const OPTIONS = [
    {k: 'revers', pc: 'v', n: 'Revers', v: ['Cranté', 'En pointe', 'Châle']},
    {k: 'boutons', pc: 'v', n: 'Boutons', v: ['1 bouton', '2 boutons', '3 boutons', 'Croisé 6×2']},
    {k: 'poches', pc: 'v', n: 'Poches', v: ['Passepoilées à rabat', 'Passepoilées', 'Plaquées']},
    {k: 'fentes', pc: 'v', n: 'Fentes', v: ['Deux fentes', 'Une fente', 'Sans fente']},
    {k: 'gboutons', pc: 'g', n: 'Boutons du gilet', v: ['5 boutons', '6 boutons']},
    {k: 'gdos', pc: 'g', n: 'Dos du gilet', v: ['Doublure satinée', 'Même tissu']},
    {k: 'pinces', pc: 'p', n: 'Pinces', v: ['Sans pince', 'Une pince', 'Deux pinces']},
    {k: 'ppoches', pc: 'p', n: 'Poches du pantalon', v: ['Italiennes', 'Droites']},
    {k: 'bas', pc: 'p', n: 'Bas du pantalon', v: ['Sans revers', 'Revers 4 cm']},
    {k: 'ceinture', pc: 'p', n: 'Ceinture', v: ['Passants', 'Pattes de serrage', 'Boutons de bretelles']},
    // personnalisation détaillée (veste)
    {k: 'lrevers', pc: 'v', n: 'Largeur du revers', v: ['Standard', 'Étroit', 'Large']},
    {k: 'epaules', pc: 'v', n: 'Épaules', v: ['Structurées', 'Naturelles', 'Sans épaulette']},
    {k: 'ppoitrine', pc: 'v', n: 'Poche poitrine', v: ['Passepoilée', 'Plaquée', 'Sans']},
    {k: 'pticket', pc: 'v', n: 'Poche ticket', v: ['Sans', 'Avec']},
    {k: 'manchebt', pc: 'v', n: 'Boutons de manche', v: ['4 boutons', '3 boutons', '4 boutonnières fonctionnelles'], px: {'4 boutonnières fonctionnelles': 40}},
    {k: 'btcouleur', pc: 'v', n: 'Boutons', couleur: true, v: ['Corne noire', 'Corne brune', 'Nacre', 'Métal doré'], c: {'Corne noire': '#1c1a19', 'Corne brune': '#5a3a26', 'Nacre': '#ece8df', 'Métal doré': '#b8923a'}, px: {'Métal doré': 20}},
    {k: 'boutonniere', pc: 'v', n: 'Boutonnière du revers', couleur: true, v: ['Ton sur ton', 'Bordeaux', 'Moutarde', 'Blanche'], c: {'Ton sur ton': '', 'Bordeaux': '#8e1f33', 'Moutarde': '#d4a017', 'Blanche': '#f4f2ec'}, px: {'Bordeaux': 10, 'Moutarde': 10, 'Blanche': 10}},
    {k: 'surpiq', pc: 'v', n: 'Surpiqûres', v: ['Discrètes', 'Visibles'], px: {'Visibles': 20}},
    {k: 'coudieres', pc: 'v', n: 'Coudières', couleur: true, v: ['Sans', 'Daim brun', 'Daim gris'], c: {'Sans': '', 'Daim brun': '#7a5a3c', 'Daim gris': '#77767a'}, px: {'Daim brun': 35, 'Daim gris': 35}},
    {k: 'doublure', pc: 'v', n: 'Doublure', couleur: true, v: ['Assortie', 'Bordeaux', 'Moutarde', 'Bleu nuit', 'Gris perle', 'Paisley'], c: {'Assortie': '', 'Bordeaux': '#7d1d2e', 'Moutarde': '#c99a1e', 'Bleu nuit': '#1e2a4a', 'Gris perle': '#c9c8c4', 'Paisley': 'paisley'}, px: {'Paisley': 30}},
    {k: 'monogramme', pc: 'v', n: 'Monogramme (initiales dans la doublure)', v: ['Sans', 'Avec'], px: {'Avec': 15}},
    {k: 'parriere', pc: 'p', n: 'Poches arrière', v: ['Deux', 'Une', 'Sans']}];
  const optionsPour = pcs => OPTIONS.filter(o => pcs.includes(o.pc));
  const supplement = opts => OPTIONS.reduce((a, o) => a + ((o.px || {})[opts[o.k]] || 0), 0);

  // Options du patron de pantalon à partir des options de la commande
  function optionsPantalon(o = {}, modele = {}, mes = {}) {
    return {
      pinces: {'Une pince': 1, 'Deux pinces': 2}[o.pinces] || 0,
      revers: o.bas === 'Revers 4 cm' ? 4 : 0,
      bas: num(mes.bas) || (modele.tailleHaute ? 46 : 42),
      ceinture: modele.tailleHaute ? 5 : 4
    };
  }

  // Options du patron de veste à partir des options de la commande et du modèle
  function optionsVeste(o = {}, modele = {}) {
    return {revers: o.revers || 'Cranté', boutons: o.boutons || (modele.coupe === 'Croisée' ? 'Croisé 6×2' : '2 boutons'), lrevers: o.lrevers || 'Standard', epaules: o.epaules || 'Structurées',
      fentes: o.fentes || 'Deux fentes', ppoitrine: o.ppoitrine || 'Passepoilée', pticket: o.pticket || 'Sans', coupe: modele.coupe || 'Droite'};
  }

  // Estimation rapide (EF-34) : mètres pour une laize de 150 cm, par pièce et par taille (tour de poitrine ou de bassin).
  const ESTIM = {v: [[100, 1.6], [112, 1.75], [999, 1.95]], g: [[100, .7], [112, .8], [999, .9]], p: [[100, 1.2], [112, 1.3], [999, 1.45]]};
  function estimation(pc, mes = {}, laize = 150) {
    const ref = pc === 'p' ? num(mes.bassin) : num(mes.poitrine);
    const m = (ESTIM[pc].find(([t]) => (ref || 100) <= t) || ESTIM[pc][1])[1];
    return Math.ceil(m * Math.max(1, 150 / laize) * 10 - 1e-9) / 10;
  }

  const STATUTS = ['brouillon', 'mesures prises', 'tissu réservé', 'patron imprimé', 'coupé', 'essayage', 'terminé', 'livré'];

  // ---------- données d'exemple (premier lancement) ----------
  function graine() {
    const at = {id: 'atelier-1', nom: 'Mon atelier', tailleur: 'Le tailleur', devise: '€', pin: null, traceur: 91, couture: 1, marge: 10, lisiere: 1,
      prixClient: 'tissu+façon', dir: 'ltr', seq: 1, cree: new Date().toISOString()};
    const T = (id, nom, comp, poids, laize, motif, raccord, vente, achat, couleur, sens, seuil = 3) =>
      ({id, ref: id.toUpperCase(), nom, photo: 'fab/' + id + '.jpg', composition: comp, poids, laize, motif, raccord, prixVente: vente, prixAchat: achat, couleur, sens: !!sens, seuil});
    const tissus = [
      T('marine', 'Laine Super 120s marine', 'Laine 100 %', 260, 150, 'uni', 0, 45, 24, 'Bleu'),
      T('anthra', 'Flanelle anthracite', 'Laine cardée 100 %', 320, 150, 'uni', 0, 52, 28, 'Gris', true),
      T('galles', 'Prince de Galles gris', 'Laine 100 %', 280, 150, 'carreaux', 11, 58, 31, 'Gris'),
      T('tennis', 'Rayure tennis charbon', 'Laine 100 %', 270, 150, 'rayé', 0, 55, 29, 'Gris'),
      T('tweed', 'Tweed chevrons brun', 'Laine 100 %', 400, 150, 'uni', 0, 62, 33, 'Brun', true),
      T('lin', 'Lin sable', 'Lin 100 %', 230, 140, 'uni', 0, 38, 19, 'Beige'),
      T('velours', 'Velours bordeaux', 'Velours de coton', 380, 140, 'uni', 0, 70, 38, 'Rouge', true),
      T('noir', 'Grain de poudre noir', 'Laine 100 %', 270, 150, 'uni', 0, 60, 32, 'Noir')];
    const rouleaux = [['marine', 12.5, 'A1'], ['marine', 3.2, 'A1'], ['anthra', 6, 'A2'], ['galles', 4.4, 'B1'], ['tennis', 2.1, 'B2'],
      ['tweed', 5, 'C1'], ['lin', 8, 'C2'], ['velours', .9, 'D1'], ['noir', 7.5, 'D2']]
      .map(([t, m, e], i) => ({id: 'R' + String(i + 1).padStart(3, '0'), tissu: t, initial: m, restant: m, reserve: 0, emplacement: e}));
    const mouvements = rouleaux.map((r, i) => ({id: 'M' + (i + 1), rouleau: r.id, type: 'entrée', qte: r.initial, date: at.cree, commande: null, note: 'stock initial'}));
    const M = (id, nom, type, occ, coupe, desc, photos, facon, conseilles, extra = {}) =>
      ({id, nom, type, occasions: occ, coupe, description: desc, photos, facon, conseilles, aisances: {taille: 0, bassin: 0}, actif: true, ...extra});
    const modeles = [
      M('m-2p', 'Le Classique', '2p', ['Travail', 'Mariage'], 'Droite', 'Costume deux pièces. Veste droite deux boutons, revers cranté, poches passepoilées à rabat, deux fentes au dos. Pantalon droit sans pince, poches italiennes. Le costume de tous les jours.', ['photos/cat-costumes.jpg'], 650, ['marine', 'anthra', 'tennis']),
      M('m-3p', 'Le Trois-pièces de cérémonie', '3p', ['Mariage', 'Cérémonie'], 'Cintrée', 'Veste cintrée deux boutons à revers en pointe, gilet six boutons assorti, pantalon à une pince. Pochette blanche. Pour le marié ou le témoin.', ['photos/cat-gilets.jpg'], 820, ['galles', 'anthra', 'marine']),
      M('m-smok', 'Le Smoking', '2p', ['Cérémonie', 'Mariage'], 'Cintrée', 'Veste un bouton, col châle en satin, poches passepoilées sans rabat. Pantalon à galon de satin sur le côté. Pour les soirées et les grands mariages.', ['photos/cat-chemises.jpg'], 780, ['noir', 'marine'], {smoking: true}),
      M('m-croise', 'Le Croisé', '2p', ['Travail', 'Cérémonie'], 'Croisée', 'Veste croisée six boutons, revers en pointe, épaules nettes. Pantalon à deux pinces avec revers de 4 cm. Très élégant en rayure tennis.', [], 720, ['tennis', 'marine', 'galles']),
      M('m-ete', 'Le Costume d\'été en lin', '2p', ['Mariage', 'Travail'], 'Droite', 'Veste légère deux boutons à poches plaquées, sans fente. Pantalon droit sans pince. Pour les mariages d\'été et les pays chauds.', [], 560, ['lin']),
      M('m-flanelle', 'Le Trois-pièces flanelle', '3p', ['Travail', 'Cérémonie'], 'Droite', 'Veste droite trois boutons, revers cranté, gilet cinq boutons, pantalon à une pince. Chaud et tenu, pour l\'hiver.', [], 790, ['anthra', 'tweed']),
      M('m-veste', 'La Veste de ville en tweed', 'veste', ['Travail'], 'Droite', 'Veste seule trois boutons, revers cranté, poches plaquées. À porter avec un pantalon de flanelle grise ou un jean.', ['photos/cat-vestes.jpg'], 480, ['tweed', 'galles', 'lin']),
      M('m-pant', 'Le Pantalon de costume', 'pantalon', ['Travail', 'Mariage', 'Cérémonie'], 'Droite', 'Pantalon taille classique, sans pince, poches italiennes, passants de ceinture. Patron sur mesure imprimé à taille réelle.', [], 190, ['anthra', 'marine', 'lin']),
      M('m-pantH', 'Le Pantalon taille haute', 'pantalon', ['Cérémonie', 'Travail'], 'Droite', 'Taille haute, deux pinces, pattes de serrage sur les côtés (pas de ceinture), revers de 4 cm. Coupe ample et droite.', [], 210, ['tweed', 'anthra', 'velours'], {tailleHaute: true}),
      M('m-gilet', 'Le Gilet de cérémonie', 'gilet', ['Mariage', 'Cérémonie'], 'Droite', 'Gilet droit cinq boutons, deux poches passepoilées, dos en doublure satinée et martingale réglable.', [], 160, ['velours', 'galles', 'noir'])];
    const defaut = {
      'm-2p': {revers: 'Cranté', boutons: '2 boutons', poches: 'Passepoilées à rabat', pinces: 'Sans pince'},
      'm-3p': {revers: 'En pointe', boutons: '2 boutons', gboutons: '6 boutons', pinces: 'Une pince'},
      'm-smok': {revers: 'Châle', boutons: '1 bouton', poches: 'Passepoilées', fentes: 'Sans fente'},
      'm-croise': {boutons: 'Croisé 6×2', revers: 'En pointe', pinces: 'Deux pinces', bas: 'Revers 4 cm'},
      'm-ete': {boutons: '2 boutons', poches: 'Plaquées', fentes: 'Sans fente'},
      'm-flanelle': {boutons: '3 boutons', revers: 'Cranté', gboutons: '5 boutons', pinces: 'Une pince'},
      'm-veste': {boutons: '3 boutons', poches: 'Plaquées', fentes: 'Une fente'},
      'm-pantH': {pinces: 'Deux pinces', ceinture: 'Pattes de serrage', bas: 'Revers 4 cm'},
      'm-gilet': {gboutons: '5 boutons'}};
    modeles.forEach(m => m.defauts = defaut[m.id] || {});
    const clients = [{id: 'cl-exemple', nom: 'Karim Benali (exemple)', tel: '06 12 34 56 78', email: '', morpho: 'Épaules légèrement tombantes, ventre plat.', notes: 'Client d\'exemple : peut être supprimé.', consentement: at.cree}];
    const mesures = [{id: 'ms-exemple', client: 'cl-exemple', date: at.cree, auteur: at.tailleur,
      v: {taille: 84, bassin: 100, cuisse: 58, pantalon: 104, entrejambe: 80, bas: 42, poitrine: 98, carrureDos: 44, carrureDevant: 40, epaule: 15, brasLong: 63, veste: 76, hauteurTaille: 44}, commentaire: ''}];
    return {atelier: at, tissus, rouleaux, mouvements, modeles, clients, mesures, commandes: [], patrons: []};
  }

  root.Catalogue = {PIECES, GABARITS, TYPES, OCCASIONS, COUPES, MESURES, SILHOUETTE, mesuresPour, controles, OPTIONS, optionsPour, optionsPantalon, optionsVeste, estimation, STATUTS, graine, num, supplement};
})(typeof window !== 'undefined' ? window : globalThis);
