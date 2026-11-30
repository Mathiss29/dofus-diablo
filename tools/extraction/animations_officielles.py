# animations_officielles.py <dossier des tables (json de data_dump.py)> <dossier Content/Characters/Bones>
# Relevé des animations OFFICIELLES de chaque sort de monstre (garde « aucun sort sans animation », 29 nov. 2026) :
#  - geste du lanceur : spellscripts -> animId (ancien format) ou casterAnimation (nouveau format JSON) ;
#  - effets visuels : gfx des spellscripts (mêmes règles que spell_fx.scripts_of) ;
#  - gestes absents du squelette officiel du monstre (Dofus joue alors l'attaque par défaut, nous aussi).
# Écrit src/data/animations_officielles.json, lu par tests/animations-sorts.test.ts. À relancer après chaque ajout de monstre.
# Affiche les planches à refaire (geste présent dans le squelette mais pas dans la planche : monster_planche.py avec ces attaques).
import sys, os, json, re, glob, subprocess, tempfile, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from monster_spells import table, P
from spell_fx import scripts_of

def geste(spell, SC):
    """Numéro de l'AnimAttaque jouée par le lanceur (premier script qui en donne une, hors scripts d'état *E)."""
    for b in sorted(P(spell['boundScriptUsageData']), key=lambda b: b['order']):
        if '*E' in (b.get('casterMask') or ''): continue
        raw = str((SC.get(b['scriptId']) or {}).get('rawParams', ''))
        if raw.startswith('{'):
            for q in json.loads(raw)['main']['sequences']:
                for g in q['gfxs']:
                    if str(g.get('casterAnimation', '')).startswith('AnimAttaque'): return int(g['casterAnimation'][11:])
        else:
            for kv in raw.split(','):
                if kv.startswith('animId:') and kv[7:].strip().isdigit(): return int(kv[7:])
    return 0

def gfx_de(d):
    return sorted({e['gfx'] for e in d.get('target', []) + d.get('caster', [])} | ({d['projectile']['gfx']} if 'projectile' in d else set()))

def planche(atlas):
    js = f'public/assets/sprites/{atlas}.json'
    if not os.path.exists(js): return set()
    j = json.load(open(js)); out = set()
    for t in j.get('textures', [j]):
        fr = t['frames']
        for k in (fr if isinstance(fr, dict) else [f['filename'] for f in fr]):
            m = re.match(r'AnimAttaque(\d+)_1_0$', k)
            if m: out.add(int(m.group(1)))
    return out

_sq = {}
def squelette(bones, bone):
    if bone not in _sq:
        d = tempfile.mkdtemp(); f = os.path.join(bones, f'bones_assets_bone_{bone}.bundle')
        if not os.path.exists(f): _sq[bone] = None
        else:
            subprocess.run([sys.executable, os.path.join(HERE, 'b_dump.py'), f, d], capture_output=True)
            _sq[bone] = {int(m.group(1)) for x in os.listdir(d) for m in [re.search(r'AnimAttaque(\d+)_\d\.bin$', x)] if m}
        shutil.rmtree(d)
    return _sq[bone]

def main(d, bones, out='src/data/animations_officielles.json'):
    S, SC, M = table(d, 'spells'), table(d, 'spellscripts'), table(d, 'monsters')
    looks = open('src/render/looks.ts').read()
    atlas_de = dict(re.findall(r"^\s+(\w+): \{ atlas: '(\w+)'", looks, re.M))
    ancien = json.load(open(out)) if os.path.exists(out) else {}
    sorts, absents = {}, {}
    refaire = {}
    MONS = json.load(open('src/data/monsters.json'))
    for k, m in MONS.items():
        base = MONS.get(m.get('archiDe') or '', {})   # archimonstre : planche de son monstre
        atlas = atlas_de.get(m.get('look') or k) or atlas_de.get(base.get('look') or m.get('archiDe') or '')
        md = M.get(m.get('dofusId', -1)) or {}
        bone = re.match(r'\{(\d+)', md.get('look') or '')
        has = planche(atlas) if atlas else set()
        for s in m.get('spells', []):
            sp = S.get(s['id'])
            if not sp: continue
            g = geste(sp, SC)
            sorts[str(s['id'])] = {'geste': g, 'gfx': gfx_de(scripts_of(sp, SC))}
            if g in has: continue
            sq = squelette(bones, bone.group(1)) if bone else None
            if sq is None:   # squelette introuvable : on garde l'ancien relevé
                if g in ancien.get('gestesAbsents', {}).get(k, []): absents.setdefault(k, []).append(g)
                else: print('  squelette absent', k, bone and bone.group(1))
            elif g in sq: refaire.setdefault(atlas, set()).add(g)
            else: absents.setdefault(k, []).append(g)
    absents = {k: sorted(set(v)) for k, v in sorted(absents.items())}
    json.dump({'_': 'Relevé officiel (tools/extraction/animations_officielles.py) : geste AnimAttaque<geste> et gfx de chaque sort de monstre ; '
               'gestesAbsents = gestes que le squelette officiel du monstre n\'a pas (attaque par défaut, comme dans Dofus).',
               'sorts': dict(sorted(sorts.items(), key=lambda x: int(x[0]))), 'gestesAbsents': absents},
              open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
    for a, g in sorted(refaire.items()): print('planche à refaire', a, sorted(g))

if __name__ == '__main__': main(*sys.argv[1:])
