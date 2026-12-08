"""Logo Triza (proposition 1, ruqʿa) : variantes pour l'application.
usage : python3 gen_logo.py <police arabe> <police latine (Jost)> <dossier de sortie>"""
import sys, io, os
import uharfbuzz as hb, pathops
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

AR, LAT, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)

def trace(font_path, texte, features=None, var=None):
    tt = TTFont(font_path)
    buf = io.BytesIO(); tt.flavor = None; tt.save(buf)
    face = hb.Face(buf.getvalue()); font = hb.Font(face)
    if var: font.set_variations(var)
    b = hb.Buffer(); b.add_str(texte); b.guess_segment_properties()
    hb.shape(font, b, features or {})
    if var and 'fvar' in tt:
        from fontTools.varLib.instancer import instantiateVariableFont
        tt = instantiateVariableFont(tt, var)
    gs = tt.getGlyphSet(); order = tt.getGlyphOrder()
    pp = pathops.Path(); x = 0
    for info, pos in zip(b.glyph_infos, b.glyph_positions):
        tmp = pathops.Path()
        gs[order[info.codepoint]].draw(TransformPen(tmp.getPen(glyphSet=gs), (1, 0, 0, -1, x + pos.x_offset, -pos.y_offset)))
        pp.addPath(tmp); x += pos.x_advance
    pp = pathops.simplify(pp, fix_winding=True)
    pen = SVGPathPen(None); pp.draw(pen)
    return pen.getCommands(), pp.bounds

MOT, (mx0, my0, mx1, my1) = trace(AR, 'طريزة')
LATIN, (lx0, ly0, lx1, ly1) = trace(LAT, 'TRIZA', var={'wght': 420})
ENCRE, FIL, PAPIER = '#1d1c1f', 'url(#gf)', '#f7f6f4'
PAL = os.environ.get('PAL', 'bordeaux')
COUL, POINT = 'url(#gm)', ('#e3a92b' if PAL == 'bordeaux' else '#7b1e2e')

def mot(x, y, largeur, fond, piqure=FIL, ombre=True, uid='a'):
    """Le mot arabe surpiqué, posé à (x, y) sur une largeur donnée."""
    k = largeur / (mx1 - mx0); sw = 1 / k * max(largeur / 360, .45)
    tr = f'translate({x - mx0 * k:.2f} {y - my0 * k:.2f}) scale({k:.5f})'
    return k * (my1 - my0), f'''<g transform="{tr}">
    <defs><path id="m{uid}" d="{MOT}"/><clipPath id="c{uid}"><use href="#m{uid}"/></clipPath></defs>
    <use href="#m{uid}" fill="{fond}"{' filter="url(#o' + uid + ')"' if ombre else ''}/>
    <g clip-path="url(#c{uid})"><use href="#m{uid}" fill="none" stroke="{piqure}" stroke-width="{8 * sw:.1f}" stroke-dasharray="{6 * sw:.1f} {4 * sw:.1f}" stroke-linejoin="round"/>
    <use href="#m{uid}" fill="none" stroke="{fond}" stroke-width="{4.6 * sw:.1f}" stroke-linejoin="round"/></g></g>'''

def latin(cx, y, hauteur, couleur, espace):
    """« TRIZA » en tracés, lettres espacées, centré sur cx."""
    k = hauteur / (ly1 - ly0)
    # espacement : on décale chaque lettre en refaisant le tracé lettre par lettre
    parts, x, w_tot = [], 0, 0
    for ch in 'TRIZA':
        d, (a, b, c, e) = trace(LAT, ch, var={'wght': 420})
        parts.append((d, a, c)); w_tot += (c - a) * k + espace
    w_tot -= espace; x = cx - w_tot / 2; out = ''
    for d, a, c in parts:
        out += f'<path d="{d}" transform="translate({x - a * k:.2f} {y - ly0 * k:.2f}) scale({k:.5f})" fill="{couleur}"/>'
        x += (c - a) * k + espace
    return out

def aiguille(x, y, h, angle):
    return f'''<g transform="translate({x} {y}) rotate({angle})">
    <path d="M-2 0 L2 0 Q4 {h * .5:.1f} 0 {h:.1f} Q-4 {h * .5:.1f} -2 0 Z" fill="url(#aig)" stroke="#5e5b57" stroke-width=".8"/>
    <ellipse cx="0" cy="{h * .1:.1f}" rx="1.1" ry="{h * .05:.1f}" fill="{PAPIER}" stroke="#5e5b57" stroke-width=".6"/></g>'''

BORD = ('#9b2335', '#6e1423')
MOUT = ('#e8b23a', '#c98a12')
W1, W2 = (BORD, MOUT) if PAL == 'bordeaux' else (MOUT, BORD)
GM = f'<linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{W1[0]}"/><stop offset="1" stop-color="{W1[1]}"/></linearGradient>'
GF = f'<linearGradient id="gf" gradientUnits="userSpaceOnUse" x1="0" x2="600" y1="0" y2="0"><stop offset="0" stop-color="{W2[1]}"/><stop offset="1" stop-color="{W2[0]}"/></linearGradient>'
DEFS = lambda uid: f'''<defs><filter id="o{uid}" x="-5%" y="-5%" width="110%" height="125%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.2" flood-opacity=".22"/></filter>
  {GM}
  {GF}
  <linearGradient id="aig" x1="0" x2="1"><stop offset="0" stop-color="#8d8a85"/><stop offset=".5" stop-color="#e8e6e2"/><stop offset="1" stop-color="#6e6b66"/></linearGradient></defs>'''

def ecrire(nom, w, h, corps, uid):
    open(os.path.join(OUT, nom), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="Triza"><title>Triza</title>{DEFS(uid)}{corps}</svg>')

# 1) logo complet (connexion, écran du code)
hm, g = mot(120, 30, 360, COUL, piqure=POINT, uid='a')
corps = f'''<path d="M546 30 C 600 52, 575 205, 470 222 S 300 200, 230 232 S 90 250, 60 205" fill="none" stroke="{FIL}" stroke-width="3" stroke-linecap="round"/>
  <path d="M60 205 C 48 186, 66 170, 80 182" fill="none" stroke="{FIL}" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 5"/>
  {g}{aiguille(546, 8, 110, 38)}{latin(300, 262, 24, ENCRE, 16)}'''
ecrire('logo-triza.svg', 600, 300, corps, 'a')

# 2) en ligne (en-tête de l'application) : mot + aiguille + fil court
hm, g = mot(4, 4, 150, COUL, piqure=POINT, uid='b')
H2 = hm + 10
corps = f'''{g}<path d="M150 {H2 - 6:.1f} C 172 {H2 - 4:.1f}, 186 {H2 - 16:.1f}, 180 8" fill="none" stroke="{FIL}" stroke-width="1.4" stroke-linecap="round"/>{aiguille(180, 1, 40, 38)}'''
ecrire('logo-triza-ligne.svg', 200, round(H2), corps, 'b')

# 3) clair, pour le menu sombre
hm, g = mot(6, 8, 108, COUL, piqure=POINT, ombre=False, uid='c')
ecrire('logo-triza-clair.svg', 120, 8 + hm + 8, g, 'c')

# 4) icône (onglet du navigateur, écran d'accueil)
hm, g = mot(12, 0, 104, COUL, piqure=POINT, ombre=False, uid='d')
ecrire('icone-triza.svg', 128, 128, f'<rect width="128" height="128" rx="26" fill="#fff8ec"/><g transform="translate(0 {(128 - hm) / 2:.1f})">{g}</g>', 'd')
print('ok', hm)

# 5) logo complet pour fond sombre (écran du code)
hm, g = mot(120, 30, 360, COUL, piqure=POINT, ombre=False, uid='e')
corps = f'''<path d="M546 30 C 600 52, 575 205, 470 222 S 300 200, 230 232 S 90 250, 60 205" fill="none" stroke="{FIL}" stroke-width="3" stroke-linecap="round"/>
  <path d="M60 205 C 48 186, 66 170, 80 182" fill="none" stroke="{FIL}" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 5"/>
  {g}{aiguille(546, 8, 110, 38)}{latin(300, 262, 24, PAPIER, 16)}'''
ecrire('logo-triza-sombre.svg', 600, 300, corps, 'e')
