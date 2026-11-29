#!/bin/sh
# Données des trous comblés (29 nov. 2026), à relancer sur un main plus récent : monstres, archis, butin, âmes, quête de l'Ocre,
# XP, sous-zones, musiques, relevés de récoltes. Usage : sh tools/extraction/trous/contenu.sh <travail> <tables> <fr.bin> <item_assets_2x.bundle>
# <travail>/am = planches (am/pl), meta.json, planches.log, scales.txt (comme amakna04/ajout.py). looks.ts : coller am/looks.txt à la main une fois.
set -e
S=$1; T=$2; FR=$3; ICO=$4; R=$(cd "$(dirname "$0")/../../.." && pwd); cd "$R"
cp src/data/monsters.json "$S/m_avant.json"
python3 tools/extraction/amakna04/ajout.py "$S"
python3 tools/extraction/monster_spells.py "$T" "$FR" > /dev/null
python3 tools/extraction/monster_stats.py "$T" > /dev/null
garder() { python3 - "$S" <<'P'
import json, sys
S = sys.argv[1]; av = json.load(open(f'{S}/m_avant.json')); ap = json.load(open('src/data/monsters.json'))
neuf = {k for k in ap if k not in av}
json.dump({k: (ap[k] if k in neuf else av[k]) for k in ap}, open('src/data/monsters.json', 'w'), ensure_ascii=False, indent=1)
print(len(neuf), 'monstres neufs gardés')
P
}
garder
python3 tools/contenu/archimonstres.py "$T" "$FR" > /dev/null
python3 - <<'P'
import json
p = 'src/data/monsters.json'; m = json.load(open(p)); m.pop('archi_maitre_vampire', None)   # hors des trous
json.dump(m, open(p, 'w'), ensure_ascii=False, indent=1)
P
python3 tools/contenu/drops_ajout.py "$T" "$FR" | tail -1 | cut -c1-60
python3 tools/contenu/archis_ames.py "$T" "$FR" | tail -1
python3 tools/extraction/trous/sous_zones.py "$T" "$FR" > /dev/null
python3 tools/contenu/quete_ocre.py | tail -1
cp src/data/monsters.json "$S/m_avant2.json"; python3 tools/contenu/xp_monstres.py > /dev/null
python3 - "$S" <<'P'
import json, sys
S = sys.argv[1]; av0 = json.load(open(f'{S}/m_avant.json')); av = json.load(open(f'{S}/m_avant2.json')); ap = json.load(open('src/data/monsters.json'))
json.dump({k: (ap[k] if k not in av0 else av[k]) for k in ap}, open('src/data/monsters.json', 'w'), ensure_ascii=False, indent=1)
P
python3 tools/extraction/trous/sons.py
python3 - > "$S/icones.txt" <<'P'
import json
it = json.load(open('src/data/items.json')); have = json.load(open('src/data/icones_objets.json'))['icons']; miss = set()
def walk(o):
    if isinstance(o, dict):
        if o.get('icon') is not None and str(o['icon']) not in have: miss.add(str(o['icon']))
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(it); print(' '.join(sorted(miss)))
P
[ -s "$S/icones.txt" ] && [ -n "$(cat "$S/icones.txt")" ] && python3 tools/extraction/icones_ajout.py "$ICO" $(cat "$S/icones.txt") 2>/dev/null | tail -1 || true
