"""Boutique Ogrines (ligne « Apparats : » 9A+9B+9C+9E+9G 13A 14A+14B+14C 15A 16A+16D 17, Mathis 2026-11-12) :
src/data/boutique_ogrines.json.

python tools/contenu/boutique_ogrines.py

Jamais de puissance à vendre (ni équipement, ni familier à bonus, ni Dofus) ; les Ogrines ne s'achètent pas avec de l'argent.
  apparats  (9A) : les apparats « boutique » de apparats_sources.json, prix selon la rareté (15A : 300 / 500 / 800),
                    familier d'apparat 600 ;
  fêtes    (14C) : les apparats de fête, en vente seulement pendant leur fête ;
  costumes  (9B) : coiffe + cape (+ familier) du même nom, 20 % moins cher, 1 500 au plus ;
  style     (9E) : auréoles, effets de Zaap et ornements « ogrines » de style.json ;
  services  (9C) : changement de nom, de tête et de couleurs ;
  meubles   (0.6, 11B) : un lot par thème du Havre-Sac (ses meubles rares), 400 ;
  abonnements (9G, 16, 17) : trois paliers pour 30 jours ; 12 apparats gardés pour « l'apparat du mois » (17B), pas vendus.
Mises en avant et promotion de la semaine (14B) : calculées par src/sim/boutiqueOgrines.ts."""
import json, os, re, hashlib

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
lire = lambda f: json.load(open(os.path.join(R, 'src/data', f), encoding='utf-8'))
A = lire('apparat.json')['objets']
F = {k: v for k, v in lire('familiers.json')['familiers'].items() if v.get('apparat')}
S = lire('apparats_sources.json')['sources']
ST = lire('style.json')

PRIX = {'rare': 300, 'epique': 500, 'legendaire': 800}
FAMILIER = 600
nom = lambda i: A[i]['name'] if i in A else F[i]['nom']
sorte = lambda i: A[i]['slot'] if i in A else 'familier'
h = lambda s: int(hashlib.md5(s.encode()).hexdigest(), 16)
prix = lambda i: FAMILIER if sorte(i) == 'familier' else PRIX[S[i]['rarete']]

boutique = sorted((i for i, s in S.items() if s['k'] == 'boutique'), key=int)
# 17B : 12 apparats légendaires (coiffes et capes) réservés à l'abonnement, un par mois
leg = sorted((i for i in boutique if S[i]['rarete'] == 'legendaire' and sorte(i) != 'familier'), key=lambda i: h('mois' + i))
MOIS = leg[:12]
vendus = [i for i in boutique if i not in MOIS]

articles = {}
for i in vendus: articles[f'a{i}'] = {'cat': sorte(i), 'prix': prix(i), 'apparats': [i]}
for i, s in S.items():
    if s['k'] == 'fete': articles[f'a{i}'] = {'cat': sorte(i), 'prix': prix(i), 'apparats': [i], 'fete': s['fete']}

# 9B : costumes = même nom sans le premier mot (« Coiffe du Champion » + « Cape du Champion »)
theme = lambda n: n.split(' ', 1)[1].lower() if ' ' in n else n.lower()
groupes = {}
for i in vendus:
    if sorte(i) != 'familier': groupes.setdefault(theme(nom(i)), []).append(i)
fams = [i for i in vendus if sorte(i) == 'familier']
nus = lambda t: re.sub(r"^(de la |de l'|du |des |de |d')", '', t)
for t, l in sorted(groupes.items()):
    chap = [i for i in l if sorte(i) == 'chapeau'][:1]; cape = [i for i in l if sorte(i) == 'cape'][:1]
    if not chap or not cape: continue
    fam = [i for i in fams if len(nus(t)) > 3 and nus(t) in F[i]['nom'].lower()][:1]
    ids = chap + cape + fam
    total = sum(prix(i) for i in ids)
    articles[f'c{chap[0]}'] = {'cat': 'costume', 'prix': min(1500, int(total * 0.8 / 50) * 50), 'apparats': ids,
                               'nom': (lambda t: t[:1].upper() + t[1:])(nom(chap[0]).split(' ', 1)[1].replace("d'", '', 1) if nom(chap[0]).split(' ', 1)[1].startswith("d'") else re.sub(r'^(de la |de l\'|du |des |de )', '', nom(chap[0]).split(' ', 1)[1]))}   # « Champion », « Aiguisée » : le mot Costume est à côté

for so in ('aureoles', 'zaaps', 'ornements'):
    for d in ST[so]:
        if d.get('ogrines'): articles[f's{so}:{d["id"]}'] = {'cat': 'style', 'prix': d['ogrines'], 'style': f'{so}:{d["id"]}'}

# 0.6 (« 0.6 : » 11B) : un lot par thème du Havre-Sac = ses meubles rares (src/data/meubles.json › rares, meubles_tiers.py)
MEUBLES = lire('meubles.json'); TH = {t['id']: t['nom'] for t in lire('havresac_themes.json')['themes'] if not t.get('absent')}
rares = {}
for m in MEUBLES['meubles']:
    if m[0] in set(MEUBLES.get('rares', [])): rares.setdefault(m[1], []).append(m[0])
for t in sorted(rares):
    if t in TH: articles[f'm{t}'] = {'cat': 'meuble', 'prix': 400, 'meubles': t, 'nom': f'Meubles rares : {TH[t]}'}

# 0.7 (« 0.7 : » 17E) : apparences de monture = looks officiels de races rares (src/data/montures.json), sans bonus.
# La Dragodinde Prune et Ivoire (83) reste la récompense du succès de génération 10.
RACES = lire('montures.json')['races']
for i in ['21', '23', '16', '15', '66', '60', '86', '85', '99', '100', '153', '164', '150', '163']:
    articles[f'r{i}'] = {'cat': 'monture', 'prix': 600 if RACES[i]['gen'] >= 9 else 400, 'monture': i, 'nom': 'Apparence : ' + RACES[i]['nom']}

SERVICES = {
    'nom': {'nom': 'Potion de changement de nom', 'texte': 'Renomme un de tes persos en ligne (à l\'accueil, Mes personnages).', 'prix': 500},
    'apparence': {'nom': 'Potion de changement d\'apparence', 'texte': 'Change la tête et les couleurs d\'un perso (à l\'accueil, Mes personnages).', 'prix': 300},
    # Diablofus Idle (« Idle menus : » 4A) : +50 % d'XP pour tout le groupe pendant 1 h, utilisé depuis la boutique d'Idle
    'parchemin': {'nom': 'Parchemin d\'XP de groupe', 'texte': 'Diablofus Idle : +50 % d\'XP pour tout le groupe pendant 1 h.', 'prix': 150},
}
for k, d in SERVICES.items(): articles[f'v{k}'] = {'cat': 'service', 'prix': d['prix'], 'service': k}
# Diablofus Idle (« Idle menus : » 4D) : cadres de portrait du groupe (images faites par Mathis ; en attendant, un anneau dessiné)
CADRES = [('cuivre', 'Cadre de cuivre', 100), ('argent', "Cadre d'argent des Zaaps", 200), ('or', "Cadre d'or du chef de meute", 300), ('eclats', 'Cadre des Éclats temporels', 300), ('bouftou', 'Cadre Bouftou', 200), ('wabbit', 'Cadre Wabbit', 200), ('foret', "Cadre de la forêt d'Amakna", 250), ('givre', 'Cadre de givre de Frigost', 300), ('braise', 'Cadre de braise des Douze Enfers', 400), ('renaissance', 'Cadre de la Renaissance', 500)]
for k, n, prix in CADRES: articles[f'c{k}'] = {'cat': 'cadre', 'prix': prix, 'nom': n}

out = {
    '_': __doc__.split('\n\n')[0] + ' Écrit par tools/contenu/boutique_ogrines.py.',
    'services': SERVICES,
    'semaine': {'avant': 6, 'promo': 0.3},
    'abonnement': {
        'jours': 30, 'essai': {'jours': 7, 'palier': 'heros'},
        'paliers': {
            'aventurier': {'nom': 'Aventurier', 'prix': 300, 'couleur': '#7cc7ff'},
            'heros': {'nom': 'Héros', 'prix': 700, 'couleur': '#c28bff'},
            'legende': {'nom': 'Légende', 'prix': 1500, 'couleur': '#ffb347'},
        },
        'apparatsDuMois': MOIS,
    },
    'articles': articles,
}
p = os.path.join(R, 'src/data/boutique_ogrines.json')
with open(p, 'w', encoding='utf-8') as f:
    f.write('{\n' + ',\n'.join(f' {json.dumps(k, ensure_ascii=False)}: ' + (
        '{\n' + ',\n'.join(f'  {json.dumps(a)}: {json.dumps(b, ensure_ascii=False)}' for a, b in v.items()) + '\n }' if k == 'articles'
        else json.dumps(v, ensure_ascii=False)) for k, v in out.items()) + '\n}\n')
cats = {}
for a in articles.values(): cats[a['cat']] = cats.get(a['cat'], 0) + 1
print(f'{len(articles)} articles', cats, f'{len(MOIS)} apparats du mois')
