/* Triza — croquis des modèles (dessin technique de face, comme dans un book de tailleur).
   Dessin.svg(modele, options, tissu, {urlTissu}) -> chaîne SVG
   Le dessin suit le modèle et ses options (revers, boutons, poches, pinces, revers du bas, gilet…)
   et il est rempli avec la vraie photo du tissu choisi : le client voit son costume, pas une photo d'ambiance. */
(function (root) {
  'use strict';
  let n = 0;
  const TEINTE = {Bleu: '#2b3550', Gris: '#5d6066', Noir: '#1f1f22', Brun: '#6e5641', Beige: '#cbbb9f', Rouge: '#5f2230', Vert: '#3d4a3c', Blanc: '#ecebe6'};
  const LIGNE = 'rgba(18,18,20,.62)', DETAIL = 'rgba(18,18,20,.42)', COUTURE = 'rgba(255,255,255,.28)';
  const r1 = v => Math.round(v * 10) / 10;
  // petit traceur : liste de commandes ['M',x,y,'C',…], miroir gauche/droite autour de x = 150
  function d(cmds, miroir) {
    let s = '', i = 0;
    while (i < cmds.length) {
      const c = cmds[i++]; s += c;
      const k = {M: 2, L: 2, C: 6, Q: 4, Z: 0}[c];
      for (let j = 0; j < k; j++, i++) s += (j ? ' ' : '') + r1(j % 2 === 0 && miroir ? 300 - cmds[i] : cmds[i]);
      s += ' ';
    }
    return s.trim();
  }
  const deux = (cmds, attrs) => `<path d="${d(cmds)}" ${attrs}/><path d="${d(cmds, true)}" ${attrs}/>`;

  function svg(m, o = {}, t = null, cfg = {}) {
    const id = 'dz' + (++n), type = (m && m.type) || '2p';
    o = {...((m && m.defauts) || {}), ...o};
    const veste = ['2p', '3p', 'veste'].includes(type), gilet = type === '3p' || type === 'gilet', pantalon = type !== 'veste' || true;
    const smoking = !!(m && (m.smoking || /smoking/i.test(m.nom || ''))), cintre = m && (m.coupe === 'Cintrée'), croise = o.boutons === 'Croisé 6×2' || (m && m.coupe === 'Croisée' && !o.boutons);
    const url = t && (cfg.urlTissu ? cfg.urlTissu(t) : t.photo);
    const base = (t && TEINTE[t.couleur]) || '#3a3d44';
    const echelle = t && t.motif === 'carreaux' ? 76 : t && t.motif === 'rayé' ? 64 : 120;
    const remp = `url(#${id}t)`;
    // le pantalon d'une veste seule est dans un gris neutre, pour montrer que la veste se porte seule
    const rempP = type === 'veste' ? `url(#${id}g)` : remp;
    const defs = `<defs>
      <pattern id="${id}t" patternUnits="userSpaceOnUse" width="${echelle}" height="${echelle}"><rect width="${echelle}" height="${echelle}" fill="${base}"/>${url ? `<image href="${url}" width="${echelle}" height="${echelle}" preserveAspectRatio="xMidYMid slice"/><rect width="${echelle}" height="${echelle}" fill="${base}" opacity="${t && t.motif !== 'uni' ? .12 : .3}"/>` : ''}</pattern>
      <pattern id="${id}g" patternUnits="userSpaceOnUse" width="10" height="10"><rect width="10" height="10" fill="#8d8a85"/><path d="M0 10L10 0" stroke="rgba(255,255,255,.05)"/></pattern>
      <linearGradient id="${id}v" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".22" stop-color="#000" stop-opacity=".04"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset=".78" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
      <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
      <linearGradient id="${id}s" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#3a3a40"/><stop offset=".45" stop-color="#0d0d0f"/><stop offset=".6" stop-color="#2c2c31"/><stop offset="1" stop-color="#0b0b0c"/></linearGradient>
      <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#e4e3df"/><stop offset=".5" stop-color="#fbfbf9"/><stop offset="1" stop-color="#e4e3df"/></linearGradient>
      <radialGradient id="${id}L" gradientUnits="userSpaceOnUse" cx="124" cy="60" r="330"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity=".02"/><stop offset=".65" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient>
      <linearGradient id="${id}m" x1="0" x2="1"><stop offset="0" stop-color="#c08d6c"/><stop offset=".3" stop-color="#e6bc9c"/><stop offset=".6" stop-color="#dcae8d"/><stop offset="1" stop-color="#b07e5f"/></linearGradient>
      <linearGradient id="${id}H" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5a3c"/><stop offset=".5" stop-color="#5a3f28"/><stop offset="1" stop-color="#3e2a1a"/></linearGradient>
      <linearGradient id="${id}T" x1="0" x2="1"><stop offset="0" stop-color="#2c4479"/><stop offset=".5" stop-color="#4766a8"/><stop offset="1" stop-color="#2c4479"/></linearGradient>
      <pattern id="${id}P" patternUnits="userSpaceOnUse" width="2.4" height="2.4"><rect width="2.4" height="2.4" fill="url(#${id}T)"/><circle cx="1.2" cy="1.2" r=".45" fill="rgba(255,255,255,.18)"/></pattern>
      <linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3c33"/><stop offset=".5" stop-color="#241b16"/><stop offset="1" stop-color="#120d0a"/></linearGradient>
      <filter id="${id}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
      <filter id="${id}B" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.6"/></filter>
      <filter id="${id}d" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.011 0.028" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>
    </defs>`;
    const tissuSur = (cmds, miroir, fill = remp) => { const p = d(cmds, miroir); return `<path d="${p}" fill="${fill}" filter="url(#${id}d)"/><path d="${p}" fill="url(#${id}h)"/><path d="${p}" fill="url(#${id}L)"/><path d="${p}" fill="none" stroke="${LIGNE}" stroke-width="1.1" stroke-linejoin="round"/>`; };
    const ombre = (cmds, miroir, w = 4, o = .4, f = 'b') => `<path d="${d(cmds, miroir)}" fill="none" stroke="#000" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" filter="url(#${id}${f})"/>`;
    const lumiere = (cmds, miroir, w = 1.6, o = .22) => `<path d="${d(cmds, miroir)}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" filter="url(#${id}b)"/>`;
    const pli = (cmds, miroir, o = .38) => ombre(cmds, miroir, 2.4, o) + lumiere(cmds.map((v, i) => typeof v === 'number' && i % 2 === 0 ? v : typeof v === 'number' ? v - 2.2 : v), miroir);
    // mannequin de couture : tête, cou et mains, sans visage
    const main = (x1, y1, x2, y2, miroir) => { const c = (x1 + x2) / 2, y = Math.max(y1, y2) - 1;
      const paume = ['M', c - 7, y, 'C', c - 9, y + 9, c - 8, y + 19, c - 4.5, y + 26, 'C', c - 2, y + 31, c + 3, y + 31, c + 5, y + 25, 'C', c + 7, y + 18, c + 7.5, y + 9, c + 6.5, y, 'Z'];
      const pouce = ['M', c + 5.5, y + 5, 'C', c + 10, y + 9, c + 10.5, y + 15, c + 7, y + 19];
      return `<path d="${d(paume, miroir)}" fill="url(#${id}m)" stroke="rgba(90,52,36,.4)" stroke-width=".7"/><path d="${d(pouce, miroir)}" fill="url(#${id}m)" stroke="rgba(90,52,36,.4)" stroke-width=".7"/>`
        + trait(['M', c - 3, y + 14, 'Q', c - 2.5, y + 21, c - 1, y + 26], miroir, 'rgba(90,52,36,.3)', .6) + trait(['M', c + 1, y + 15, 'Q', c + 1.5, y + 22, c + 2, y + 28], miroir, 'rgba(90,52,36,.3)', .6) + trait(['M', c - 6, y + 12, 'Q', c - 6, y + 18, c - 4.5, y + 23], miroir, 'rgba(90,52,36,.25)', .6) + ombre(['M', c - 6, y + 2, 'L', c + 6, y + 2], miroir, 3, .35); };
    // tête et cou : un homme dessiné (cheveux, oreilles, traits du visage discrets), de face ou de dos
    const tete = (dosTete) => {
      const cou = `<path d="M139 0C140 12 139 22 135 33L165 33C161 22 160 12 161 0Z" fill="url(#${id}m)"/><path d="M140 6Q150 15 160 6" fill="none" stroke="#5a3424" stroke-opacity=".35" stroke-width="5" filter="url(#${id}b)"/>`;
      const oreilles = `<ellipse cx="130.5" cy="-15" rx="3.4" ry="6.5" fill="url(#${id}m)" stroke="rgba(90,52,36,.35)" stroke-width=".6"/><ellipse cx="169.5" cy="-15" rx="3.4" ry="6.5" fill="url(#${id}m)" stroke="rgba(90,52,36,.35)" stroke-width=".6"/>`;
      const visage = `<path d="M150 -40C138 -40 131 -31 131 -17C131 -5 134 4 140 10C144 14 156 14 160 10C166 4 169 -5 169 -17C169 -31 162 -40 150 -40Z" fill="url(#${id}m)" stroke="rgba(90,52,36,.3)" stroke-width=".6"/>`;
      if (dosTete) return cou + oreilles + visage + `<path d="M130 -14C127 -34 136 -49 150 -49C164 -49 173 -34 170 -14C169 -4 164 4 160 6C153 9 147 9 140 6C136 4 131 -4 130 -14Z" fill="url(#${id}H)"/>` + trait(['M', 138, -40, 'C', 140, -20, 142, -4, 144, 6], false, 'rgba(255,255,255,.12)', 1.2);
      return cou + oreilles + visage
        + `<path d="M134 -8C136 2 142 10 150 11C158 10 164 2 166 -8C164 4 158 13 150 13C142 13 136 4 134 -8Z" fill="#6b4a33" opacity=".2" filter="url(#${id}b)"/>` // barbe de trois jours
        + `<path d="M130 -16C126 -36 136 -51 152 -50C167 -49 175 -37 170 -16C169 -24 167 -30 163 -34C156 -38 147 -38 139 -36C134 -33 131 -25 130 -16Z" fill="url(#${id}H)"/>`
        + trait(['M', 139, -42, 'C', 146, -45, 156, -45, 163, -40], false, 'rgba(255,255,255,.16)', 1.2) + trait(['M', 137, -38, 'C', 145, -42, 157, -42, 165, -36], false, 'rgba(0,0,0,.2)', .8)
        + trait(['M', 137.5, -22, 'Q', 141.5, -24, 146, -22.5], false, '#4a3222', 1.3) + trait(['M', 137.5, -22, 'Q', 141.5, -24, 146, -22.5], true, '#4a3222', 1.3)
        + `<ellipse cx="141.8" cy="-17.6" rx="2.3" ry="1.2" fill="#3a2a22"/><ellipse cx="158.2" cy="-17.6" rx="2.3" ry="1.2" fill="#3a2a22"/>`
        + trait(['M', 139, -15.5, 'Q', 142, -14.5, 145, -15.5], false, 'rgba(90,52,36,.25)', .6) + trait(['M', 139, -15.5, 'Q', 142, -14.5, 145, -15.5], true, 'rgba(90,52,36,.25)', .6)
        + trait(['M', 151.5, -16, 'C', 152, -10, 153.5, -6, 152, -4.5, 'Q', 150, -3.5, 147.5, -4.5], false, 'rgba(90,52,36,.4)', .8)
        + trait(['M', 145.5, 2, 'Q', 150, 3.6, 154.5, 2], false, '#8a5444', 1.1)
        + `<path d="M131 -22C131 -5 134 4 140 10C136 2 134 -8 134.5 -22Z" fill="#000" opacity=".08" filter="url(#${id}b)"/><path d="M169 -22C169 -5 166 4 160 10C164 2 166 -8 165.5 -22Z" fill="#000" opacity=".12" filter="url(#${id}b)"/>`;
    };
    const trait = (cmds, miroir, c = DETAIL, w = .9, extra = '') => `<path d="${d(cmds, miroir)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
    const BTH = {'Bordeaux': '#a3243b', 'Moutarde': '#d9a51c', 'Blanche': '#f6f4ee'}[o.boutonniere] || '';
    const SURP = o.surpiq === 'Visibles' ? 'rgba(255,255,255,.62)' : COUTURE, SURPW = o.surpiq === 'Visibles' ? 1.1 : .8;
    const BTC = {'Corne brune': '#5a3a26', 'Nacre': '#ece8df', 'Métal doré': '#b8923a'}[o.btcouleur] || '#1c1a19';
    const bouton = (x, y, r = 3.1) => `<circle cx="${x + .9}" cy="${y + 1.4}" r="${r}" fill="#000" opacity=".45" filter="url(#${id}b)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${BTC}" stroke="rgba(0,0,0,.35)" stroke-width=".5"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .38}" fill="rgba(255,255,255,.35)"/>`;
    let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -54 300 456" role="img" aria-label="${(m && m.nom || 'Modèle').replace(/"/g, '')}" preserveAspectRatio="xMidYMid meet">${defs}
      <ellipse cx="150" cy="392" rx="78" ry="6" fill="rgba(0,0,0,.08)"/>`;

    // ---------- pantalon ----------
    const seul = type === 'pantalon', haut = !!(m && m.tailleHaute), dos = !!cfg.dos;
    const pinces = {'Une pince': 1, 'Deux pinces': 2}[o.pinces] || 0, rev = o.bas === 'Revers 4 cm';
    function pant(y0, large) {
      // y0 : haut visible du pantalon ; large : pantalon vu en entier (pantalon seul)
      const yb = 384, w0 = large ? (haut ? 56 : 52) : 50, hx = large ? 37 : 34;
      const jambe = [ 'M', 150 - w0, y0, 'C', 150 - w0 - 2, y0 + 70, 150 - hx - 14, 250, 150 - hx - 16, yb, 'L', 150 - 4, yb, 'C', 147, 330, 148, 290, 150, large ? 150 : 270, 'L', 150, y0, 'Z'];
      let s = tissuSur(jambe, false, rempP) + tissuSur(jambe, true, rempP);
      s += `<path d="${d(jambe)}" fill="url(#${id}v)" opacity=".7"/><path d="${d(jambe, true)}" fill="url(#${id}v)" opacity=".7"/>`;
      // pli marqué
      s += trait(['M', 150 - hx / 1.55 - 6, y0 + (large ? 38 : 10), 'L', 150 - hx / 1.4 - 9, yb - 2], false, COUTURE, 1) + trait(['M', 150 - hx / 1.55 - 6, y0 + (large ? 38 : 10), 'L', 150 - hx / 1.4 - 9, yb - 2], true, COUTURE, 1);
      // plis : genou, entrejambe, cassure sur la chaussure
      [false, true].forEach(mi => {
        s += pli(['M', 110, 300, 'Q', 120, 306, 132, 300], mi, .22);
        s += pli(['M', 146, (large ? 160 : 276) + 8, 'Q', 138, (large ? 170 : 284), 126, (large ? 168 : 282) + 6], mi, .25);
        s += pli(['M', 150 - hx - 14, yb - 16, 'Q', 150 - hx / 2 - 8, yb - 6, 146, yb - 18], mi, .42);
        s += pli(['M', 150 - hx - 15, yb - 6, 'Q', 150 - hx / 2 - 6, yb + 1, 146, yb - 8], mi, .3);
      });
      if (rev) s += trait(['M', 150 - hx - 16, yb - 9, 'L', 146, yb - 9], false, LIGNE, 1) + trait(['M', 150 - hx - 16, yb - 9, 'L', 146, yb - 9], true, LIGNE, 1);
      if (smoking) s += trait(['M', 150 - w0 + 1, y0 + 4, 'C', 150 - w0 - 1, y0 + 70, 150 - hx - 13, 250, 150 - hx - 15, yb - 1], false, `url(#${id}s)`, 3.2) + trait(['M', 150 - w0 + 1, y0 + 4, 'C', 150 - w0 - 1, y0 + 70, 150 - hx - 13, 250, 150 - hx - 15, yb - 1], true, `url(#${id}s)`, 3.2);
      // chaussures
      s += deux(['M', 150 - hx - 19, yb, 'C', 150 - hx - 25, yb + 4, 150 - hx - 22, yb + 12, 150 - hx - 10, yb + 12, 'L', 144, yb + 12, 'C', 148, yb + 12, 148, yb + 2, 145, yb, 'Z'], `fill="url(#${id}k)" stroke="#0c0908" stroke-width=".6"`)
        + deux(['M', 150 - hx - 19, yb + 5, 'Q', 150 - hx - 10, yb + 3, 150 - hx - 2, yb + 5], 'fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.2" stroke-linecap="round"')
        + deux(['M', 150 - hx - 20, yb + 12, 'L', 144, yb + 12], 'fill="none" stroke="#000" stroke-width="1.2"');
      if (large) {
        const yc = y0 + (haut ? 20 : 14);
        // ceinture
        const ceint = ['M', 150 - w0, y0, 'L', 150, y0, 'L', 150, yc, 'L', 150 - w0 + .5, yc, 'Z'];
        s += tissuSur(ceint) + tissuSur(ceint, true) + trait(['M', 150 - w0 + 1, yc, 'L', 150 + w0 - 1, yc], false, LIGNE, 1.1);
        if (dos) { const pa = o.parriere || 'Deux', pk = ['M', 150 - w0 + 14, yc + 22, 'L', 150 - 12, yc + 22], pb = ['M', 150 - w0 + 16, yc + 18, 'L', 150 - 14, yc + 18];
          s += trait(['M', 150, yc, 'L', 150, yc + 70], false, LIGNE, 1);
          [false, true].forEach(mi => { if (pa === 'Deux' || (pa === 'Une' && mi)) s += trait(pk, mi, LIGNE, 2) + trait(pb, mi, COUTURE, .8, 'stroke-dasharray="1.6 1.6"') + bouton(mi ? 300 - (150 - w0 / 2 - 1) : 150 - w0 / 2 - 1, yc + 16, 1.8); });
          if (o.ceinture !== 'Pattes de serrage') s += deux(['M', 148, y0 - 1, 'L', 152, y0 - 1, 'L', 152, yc + 3, 'L', 148, yc + 3, 'Z'], `fill="${remp}" stroke="${LIGNE}" stroke-width=".9"`);
          return s; }
        s += `<path d="M150 ${y0}L${150 + 9} ${y0}L${150 + 9} ${yc}L150 ${yc}" fill="none" stroke="${LIGNE}" stroke-width="1"/>` + bouton(154, (y0 + yc) / 2, 2.4);
        // braguette
        s += trait(['M', 150, yc, 'L', 150, yc + 46, 'M', 158, yc, 'L', 158, yc + 40, 'Q', 158, yc + 50, 150, yc + 54], false, DETAIL, .9, 'stroke-dasharray="2.2 1.8"');
        // passants ou pattes de serrage
        if (o.ceinture === 'Pattes de serrage') s += deux(['M', 150 - w0 - 5, y0 + 4, 'L', 150 - w0 + 10, y0 + 4, 'L', 150 - w0 + 10, y0 + 11, 'L', 150 - w0 - 5, y0 + 11, 'Z'], `fill="${remp}" stroke="${LIGNE}" stroke-width="1"`) + deux(['M', 150 - w0 + 2, y0 + 3, 'L', 150 - w0 + 7, y0 + 3, 'L', 150 - w0 + 7, y0 + 12, 'L', 150 - w0 + 2, y0 + 12, 'Z'], 'fill="none" stroke="#b9b5ae" stroke-width="1.4"');
        else [150 - w0 + 9, 150 - w0 + 30].forEach(x => { s += deux(['M', x, y0 - 1, 'L', x + 4, y0 - 1, 'L', x + 4, yc + 3, 'L', x, yc + 3, 'Z'], `fill="${remp}" stroke="${LIGNE}" stroke-width=".9"`); });
        // pinces
        for (let i = 0; i < pinces; i++) { const x = 150 - 22 - i * 10; s += trait(['M', x, yc, 'L', x - 1, yc + 34 - i * 8], false, DETAIL, 1) + trait(['M', x, yc, 'L', x - 1, yc + 34 - i * 8], true, DETAIL, 1); }
        // poches
        const pc = o.ppoches === 'Droites' ? ['M', 150 - w0 + 3, yc + 2, 'L', 150 - w0 + 2, yc + 50] : ['M', 150 - w0 + 14, yc, 'L', 150 - w0 + 2, yc + 42];
        s += trait(pc, false, LIGNE, 1.1) + trait(pc, true, LIGNE, 1.1);
      }
      return s;
    }

    // ---------- veste ----------
    const nb = croise ? 3 : {'1 bouton': 1, '2 boutons': 2, '3 boutons': 3}[o.boutons] || (smoking ? 1 : 2);
    const S = croise ? 146 : {1: 168, 2: 152, 3: 128}[nb]; // hauteur du premier bouton : profondeur du V
    const rev2 = o.revers || (smoking ? 'Châle' : 'Cranté');
    const plaq = o.poches === 'Plaquées', rabat = (o.poches || 'Passepoilées à rabat') === 'Passepoilées à rabat';
    function corpsVeste() {
      const taille = cintre ? 96 : 89, bord = croise ? 172 : 152, ourlet = 252;
      // devant gauche (vu de face) ; le droit est son miroir
      const devant = ['M', 136, 30, 'C', 120, 36, 100, 40, 84, 47, 'C', 79, 50, 78, 58, 79, 70, 'C', 80, 86, 82, 98, 86, 108,
        'C', taille - 4, 140, taille, 165, taille - 1, 182, 'C', taille - 3, 210, 85, 236, 86, ourlet, 'C', 108, ourlet + 7, 128, ourlet + 6, croise ? 150 : 140, ourlet + 2,
        ...(croise ? ['L', bord, ourlet, 'L', bord, S - 8] : ['C', 148, ourlet - 10, 151, 214, 151, S + (nb - 1) * 24 + 6, 'L', 151, S - 2]),
        'L', 134, 40, 'Z'];
      return devant;
    }
    function manche(miroir) {
      const m1 = ['M', 84, 47, 'C', 72, 52, 66, 66, 66, 86, 'C', 64, 140, 60, 190, 58, 232, 'L', 83, 235, 'C', 86, 190, 90, 150, 93, 118, 'C', 92, 110, 89, 104, 86, 100, 'Z'];
      let s = tissuSur(m1, miroir) + `<path d="${d(m1, miroir)}" fill="url(#${id}v)" opacity=".8"/>`;
      s += pli(['M', 66, 146, 'Q', 76, 154, 88, 148], miroir) + pli(['M', 65, 158, 'Q', 74, 163, 86, 159], miroir, .28) + pli(['M', 62, 204, 'Q', 71, 208, 82, 204], miroir, .2);
      s += lumiere(['M', 70, 70, 'C', 68, 110, 66, 160, 63, 220], miroir, 3, .14);
      const nbm = o.manchebt === '3 boutons' ? 3 : 4, fonc = /fonctionnelles/.test(o.manchebt || '');
      for (let i = 0; i < nbm; i++) { const x = r1(miroir ? 300 - (77 - i * .3) : 77 - i * .3), y = r1(226 - i * 5.2); if (fonc) s += `<path d="M${x - 3.6} ${y}L${x + 1} ${y}" stroke="${BTH || 'rgba(0,0,0,.5)'}" stroke-width="1.3"/>`; s += `<circle cx="${x}" cy="${y}" r="1.7" fill="${BTC}" stroke="rgba(0,0,0,.3)" stroke-width=".4"/>`; }
      if (dos && o.coudieres && o.coudieres !== 'Sans') s += `<ellipse cx="${miroir ? 300 - 72 : 72}" cy="148" rx="7.5" ry="15" fill="${o.coudieres === 'Daim gris' ? '#77767a' : '#7a5a3c'}" stroke="rgba(0,0,0,.35)" stroke-width=".8" transform="rotate(${miroir ? 4 : -4} ${miroir ? 300 - 72 : 72} 148)"/><ellipse cx="${miroir ? 300 - 72 : 72}" cy="148" rx="6" ry="13.4" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".6" stroke-dasharray="1.4 1.4"/>`;
      s += `<path d="${d(['M', 58, 232, 'L', 83, 235, 'L', 82.6, 238, 'L', 58.2, 235.4, 'Z'], miroir)}" fill="url(#${id}c)" stroke="rgba(0,0,0,.25)" stroke-width=".6"/>`;
      return s;
    }
    function revers(miroir) {
      const yb = S - 2, xb = croise && !miroir ? 166 : 150;
      const gx = 134 + (xb - 134) * (66 - 40) / (yb - 40); // point de gorge sur la ligne de cassure
      let s = '';
      if (rev2 === 'Châle') {
        const p = ['M', 136, 30, 'C', 128, 34, 120, 44, 116, 64, 'C', 113, 84, 122, (yb + 70) / 2 + 20, xb, yb, 'L', 134, 40, 'Z'];
        s += smoking ? `<path d="${d(p, miroir)}" fill="url(#${id}s)" stroke="${LIGNE}" stroke-width="1.1"/>` : tissuSur(p, miroir);
      } else {
        const pointe = rev2 === 'En pointe';
        const col = ['M', 136, 30, 'C', 129, 32, 123, 40, 120, 50, 'L', pointe ? 122 : 120, pointe ? 61 : 60, 'L', gx, 66, 'L', 134, 40, 'Z'];
        const k = {'Étroit': 5, 'Large': -6}[o.lrevers] || 0;
        const lap = pointe ? ['M', gx, 66, 'L', 105 + k, 54, 'C', 105 + k, 62, 106 + k, 70, 109 + k, 78, 'C', 118 + k * .6, 104, 134, (yb + 66) / 2 + 26, xb, yb, 'Z']
          : ['M', gx, 66, 'L', 117 + k * .4, 65, 'L', 108 + k, 69, 'C', 111 + k, 92, 130 + k * .4, (yb + 66) / 2 + 24, xb, yb, 'Z'];
        s += `<path d="${d(lap, miroir)}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="3.2" filter="url(#${id}b)" transform="translate(${miroir ? -1.4 : 1.4} 2)"/>`;
        s += tissuSur(lap, miroir) + `<path d="${d(lap, miroir)}" fill="#fff" opacity=".05"/>` + tissuSur(col, miroir);
        if (smoking) s += `<path d="${d(lap, miroir)}" fill="url(#${id}s)" stroke="${LIGNE}" stroke-width="1.1"/>`;
        // surpiqûre du revers
        s += trait(pointe ? ['M', 107 + k, 56, 'C', 107 + k, 64, 109 + k, 72, 112 + k, 79, 'C', 120 + k * .6, 102, 134, (yb + 66) / 2 + 24, xb - 3, yb - 4] : ['M', 111 + k, 71, 'C', 114 + k, 92, 131 + k * .4, (yb + 66) / 2 + 22, xb - 3, yb - 4], miroir, SURP, SURPW, 'stroke-dasharray="1.6 1.6"');
        if (miroir && !smoking) s += `<path d="M${300 - (114 + k)} 84L${300 - (121 + k)} 81" stroke="${BTH || 'rgba(0,0,0,.35)'}" stroke-width="${BTH ? 1.8 : 1}" stroke-linecap="round"/>`;
      }
      return s;
    }
    function poches() {
      let s = '';
      const yp = 200;
      const poit = o.ppoitrine || (plaq ? 'Plaquée' : 'Passepoilée');
      if (o.pticket === 'Avec') s += `<path d="M104 ${yp - 22}L128 ${yp - 23}L128.4 ${yp - 15}L104.3 ${yp - 14}Z" fill="${remp}" stroke="${LIGNE}" stroke-width=".9"/>`;
      if (plaq) {
        s += deux(['M', 98, yp - 6, 'L', 132, yp - 8, 'L', 133, yp + 24, 'Q', 133, yp + 30, 127, yp + 30, 'L', 103, yp + 31, 'Q', 97, yp + 31, 97, yp + 25, 'Z'], `fill="${remp}" stroke="${LIGNE}" stroke-width="1"`);
        s += trait(['M', 100, yp - 3, 'L', 130, yp - 5], false, COUTURE, .8, 'stroke-dasharray="1.6 1.6"') + trait(['M', 100, yp - 3, 'L', 130, yp - 5], true, COUTURE, .8, 'stroke-dasharray="1.6 1.6"');
      } else {
        if (rabat) s += deux(['M', 99, yp - 2, 'L', 133, yp - 4, 'L', 133.5, yp + 9, 'Q', 133.5, yp + 12, 130, yp + 12, 'L', 102, yp + 13, 'Q', 99, yp + 13, 99, yp + 10, 'Z'], `fill="${remp}" stroke="${LIGNE}" stroke-width="1"`);
        s += deux(['M', 99, yp - 2, 'L', 133, yp - 4], `stroke="${LIGNE}" stroke-width="2.2" fill="none" opacity=".65"`);
      }
      if (poit === 'Plaquée') s += `<path d="M${300 - 120} 98L${300 - 98} 97L${300 - 97.5} 120Q${300 - 97.5} 124 ${300 - 102} 124L${300 - 116} 124Q${300 - 120} 124 ${300 - 120} 120Z" fill="${remp}" stroke="${LIGNE}" stroke-width="1"/>`;
      else if (poit === 'Passepoilée') s += `<path d="M${300 - 120} 101L${300 - 99} 99L${300 - 99} 103L${300 - 120} 105Z" fill="${remp}" stroke="${LIGNE}" stroke-width=".9"/>`;
      // pochette pour les modèles de cérémonie
      if (m && (m.occasions || []).includes('Cérémonie') && poit !== 'Plaquée' && poit !== 'Sans') s += `<path d="M${300 - 117} 101L${300 - 113} 92L${300 - 109} 99L${300 - 105} 91L${300 - 101} 100Z" fill="#f3f1ec" stroke="rgba(0,0,0,.25)" stroke-width=".6"/>`;
      return s;
    }
    function chemise(yv, avecGilet) {
      let s = `<path d="M128 26L172 26L${avecGilet ? 168 : 166} ${yv + 30}L${avecGilet ? 132 : 134} ${yv + 30}Z" fill="url(#${id}c)"/>`;
      if (avecGilet) {
        const yg = Math.min(yv, 96);
        s += `<path d="M126 30L174 30L178 ${S + 40}L122 ${S + 40}Z" fill="${remp}"/><path d="M126 30L174 30L178 ${S + 40}L122 ${S + 40}Z" fill="rgba(0,0,0,.2)"/>`;
        s += `<path d="M137 28L163 28L150 ${yg}Z" fill="url(#${id}c)" stroke="rgba(0,0,0,.2)" stroke-width=".6"/>`;
        s += trait(['M', 137, 28, 'L', 150, yg], false, LIGNE, 1) + trait(['M', 137, 28, 'L', 150, yg], true, LIGNE, 1);
        for (let y = yg + 8; y < S - 6; y += 13) s += bouton(150, y, 2.1);
        yv = yg;
      }
      // col de chemise
      s += `<path d="M137 24L150 40L142 46L133 30Z" fill="url(#${id}c)" stroke="rgba(0,0,0,.25)" stroke-width=".6"/><path d="M163 24L150 40L158 46L167 30Z" fill="url(#${id}c)" stroke="rgba(0,0,0,.25)" stroke-width=".6"/>`;
      if (smoking) s += `<path d="M139 37Q144 33 150 38Q156 33 161 37L161 45Q156 49 150 44Q144 49 139 45Z" fill="#141416"/><rect x="147.5" y="37" width="5" height="7" rx="1.5" fill="#0c0c0d"/>` + [60, 74, 88].filter(y => y < yv).map(y => `<circle cx="150" cy="${y}" r="1.6" fill="#141416"/>`).join('');
      else s += `<path d="M146.5 40L153.5 40L152.5 47L147.5 47Z" fill="url(#${id}P)" stroke="rgba(0,0,0,.25)" stroke-width=".5"/><path d="M147.5 47L152.5 47L155 ${yv - 2}L150 ${yv + 6}L145 ${yv - 2}Z" fill="url(#${id}P)"/><path d="M147.5 47L152.5 47L155 ${yv - 2}L150 ${yv + 6}L145 ${yv - 2}Z" fill="url(#${id}v)" opacity=".6"/>`;
      return s;
    }

    if (veste || type === 'gilet') out += tete(dos);
    if (dos && veste) {
      out += pant(212, false);
      out += main(58, 234, 83, 237, false) + main(58, 234, 83, 237, true);
      out += ombre(['M', 88, 254, 'C', 110, 266, 190, 266, 212, 254], false, 8, .5, 'B');
      out += manche(false) + manche(true);
      const taille = cintre ? 96 : 89, ourlet = 254;
      const dv = ['M', 150, 26, 'C', 138, 27, 116, 36, 84, 47, 'C', 79, 50, 78, 58, 79, 70, 'C', 80, 86, 82, 98, 86, 108, 'C', taille - 4, 140, taille, 165, taille - 1, 182, 'C', taille - 3, 210, 85, 236, 86, ourlet, 'C', 108, ourlet + 5, 130, ourlet + 5, 150, ourlet + 4, 'Z'];
      out += tissuSur(dv) + tissuSur(dv, true) + `<path d="${d(dv)}" fill="url(#${id}v)" opacity=".5"/><path d="${d(dv, true)}" fill="url(#${id}v)" opacity=".5"/>`;
      // col, couture milieu dos, coutures de côté-dos
      out += `<path d="M126 24C138 19 162 19 174 24L171 35C160 30 140 30 129 35Z" fill="${remp}" stroke="${LIGNE}" stroke-width="1"/>` + ombre(['M', 129, 37, 'C', 140, 32, 160, 32, 171, 37], false, 3, .35);
      out += trait(['M', 150, 34, 'C', 151, 110, cintre ? 147 : 149, 170, 150, ourlet + 4], false, LIGNE, 1);
      out += trait(['M', 88, 104, 'C', 104, 140, 104, 180, 100, ourlet + 2], false, DETAIL, .9) + trait(['M', 88, 104, 'C', 104, 140, 104, 180, 100, ourlet + 2], true, DETAIL, .9);
      out += lumiere(['M', 120, 60, 'C', 122, 100, 124, 140, 122, 190], false, 6, .08) + lumiere(['M', 120, 60, 'C', 122, 100, 124, 140, 122, 190], true, 6, .06);
      // fentes
      const f = o.fentes || 'Deux fentes';
      const fente = (x, mi) => `<path d="${d(['M', x, ourlet - 50, 'L', x + 7, ourlet - 43, 'L', x + 7, ourlet + 3, 'L', x, ourlet + 4, 'Z'], mi)}" fill="rgba(0,0,0,.22)"/>` + trait(['M', x, ourlet - 50, 'L', x + 7, ourlet - 43, 'L', x + 7, ourlet + 3], mi, LIGNE, 1.5) + trait(['M', x, ourlet - 50, 'L', x, ourlet + 4], mi, LIGNE, 1.2) + ombre(['M', x + 9, ourlet - 40, 'L', x + 9, ourlet + 2], mi, 3, .4);
      if (f === 'Une fente') out += fente(150, false);
      else if (f === 'Deux fentes') out += fente(100, false) + fente(100, true);
      return out + '</svg>';
    }
    if (dos && type === 'gilet') {
      out += pant(230, false);
      out += main(66, 236, 86, 238, false) + main(66, 236, 86, 238, true);
      const ch = ['M', 136, 26, 'C', 118, 34, 100, 38, 88, 46, 'C', 80, 52, 76, 70, 74, 100, 'L', 66, 236, 'L', 86, 238, 'L', 96, 130, 'L', 100, 232, 'L', 150, 236, 'L', 150, 26, 'Z'];
      out += `<path d="${d(ch)}" fill="url(#${id}c)" stroke="rgba(0,0,0,.28)" stroke-width=".8"/><path d="${d(ch, true)}" fill="url(#${id}c)" stroke="rgba(0,0,0,.28)" stroke-width=".8"/>`;
      const g = ['M', 136, 28, 'C', 124, 36, 112, 42, 106, 48, 'C', 102, 74, 100, 100, 99, 120, 'C', 99, 160, 100, 200, 100, 236, 'C', 120, 240, 136, 240, 150, 240, 'L', 150, 28, 'Z'];
      const sat = o.gdos !== 'Même tissu';
      out += sat ? `<path d="${d(g)}" fill="#4a4c55" stroke="${LIGNE}" stroke-width="1.1"/><path d="${d(g, true)}" fill="#4a4c55" stroke="${LIGNE}" stroke-width="1.1"/><path d="${d(g)}" fill="url(#${id}v)"/><path d="${d(g, true)}" fill="url(#${id}v)"/>` + lumiere(['M', 124, 60, 'C', 126, 120, 128, 180, 126, 230], false, 8, .25) + lumiere(['M', 124, 60, 'C', 126, 120, 128, 180, 126, 230], true, 8, .2)
        : tissuSur(g) + tissuSur(g, true);
      out += trait(['M', 150, 30, 'L', 150, 240], false, LIGNE, 1) + `<path d="M108 176L192 176L192 186L108 186Z" fill="${sat ? '#3d3f47' : remp}" stroke="${LIGNE}" stroke-width="1"/>` + `<rect x="145" y="174" width="10" height="14" rx="1" fill="none" stroke="#b9b5ae" stroke-width="1.4"/>`;
      return out + '</svg>';
    }
    if (veste) {
      out += pant(212, false);
      out += main(58, 234, 83, 237, false) + main(58, 234, 83, 237, true);
      out += ombre(['M', 88, 254, 'C', 110, 266, 190, 266, 212, 254], false, 8, .5, 'B'); // la veste porte son ombre sur le pantalon
      out += `<path d="M130 31C140 25 160 25 170 31L166 36C158 32 142 32 134 36Z" fill="${remp}" stroke="${LIGNE}" stroke-width=".9"/>`; // col au dos
      out += chemise(S, type === '3p');
      out += manche(false) + manche(true);
      const dv = corpsVeste();
      // le pan droit (porteur) passe dessous, le gauche dessus
      out += tissuSur(dv, true) + `<path d="${d(dv, true)}" fill="url(#${id}v)" opacity=".55"/>` + revers(true);
      out += tissuSur(dv, false) + `<path d="${d(dv, false)}" fill="url(#${id}v)" opacity=".55"/>` + revers(false);
      // pinces de devant
      if (cintre || type === '3p') out += trait(['M', 113, 120, 'C', 116, 150, 116, 170, 114, 194], false, DETAIL, .8) + trait(['M', 113, 120, 'C', 116, 150, 116, 170, 114, 194], true, DETAIL, .8);
      // ombres : col sur la chemise, côtés du corps sur les manches, tension autour du bouton
      out += ombre(['M', 134, 42, 'L', 149, S - 6], false, 3, .4) + ombre(['M', 134, 42, 'L', 149, S - 6], true, 3, .4);
      out += ombre(['M', 86, 104, 'C', 92, 140, 94, 170, 92, 200], false, 3, .35) + ombre(['M', 86, 104, 'C', 92, 140, 94, 170, 92, 200], true, 3, .35);
      if (!croise) { const yl = S + (nb - 1) * 24; out += pli(['M', 147, yl + 2, 'Q', 130, yl - 4, 112, yl - 16], false, .2) + pli(['M', 153, yl + 2, 'Q', 170, yl - 4, 188, yl - 16], false, .2); }
      out += lumiere(['M', 100, 70, 'C', 104, 100, 108, 140, 106, 180], false, 6, .1);
      const DBL = {'Bordeaux': '#7d1d2e', 'Moutarde': '#c99a1e', 'Bleu nuit': '#1e2a4a', 'Gris perle': '#c9c8c4', 'Paisley': '#4b2d5e'}[o.doublure];
      if (DBL && !croise) { const y1 = S + (nb - 1) * 24 + 8; out += trait(['M', 150.5, y1, 'C', 150.5, 214, 147, 242, 139, 255], false, DBL, 2.6) + trait(['M', 150.5, y1, 'C', 150.5, 214, 147, 242, 139, 255], true, DBL, 2.6); }
      if (o.surpiq === 'Visibles' && !croise) out += trait(['M', 147, S + (nb - 1) * 24 + 8, 'C', 147, 214, 144, 240, 136, 252], false, SURP, SURPW, 'stroke-dasharray="1.6 1.6"') + trait(['M', 147, S + (nb - 1) * 24 + 8, 'C', 147, 214, 144, 240, 136, 252], true, SURP, SURPW, 'stroke-dasharray="1.6 1.6"');
      out += poches();
      // boutons
      if (croise) [0, 1, 2].forEach(i => { out += bouton(136, S + i * 24) + bouton(164, S + i * 24); });
      else for (let i = 0; i < nb; i++) out += bouton(150, S + i * 24, 3.4);
      if (!croise) out += `<path d="M146 ${S}L151 ${S}" stroke="rgba(0,0,0,.4)" stroke-width="1"/>`;
    } else if (type === 'gilet') {
      out += pant(230, false);
      out += main(66, 236, 86, 238, false) + main(66, 236, 86, 238, true);
      // chemise à manches longues
      const ch = ['M', 136, 26, 'C', 118, 34, 100, 38, 88, 46, 'C', 80, 52, 76, 70, 74, 100, 'L', 66, 236, 'L', 86, 238, 'L', 96, 130, 'L', 100, 232, 'L', 150, 236, 'L', 150, 26, 'Z'];
      out += `<path d="${d(ch)}" fill="url(#${id}c)" stroke="rgba(0,0,0,.28)" stroke-width=".8"/><path d="${d(ch, true)}" fill="url(#${id}c)" stroke="rgba(0,0,0,.28)" stroke-width=".8"/>`;
      out += trait(['M', 76, 150, 'Q', 82, 156, 92, 152], false, 'rgba(0,0,0,.12)', 1) + trait(['M', 76, 150, 'Q', 82, 156, 92, 152], true, 'rgba(0,0,0,.12)', 1);
      const nbg = o.gboutons === '6 boutons' ? 6 : 5;
      const g = ['M', 134, 32, 'C', 124, 38, 114, 42, 108, 46, 'C', 104, 70, 100, 96, 98, 118, 'C', 98, 160, 100, 200, 100, 238, 'L', 140, 252, 'L', 151, 270, 'L', 151, 124, 'L', 138, 40, 'Z'];
      out += chemise(120, false);
      out += tissuSur(g, true) + `<path d="${d(g, true)}" fill="url(#${id}v)" opacity=".5"/>` + tissuSur(g) + `<path d="${d(g)}" fill="url(#${id}v)" opacity=".5"/>`;
      for (let i = 0; i < nbg; i++) out += bouton(150, 132 + i * (124 / nbg), 2.6);
      out += deux(['M', 106, 202, 'L', 132, 200], `stroke="${LIGNE}" stroke-width="2" fill="none" opacity=".6"`) + `<path d="M${300 - 130} 124L${300 - 110} 122" stroke="${LIGNE}" stroke-width="2" opacity=".6"/>`;
    } else out += pant(42, true);
    return out + '</svg>';
  }
  root.Dessin = {svg};
})(typeof window !== 'undefined' ? window : globalThis);
