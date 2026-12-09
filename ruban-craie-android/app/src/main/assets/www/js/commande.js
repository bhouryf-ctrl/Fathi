/* Triza — calculs d'une commande : patron, métrage, prix. Indépendant de l'affichage.
   Calcul.contexte(cmd) -> {modele, type, pcs, mes (valeurs + aisances), client}
   Calcul.patronPantalon(ctx) -> patron (Patron.pantalon) ou null si mesures incomplètes
   Calcul.patronVeste(ctx) -> patron (Patron.veste) ou null
   Calcul.metrage(ctx, tissu, atelier, rapide) -> {metres, detail:[{pc, m, methode}], plan, patron}  (rapide : aperçu, un peu plus large)
   Calcul.prix(metres, tissu, modele, atelier) -> {tissu, facon, total, client} */
(function (root) {
  'use strict';
  const C = root.Catalogue, S = root.Store, num = C.num;

  function contexte(cmd) {
    const modele = S.get('modeles', cmd.modele), type = modele && C.TYPES.find(t => t.id === modele.type);
    const ms = cmd.mesure ? S.get('mesures', cmd.mesure) : null;
    const ais = {taille: 0, bassin: 0, ...(modele && modele.aisances || {}), ...(cmd.aisances || {})};
    return {cmd, modele, type, pcs: type ? type.pc : [], prise: ms, mes: ms ? ms.v : {}, ais, client: S.get('clients', cmd.client)};
  }
  function mesuresOk(ctx, pc) {
    return !C.controles(ctx.mes, [pc]).some(x => x.manque || x.grave);
  }
  function patronPantalon(ctx) {
    if (!root.Patron || !ctx.pcs.includes('p') || !mesuresOk(ctx, 'p')) return null;
    const m = ctx.mes;
    return root.Patron.pantalon({taille: num(m.taille) + (+ctx.ais.taille || 0), bassin: num(m.bassin) + (+ctx.ais.bassin || 0), pantalon: num(m.pantalon), entrejambe: num(m.entrejambe), cuisse: num(m.cuisse)},
      {...C.optionsPantalon(ctx.cmd.options, ctx.modele, m), couture: S.d.atelier.couture || 1, ...(ctx.cmd.patronOpts || {})});
  }
  function patronVeste(ctx) {
    if (!root.Patron || !root.Patron.veste || !ctx.pcs.includes('v') || !mesuresOk(ctx, 'v')) return null;
    return root.Patron.veste(ctx.mes, {...C.optionsVeste(ctx.cmd.options, ctx.modele), couture: S.d.atelier.couture || 1, ...(ctx.cmd.patronVeste || {})});
  }
  const cache = new Map();
  function metrage(ctx, tissu, at = S.d.atelier, rapide = false) {
    const detail = [];
    let plan = null, patron = null;
    for (const pc of ctx.pcs) {
      if (pc === 'p') {
        patron = patronPantalon(ctx);
        if (patron) {
          const opts = {laize: tissu.laize, sens: !!tissu.sens, raccord: +tissu.raccord || 0, marge: at.marge ?? 10, lisiere: at.lisiere ?? 1, rapide};
          const key = JSON.stringify([ctx.mes, ctx.ais, ctx.cmd.options, ctx.cmd.patronOpts, ctx.modele.id, opts, at.couture]);
          plan = cache.get(key);
          if (!plan) { plan = root.Metrage.placer(root.Metrage.piecesPantalon(patron), opts); cache.set(key, plan); }
          detail.push({pc, m: plan.metres, methode: 'placement'});
          continue;
        }
      }
      let m = C.estimation(pc, ctx.mes, tissu.laize);
      if (+tissu.raccord) m += pc === 'g' ? .1 : .2;
      if (tissu.sens) m += .1;
      detail.push({pc, m: Math.round(m * 10) / 10, methode: 'estimation'});
    }
    const metres = Math.round(detail.reduce((s, x) => s + x.m, 0) * 10) / 10;
    return {metres, detail, plan, patron};
  }
  // options payantes (boutonnières fonctionnelles, coudières, monogramme…) : ajoutées à la façon
  function prix(metres, tissu, modele, at = S.d.atelier, opts = null) {
    const t = Math.round(metres * (tissu ? +tissu.prixVente || 0 : 0)), o = C.supplement(opts || {}), f = (+(modele && modele.facon) || 0) + o;
    return {tissu: t, facon: f, options: o, total: t + f, client: at.prixClient === 'tissu' ? t + o : t + f};
  }
  root.Calcul = {contexte, mesuresOk, patronPantalon, patronVeste, metrage, prix};
})(typeof window !== 'undefined' ? window : globalThis);
