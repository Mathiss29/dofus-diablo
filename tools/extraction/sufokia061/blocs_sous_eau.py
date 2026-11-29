"""Blocs sous l'eau de Sufokia (bug « cubes turquoise », 29 nov. 2026).

Dans Dofus, les blocs immergés de la cité (gfx animés : léger va-et-vient, amplitude 17,2) sont des éléments du sol dessinés
AVANT les blocs de pierre et les passerelles : ceux-ci les recouvrent, on ne les voit que dans l'eau. world_export.py les sortait
dans la couche d'eau animée (g = 1), posée au-dessus de tout le sol : ils passaient par-dessus les quais et les ponts.
Ici on les remet DANS le sol, sous ce qui n'est pas de l'eau (pierre, bois, mousse restent devant), puis on les retire du décor.

Usage : python3 blocs_sous_eau.py <public/assets/mondes/astrub> <dossier des webp actuels (sol_*, decor_p*)> <sortie des nouveaux sol_*.webp>
Puis copier les sols dans le dossier du monde et lancer node tools/hebergement/envoi.mjs.
"""
import json, os, sys
import numpy as np
from PIL import Image

D, SRC, OUT = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/'), sys.argv[3].rstrip('/')
os.makedirs(OUT, exist_ok=True)
monde = json.load(open(f'{D}/monde.json'))
reg_p = f'{D}/region_baie_de_sufokia.json'; reg = json.load(open(reg_p))
maps = {m['tag']: m for m in monde['maps'] if m.get('r') == 'baie_de_sufokia'}

def bloc(e):
    """Bloc immergé : couche d'eau animée (g) au va-et-vient lent et ample."""
    return e.get('g') and e.get('t') and e['t'][2] >= 17

pages, atlas = {}, {}
def image(e):
    p = e['p']
    if p not in pages:
        pages[p] = json.load(open(f'{D}/decor_p{p}.json'))['frames']
        atlas[p] = Image.open(f'{SRC}/decor_p{p}.webp').convert('RGBA')
    f = pages[p][e['f']]; fr, ss, src = f['frame'], f['spriteSourceSize'], f['sourceSize']; z = e.get('z', 1)
    im = atlas[p].crop((fr['x'], fr['y'], fr['x'] + fr['w'], fr['y'] + fr['h']))
    if z != 1: im = im.resize((max(1, round(fr['w'] * z)), max(1, round(fr['h'] * z))), Image.LANCZOS)
    return im, e['x'] - src['w'] * z / 2 + ss['x'] * z, e['y'] - src['h'] * z / 2 + ss['y'] * z

# les originaux seulement (« h » = recopie d'un débord sur la carte du joueur), dans l'ordre d'origine
blocs = [(t, e) for t, l in reg.items() for e in l if bloc(e) and not e.get('h')]
print(len(blocs), 'blocs immergés,', sum(1 for l in reg.values() for e in l if bloc(e)), 'avec les recopies')
ims = [image(e) for _, e in sorted(blocs, key=lambda b: (b[1]['y'], b[1].get('o', 0)))]

for tag, m in sorted(maps.items()):
    s = m['sol']; x0, y0 = s['x'], s['y']
    sol = Image.open(f'{SRC}/sol_{tag}.webp').convert('RGBA')
    dessous = Image.new('RGBA', sol.size); n = 0
    for im, ex, ey in ims:
        if ex + im.width < x0 or ey + im.height < y0 or ex > x0 + sol.width or ey > y0 + sol.height: continue
        dessous.alpha_composite(im, (round(ex - x0), round(ey - y0))) if ex >= x0 and ey >= y0 else dessous.paste(im, (round(ex - x0), round(ey - y0)), im)
        n += 1
    if not n: continue
    a = np.asarray(sol).astype(np.float32); b = np.asarray(dessous).astype(np.float32)
    # « de l'eau » : bleu franc (la mer, le dégradé sous les blocs). Pierre, bois et mousse (jaunes, bruns, verts) restent devant.
    r, g, bl = a[..., 0], a[..., 1], a[..., 2]
    eau = np.clip((bl - np.maximum(r, g) - 25) / 45, 0, 1) * (a[..., 3] / 255)
    k = (b[..., 3:4] / 255) * eau[..., None]
    a[..., :3] = a[..., :3] * (1 - k) + b[..., :3] * k
    Image.fromarray(a.round().astype(np.uint8), 'RGBA').save(f'{OUT}/sol_{tag}.webp', 'WEBP', quality=80, method=6)
    print(tag, n, 'blocs')

for t in reg: reg[t] = [e for e in reg[t] if not bloc(e)]
open(reg_p, 'w').write(json.dumps(reg, ensure_ascii=False, separators=(',', ':')))
