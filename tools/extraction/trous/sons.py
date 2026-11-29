"""Musiques et fonds d'ambiance des sous-zones des trous comblés (29 nov. 2026) : chacune reprend ceux d'une voisine de sa région
déjà en jeu (mêmes morceaux officiels ; aucun nouveau fichier son). Usage : python3 trous/sons.py"""
import copy, json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'); P = os.path.join(R, 'src/data/sons.json')
s = json.load(open(P)); L = s['lieux']
# sous-zone ajoutée : (voisine dont on reprend la musique, fond de jour remplacé ou None)
MODELE = {68: (525, None), 54: (70, None), 56: (525, ['courant', 'amakna_campagne']), 169: (33, None), 232: (233, None),
          182: (235, None), 165: (93, ['foret']), 167: (93, ['foret']), 453: (454, ['mer', 'foret']), 465: (454, ['mer'])}
for sid, (mod, fond) in MODELE.items():
    e = copy.deepcopy(L[str(mod)])
    if fond: e['fond'] = fond
    L[str(sid)] = e
open(P, 'w').write(json.dumps(s, ensure_ascii=False, indent=1) + '\n')
print(len(MODELE), 'lieux')
