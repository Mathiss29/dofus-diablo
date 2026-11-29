"""Perso assis sur sa monture, comme Dofus 3 (fil « Afficher le perso sur sa monture », 29 nov. 2026).

python cavalier_export.py <dossier Bones> [sortie squelette]
  Bones : bones_assets_bone_2.bundle (squelette officiel du cavalier : AnimStatique_0..6, pose assise),
          bones_assets_bone_639.bundle (Dragodinde) et bones_assets_bone_3588.bundle (Muldo), copiés de Characters/Bones du PC
          (copie dans /mnt/project-files/cache-dofus/montures/).

1. Ajoute à chaque anims_<classe>.json l'animation `AnimCavalier_<o>` (diagonales 1 et 5 comme les planches de monture ; les images du squelette 2, mêmes nœuds que le perso :
   le corps et la tête de chaque classe s'y posent comme sur les autres animations).
2. Écrit src/data/montures_selles.json : pour chaque famille et chaque animation de la planche (repos, course, diagonales 1 et 5),
   la position du nœud officiel `carried_2_0` (point d'attache du cavalier, catégorie 2 = MOUNT_DRIVER) à chaque image,
   en unités du squelette (x vers la droite, y vers le haut, depuis le pied de la monture).
Les planches de monture sont coupées à ce même nœud (montures_export.py, COUPE=carried_2_0) : ce qui est dessiné après lui
(cou et tête de face, queue de dos...) passe devant le cavalier.
"""
import glob, json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
from anim_parse import parse  # noqa: E402

bones = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(R, 'public/assets/sprites/squelette')
MAXN = 32   # comme squelette_export.py
NOEUD = 'carried_2_0'


def dump(bone):
    d = tempfile.mkdtemp()
    subprocess.run([sys.executable, os.path.join(HERE, 'b_dump.py'), os.path.join(bones, f'bones_assets_bone_{bone}.bundle'), d], check=True, capture_output=True)
    mbs = [json.load(open(f)) for f in glob.glob(d + '/mb_*.json')]
    return d, [m for m in mbs if 'exposedNodeNames' in m][0]


def etats(raw):
    """Images d'une animation : pour chaque image, les enregistrements dans l'ordre de dessin, état cumulé."""
    a = parse(raw); state = {}; frames = []
    for fr in a['frames']:
        for r in fr:
            s = state.setdefault(r['idx'], {'sym': -1, 'cus': -1, 'm': [1, 0, 0, 0, 1, 0], 'alpha': 127, 'mul': [127] * 4})
            if 'sym' in r: s['sym'] = r['sym']; s['cus'] = r['par']
            if r['fl'] & 2: s['alpha'] = r['alpha']
            if 'mul' in r: s['mul'] = list(r['mul'])
            if 'm' in r: s['m'] = list(r['m'])
        frames.append([dict(state[k]) for k in sorted(state)])
    return frames


# --- 1. Animations du cavalier -----------------------------------------------------------------------------------
d, m = dump(2)
ex = m['exposedNodeNames']
cav = {}
for f in sorted(glob.glob(d + '/ta_2_AnimStatique_[15].bin')):
    o = f.rsplit('_', 1)[1][:-4]
    frames = []
    for img in etats(open(f, 'rb').read()):
        draws = []
        for s in img:
            if not 0 <= s['cus'] < len(ex) or ex[s['cus']].startswith('carried_'): continue
            mm = s['m']
            draws.append([ex[s['cus']], round(mm[0], 4), round(mm[1], 4), round(mm[2], 2), round(mm[3], 4), round(mm[4], 4), round(mm[5], 2), s['alpha'], *s['mul']])
        frames.append(draws)
    F = len(frames); nb = min(MAXN, F)
    cav[f'AnimCavalier_{o}'] = [frames[min(F - 1, (k * F) // nb)] for k in range(nb)]
print('cavalier', {k: len(v) for k, v in cav.items()})
for fa in sorted(glob.glob(os.path.join(out, 'anims_*.json'))):
    P = json.load(open(fa)); nk = {n: i for i, n in enumerate(P['noeuds'])}
    manque = set()
    for k, frames in cav.items():
        img = []
        for fr in frames:
            l = []
            for nm, *rest in fr:
                if nm not in nk: manque.add(nm); continue   # nœud qu'aucun skin de la classe ne remplit
                l.append([-1, nk[nm], *rest])
            img.append(l)
        P['anims'][k] = img
    json.dump(P, open(fa, 'w'), separators=(',', ':'))
    print(os.path.basename(fa), 'sans', len(manque), 'nœuds', sorted(manque)[:8])

# --- 2. Point d'attache sur les montures -------------------------------------------------------------------------
selles = {}
for fam, bone in (('dragodinde', 639), ('muldo', 3588)):
    d, m = dump(bone)
    ci = m['exposedNodeNames'].index(NOEUD)
    selles[fam] = {}
    for a in ('AnimStatique_1', 'AnimStatique_5', 'AnimCourse_1', 'AnimCourse_5'):
        pts = []
        for img in etats(open(os.path.join(d, f'ta_{bone}_{a}.bin'), 'rb').read()):
            s = next((s for s in img if s['cus'] == ci), None)
            pts.append([round(s['m'][2], 1), round(s['m'][5], 1)] if s else [0, 0])
        selles[fam][a] = pts
json.dump({'_': f'Fait par tools/extraction/cavalier_export.py : nœud officiel {NOEUD} (cavalier) de chaque image, unités du squelette, y vers le haut.',
           **selles}, open(os.path.join(R, 'src/data/montures_selles.json'), 'w'), separators=(',', ':'))
print('selles', {f: {a: len(v) for a, v in s.items()} for f, s in selles.items()})
