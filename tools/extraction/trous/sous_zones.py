"""Sous-zones des trous comblés (29 nov. 2026, cartes manquantes jusqu'au niveau 90) -> zones.json astrub.open.subareas.

Usage : python3 trous/sous_zones.py <dossier des tables data_dump (subareas, monsters)> <fr.bin>
Comme regions06/sous_zones.py : monstres officiels de chaque sous-zone, hors archimonstres et hors monstres de plus de 25 niveaux
au-dessus de la sous-zone. Drapeau de la région voisine : v06 (public) pour Cania, Abraknydes, Koalaks et Moon, v07 (partie de test)
pour Otomaï.
"""
import json, os, sys
ICI = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(ICI, '..', '..', '..')
sys.path.insert(0, os.path.join(ICI, '..'))
from monster_spells import table  # noqa: E402
from i18n import load  # noqa: E402
D, FR = sys.argv[1], sys.argv[2]
T = load(FR); SA = table(D, 'subareas'); MO = table(D, 'monsters')
archi = {int(m.get('correspondingMiniBossId') or 0) for m in MO.values()}
M = json.load(open(f'{R}/src/data/monsters.json'))
par_id = {}
for k, v in M.items():
    if v.get('dofusId') and not v.get('archiDe') and not v.get('boss') and not k.startswith('archi_'): par_id.setdefault(v['dofusId'], k)
# sous-zone : (région affichée, drapeau)
SOUS = {68: ('Cania', 'v06'), 54: ('Cania', 'v06'), 56: ('Cania', 'v06'), 169: ('Forêt des Abraknydes', 'v06'),
        232: ('Montagne des Koalaks', 'v06'), 182: ('Montagne des Koalaks', 'v06'), 165: ('Île de Moon', 'v06'), 167: ('Île de Moon', 'v06'),
        453: ("Île d'Otomaï", 'v07'), 465: ("Île d'Otomaï", 'v07')}
EXCLUS = {'poutch_ingball', 'coffre_malveillant'}
Z = json.load(open(f'{R}/src/data/zones.json')); subs = Z['astrub']['open']['subareas']
for sid, (region, drap) in SOUS.items():
    sa = SA[sid]; mons = []
    for i in sa['monsters']:
        if i in archi or i not in MO or MO[i]['grades'][0]['level'] > sa['level'] + 25: continue
        k = par_id.get(i)
        if k in EXCLUS: continue
        if k and k not in mons: mons.append(k)
        elif not k: print('  manque', i, T(int(MO[i]['nameId'])))
    subs[str(sid)] = {**subs.get(str(sid), {}), 'name': T(int(sa['nameId'])), 'level': sa['level'], 'monsters': mons,
                      'groupsPerMap': 2 if mons else 0, 'groupSize': [3, 6], drap: True, 'region': region}
    print(sid, subs[str(sid)]['name'], sa['level'], drap, mons)
open(f'{R}/src/data/zones.json', 'w').write(json.dumps(Z, ensure_ascii=False, indent=1) + '\n')
