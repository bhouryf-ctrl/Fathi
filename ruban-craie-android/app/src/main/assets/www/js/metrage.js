/* Faty Habilleur — moteur de métrage (placement automatique des pièces sur la laize).
   Indépendant de l'affichage : utilisable tel quel dans l'application web (V4).

   Repère : x en travers du rouleau (0 = lisière), y le long du rouleau (droit-fil), en cm.
   Les pièces sont posées droit-fil parallèle à la lisière : rotation 0° ou 180° seulement
   (180° interdit pour un tissu « avec sens »).

   Metrage.placer(pieces, opts) -> {longueur, metres, surface, aire, chute, largeur, places, opts}
     pieces : [{id, nom, poly:[{x,y}], n (nombre à couper), paire (les copies paires sont en miroir)}]
     opts   : {laize (cm), lisiere (cm, chaque bord), sens (bool : avec sens), raccord (cm),
               marge (cm de sécurité), pas (résolution, cm), ecart (cm entre pièces), arrondi (cm),
               rapide (bool : quelques ordres de pose seulement, pour un aperçu)}
   Metrage.piecesPantalon(patron) -> pièces du pantalon (devant ×2, dos ×2, ceinture ×1) pour placer()
   Metrage.svg(resultat, {client, tissu}) -> plan de coupe en SVG */
(function (root) {
  'use strict';

  const aire = pts => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p.x * q.y - q.x * p.y; }, 0)) / 2;
  const boite = pts => {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const p of pts) { if (p.x < a) a = p.x; if (p.y < b) b = p.y; if (p.x > c) c = p.x; if (p.y > d) d = p.y; }
    return {x0: a, y0: b, x1: c, y1: d, w: c - a, h: d - b};
  };
  // Transforme un contour : miroir (x -> -x), rotation 180°, puis ramène le coin haut-gauche à (0, 0).
  function pose(poly, miroir, rot) {
    let pts = poly.map(p => ({x: miroir ? -p.x : p.x, y: p.y}));
    if (rot) pts = pts.map(p => ({x: -p.x, y: -p.y}));
    const b = boite(pts);
    return pts.map(p => ({x: p.x - b.x0, y: p.y - b.y0}));
  }
  // Rangées de la pièce : pour chaque bande de hauteur « pas », l'étendue [x0, x1] couverte (en cases).
  // Approche prudente : toute case touchée est occupée.
  function rangees(pts, pas, ecart) {
    const b = boite(pts), n = Math.ceil(b.h / pas) || 1, rows = [];
    for (let r = 0; r < n; r++) {
      const ya = r * pas, yb = Math.min(b.h, (r + 1) * pas);
      let lo = Infinity, hi = -Infinity;
      const prends = x => { if (x < lo) lo = x; if (x > hi) hi = x; };
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], c = pts[(i + 1) % pts.length];
        if (a.y >= ya && a.y <= yb) prends(a.x);
        for (const y of [ya, yb]) if ((a.y - y) * (c.y - y) <= 0 && a.y !== c.y) prends(a.x + (y - a.y) / (c.y - a.y) * (c.x - a.x));
        // segment qui traverse toute la bande
        if (Math.min(a.y, c.y) < ya && Math.max(a.y, c.y) > yb) { prends(a.x + (ya - a.y) / (c.y - a.y) * (c.x - a.x)); prends(a.x + (yb - a.y) / (c.y - a.y) * (c.x - a.x)); }
      }
      rows.push(lo === Infinity ? null : [Math.floor(lo / pas), Math.ceil(hi / pas) - 1]);
    }
    // bouche les trous éventuels (rangée vide entre deux rangées pleines)
    for (let r = 0; r < rows.length; r++) if (!rows[r]) rows[r] = rows[r - 1] || rows.find(Boolean) || [0, 0];
    if (!ecart) return rows;
    // écart entre pièces : dilatation de « ecart » cases dans les deux directions
    const out = [];
    for (let r = -ecart; r < rows.length + ecart; r++) {
      let lo = Infinity, hi = -Infinity;
      for (let k = r - ecart; k <= r + ecart; k++) if (rows[k]) { lo = Math.min(lo, rows[k][0]); hi = Math.max(hi, rows[k][1]); }
      out.push([lo - ecart, hi + ecart]);
    }
    return out;
  }

  // Plusieurs ordres de pose sont essayés ; on garde le plus court.
  // Recherche grossière (cases de 1 cm) sur beaucoup d'ordres, puis calcul fin sur les meilleurs.
  const ORDRES = [
    (u, v) => v.a - u.a,
    (u, v) => v.h - u.h,
    (u, v) => v.w - u.w,
    (u, v) => (u.w / u.h) - (v.w / v.h)
  ];
  function permutations(n, max) {
    const out = [], a = [...Array(n).keys()];
    const rec = k => { if (out.length >= max) return; if (k === n) { out.push([...a]); return; } for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; rec(k + 1); [a[k], a[i]] = [a[i], a[k]]; } };
    rec(0); return out;
  }
  function placer(pieces, o = {}) {
    const inst = [];
    for (const p of pieces) { const b = boite(p.poly), a = aire(p.poly); for (let k = 0; k < (p.n || 1); k++) inst.push({p, miroir: !!(p.paire && k % 2 === 1), a, w: b.w, h: b.h}); }
    const cle = it => it.p.id + (it.miroir ? '*' : '');
    const seqs = new Map();
    const ajoute = seq => { const k = seq.map(cle).join(','); if (!seqs.has(k)) seqs.set(k, seq); };
    const mieux = (r, b) => !b || r.horsLaize.length < b.horsLaize.length || (r.horsLaize.length === b.horsLaize.length && r.longueur < b.longueur - 1e-9);
    for (const ordre of ORDRES) ajoute([...inst].sort((u, v) => ordre(u, v) || (u.p.id < v.p.id ? -1 : u.p.id > v.p.id ? 1 : 0) || (u.miroir - v.miroir)));
    // mode rapide (aperçu du stock) : les quatre ordres simples, en cases de 1 cm
    if (o.rapide) { let best = null; for (const seq of seqs.values()) { const r = placer1(seq, {...o, pas: Math.max(1, o.pas ?? .5)}); if (mieux(r, best)) best = r; } return best; }
    const nb = inst.length <= 6 ? 720 : 60;
    for (const pm of permutations(inst.length, nb)) ajoute(pm.map(i => inst[i]));
    const pasFin = (o.pas ?? .5), grossier = Math.max(1, pasFin);
    let liste = [...seqs.values()];
    if (grossier > pasFin && liste.length > 4) {
      const notes = liste.map(seq => ({seq, r: placer1(seq, {...o, pas: grossier})}));
      notes.sort((x, y) => x.r.horsLaize.length - y.r.horsLaize.length || x.r.longueur - y.r.longueur);
      liste = notes.slice(0, 4).map(x => x.seq);
    }
    let best = null;
    for (const seq of liste) { const r = placer1(seq, o); if (mieux(r, best)) best = r; }
    return best;
  }
  function placer1(inst, o) {
    const opts = {laize: 150, lisiere: 1, sens: false, raccord: 0, marge: 10, pas: .5, ecart: 0, arrondi: 10, ...o};
    const pas = opts.pas, Wc = Math.floor((opts.laize - 2 * opts.lisiere) / pas); // largeur utile en cases
    const ecart = Math.round(opts.ecart / pas);
    const pasY = opts.raccord > 0 ? Math.max(1, Math.round(opts.raccord / pas)) : 1;
    // occupation : par rangée, liste d'intervalles [a, b] occupés
    const occ = [];
    const libre = (rows, x, y) => {
      for (let i = 0; i < rows.length; i++) {
        const r = y + i - ecart; if (r < 0) continue;
        const L = occ[r]; if (!L) continue;
        const a = rows[i][0] + x, b = rows[i][1] + x;
        for (let k = 0; k < L.length; k++) if (L[k][0] <= b && L[k][1] >= a) return false;
      }
      return true;
    };
    const marque = (raw, x, y) => { // on n'enregistre que la pièce elle-même : l'écart est porté par chaque nouvelle pièce
      for (let i = 0; i < raw.length; i++) (occ[y + i] || (occ[y + i] = [])).push([raw[i][0] + x, raw[i][1] + x]);
    };
    const places = [];
    let haut = 0, trop = [];
    for (const it of inst) {
      let best = null;
      for (const rot of opts.sens ? [0] : [0, 1]) {
        const pts = pose(it.p.poly, it.miroir, rot), b = boite(pts);
        const raw = rangees(pts, pas, 0), rows = ecart ? rangees(pts, pas, ecart) : raw, wc = Math.ceil(b.w / pas);
        if (wc > Wc) continue;
        for (let x = 0; x + wc <= Wc; x++) {
          for (let y = 0; ; y += pasY) {
            if (best && y + raw.length > best.fin) break; // ne peut plus faire mieux
            if (libre(rows, x, y)) {
              const fin = y + raw.length;
              if (!best || fin < best.fin || (fin === best.fin && (y < best.y || (y === best.y && x < best.x)))) best = {x, y, fin, rot, raw, pts, b};
              break;
            }
          }
        }
      }
      if (!best) { trop.push(it.p.nom); continue; }
      marque(best.raw, best.x, best.y);
      const dx = opts.lisiere + best.x * pas, dy = best.y * pas;
      places.push({id: it.p.id, nom: it.p.nom, miroir: it.miroir, rot: best.rot * 180, x: dx, y: dy, w: best.b.w, h: best.b.h,
        poly: best.pts.map(q => ({x: q.x + dx, y: q.y + dy}))});
      haut = Math.max(haut, dy + best.b.h);
    }
    const longueur = Math.ceil(haut * 10) / 10;
    const total = longueur + opts.marge;
    const metres = Math.ceil(total / opts.arrondi - 1e-9) * opts.arrondi / 100;
    const aireP = places.reduce((s, q) => s + aire(q.poly), 0);
    const surface = opts.laize * metres * 100;
    return {
      longueur, metres, surface: surface / 1e4, aire: aireP / 1e4,
      chute: surface ? 1 - aireP / surface : 0, largeur: opts.laize, places, horsLaize: trop, opts
    };
  }

  // Pièces du pantalon issues de Patron.pantalon() (lignes de coupe, coutures comprises).
  function piecesPantalon(pat) {
    return pat.pieces.map(p => ({
      id: p.id, nom: p.nom, poly: p.cut.map(q => ({x: q.x, y: q.y})),
      n: p.id === 'ceinture' ? 1 : 2, paire: p.id !== 'ceinture'
    }));
  }

  // Plan de coupe : vue du rouleau, lisières en haut et en bas, longueur de gauche à droite.
  function svg(res, info = {}) {
    const L = Math.max(res.longueur, res.metres * 100), W = res.largeur, f = n => n.toFixed(1);
    const col = {devant: '#d9d3ca', dos: '#bfb8ae', ceinture: '#a39b90'};
    // on tourne d'un quart de tour pour l'écran : x (laize) -> vertical, y (longueur) -> horizontal
    const T = q => ({x: q.y, y: q.x});
    const pcs = res.places.map((p, i) => {
      const pts = p.poly.map(T), c = pts.reduce((s, q) => ({x: s.x + q.x / pts.length, y: s.y + q.y / pts.length}), {x: 0, y: 0});
      return `<path d="M${pts.map(q => f(q.x) + ' ' + f(q.y)).join('L')}Z" fill="${col[p.id] || '#bbb'}" fill-opacity=".85" stroke="#2a2328" stroke-width=".35"/>` +
        `<text x="${f(c.x)}" y="${f(c.y)}" font-size="4.2" text-anchor="middle" dominant-baseline="middle" fill="#1d1b1e" font-weight="600">${p.nom.charAt(0) + p.nom.slice(1).toLowerCase()}${p.miroir ? ' ↔' : ''}${p.rot ? ' ↻' : ''}</text>`;
    }).join('');
    const ticks = Array.from({length: Math.floor(L / 10) + 1}, (_, i) => i * 10).map(v =>
      `<path d="M${v} ${W} v${v % 50 ? 1.5 : 3}" stroke="#6b6370" stroke-width=".3"/>${v % 50 ? '' : `<text x="${v}" y="${W + 7}" font-size="3.6" text-anchor="middle" fill="#6b6370">${v / 100 === Math.round(v / 100) ? v / 100 + ' m' : v}</text>`}`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -8 ${f(L + 12)} ${f(W + 18)}" role="img" aria-label="Plan de coupe">
<rect x="0" y="0" width="${f(L)}" height="${W}" fill="#f4efe6" stroke="#8a8090" stroke-width=".4"/>
<rect x="0" y="0" width="${f(L)}" height="${res.opts.lisiere}" fill="#ded4c4"/><rect x="0" y="${W - res.opts.lisiere}" width="${f(L)}" height="${res.opts.lisiere}" fill="#ded4c4"/>
<path d="M${f(res.longueur)} -3 V${W + 3}" stroke="#b0233b" stroke-width=".5" stroke-dasharray="2 1.5"/>
<text x="1" y="-2.5" font-size="3.8" fill="#4a1424">lisière · laize ${W} cm${res.opts.sens ? ' · avec sens' : ''}${res.opts.raccord ? ' · raccord ' + res.opts.raccord + ' cm' : ''}</text>
${pcs}${ticks}</svg>`;
  }

  root.Metrage = {placer, piecesPantalon, svg, aire};
})(typeof window !== 'undefined' ? window : globalThis);
