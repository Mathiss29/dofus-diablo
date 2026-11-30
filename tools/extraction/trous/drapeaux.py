"""Drapeau des cartes des trous comblés dans monde.json : v07 pour Otomaï (partie de test), v06 (public) pour le reste.
Usage : python3 tools/extraction/trous/drapeaux.py public/assets/mondes/astrub   (après monde_continent.py fusion)"""
import json, os, sys
D = sys.argv[1]; ICI = os.path.dirname(os.path.abspath(__file__))
tags = {k.replace(',', '_') for k in json.load(open(f'{ICI}/liste.json'))}
M = json.load(open(f'{D}/monde.json')); n = 0
for m in M['maps']:
    if m['tag'] in tags:
        m['v07' if m['sub'] in (453, 465) else 'v06'] = 1; n += 1
open(f'{D}/monde.json', 'w').write(json.dumps(M, ensure_ascii=False, separators=(',', ':')))
print(n, 'cartes marquées')
