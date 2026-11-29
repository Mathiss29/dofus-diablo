"""Textures des cartes en <gfx>.png (pour TEXDIR de world_export.py), seulement celles que les cartes demandent.

Usage : python3 trous/tex.py <dossier des map_<id>.json> <dossier des bundles mapgfx_1x_*> <sortie>
Lit les Texture2D par leur nom (= gfxId) dans chaque bundle : trouve aussi les petits gfx de sol que le catalogue rate.
"""
import glob, json, os, sys, warnings
warnings.filterwarnings('ignore')
import UnityPy
UnityPy.config.FALLBACK_UNITY_VERSION = "6000.3.16f1"
cartes, tdir, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
need = set()
for f in glob.glob(f'{cartes}/map_*.json'):
    r = json.load(open(f)); md = r['mapData']
    R = {q['rid']: q.get('data') for q in r.get('references', {}).get('RefIds', [])}
    ies = [R[e['rid']] for e in md.get('interactiveElements', []) if R.get(e['rid']) and 'gfxId' in R[e['rid']]]
    for k in ('backgroundElements', 'sortableElements'): need |= {e['gfxId'] for e in md[k]}
    need |= {e['gfxId'] for e in ies}
need -= {int(f[:-4]) for f in os.listdir(out) if f.endswith('.png')}
print('à sortir', len(need))
for b in sorted(glob.glob(f'{tdir}/mapgfx_*.bundle')):
    n = 0
    for o in UnityPy.load(b).objects:
        if o.type.name != 'Texture2D': continue
        d = o.read()
        if d.m_Name.isdigit() and int(d.m_Name) in need:
            d.image.save(f'{out}/{d.m_Name}.png'); need.discard(int(d.m_Name)); n += 1
    print(os.path.basename(b), n, flush=True)
print('introuvables', len(need), sorted(need)[:40])
