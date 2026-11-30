# enclos_annexe.py : porte de l'enclos dans chaque thème du Havre-Sac (« Enclos : 1A »).
# L'annexe est une vraie salle d'enclos de Dofus 3 (carte 121111049, bundle mapdata_assets_world_462 : 144 cases « farmCell »),
# exportée une fois comme monde « enclos » :
#   echo '{"0,0": [121111049, 851]}' > liste.json
#   python3 world_export.py liste.json <dossier avec map_121111049.json> cache-dofus/astrub/textures-1x public/assets/mondes/enclos
#   puis "inside": 1 sur sa carte dans monde.json (une salle : fond noir, comme le Havre-Sac)
# Ce script choisit, dans chaque thème exporté (public/assets/mondes/<monde>/monde.json), la case de la porte : une case marchable
# au fond de la pièce (rangée la plus haute), loin de l'arche, du coffre, du Poutch et de l'établi, qu'on peut atteindre depuis
# l'arrivée. Écrit `enclos` dans src/data/havresac_themes.json, la porte du thème offert (Mercenaire) et la zone « enclos » dans zones.json.
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
P = os.path.join(R, 'src/data/havresac_themes.json')
Z = os.path.join(R, 'src/data/zones.json')
D = json.load(open(P)); zones = json.load(open(Z))
pos = lambda c: (c % 14 * 2 + (c // 14) % 2, c // 14)   # en demi-cases
def dist(a, b): (x1, y1), (x2, y2) = pos(a), pos(b); return ((x1 - x2) ** 2 + (y1 - y2) ** 2) ** .5
def voisines(c):
    r, k = divmod(c, 14); o = r % 2
    for dr, dk in ((-1, k - 1 + o), (-1, k + o), (1, k - 1 + o), (1, k + o)):
        rr = r + dr
        if 0 <= rr < 40 and 0 <= dk < 14: yield rr * 14 + dk

def porte(t):
    f = os.path.join(R, 'public/assets/mondes', t['monde'], 'monde.json')
    if not os.path.exists(f): return None
    mov = json.load(open(f))['mov']
    ok = lambda c: mov[c] == '1'
    vu, file = {t['arrivee']}, [t['arrivee']]
    while file:
        c = file.pop()
        for n in voisines(c):
            if n not in vu and ok(n): vu.add(n); file.append(n)
    loin = [(t['arche'] + 70, 6), (t['arrivee'], 4)] + [(t[k], 3) for k in ('coffre', 'poutch', 'etabli') if t.get(k) is not None]
    cand = [c for c in vu if all(dist(c, a) >= d for a, d in loin)]
    # au fond : la rangée la plus haute, puis le plus près du milieu de la pièce (porte bien en vue)
    mx = sum(pos(c)[0] for c in vu) / len(vu)
    return min(cand, key=lambda c: (pos(c)[1], abs(pos(c)[0] - mx))) if cand else None

# l'annexe : arrivée près de l'escalier (à gauche), parc = les cases d'enclos officielles (farmCell), objets du Bricoleur dans le parc
CARTE = os.environ.get('CARTE', '/tmp/claude-0/hs/cartes_enclos/map_121111049.json')
md = json.load(open(CARTE))['mapData']
parc = [i for i, c in enumerate(md['cellsData']) if c.get('farmCell') and c.get('mov')]
ENCLOS = {'name': 'Enclos du Havre-Sac', 'level': 1, 'open': {
    'world': 'enclos', 'start': [0, 0], 'aggro': 0, 'leash': 0, 'respawn': 60, 'checkpoints': [], 'subareas': {},
    'havreSac': {'arrivee': 322, 'annexe': True, 'parc': parc, 'objets': {'mangeoire': 243, 'abri': 303, 'arene': 424}},
    # b = -1 : on revient devant la porte de l'enclos du thème posé (World.arriver)
    'portes': [{'nom': 'Havre-Sac', 'a': ['0_0', 294], 'zone': 'havresac', 'b': ['0_0', -1], 'marque': True}]}}
n = 0
for t in D['themes']:
    if t.get('absent') or not t.get('monde'): continue
    c = porte(t)
    if c is None: print('pas de porte :', t['nom']); continue
    t['enclos'] = c; n += 1
    if t['id'] == D['defaut']: defaut = c
json.dump(D, open(P, 'w'), ensure_ascii=False, indent=1); open(P, 'a').write('\n')
# zones.json est mis en forme à la main par endroits : on n'insère que les deux blocs, sans réécrire le reste
txt = open(Z).read()
bloc = lambda o, n: json.dumps(o, ensure_ascii=False, indent=1).replace('\n', '\n' + ' ' * n)
if '"enclos": {' not in txt:
    i = txt.index('"havresac": {'); j = txt.index('\n },\n', i); fin = txt.rindex('\n  }', i, j)
    porteSac = {'nom': 'Enclos du Havre-Sac', 'a': ['0_0', defaut], 'zone': 'enclos', 'b': ['0_0', ENCLOS['open']['havreSac']['arrivee']], 'marque': True, 'v07': True}
    txt = txt[:fin] + ',\n   "portes": [\n    ' + bloc(porteSac, 4) + '\n   ]' + txt[fin:j] + '\n },\n "enclos": ' + bloc(ENCLOS, 1) + txt[j + 3:]
    json.loads(txt); open(Z, 'w').write(txt)
print(n, 'portes')
