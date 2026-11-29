"""Étages de Sufokia (« on marche sur l'eau, des escaliers transparents », Mathis, 29 nov. 2026).

La cité a deux niveaux : les quais d'en haut (floor 0) et les passerelles d'en bas (floor -130, escaliers -30 à -120 ;
quelques terrasses à +130). Dans Dofus, une case avec un « floor » est dessinée ce nombre de pixels plus bas (ou plus haut) :
le perso y descend. Notre grille n'a pas de hauteur : les cases d'en bas restaient à leur place d'origine, 130 px trop haut,
au-dessus de l'eau, et le perso passait derrière les marches (que la transparence effaçait).
Ici chaque case marchable avec un floor est déplacée là où son sol est dessiné : floor / 21,5 px = nombre de demi-rangées
(-130 -> 6 rangées plus bas, même colonne). Un décalage impair tombe entre deux cases : on ouvre les deux.
Les cases à floor 0 ne bougent pas.

Usage : python3 etages.py <public/assets/mondes/astrub> <dossier des map_<id>.json (map_dump.py)>
Réécrit monde.json > movCartes pour les cartes de la baie (et les voisines où une case déplacée retombe).
"""
import json, os, sys

D, CARTES = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/')
COLS, ROWS, DEMI = 14, 40, 21.5
monde = json.load(open(f'{D}/monde.json')); mc = monde['movCartes']; X0, Y0 = monde['origin']
baie = [m for m in monde['maps'] if m.get('r') == 'baie_de_sufokia']

mov = {}   # (rangée, colonne) globales -> marchable
def glob_(m, i): return (m['y'] - Y0) * ROWS + i // COLS, (m['x'] - X0) * COLS + i % COLS
def carte(R, K): return f'{K // COLS + X0}_{R // ROWS + Y0}', (R % ROWS) * COLS + K % COLS

touchees = set(); deplacees = 0
cellules = {m['tag']: json.load(open(f"{CARTES}/map_{m['id']}.json"))['mapData']['cellsData'] for m in baie}
# 1) on retire des cartes de la baie toutes les cases à floor non nul
for m in baie:
    s = list(mc[m['tag']])
    for i, c in enumerate(cellules[m['tag']]):
        if c['floor'] and s[i] == '1': s[i] = '0'
    mc[m['tag']] = ''.join(s)
# 2) on les ouvre là où leur sol est dessiné
for m in baie:
    for i, c in enumerate(cellules[m['tag']]):
        if not (c['mov'] and c['floor']): continue
        R, K = glob_(m, i); d = round(-c['floor'] / DEMI); R2 = R + d
        # rangée impaire : décalée d'une demi-case vers la droite ; un décalage impair tombe entre deux colonnes
        cibles = [K] if d % 2 == 0 else ([K, K + 1] if R % 2 else [K - 1, K])
        for K2 in cibles:
            t, j = carte(R2, K2)
            if t not in mc: continue
            s = mc[t]; mc[t] = s[:j] + '1' + s[j + 1:]; touchees.add(t)
        deplacees += 1
open(f'{D}/monde.json', 'w').write(json.dumps(monde, ensure_ascii=False, separators=(',', ':')))
print(deplacees, 'cases déplacées ;', len(touchees), 'cartes touchées')
