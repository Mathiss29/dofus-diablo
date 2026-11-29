"""Étages de Sufokia (« on marche sur l'eau, des escaliers transparents », Mathis, 29 nov. 2026).

La cité a deux niveaux : les quais d'en haut (floor 0) et les passerelles d'en bas (floor -130, escaliers -30 à -120 ;
quelques terrasses à +130). Dans Dofus, une case avec un « floor » est dessinée ce nombre de pixels plus bas (ou plus haut) :
le perso y descend. Notre grille n'a pas de hauteur : les cases d'en bas restaient à leur place d'origine, 130 px trop haut,
au-dessus de l'eau, et le perso passait derrière les marches (que la transparence effaçait).
Ici chaque case marchable avec un floor est déplacée là où son sol est dessiné : floor / 21,5 px = nombre de demi-rangées
(-130 -> 6 rangées plus bas, même colonne). Un décalage impair tombe entre deux cases : on ouvre les deux.
Les cases à floor 0 ne bougent pas.
3) Escaliers (« certains escaliers fonctionnent pas », 29 nov.) : chaque marche descend d'un nombre arrondi de demi-rangées
   (-30 -> 1, -60 -> 3, -90 -> 4, -120 -> 6) : des trous de deux demi-rangées coupaient la descente. Pour chaque paire de cases
   voisines dans Dofus dont les sols diffèrent d'une marche au plus (0 < |Δfloor| <= 40), on ouvre toutes les cases que croise
   le trait entre leurs places déplacées (trait un peu épais : les cases se touchent par un côté). Un quai et la passerelle
   130 px plus bas ne sont jamais reliés.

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
# 3) relier les marches voisines par un trait de cases
def place(R, K, f):   # centre à l'écran (unités : largeur de case, hauteur de case) après déplacement
    R2 = R + round(-f / DEMI); return K + 0.5 * (R2 % 2), R2 * 0.5
def case_en(x, y):    # case (R, K) globale qui contient ce point
    r0 = int(y * 2)
    for R in range(r0 - 2, r0 + 3):
        K = round(x - 0.5 * (R % 2)); cx, cy = K + 0.5 * (R % 2), R * 0.5
        if abs(x - cx) + abs(y - cy) <= 0.5 + 1e-9: return R, K
    return None
def ouvrir(R, K):
    t, j = carte(R, K)
    if t in mc: s = mc[t]; mc[t] = s[:j] + '1' + s[j + 1:]; touchees.add(t)
par_glob = {}
for m in baie:
    for i, c in enumerate(cellules[m['tag']]):
        if c['mov']: par_glob[glob_(m, i)] = c['floor']
reliees = 0
for (R, K), f in par_glob.items():
    o = R % 2
    for R2, K2 in ((R - 1, K - 1 + o), (R - 1, K + o), (R + 1, K - 1 + o), (R + 1, K + o), (R - 2, K), (R + 2, K), (R, K - 1), (R, K + 1)):
        f2 = par_glob.get((R2, K2))
        if f2 is None or f == f2 or abs(f - f2) > 40 or (R2, K2) < (R, K): continue
        (ax, ay), (bx, by) = place(R, K, f), place(R2, K2, f2)
        n = max(2, int(max(abs(bx - ax), abs(by - ay) * 2) * 8))
        L = ((bx - ax) ** 2 + (by - ay) ** 2) ** .5 or 1; px, py = -(by - ay) / L * .12, (bx - ax) / L * .12
        for k in range(n + 1):
            x, y = ax + (bx - ax) * k / n, ay + (by - ay) * k / n
            for e in (-1, 0, 1):
                q = case_en(x + px * e, y + py * e)
                if q: ouvrir(*q)
        reliees += 1
print(reliees, 'marches reliées')
open(f'{D}/monde.json', 'w').write(json.dumps(monde, ensure_ascii=False, separators=(',', ':')))
print(deplacees, 'cases déplacées ;', len(touchees), 'cartes touchées')
