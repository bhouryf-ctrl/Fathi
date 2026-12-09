/* Triza — tracé de patron sur mesure : veste de costume homme (gabarit veste-1).
   Construction de tailleur en trois panneaux (dos, petit côté, devant), manche en deux pièces,
   col et parementure. Unités : cm, x vers la droite, y vers le bas.
   Repère du corps : x = 0 milieu dos, y = 0 ligne de nuque.
   Patron.veste(mesures, options) -> {type:'veste', pieces, checks, input, resume, geo, size}
   S'appuie sur les outils de vendor/patron.js (Patron._g) : contour, valeurs de couture, mise en page, SVG et PDF. */
(function () {
  'use strict';
  if (!window.Patron || !window.Patron._g) return;
  const {P, lerp, dist, cubic, plen, outline, offset, layout, cm} = window.Patron._g;
  const num = v => { const n = +String(v ?? '').replace(',', '.'); return isFinite(n) && n > 0 ? n : 0; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const add = (a, b, k = 1) => P(a.x + b.x * k, a.y + b.y * k);
  const unit = (a, b) => { const l = dist(a, b) || 1; return P((b.x - a.x) / l, (b.y - a.y) / l); };
  const C = (a, c1, c2, b, n = 16) => [a, ...cubic(a, c1, c2, b, n)];      // courbe avec son point de départ
  const rev = a => a.slice().reverse();
  const join = (...parts) => parts.reduce((o, p) => { p.forEach((q, i) => { if (!(o.length && i === 0 && dist(o[o.length - 1], q) < 1e-6)) o.push(q); }); return o; }, []);
  // y d'une polyligne (x croissant ou décroissant) à l'abscisse x
  const yAtX = (pts, x) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) return a.y + (x - a.x) / (b.x - a.x) * (b.y - a.y); } return pts[x < pts[0].x === pts[0].x < pts[pts.length - 1].x ? 0 : pts.length - 1].y; };
  const ptsBetween = (pts, x0, x1) => pts.filter(p => p.x > Math.min(x0, x1) && p.x < Math.max(x0, x1));
  // contour fermé à partir d'une suite de segments [{pts, m}] (le premier point de chaque segment = fin du précédent)
  const contour = segs => { const o = outline(segs.map((s, i) => ({pts: i ? s.pts.slice(1) : s.pts, m: i && Array.isArray(s.m) ? s.m.slice(1) : s.m}))); if (dist(o.pts[0], o.pts[o.pts.length - 1]) < 1e-6) { o.pts.pop(); o.mar[0] = o.mar.pop(); } return o; };

  function veste(m, opt = {}) {
    const Pt = num(m.poitrine), Tt = num(m.taille), V = num(m.ventre), Bs = num(m.bassin) || Pt + 2;
    const CD = num(m.carrureDos) || Pt * .42 + 2, CDv = num(m.carrureDevant) || Pt * .38 + 2, E = num(m.epaule) || 15;
    const BL = num(m.brasLong) || 64, BT = num(m.brasTour), PG = num(m.poignet), L = num(m.veste) || 76, HT = num(m.hauteurTaille) || 44, LTD = num(m.longTailleDevant);
    const sm = opt.couture ?? 1, ais = opt.aisance ?? 10;
    const croise = /Croisé/.test(opt.boutons || '') || opt.coupe === 'Croisée';
    const pad = {'Structurées': 1, 'Naturelles': .5, 'Sans épaulette': 0}[opt.epaules] ?? 1;
    const lw = ({'Étroit': 6.5, 'Large': 10}[opt.lrevers] || 8) + (croise ? 1 : 0);
    const forme = opt.revers === 'Châle' ? 'chale' : opt.revers === 'En pointe' || croise ? 'pointe' : 'cran';
    const nbB = croise ? 6 : +((opt.boutons || '2').match(/\d/) || [2])[0];
    const fentes = opt.fentes || 'Deux fentes';

    // ---- lignes horizontales (depuis la nuque) ----
    const yA = Pt * .2 + 3 + pad * .5;           // profondeur d'emmanchure (ligne de poitrine)
    const yC = yA * .55;                          // ligne de carrure
    const yT = Math.max(HT, yA + 12);             // ligne de taille
    const yH = yT + 20;                           // ligne de bassin
    const yL = Math.max(L, yH + 4);               // longueur au milieu dos
    // ---- largeurs (demi-corps) ----
    const W2 = Pt / 2 + ais / 2;                  // demi-poitrine du vêtement
    const xF = W2;                                // milieu devant
    let bx = CD / 2 + 1, xFf = W2 - (CDv / 2 + 1); // carrure dos, carrure devant (depuis le milieu dos)
    const sMin = Pt / 10 + 1;                     // largeur d'emmanchure minimale
    if (xFf - bx < sMin) { const d = (sMin - (xFf - bx)) / 2; bx -= d; xFf += d; }
    const scye = xFf - bx, xs = bx + scye * .45; // point bas de l'emmanchure
    const nw = num(m.cou) ? clamp(num(m.cou) / 5, 6.5, 10) : clamp(Pt / 16 + 1.5, 6.5, 10);
    // répartition des cintrages
    const Tw = Math.max(Tt, V ? V - 2 : 0), ew = opt.coupe === 'Cintrée' ? 3 : 4;
    const S = W2 - (Tw / 2 + ew);
    const cb = clamp(S * .15, .5, 2.5), R = S - cb;
    const k1 = R >= 0 ? R * .45 / 2 : R / 4, k2 = R >= 0 ? R * .35 / 2 : R / 4, kd = R >= 0 ? R * .2 : 0;
    const Hh = Bs / 2 + ais / 2 + .5, X = Hh - (W2 - cb), h = X / 4;

    // ---- dos : encolure, épaule, emmanchure ----
    const CB0 = P(0, 0), SNPb = P(nw, -2.2), Eb = E + .7 + pad, Ef = E + pad;
    const SPb = add(SNPb, P(Math.cos(.314), Math.sin(.314)), Eb);           // pente 18°
    const neckB = C(CB0, P(nw * .55, 0), P(nw * .9, -.7), SNPb, 10);
    const yPb = yC + (yA - yC) * .45, Pb = P(bx, yPb);
    const armB = join(C(SPb, P(SPb.x - .4, SPb.y + (yC - SPb.y) * .5), P(bx, yC - 2.5), P(bx, yC), 12), [Pb]);
    const scyeB = C(Pb, P(bx, yPb + (yA - yPb) * .6), P(bx + (xs - bx) * .35, yA), P(xs, yA), 10);
    // ---- devant : encolure, épaule ----
    let yNf = -1.5; if (LTD) yNf = clamp(yT - LTD - nw - 1, -4, 1);
    const SNPf = P(xF - nw, yNf), SPf = add(SNPf, P(-Math.cos(.384), Math.sin(.384)), Ef); // pente 22°
    const Pf = P(xFf - 2, yA - 1), PF6 = P(xFf, yA - 6);
    const scyeS = C(P(xs, yA), P(xs + (Pf.x - xs) * .6, yA), P(Pf.x - .6, yA - .4), Pf, 8);   // part du petit côté
    const armFlow = C(Pf, P(xFf - 1.2, yA - 1.8), P(xFf, yA - 3.5), PF6, 8);                 // part du devant (bas)
    const scyeF = join(scyeS, armFlow);
    const armFup = C(PF6, P(xFf, yA - 10), P(SPf.x + .6, SPf.y + 4.5), SPf, 12);
    const armF = join(armFlow, armFup);                                  // de Pf jusqu'à l'épaule devant

    // ---- coutures verticales ----
    const xb = bx - .3, xs2 = Pf.x;
    const flare = (xw, xh) => xh + (xh - xw) * (yL - yH) / (yH - yT) * .5;
    const seam = (top, xA, xw, xh, yEnd) => join([top], C(P(xA, yA), P(xA, yA + (yT - yA) * .5), P(xw, yT - (yT - yA) * .3), P(xw, yT), 10),
      C(P(xw, yT), P(xw, yT + (yH - yT) * .35), P(xh, yH - (yH - yT) * .3), P(xh, yH), 10), [P(flare(xw, xh), yEnd)]);
    const yLs = yL + .5, yLf = yL + 1.5;
    const backR = seam(Pb, xb, xb - k1, xb + h, yL);                       // bord du dos
    const sideL = seam(Pb, xb, xb + k1, xb - h, yLs);                      // bord arrière du petit côté
    const sideR = seam(Pf, xs2, xs2 - k2, xs2 + h, yLs);                   // bord avant du petit côté
    const frontL = seam(Pf, xs2, xs2 + k2, xs2 - h, yL + .9);              // bord du devant (côté)
    // milieu dos
    const cbLine = join(C(CB0, P(0, yC * .6), P(.1, yC), P(.5, yA), 10), C(P(.5, yA), P(.6, yA + (yT - yA) * .4), P(cb, yT - 4), P(cb, yT), 8), [P(cb, yL)]);

    // ---- devant : bord, revers, bas ----
    const ov = croise ? 8 : 2, xE = xF + ov;
    const yB = croise ? yT - 6 : {1: yT + 2, 2: yT, 3: yT - 9}[nbB] ?? yT;
    const boutons = croise ? [0, 1, 2].map(i => yB + 1 + i * 9.5).flatMap(y => [P(xF + 6, y), P(xF - 6, y)])
      : Array.from({length: nbB}, (_, i) => P(xF, (nbB === 3 ? yB + 2.5 : yB + 1) + i * (nbB === 3 ? 9.5 : 10.5)));
    const Bp = P(xE, yB), R0 = add(SNPf, unit(SPf, SNPf), 2), u = unit(Bp, R0), nr = P(-u.y, u.x).x > 0 ? P(-u.y, u.x) : P(u.y, -u.x), Lr = dist(Bp, R0);
    let lapel, gorge, Lp, Gp, Nn = null;
    if (forme === 'chale') {
      Gp = add(R0, nr, lw * .45);
      lapel = C(Bp, add(add(Bp, u, Lr * .25), nr, lw * .95), add(add(Bp, u, Lr * .8), nr, lw), Gp, 20);
      gorge = [Gp, R0]; Lp = Gp;
    } else {
      const tL = clamp((Bp.y - yA * (forme === 'pointe' ? .55 : .62)) / (Bp.y - R0.y), .45, .8); // hauteur du cran : un peu au-dessus de la carrure
      Lp = add(add(Bp, u, Lr * tL), nr, lw);
      if (forme === 'pointe') Lp = add(add(Lp, u, 2.5), nr, 1.5);
      Gp = add(add(R0, u, -8.5), nr, -1.2);
      lapel = C(Bp, add(add(Bp, u, Lr * .3), nr, lw * .55), add(add(Bp, u, Lr * .6), nr, lw * 1.02), Lp, 16);
      gorge = [Lp, Gp]; Nn = lerp(Lp, Gp, Math.min(.6, 3.5 / dist(Lp, Gp)));
    }
    const neckF = forme === 'chale' ? [R0, SNPf] : C(Gp, P(Gp.x - .4, Gp.y - 2.5), P(SNPf.x + .8, SNPf.y + 1.2), SNPf, 8);
    const hemF0 = frontL[frontL.length - 1];
    const corner = croise ? [P(xE, yLf - .01), P(xE, yLf)] : C(P(xE, yLf - 9), P(xE, yLf - 3), P(xE - 3, yLf), P(xE - 7, yLf), 10);
    const edgeF = join([corner[corner.length - 1]], rev(corner), [Bp]);   // du bas (avant) jusqu'au point de cassure
    const hemF = [hemF0, corner[corner.length - 1]];
    const nc = corner.length, mEdge = edgeF.map((_, i) => i < nc ? 4 - 3 * i / (nc - 1) : 1); // la valeur de couture passe du bas (4) au bord (1) le long de l'arrondi

    // ---- pièces du corps ----
    const vent = fentes === 'Deux fentes', vent1 = fentes === 'Une fente', yV = yL - 24;
    const withVent = (edge, dx, at) => { // patte de fente sur un bord vertical (bas de la couture)
      const i = edge.findIndex(p => p.y >= at); const a = edge.slice(0, i), q = P(edge[i - 1].x + (edge[i].x - edge[i - 1].x) * (at - edge[i - 1].y) / (edge[i].y - edge[i - 1].y), at);
      const end = edge[edge.length - 1];
      return [...a, q, P(q.x + dx, q.y + 1.5), P(end.x + dx, end.y)];
    };
    const backRV = vent ? withVent(backR, 4, yV) : backR, sideLV = vent ? withVent(sideL, -4, yV) : sideL;
    const cbDown = vent1 ? withVent(cbLine, -4, yV) : cbLine;
    const dos = contour([{pts: [cbDown[cbDown.length - 1]], m: 4}, {pts: rev(cbDown), m: 2}, {pts: neckB, m: sm}, {pts: [SNPb, SPb], m: sm}, {pts: armB, m: sm},
      {pts: backRV, m: sm}, {pts: [backRV[backRV.length - 1], cbDown[cbDown.length - 1]], m: 4}]);
    const pc = contour([{pts: scyeB, m: sm}, {pts: scyeS, m: sm}, {pts: sideR, m: sm}, {pts: [sideR[sideR.length - 1], sideLV[sideLV.length - 1]], m: 4}, {pts: rev(sideLV), m: sm}]);
    const dev = contour([{pts: [SNPf, SPf], m: sm}, {pts: rev(armF), m: sm}, {pts: frontL, m: sm}, {pts: hemF, m: 4}, {pts: edgeF, m: mEdge}, {pts: lapel, m: 1},
      {pts: gorge, m: 1}, {pts: neckF, m: sm}]);

    // pince devant (losange) et poches
    const dW = xF - xs2, dX = xF - Math.min(11.5, dW * .5), yP = yT + 8;
    const pince = kd > .3 ? [P(dX, yA + 5), P(dX - kd / 2, yT), P(dX, yP), P(dX + kd / 2, yT), P(dX, yA + 5)] : null;
    const pl = Math.min(15.5, xF - 8 - (xs2 - h * .4) - 1);
    const poche = [P(xF - 8, yP), P(xF - 8 - pl, yP + 1)];
    const ticket = opt.pticket === 'Avec' ? [P(xF - 8, yP - 4.5), P(xF - 8 - Math.min(11.5, pl), yP - 3.8)] : null;
    const poitrine = opt.ppoitrine === 'Sans' ? null : [P(xFf + 2.5, yA - 2), P(xFf + 13, yA - 3.5)];
    const btn = boutons.map(b => ({type: 'line', pts: [P(b.x - .6, b.y), P(b.x + .6, b.y)]}));
    const bnr = croise ? boutons.filter(b => b.x > xF) : boutons;
    const boutonnieres = bnr.map(b => ({type: 'line', pts: [P(xE - 1.5, b.y), P(xE - 1.5 - 2.4, b.y)]}));

    // ---- parementure (sous le revers et le bord devant) ----
    const ShF = add(SNPf, unit(SNPf, SPf), 4), Hx = P(xE - (croise ? 15 : 9), yLf - (croise ? 0 : .2));
    const parIn = join(C(Hx, P(Hx.x, yT), P(xF - (croise ? 11 : 5), yA + 4), P(ShF.x + 1.5, ShF.y + 9), 14), C(P(ShF.x + 1.5, ShF.y + 9), P(ShF.x + .7, ShF.y + 5), P(ShF.x + .2, ShF.y + 2), ShF, 6));
    const par = contour([{pts: [ShF, SNPf], m: sm}, {pts: rev(neckF), m: sm}, {pts: rev(gorge), m: 1}, {pts: rev(lapel), m: 1}, {pts: rev(edgeF), m: rev(mEdge).map((v, i, a) => i ? a[i - 1] : 1)},
      {pts: [edgeF[0], Hx], m: 4}, {pts: parIn, m: sm}]);

    // ---- manche en deux pièces ----
    const AH = plen(armB) + plen(scyeB) + plen(scyeS) + plen(armF);
    const easeM = {'Structurées': 3.5, 'Naturelles': 3, 'Sans épaulette': 2}[opt.epaules] ?? 3.5;
    let bw = BT ? Math.max(BT + 6.5, AH * .72) : AH * .78;
    const capOf = (ch, w) => join(C(P(-w / 2, ch), P(-w / 2 + w * .22, ch * .98), P(-w * .22, 0), P(0, 0), 20), C(P(0, 0), P(w * .2, 0), P(w / 2 - w * .2, ch), P(w / 2, ch), 20));
    let ch = 16, cap;
    for (let it = 0; it < 30; it++) { // tête de manche = emmanchure + embu
      let lo = 8, hi = 26;
      for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (plen(capOf(mid, bw)) < AH + easeM) lo = mid; else hi = mid; }
      ch = (lo + hi) / 2; if (ch > 8.5 || bw < Pt * .3) break; bw -= .5;
    }
    cap = capOf(ch, bw);
    const sl = BL + pad + 1.5, yE = sl * .5 + 3;
    const fS = bw / 4, bS = -bw / 4 - .5, xt = 2.5;
    const hc = PG ? clamp(PG + 12, 26, 34) : clamp(Pt * .27 + 1, 26, 33), tw = hc / 2 + 2, uw = hc / 2 - 2;
    const Tf = P(fS + xt, yAtX(cap, fS + xt)), Tb = P(bS, yAtX(cap, bS));
    const xc = (Tf.x + bS) / 2 + 1.5, Cf = P(xc + tw / 2, sl), Cb = P(xc - tw / 2, sl + 1);
    const fSeam = join(C(Tf, P(Tf.x, Tf.y + (yE - Tf.y) * .5), P(Tf.x - 1.5, yE - 4), P(Tf.x - 1.5, yE), 10), C(P(Tf.x - 1.5, yE), P(Tf.x - 1.5, yE + 5), P(Cf.x, sl - 8), Cf, 10));
    const bSeam = join(C(Cb, P(Cb.x - .4, sl - 8), P(bS - .6, yE + 4), P(bS - .6, yE), 10), C(P(bS - .6, yE), P(bS - .6, yE - 6), P(bS, Tb.y + 4), Tb, 10));
    const capTop = join([Tb], ptsBetween(cap, bS, Tf.x), [Tf]);
    const dessus = contour([{pts: capTop, m: sm}, {pts: fSeam, m: sm}, {pts: [Cf, Cb], m: 4}, {pts: bSeam, m: sm}]);
    // dessous : partie avant (de Tf à l'aisselle) et partie arrière (de l'aisselle à Tb), réunies sous le bras
    const Uf = P(Tf.x - bw / 2, Tf.y), Ub = P(bS + bw / 2, Tb.y);
    const capU = join([Uf], ptsBetween(cap, Tf.x, bw / 2).map(p => P(p.x - bw / 2, p.y)), [P(0, ch)], ptsBetween(cap, -bw / 2, bS).map(p => P(p.x + bw / 2, p.y)), [Ub]);
    const fSeamU = fSeam.map(p => P(p.x - bw / 2, p.y)), CfU = fSeamU[fSeamU.length - 1];
    const targetB = plen(bSeam) - .8;
    let yCu = sl + .5, bSeamU;
    const mkB = y => { const Cu = P(CfU.x + uw, y); return join(C(Cu, P(Cu.x + .2, y - 8), P(Ub.x + .3, yE + 4), P(Ub.x + .3, yE), 10), C(P(Ub.x + .3, yE), P(Ub.x + .3, yE - 5), P(Ub.x, Ub.y + 3), Ub, 10)); };
    for (let k = 0; k < 20; k++) { bSeamU = mkB(yCu); yCu += targetB - plen(bSeamU); }
    bSeamU = mkB(yCu);
    const dessous = contour([{pts: rev(capU), m: sm}, {pts: fSeamU, m: sm}, {pts: [CfU, bSeamU[0]], m: 4}, {pts: bSeamU, m: sm}]);

    // ---- col (dessus en tissu, dessous en feutre) ----
    const nb = plen(neckB), nf = plen(neckF), Lc = nb + nf, cH = lw >= 9 ? 7.5 : 7, stand = 3;
    const colR = C(P(0, 0), P(Lc * .45, 0), P(Lc * .8, -.4), P(Lc, -1.5), 14), colL = colR.map(p => P(-p.x, p.y)).reverse();
    const pointe = forme === 'chale' ? P(Lc + .5, -cH * .6) : P(Lc + 3, -cH + .5);
    const outerR = C(pointe, P(Lc * .7, -cH - .4), P(Lc * .3, -cH), P(0, -cH), 12), outerL = outerR.map(p => P(-p.x, p.y)).reverse();
    const col = contour([{pts: colL, m: sm}, {pts: colR.slice(1), m: sm}, {pts: [colR[colR.length - 1], pointe], m: 1}, {pts: outerR.slice(1), m: 1}, {pts: outerL.slice(1), m: 1},
      {pts: [outerL[outerL.length - 1], colL[0]], m: 1}]);
    const roll = C(P(-Lc, -1.5 - stand), P(-Lc * .4, -stand), P(Lc * .4, -stand), P(Lc, -1.5 - stand), 10);

    // ---- pièces ----
    const g = (x, y0, y1) => [P(x, y0), P(x, y1)];
    const pieces = [
      {id: 'dos', nom: 'DOS', note: 'Couper 2 fois (1 paire)', n: 2, o: dos, cut: offset(dos), ref: {poitrine: [P(-1, yA), P(xb + 1, yA)], taille: [P(-1, yT), P(xb + 1, yT)], bassin: [P(-1, yH), P(xb + 2, yH)]},
       grain: g(bx * .45, yA + 3, yL - 8), lab: P(bx * .45, yT + 6), marks: [], notches: [P(cb, yT), P(xb - k1, yT), Pb, P(0, yA)]},
      {id: 'petitcote', nom: 'PETIT CÔTÉ', note: 'Couper 2 fois (1 paire)', n: 2, o: pc, cut: offset(pc), ref: {poitrine: [P(xb - 1, yA), P(xs2 + 1, yA)], taille: [P(xb - 1, yT), P(xs2 + 1, yT)]},
       grain: g((xb + xs2) / 2, yA + 4, yL - 6), lab: P((xb + xs2) / 2, yH), marks: [], notches: [P(xb + k1, yT), P(xs2 - k2, yT), Pb, Pf]},
      {id: 'devant', nom: 'DEVANT', note: 'Couper 2 fois (1 paire)', n: 2, o: dev, cut: offset(dev), ref: {poitrine: [P(xs2 - 1, yA), P(xFf + 1, yA)], taille: [P(xs2 + k2 - 1, yT), P(xF + 1, yT)]},
       grain: g(xF - 6, yA + 2, yL - 6), lab: P(xF - 13, yH + 4),
       marks: [...(pince ? [{type: 'dart', pts: pince}] : []), {type: 'line', pts: poche, label: 'poche'}, ...(ticket ? [{type: 'line', pts: ticket}] : []), ...(poitrine ? [{type: 'line', pts: poitrine, label: 'poche poitrine'}] : []),
         {type: 'dash', pts: [Bp, R0], label: 'ligne de revers'}, {type: 'dash', pts: [P(xF, yA - 4), P(xF, yLf - 2)], label: 'milieu devant'}, ...btn, ...boutonnieres],
       notches: [P(xs2 + k2, yT), Pf, Bp, ...(Nn ? [Nn] : [])]},
      {id: 'dessus', nom: 'DESSUS DE MANCHE', note: 'Couper 2 fois (1 paire)', n: 2, o: dessus, cut: offset(dessus), ref: {coude: [P(bS - 2, yE), P(Tf.x + 1, yE)]},
       grain: g(xc, ch + 3, sl - 6), lab: P(xc, ch + 14), marks: [], notches: [P(1, 0), Tf, Tb, P(Tf.x - 1.5, yE)]},
      {id: 'dessous', nom: 'DESSOUS DE MANCHE', note: 'Couper 2 fois (1 paire)', n: 2, o: dessous, cut: offset(dessous), ref: {coude: [P(Uf.x - 2, yE), P(Ub.x + 1, yE)]},
       grain: g((CfU.x + Ub.x) / 2, ch + 3, sl - 6), lab: P((CfU.x + Ub.x) / 2, ch + 16), marks: [], notches: [P(0, ch), P(Uf.x - 1.5, yE)]},
      {id: 'col', nom: 'COL', note: 'Couper 1 fois en tissu (dessus) + 1 en feutre (dessous)', n: 1, o: col, cut: offset(col), ref: {},
       grain: g(0, -cH + 1.2, -1), lab: P(-Lc * .5, -cH * .5), marks: [{type: 'dash', pts: roll, label: 'pied de col'}, {type: 'line', pts: [P(0, 0), P(0, -cH)], label: 'milieu dos'}], notches: [P(nb, yAtX(colR, nb)), P(-nb, yAtX(colR, nb))]},
      {id: 'parementure', nom: 'PAREMENTURE', note: 'Couper 2 fois (1 paire)', n: 2, o: par, cut: offset(par), ref: {},
       grain: g(xE - 3, yA + 4, yLf - 8), lab: P(xE - (croise ? 6 : 4), yT + 16), marks: [{type: 'dash', pts: [Bp, R0], label: 'revers'}], notches: [Bp, ...(Nn ? [Nn] : [])]}
    ];

    // ---- contrôles ----
    const f1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
    const capLen = plen(capTop) + plen(capU);
    const checks = {
      poitrine: 2 * W2, aisancePoitrine: 2 * W2 - Pt, taille: 2 * (W2 - cb - 2 * k1 - 2 * k2 - kd), tailleMesure: Tw, bassin: 2 * (W2 - cb + 4 * h), aisanceBassin: 2 * (W2 - cb + 4 * h) - Bs,
      emmanchure: AH, teteManche: capLen, embu: capLen - AH, largeurManche: bw,
      epaule: [plen([SNPb, SPb]), plen([SNPf, SPf])],
      coutureDos: [plen(backR), plen(sideL)], coutureCote: [plen(sideR), plen(frontL)],
      coutureAvantManche: [plen(fSeam), plen(fSeamU)], coutureArriereManche: [plen(bSeam), plen(bSeamU)], col: Lc * 2
    };
    const resume = [['Tour de poitrine', Pt + ' cm (patron ' + f1(checks.poitrine) + ')'], ['Tour de taille', Tw + ' cm (patron ' + f1(checks.taille) + ')'], ['Tour de bassin', Bs + ' cm (patron ' + f1(checks.bassin) + ')'],
      ['Carrure dos / devant', f1(CD) + ' / ' + f1(CDv) + ' cm'], ["Largeur d'épaule", f1(E) + ' cm'], ['Longueur de veste', f1(yL) + ' cm (milieu dos)'], ['Hauteur de taille', f1(yT) + ' cm'],
      ['Longueur de manche', f1(sl) + ' cm (bras ' + f1(BL) + ' cm)'], ['Emmanchure / tête de manche', f1(AH) + ' / ' + f1(capLen) + ' cm (embu ' + f1(capLen - AH) + ' cm)'],
      ['Revers', (opt.revers || 'Cranté') + ', ' + f1(lw) + ' cm'], ['Boutonnage', croise ? 'croisé 6×2' : nbB + ' bouton' + (nbB > 1 ? 's' : '')], ['Fentes', fentes], ['Épaules', (opt.epaules || 'Structurées') + (pad ? ' (épaulette ' + f1(pad) + ' cm)' : '')],
      ['Valeurs de couture', f1(sm) + ' cm (milieu dos 2 cm, bas 4 cm)']];
    const geo = {yA, yC, yT, yH, yL, yLf, W2, xF, xE, bx, xFf, xs, xb, xs2, nw, cb, k1, k2, kd, h, ov, yB, lw, forme, dX, yP, pad, Eb, Ef, yNf, yPb, croise,
      CB0, SNPb, SPb, SNPf, SPf, Pb, Pf, Bp, R0, Lp, Gp, Nn, ShF, Hx, armB, scyeB, scyeF, armF, cbLine, backR, sideL, sideR, frontL, lapel, gorge, neckF, neckB, edgeF, corner, pince, poche, poitrine, boutons,
      m: {bw, ch, sl, yE, fS, bS, xt, hc, tw, uw, xc, Tf, Tb, Cf, Cb, cap, fSeam, bSeam, capTop, capU, Uf, Ub, CfU, bSeamU, fSeamU}, c: {Lc, cH, stand, nb, nf, colR, outerR, pointe}};
    const out = layout(pieces, checks, {Pt, Tt, Tw, Bs, CD, CDv, E, BL, L: yL, HT: yT, sm, ais});
    return Object.assign(out, {type: 'veste', resume, geo});
  }

  // ---------- tracé pas à pas (à la main) ----------
  function etapesVeste(pat) {
    const g = pat.geo, M = g.m, K = g.c;
    const Ln = (a, b) => ({t: 'line', a, b}), D = (a, b, l, side) => ({t: 'dim', a, b, l, side}), Cv = pts => ({t: 'curve', pts}), pt = (at, n) => ({t: 'pt', at, n});
    const mk = () => { const cotes = []; return [cotes, (l, v, d) => (cotes.push({l, v, d}), l)]; };
    const piece = id => pat.pieces.find(p => p.id === id);

    // ---- CORPS : dos, petit côté et devant tracés dans le même cadre ----
    const [cc, Q] = mk(), xr = g.xE + g.lw + 4;
    const a = Q('a', g.yC, 'nuque → ligne de carrure'), b = Q('b', g.yA, 'nuque → ligne de poitrine (dessous de bras)'), c = Q('c', g.yT, 'nuque → ligne de taille'),
      d = Q('d', g.yH, 'nuque → ligne de bassin'), e = Q('e', g.yL, 'nuque → bas (milieu dos)');
    const f = Q('f', g.bx, 'milieu dos → carrure dos'), gg = Q('g', g.xFf, 'milieu dos → carrure devant'), hh = Q('h', g.xF, 'milieu dos → milieu devant (demi-poitrine + aisance)'),
      i = Q('i', g.ov, 'milieu devant → bord (croisure)');
    const j = Q('j', g.nw, "largeur d'encolure (dos et devant)"), k = Q('k', g.SPb.x, 'milieu dos → pointe d\'épaule dos'), l = Q('l', g.SPb.y + 2.2, "tombée d'épaule dos, sous le pied du cou");
    const mm = Q('m', g.Ef, "longueur d'épaule devant (épaulette comprise)"), n = Q('n', g.yPb, 'nuque → départ de la couture dos dans l\'emmanchure');
    const o = Q('o', g.cb, 'cintrage du milieu dos à la taille'), p = Q('p', g.k1, 'cintrage de chaque bord, couture dos / petit côté'), q = Q('q', g.h, 'écart au bassin, de chaque bord (+ : vers l\'extérieur)'),
      r = Q('r', g.k2, 'cintrage de chaque bord, couture petit côté / devant');
    const s = Q('s', g.xF - g.dX, 'milieu devant → pince'), t = Q('t', g.kd, 'largeur de la pince à la taille');
    const v = Q('v', g.yB, 'nuque → point de cassure du revers'), w = Q('w', g.lw, 'largeur du revers'), xL = Q('x', g.yLf - g.yL, 'rallonge du bas devant');
    const cadre = [Ln(P(0, -3), P(0, g.yL + 3)), ...[0, g.yC, g.yA, g.yT, g.yH, g.yL].map(y => Ln(P(-2, y), P(xr, y)))];
    const corps = [
      {titre: 'Lignes de construction', texte: `Tracez une verticale : le milieu dos. En haut, à l'équerre, la ligne de nuque. Sur le milieu dos, marquez ${a} = ${cm(g.yC)} cm (carrure), ${b} = ${cm(g.yA)} cm (poitrine), ${c} = ${cm(g.yT)} cm (taille), ${d} = ${cm(g.yH)} cm (bassin) et ${e} = ${cm(g.yL)} cm (bas). Tracez une horizontale à chaque repère.`,
       els: [...cadre, D(P(-1, 0), P(-1, g.yC), a, 'l'), D(P(-4, 0), P(-4, g.yA), b, 'l'), D(P(-7, 0), P(-7, g.yT), c, 'l'), D(P(-10, 0), P(-10, g.yH), d, 'l'), D(P(-13, 0), P(-13, g.yL), e, 'l')]},
      {titre: 'Largeurs', texte: `Sur la ligne de poitrine, depuis le milieu dos : ${f} = ${cm(g.bx)} cm (carrure dos), ${gg} = ${cm(g.xFf)} cm (carrure devant), ${hh} = ${cm(g.xF)} cm (milieu devant). Montez une verticale à chacun de ces points. Le bord devant est ${i} = ${cm(g.ov)} cm au-delà du milieu devant.`,
       els: [Ln(P(g.bx, -3), P(g.bx, g.yA)), Ln(P(g.xFf, -3), P(g.xFf, g.yA)), Ln(P(g.xF, -4), P(g.xF, g.yLf)), Ln(P(g.xE, g.yB - 4), P(g.xE, g.yLf)),
         D(P(0, g.yA + 1.5), P(g.bx, g.yA + 1.5), f, 'd'), D(P(0, g.yA + 4.5), P(g.xFf, g.yA + 4.5), gg, 'd'), D(P(0, g.yA + 7.5), P(g.xF, g.yA + 7.5), hh, 'd'), D(P(g.xF, g.yT + 3), P(g.xE, g.yT + 3), i, 'd')]},
      {titre: 'Encolure et épaule du dos', texte: `Sur la ligne de nuque, marquez ${j} = ${cm(g.nw)} cm depuis le milieu dos, montez de 2,2 cm : c'est le pied du cou. Tracez l'encolure. La pointe d'épaule dos est à ${k} = ${cm(g.SPb.x)} cm du milieu dos et ${l} = ${cm(g.SPb.y + 2.2)} cm plus bas que le pied du cou. Joignez : c'est l'épaule dos.`,
       els: [D(P(0, -4), P(g.nw, -4), j, 'u'), pt(g.SNPb), Cv([g.CB0, ...cubic(g.CB0, P(g.nw * .55, 0), P(g.nw * .9, -.7), g.SNPb, 10)]), pt(g.SPb, 'épaule'), Cv([g.SNPb, g.SPb]),
         D(P(0, g.SPb.y + 2), P(g.SPb.x, g.SPb.y + 2), k, 'd')]},
      {titre: 'Encolure et épaule du devant', texte: `Le pied du cou devant est à ${j} = ${cm(g.nw)} cm du milieu devant, ${cm(-g.yNf)} cm au-dessus de la ligne de nuque. De là, tracez l'épaule devant : ${mm} = ${cm(g.Ef)} cm, qui descend vers l'emmanchure (pente plus forte qu'au dos).`,
       els: [D(P(g.SNPf.x, g.yNf - 3), P(g.xF, g.yNf - 3), j, 'u'), pt(g.SNPf), pt(g.SPf, 'épaule'), Cv([g.SNPf, g.SPf]), D(P(g.SNPf.x, g.SNPf.y - 1.2), P(g.SPf.x, g.SPf.y - 1.2), mm, 'u')]},
      {titre: 'Emmanchure', texte: `Tracez l'emmanchure : de la pointe d'épaule dos, elle frôle la carrure dos, descend jusqu'à la ligne de poitrine puis remonte le long de la carrure devant jusqu'à l'épaule devant. Repérez le départ de la couture dos à ${n} = ${cm(g.yPb)} cm sous la nuque, sur la verticale de carrure dos, et celui de la couture avant à 2 cm en arrière de la carrure devant.`,
       els: [Cv(g.armB), Cv(g.scyeB), Cv(g.scyeF), Cv(g.armF), pt(g.Pb), pt(g.Pf), D(P(g.bx + 1.5, 0), P(g.bx + 1.5, g.yPb), n, 'r')]},
      {titre: 'Milieu dos', texte: `Le milieu dos reste droit jusqu'à la carrure, s'écarte de 0,5 cm à la poitrine et de ${o} = ${cm(g.cb)} cm à la taille, puis descend droit jusqu'au bas.`,
       els: [Cv(g.cbLine), D(P(0, g.yT - 1.5), P(g.cb, g.yT - 1.5), o, 'u')]},
      {titre: 'Couture dos / petit côté', texte: `Du point de départ dans l'emmanchure, descendez la couture. À la taille, rentrez chaque bord de ${p} = ${cm(g.k1)} cm (le dos d'un côté, le petit côté de l'autre). Au bassin, chaque bord s'écarte de ${q} = ${cm(g.h)} cm : les deux lignes se croisent, c'est normal.`,
       els: [Cv(g.backR), Cv(g.sideL), D(P(g.xb - g.k1, g.yT - 1.5), P(g.xb, g.yT - 1.5), p, 'u')]},
      {titre: 'Couture petit côté / devant', texte: `Même principe sous le bras : à la taille, rentrez chaque bord de ${r} = ${cm(g.k2)} cm, puis élargissez au bassin de ${q} = ${cm(g.h)} cm de chaque bord.`,
       els: [Cv(g.sideR), Cv(g.frontL), D(P(g.xs2 - g.k2, g.yT - 1.5), P(g.xs2, g.yT - 1.5), r, 'u')]},
      {titre: 'Pince et poches', texte: g.pince ? `Pince devant à ${s} = ${cm(g.xF - g.dX)} cm du milieu devant : ${t} = ${cm(g.kd)} cm de large à la taille, de 5 cm sous la ligne de poitrine jusqu'à la poche (8 cm sous la taille). Poche à 8 cm du milieu devant, légèrement inclinée vers l'arrière.` : `Pas de pince devant (cintrage faible). Poche à 8 cm sous la taille et 8 cm du milieu devant, légèrement inclinée vers l'arrière.`,
       els: [...(g.pince ? [Cv(g.pince), D(P(g.dX, g.yT + 1.2), P(g.xF, g.yT + 1.2), s, 'd')] : []), Cv(g.poche), ...(g.poitrine ? [Cv(g.poitrine)] : [])]},
      {titre: 'Bord devant et revers', texte: `Le point de cassure est sur le bord, ${v} = ${cm(g.yB)} cm sous la nuque. Joignez-le à un point 2 cm au-delà du pied du cou, dans le prolongement de l'épaule : c'est la ligne de revers. ${g.forme === 'chale' ? `Tracez le col châle en courbe, ${w} = ${cm(g.lw)} cm au plus large.` : `Le revers mesure ${w} = ${cm(g.lw)} cm de large, perpendiculairement à la ligne de revers. Tracez la ligne de cran jusqu'à l'encolure.`}`,
       els: [{t: 'dash', pts: [g.Bp, g.R0]}, Cv(g.lapel), Cv(g.gorge), Cv(g.neckF), pt(g.Bp, 'cassure'), D(P(g.xE + 2, 0), P(g.xE + 2, g.yB), v, 'r')]},
      {titre: 'Bas', texte: `Le bas du devant descend ${xL} = ${cm(g.yLf - g.yL)} cm plus bas que le dos. ${g.croise ? 'Coin carré.' : 'Arrondissez le coin du bord devant.'} Joignez au bas du petit côté puis du dos.`,
       els: [Cv(g.edgeF), D(P(g.xE + 2, g.yL), P(g.xE + 2, g.yLf), xL, 'r')]},
      {titre: 'Finitions', texte: `Séparez les trois pièces (dos, petit côté, devant). Ajoutez ${cm(pat.input.sm)} cm de couture, 2 cm au milieu dos, 1 cm au bord devant et au revers, 4 cm au bas. Reportez les crans : taille, emmanchure, point de cassure.`,
       els: ['dos', 'petitcote', 'devant'].map(id => ({t: 'cut', pts: piece(id).cut}))}
    ];

    // ---- MANCHE ----
    const [mc, Qm] = mk();
    const ma = Qm('a', M.bw, 'largeur de la manche (tour de bras + aisance)'), mb = Qm('b', M.ch, 'hauteur de tête de manche'), mcL = Qm('c', M.sl, 'longueur de manche'), md = Qm('d', M.yE, 'haut → ligne de coude');
    const me = Qm('e', M.fS + M.xt, 'milieu → couture avant du dessus'), mf = Qm('f', -M.bS, 'milieu → couture arrière'), mg = Qm('g', M.tw, 'largeur du dessus au poignet'), mh = Qm('h', M.uw, 'largeur du dessous au poignet');
    const mi = Qm('i', pat.checks.emmanchure, "tour d'emmanchure du corps (à mesurer sur votre tracé)"), mj = Qm('j', pat.checks.embu, 'embu de la tête de manche');
    const manche = [
      {titre: 'Cadre', texte: `Tracez une verticale (milieu de manche) et, en haut, une horizontale. Marquez ${mb} = ${cm(M.ch)} cm (ligne de tête), ${md} = ${cm(M.yE)} cm (coude) et ${mcL} = ${cm(M.sl)} cm (poignet). Sur la ligne de tête, centrez la largeur ${ma} = ${cm(M.bw)} cm.`,
       els: [Ln(P(0, -2), P(0, M.sl + 2)), ...[0, M.ch, M.yE, M.sl].map(y => Ln(P(-M.bw / 2 - 2, y), P(M.bw / 2 + 2, y))), D(P(-M.bw / 2, M.ch + 1.5), P(M.bw / 2, M.ch + 1.5), ma, 'd'),
         D(P(M.bw / 2 + 4, 0), P(M.bw / 2 + 4, M.ch), mb, 'r'), D(P(M.bw / 2 + 8, 0), P(M.bw / 2 + 8, M.yE), md, 'r'), D(P(M.bw / 2 + 12, 0), P(M.bw / 2 + 12, M.sl), mcL, 'r')]},
      {titre: 'Tête de manche', texte: `Tracez la tête de manche en S, du bord de la ligne de tête jusqu'au sommet puis jusqu'à l'autre bord. Sa longueur doit dépasser l'emmanchure (${mi} = ${cm(pat.checks.emmanchure)} cm) de ${mj} = ${cm(pat.checks.embu)} cm : c'est l'embu, à répartir sur le haut.`,
       els: [Cv(M.cap), pt(P(0, 0), 'épaule')]},
      {titre: 'Coutures du dessus', texte: `Couture avant à ${me} = ${cm(M.fS + M.xt)} cm du milieu, vers l'avant ; couture arrière à ${mf} = ${cm(-M.bS)} cm, vers l'arrière. Creusez la couture avant de 1,5 cm au coude. Au poignet, le dessus mesure ${mg} = ${cm(M.tw)} cm, avancé de 1,5 cm.`,
       els: [Cv(M.fSeam), Cv(M.bSeam), Cv([M.Cf, M.Cb]), D(P(0, M.ch - 3), P(M.Tf.x, M.ch - 3), me, 'u'), D(P(M.bS, M.ch - 5), P(0, M.ch - 5), mf, 'u'), D(P(M.Cb.x, M.sl + 2.5), P(M.Cf.x, M.sl + 2.5), mg, 'd')]},
      {titre: 'Dessous de manche', texte: `Les deux bords de la manche, réunis sous le bras, forment le dessous. Sa couture avant reprend celle du dessus ; au poignet il mesure ${mh} = ${cm(M.uw)} cm. Sa couture arrière est 0,8 cm plus courte que celle du dessus : l'aisance de coude se résorbe au fer.`,
       els: [Cv(M.capU.map(p => P(p.x + M.bw + 8, p.y))), Cv(M.fSeamU.map(p => P(p.x + M.bw + 8, p.y))), Cv(M.bSeamU.map(p => P(p.x + M.bw + 8, p.y))),
         D(P(M.CfU.x + M.bw + 8, M.sl + 2.5), P(M.CfU.x + M.uw + M.bw + 8, M.sl + 2.5), mh, 'd')]},
      {titre: 'Finitions', texte: `Ajoutez ${cm(pat.input.sm)} cm de couture et 4 cm au poignet. Crans : épaule au sommet, coude sur les deux coutures, couture avant au départ.`,
       els: [{t: 'cut', pts: piece('dessus').cut}, {t: 'cut', pts: piece('dessous').cut.map(p => P(p.x + M.bw + 8, p.y))}]}
    ];

    // ---- COL ET PAREMENTURE ----
    const [kc, Qk] = mk();
    const ka = Qk('a', K.nb, 'encolure dos (milieu dos → pied du cou)'), kb = Qk('b', K.nf, 'encolure devant (pied du cou → cran)'), kcH = Qk('c', K.cH, 'hauteur du col au milieu dos'),
      kd2 = Qk('d', K.stand, 'pied de col'), ke = Qk('e', 4, "parementure à l'épaule (depuis le pied du cou)"), kf = Qk('f', g.xE - g.Hx.x, 'largeur de la parementure au bas');
    const colp = [
      {titre: 'Col', texte: `Le col se trace à plat, milieu dos au centre. Longueur de chaque côté : ${ka} = ${cm(K.nb)} + ${kb} = ${cm(K.nf)} cm. Hauteur au milieu dos ${kcH} = ${cm(K.cH)} cm, dont ${kd2} = ${cm(K.stand)} cm de pied. Le bas du col remonte de 1,5 cm aux extrémités. Dessus en tissu, dessous en feutre.`,
       els: [Ln(P(0, 2), P(0, -K.cH - 2)), Cv(piece('col').o.pts.concat([piece('col').o.pts[0]])), {t: 'dash', pts: C(P(-K.Lc, -1.5 - K.stand), P(-K.Lc * .4, -K.stand), P(K.Lc * .4, -K.stand), P(K.Lc, -1.5 - K.stand), 10)},
         D(P(0, 1.5), P(K.nb, 1.5), ka, 'd'), D(P(K.nb, 1.5), P(K.Lc, 1.5), kb, 'd'), D(P(-2, 0), P(-2, -K.cH), kcH, 'l')]},
      {titre: 'Parementure', texte: `Recopiez le devant le long du bord, du revers et de l'encolure. Sur l'épaule, gardez ${ke} = 4 cm depuis le pied du cou ; au bas, ${kf} = ${cm(g.xE - g.Hx.x)} cm depuis le bord. Joignez par une courbe douce.`,
       els: [Cv(piece('parementure').o.pts.concat([piece('parementure').o.pts[0]]).map(q => P(q.x - g.xE + K.Lc + 6, q.y + K.cH + 6))),
         D(P(g.Hx.x - g.xE + K.Lc + 6, g.yLf + K.cH + 8), P(K.Lc + 6, g.yLf + K.cH + 8), kf, 'd')]},
      {titre: 'Finitions', texte: `Ajoutez ${cm(pat.input.sm)} cm de couture à l'encolure et à l'intérieur de la parementure, 1 cm sur le bord, 4 cm au bas.`,
       els: [{t: 'cut', pts: piece('col').cut}, {t: 'cut', pts: piece('parementure').cut.map(q => P(q.x - g.xE + K.Lc + 6, q.y + K.cH + 6))}]}
    ];
    return [
      {id: 'corps', nom: 'Corps', steps: corps, cotes: cc},
      {id: 'manche', nom: 'Manche', steps: manche, cotes: mc},
      {id: 'col', nom: 'Col et parementure', steps: colp, cotes: kc}
    ];
  }

  const etapesBase = window.Patron.etapes;
  window.Patron.etapes = pat => pat && pat.type === 'veste' ? etapesVeste(pat) : etapesBase(pat);
  window.Patron.veste = veste;
  window.Patron.versions = {p: window.Patron.version, v: 'veste-1'};
})();
