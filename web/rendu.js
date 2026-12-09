// Triza — photo réaliste du costume configuré, générée par IA (OpenAI, Google Gemini ou Cloudflare).
// La photo du tissu sert d'image de référence ; les options deviennent une description précise.
// Chaque image est gardée en base : une même configuration n'est jamais payée deux fois.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MODELE = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1';
const QUALITE = process.env.RENDU_QUALITE || 'medium';
const QUOTA = +process.env.RENDU_QUOTA_JOUR || 40; // nouvelles images par atelier et par jour

const PIECES = {
  '2p': 'a bespoke two-piece suit (jacket and matching trousers)',
  '3p': 'a bespoke three-piece suit (jacket, matching waistcoat and matching trousers)',
  veste: 'a bespoke sport jacket, worn with plain charcoal wool trousers',
  gilet: 'a bespoke waistcoat worn over a white long-sleeve dress shirt, with matching trousers, no jacket',
  pantalon: 'bespoke tailored trousers worn with a tucked-in white dress shirt, no jacket'
};
const EN = {
  revers: {'Cranté': 'notch lapels', 'En pointe': 'peak lapels', 'Châle': 'shawl collar'},
  lrevers: {'Standard': 'medium-width lapels (8 cm)', 'Étroit': 'narrow lapels (6 cm)', 'Large': 'wide lapels (10 cm)'},
  boutons: {'1 bouton': 'single-breasted, one button', '2 boutons': 'single-breasted, two buttons', '3 boutons': 'single-breasted, three buttons', 'Croisé 6×2': 'double-breasted six-on-two'},
  poches: {'Passepoilées à rabat': 'flap hip pockets', 'Passepoilées': 'jetted hip pockets without flaps', 'Plaquées': 'patch hip pockets'},
  ppoitrine: {'Passepoilée': 'welt breast pocket', 'Plaquée': 'patch breast pocket', 'Sans': 'no breast pocket'},
  pticket: {'Avec': 'a small ticket pocket above the right hip pocket'},
  epaules: {'Structurées': 'structured padded shoulders', 'Naturelles': 'natural soft shoulders', 'Sans épaulette': 'unpadded Neapolitan shoulders'},
  fentes: {'Deux fentes': 'double side vents', 'Une fente': 'single centre vent', 'Sans fente': 'no vent'},
  manchebt: {'4 boutons': 'four buttons on each cuff', '3 boutons': 'three buttons on each cuff', '4 boutonnières fonctionnelles': 'four working buttonholes on each cuff, last one left open'},
  btcouleur: {'Corne noire': 'black horn buttons', 'Corne brune': 'brown horn buttons', 'Nacre': 'mother-of-pearl buttons', 'Métal doré': 'gold metal buttons'},
  boutonniere: {'Bordeaux': 'a burgundy-thread lapel buttonhole', 'Moutarde': 'a mustard-thread lapel buttonhole', 'Blanche': 'a white-thread lapel buttonhole'},
  surpiq: {'Visibles': 'visible pick stitching along lapels and edges'},
  coudieres: {'Daim brun': 'brown suede elbow patches', 'Daim gris': 'grey suede elbow patches'},
  doublure: {'Bordeaux': 'burgundy lining', 'Moutarde': 'mustard lining', 'Bleu nuit': 'midnight blue lining', 'Gris perle': 'pearl grey lining', 'Paisley': 'paisley lining'},
  gboutons: {'5 boutons': 'five-button waistcoat', '6 boutons': 'six-button waistcoat'},
  gdos: {'Doublure satinée': 'waistcoat back in satin lining', 'Même tissu': 'waistcoat back in the same fabric'},
  pinces: {'Sans pince': 'flat-front trousers', 'Une pince': 'single-pleated trousers', 'Deux pinces': 'double-pleated trousers'},
  ppoches: {'Italiennes': 'slanted side pockets', 'Droites': 'straight side seam pockets'},
  bas: {'Sans revers': 'plain hems with a slight break', 'Revers 4 cm': '4 cm turn-ups (cuffs) at the hem'},
  ceinture: {'Passants': 'belt loops', 'Pattes de serrage': 'side adjusters instead of belt loops', 'Boutons de bretelles': 'brace buttons'},
  parriere: {'Deux': 'two back welt pockets', 'Une': 'one back welt pocket', 'Sans': 'no back pockets'}
};
const MOTIF = {uni: 'solid', 'rayé': 'striped', carreaux: 'checked', 'chevrons': 'herringbone'};

function description(modele, options, tissu, dos) {
  const type = PIECES[modele.type] ? modele.type : '2p', o = options || {};
  const veste = ['2p', '3p', 'veste'].includes(type), gilet = ['3p', 'gilet'].includes(type);
  const det = [];
  const ajoute = (k, pc) => { if (pc && EN[k] && EN[k][o[k]]) det.push(EN[k][o[k]]); };
  if (veste) {
    if (modele.smoking) det.push('tuxedo with black satin-faced lapels, worn with a black bow tie instead of a necktie');
    ['boutons', 'revers', 'lrevers', 'epaules', 'poches', 'ppoitrine', 'pticket', 'manchebt', 'btcouleur', 'boutonniere', 'surpiq'].forEach(k => ajoute(k, 1));
    if (modele.coupe === 'Cintrée') det.push('slim, waist-suppressed fit'); else if (modele.coupe) det.push('classic fit');
    if (dos) ['fentes', 'coudieres'].forEach(k => ajoute(k, 1));
  }
  if (gilet) { ajoute('gboutons', 1); if (dos && type === 'gilet') ajoute('gdos', 1); }
  if (type !== 'veste') { ['pinces', 'ppoches', 'bas', 'ceinture'].forEach(k => ajoute(k, 1)); if (dos) ajoute('parriere', 1); }
  const t = tissu || {};
  const COUL = {bleu: 'navy blue', gris: 'grey', noir: 'black', brun: 'brown', beige: 'beige', rouge: 'burgundy', vert: 'green', blanc: 'ivory'};
  const nom = (t.nom || '').toLowerCase(), MAT = [[/flanelle/, 'wool flannel'], [/lin\b/, 'linen'], [/tweed/, 'tweed'], [/velours/, 'velvet'], [/coton/, 'cotton'], [/soie/, 'silk'], [/cachemire/, 'cashmere'], [/laine|super/, 'fine worsted wool']];
  const DESS = [[/prince de galles|galles/, 'glen check (Prince of Wales check)'], [/tennis|craie/, 'chalk stripe'], [/fines? rayures|rayure/, 'pinstripe'], [/chevron/, 'herringbone'], [/pied.de.poule/, 'houndstooth'], [/poudre|grain/, 'fine textured weave']];
  const mat = (MAT.find(([r]) => r.test(nom + ' ' + (t.composition || '').toLowerCase())) || [])[1] || '';
  const dess = (DESS.find(([r]) => r.test(nom)) || [])[1] || MOTIF[t.motif] || '';
  const teinte = /anthracite|charbon/.test(nom) ? 'charcoal grey' : /camel/.test(nom) ? 'camel' : /marine/.test(nom) ? 'navy blue' : COUL[(t.couleur || '').toLowerCase()] || '';
  const etoffe = [teinte, dess, mat].filter(Boolean).join(' ');
  return [
    'Photorealistic full-length studio fashion photograph for a bespoke tailor\'s website.',
    `A well-groomed man in his early thirties, short brown hair, ${dos ? 'seen from directly behind, standing straight, arms relaxed, showing the back of the garment' : 'standing straight facing the camera, arms relaxed at his sides, neutral confident expression'}.`,
    `He wears ${PIECES[type]}.`,
    t.photo ? `The garment fabric must exactly match the fabric swatch in the reference image: same colour, same weave, same pattern at a realistic scale${etoffe ? ` — a ${etoffe} cloth` : ''}.` : (etoffe ? `The suit fabric is a ${etoffe} cloth, with realistic texture and pattern scale; jacket, trousers and waistcoat in exactly the same cloth.` : ''),
    det.length ? 'Tailoring details: ' + det.join('; ') + '.' : '',
    modele.smoking ? 'Crisp white dress shirt, black patent shoes.' : 'Crisp white dress shirt, plain blue silk tie, dark brown leather oxford shoes.',
    'Whole figure visible from head to shoes, centred, light warm-grey seamless studio background, soft diffused lighting, sharp focus on the fabric texture, natural drape and realistic folds, impeccable fit.',
    'No text, no logo, no watermark, no other people.'
  ].filter(Boolean).join(' ');
}

module.exports = function installer({route, q, envoyer, erreur, json, WWW}) {
  q(`create table if not exists faty_rendus (hash text primary key, atelier_id text, mime text not null, data bytea not null, cree timestamptz not null default now())`)
    .catch(e => console.error('Table des rendus :', e.message));

  async function photoTissu(atelierId, photo) {
    if (!photo) return null;
    const m = /^fab\/([a-z0-9_-]+)\.jpg$/i.exec(photo);
    if (m) { try { return {data: fs.readFileSync(path.join(WWW, 'fab', m[1] + '.jpg')), mime: 'image/jpeg'}; } catch (e) { return null; } }
    if (/^[A-Za-z0-9_-]{1,64}$/.test(photo)) {
      const r = await q('select mime, data from faty_photos where atelier_id = $1 and cle = $2', [atelierId, photo]);
      if (r.rowCount) return {data: r.rows[0].data, mime: r.rows[0].mime};
    }
    return null;
  }

  // ---------- les services de génération ----------
  // OpenAI (payant), Google Gemini (clé gratuite sur aistudio.google.com), Cloudflare Workers AI (compte gratuit).
  // Le premier dont la clé est présente est utilisé ; RENDU_SERVICE=openai|gemini|cloudflare pour forcer.
  const SERVICES = {
    openai: {nom: 'OpenAI', pret: () => !!process.env.OPENAI_API_KEY, ref: true, version: () => MODELE + '/' + QUALITE,
      async generer(prompt, ref) {
        const cle = process.env.OPENAI_API_KEY; let r;
        if (ref) {
          const fd = new FormData();
          fd.append('model', MODELE); fd.append('prompt', prompt); fd.append('size', '1024x1536'); fd.append('quality', QUALITE); fd.append('n', '1'); fd.append('output_format', 'jpeg'); fd.append('output_compression', '85');
          fd.append('image[]', new Blob([ref.data], {type: ref.mime}), 'tissu.' + (ref.mime === 'image/png' ? 'png' : ref.mime === 'image/webp' ? 'webp' : 'jpg'));
          r = await fetch('https://api.openai.com/v1/images/edits', {method: 'POST', headers: {Authorization: 'Bearer ' + cle}, body: fd});
        } else r = await fetch('https://api.openai.com/v1/images/generations', {method: 'POST', headers: {Authorization: 'Bearer ' + cle, 'Content-Type': 'application/json'},
          body: JSON.stringify({model: MODELE, prompt, size: '1024x1536', quality: QUALITE, n: 1, output_format: 'jpeg', output_compression: 85})});
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error((j.error && j.error.message) || ('OpenAI ' + r.status)), {statut: r.status});
        const b64 = j.data && j.data[0] && j.data[0].b64_json; if (!b64) throw new Error('Réponse OpenAI sans image.');
        return {data: Buffer.from(b64, 'base64'), mime: 'image/jpeg'};
      }},
    gemini: {nom: 'Google Gemini', pret: () => !!process.env.GEMINI_API_KEY, ref: true, version: () => process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image',
      async generer(prompt, ref) {
        const modele = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
        const parts = [{text: prompt + ' Portrait orientation, 2:3.'}];
        if (ref) parts.push({inline_data: {mime_type: ref.mime, data: ref.data.toString('base64')}});
        const corps = c => JSON.stringify({contents: [{role: 'user', parts}], generationConfig: c});
        const appel = c => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`,
          {method: 'POST', headers: {'x-goog-api-key': process.env.GEMINI_API_KEY, 'Content-Type': 'application/json'}, body: corps(c)});
        let r = await appel({responseModalities: ['IMAGE'], imageConfig: {aspectRatio: '2:3'}});
        if (r.status === 400) r = await appel({responseModalities: ['TEXT', 'IMAGE']}); // anciens modèles : sans format d'image
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error((j.error && j.error.message) || ('Gemini ' + r.status)), {statut: r.status});
        const p = ((((j.candidates || [])[0] || {}).content || {}).parts || []).find(x => x.inlineData || x.inline_data);
        if (!p) throw Object.assign(new Error('Gemini n\'a pas rendu d\'image' + (j.promptFeedback && j.promptFeedback.blockReason ? ' (' + j.promptFeedback.blockReason + ')' : '') + '.'), {statut: 400});
        const d = p.inlineData || p.inline_data;
        return {data: Buffer.from(d.data, 'base64'), mime: d.mimeType || d.mime_type || 'image/png'};
      }},
    cloudflare: {nom: 'Cloudflare', pret: () => !!(process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID), ref: false, version: () => 'flux-1-schnell',
      async generer(prompt) {
        const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID)}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
          {method: 'POST', headers: {Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json'}, body: JSON.stringify({prompt: prompt.slice(0, 2000), steps: 8})});
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.result || !j.result.image) throw Object.assign(new Error(((j.errors || [])[0] || {}).message || ('Cloudflare ' + r.status)), {statut: r.status === 200 ? 400 : r.status});
        return {data: Buffer.from(j.result.image, 'base64'), mime: 'image/jpeg'};
      }}
  };
  // services prêts, dans l'ordre ; un service qui refuse (quota, clé) est mis de côté une heure et le suivant prend le relais
  const pause = new Map();
  const services = () => { const f = String(process.env.RENDU_SERVICE || '').toLowerCase(), l = Object.values(SERVICES).filter(x => x.pret() && !(pause.get(x.nom) > Date.now()));
    return f && SERVICES[f] && l.includes(SERVICES[f]) ? [SERVICES[f], ...l.filter(x => x !== SERVICES[f])] : l; };

  // Une seule génération à la fois pour une même configuration
  const enCours = new Map();

  route('POST', /^\/api\/rendu$/, async (req, res, u) => {
    const liste = services();
    if (!liste.length) return erreur(res, 503, Object.values(SERVICES).some(x => x.pret()) ? 'Les services de photo ont atteint leur limite pour le moment. Réessayez dans une heure.' : 'La photo réaliste n\'est pas encore activée sur ce serveur (aucune clé de service d\'images).');
    const {modele = {}, options = {}, tissu = null, dos = false} = await json(req, 50e3);
    const essais = [];
    for (const sv of liste) {
      const prompt = description(modele, options, sv.ref ? tissu : (tissu && {...tissu, photo: null}), !!dos);
      const ref = sv.ref ? await photoTissu(u.atelier_id, tissu && tissu.photo) : null;
      const hash = crypto.createHash('sha256').update(JSON.stringify([sv.nom, sv.version(), prompt, ref ? crypto.createHash('sha1').update(ref.data).digest('hex') : ''])).digest('hex');
      const deja = await q('select mime, data from faty_rendus where hash = $1', [hash]);
      if (deja.rowCount) return envoyer(res, 200, {image: `data:${deja.rows[0].mime};base64,${deja.rows[0].data.toString('base64')}`, cache: true});
      essais.push({sv, prompt, ref, hash});
    }
    const n = await q(`select count(*)::int as n from faty_rendus where atelier_id = $1 and cree > now() - interval '1 day'`, [u.atelier_id]);
    if (n.rows[0].n >= QUOTA) return erreur(res, 429, `Limite de ${QUOTA} nouvelles photos par jour atteinte. Les photos déjà faites restent disponibles.`);
    let derniere;
    for (const {sv, prompt, ref, hash} of essais) {
      if (!enCours.has(hash)) enCours.set(hash, (async () => {
        const img = await sv.generer(prompt, ref);
        await q('insert into faty_rendus (hash, atelier_id, mime, data) values ($1, $2, $3, $4) on conflict do nothing', [hash, u.atelier_id, img.mime, img.data]);
        return img;
      })().finally(() => setTimeout(() => enCours.delete(hash), 1000)));
      try {
        const img = await enCours.get(hash);
        return envoyer(res, 200, {image: `data:${img.mime};base64,` + img.data.toString('base64'), service: sv.nom});
      } catch (e) {
        console.error('Rendu', sv.nom, ':', e.statut || '', e.message);
        derniere = {sv, e};
        if ([401, 403, 429].includes(e.statut)) { pause.set(sv.nom, Date.now() + 3600e3); continue; } // le service suivant prend le relais
        break;
      }
    }
    const {sv, e} = derniere;
    const msg = e.statut === 401 || e.statut === 403 ? `La clé ${sv.nom} est refusée : vérifiez-la dans les réglages du serveur.`
      : e.statut === 429 ? `Le quota de ${sv.nom} est atteint (limite gratuite ou crédit épuisé). Réessayez plus tard.`
      : e.statut === 400 ? `${sv.nom} a refusé cette demande : ` + e.message : 'La photo n\'a pas pu être générée. Réessayez.';
    erreur(res, 502, msg);
  }, {atelier: true});
};
module.exports.description = description;
