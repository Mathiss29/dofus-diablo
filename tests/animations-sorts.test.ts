import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import CLASSES from '../src/data/classes.json';
import SPELL_FX from '../src/data/spellfx.json';
import LOURDS from '../src/data/fichiers-lourds.json';
import MONSTRES from '../src/data/monsters.json';
import OFFICIEL from '../src/data/animations_officielles.json';
import { LOOKS } from '../src/render/looks';

/** Garde « plus jamais de sort sans animation » (demande de Mathis, 2026-11-15).
 *  Chaque sort de chaque classe doit avoir :
 *   1. le geste du personnage (animation officielle casterAnimation dans looks.ts), sinon il reste immobile ;
 *   2. son effet visuel officiel (spellfx.json, rendu par tools/extraction/spell_fx.py), sinon on ne voit qu'un rond dessiné ;
 *   3. pour chaque effet : la planche fx_<gfx>.json dans git et fx_<gfx>.webp envoyé sur R2 (fichiers-lourds.json).
 *  Un nouveau sort qui n'a pas tout ça fait échouer npm test, donc la PR ne passe pas. */

/** Sorts qui n'ont AUCUN effet visuel dans Dofus 3 (spellscripts vides ou faits de masques seulement), ou créés par nous.
 *  N'ajouter un sort ici qu'après avoir vérifié ses spellscripts (voir tools/extraction/LISEZMOI.md, « Effets visuels »). */
const SANS_EFFET_OFFICIEL: Record<string, string> = {
  bond: 'Iop : aucun gfx dans ses spellscripts (le saut est dans le geste)',
  balise_survie: 'Crâ : aucun gfx officiel',
  balise_tactique: 'Crâ : aucun gfx officiel (0.7)',
  pacte_sang: 'Sacrieur : aucun gfx officiel (0.7)',
  musette_animee: 'Enutrof : aucun gfx officiel (0.7)',
  deambulation: 'Enutrof : aucun gfx officiel (0.7)',
  discipline: 'Osamodas : gfx 8708/8709 faits uniquement de masques, non rendables',
  attirance: 'Sacrieur : gfx 8355/8356 faits uniquement de masques, non rendables',
  mutilation: 'Sacrieur : aucun gfx officiel',
  epee_vorace: 'Sacrieur : aucun gfx officiel',
  effondrement: 'Forgelance : aucun gfx officiel',
  phalange: 'Forgelance : aucun gfx officiel',
  muspel: 'Forgelance : aucun gfx officiel',
  prelude_fer: 'Forgelance : aucun gfx officiel',
  terre_milieu: 'Forgelance : aucun gfx officiel',
  noa: 'Forgelance : aucun gfx officiel',
  eclipse: 'Forgelance : aucun gfx officiel',
  estoc: 'Forgelance : attaque de base, le geste de la Lance suffit (pas un sort officiel)',
  saut: 'Forgelance : sort maison (tiré de Lance-cyclone), atterrissage dessiné',
  sac_anime: 'Enutrof : invocation, aucun gfx officiel (la créature apparaît)',
  pelle_animee: 'Enutrof : invocation, aucun gfx officiel',
  coffre_anime: 'Enutrof : invocation, aucun gfx officiel',
  malle_animee: 'Enutrof : invocation, aucun gfx officiel',
  passage: 'Sadida : sort maison (pas de sort officiel), atterrissage dessiné',
  lance_roquet: 'Ouginak : invocation, aucun gfx officiel (le Roquet apparaît)',
  bond_bete: 'Ouginak : sort maison (17A), la ruée officielle AnimDash est dans le geste',
  flair: 'Ouginak : téléportation, aucun gfx officiel (spellscript vide)',
  piege_sournois: 'Sram : piège, aucun gfx officiel (spellscript vide, la case piégée est dessinée)',
  piege_fangeux: 'Sram : piège, aucun gfx officiel (spellscript vide, la case piégée est dessinée)',
  piege_funeste: 'Sram : piège, aucun gfx officiel (spellscript vide, la case piégée est dessinée)',
  piege_repulsif: 'Sram : piège, aucun gfx officiel (spellscript vide, la case piégée est dessinée)',
  piege_immobilisation: 'Sram : piège, aucun gfx officiel (spellscript vide, la case piégée est dessinée)',
  piege_derive: 'Sram : piège, aucun gfx officiel (spellscript vide, la case piégée est dessinée)',
  piege_scelerat: 'Sram : piège, aucun gfx officiel (spellscript vide, la case piégée est dessinée)',
  piege_mortel: 'Sram : piège, aucun gfx officiel (spellscript vide, la case piégée est dessinée)',
  pas_sram: 'Sram : sort maison (« Classes : 9A »), le pas est dans le geste',
};

type Ref = { gfx: number };
type Def = { target?: Ref[]; caster?: Ref[]; projectile?: Ref };
const FX = SPELL_FX as unknown as { spells: Record<string, Def>; gfx: Record<string, unknown> };
const gfxDe = (d?: Def) => d ? [...(d.target ?? []), ...(d.caster ?? []), ...(d.projectile ? [d.projectile] : [])].map(r => r.gfx) : [];
const lourds = LOURDS as Record<string, string>;
type Sort = { name: string; anim?: string; charge?: unknown };

const classes = Object.entries(CLASSES as unknown as Record<string, { spells: Record<string, Sort> }>);

describe('chaque sort a son animation et son effet visuel', () => {
  for (const [cls, c] of classes) {
    it(`${cls} : geste du personnage pour chaque sort`, () => {
      const map = LOOKS[cls]?.map;
      expect(map, `pas d'apparence pour la classe ${cls} dans looks.ts`).toBeTruthy();
      // même nom que Player.cast : `${id}_charge`, def.anim, sinon l'id du sort
      const sans = Object.entries(c.spells).filter(([id, s]) => !map[s.charge ? `${id}_charge` : s.anim ?? id])
        .map(([id, s]) => `${id} (${s.name})`);
      expect(sans, `sorts sans geste dans looks.ts (ajouter l'AnimAttaque officielle) : ${sans.join(', ')}`).toEqual([]);
    });

    it(`${cls} : effet visuel officiel pour chaque sort`, () => {
      const sans = Object.entries(c.spells)
        .filter(([id]) => !SANS_EFFET_OFFICIEL[id] && gfxDe(FX.spells[id]).length === 0)
        .map(([id, s]) => `${id} (${s.name})`);
      expect(sans, `sorts sans effet visuel dans spellfx.json (rendre les gfx avec spell_fx.py) : ${sans.join(', ')}`).toEqual([]);
    });
  }

  it('la liste des sorts sans effet officiel ne contient que de vrais sorts sans effet', () => {
    const tous = new Set(classes.flatMap(([, c]) => Object.keys(c.spells)));
    for (const id of Object.keys(SANS_EFFET_OFFICIEL)) {
      expect(tous.has(id), `${id} n'existe plus`).toBe(true);
      expect(gfxDe(FX.spells[id]), `${id} a maintenant un effet : le retirer de SANS_EFFET_OFFICIEL`).toEqual([]);
    }
  });

  it('chaque effet utilisé est rendu, dans git et envoyé sur R2', () => {
    const manque: string[] = [];
    for (const [id, d] of Object.entries(FX.spells)) {
      for (const g of gfxDe(d)) {
        if (!FX.gfx[g]) manque.push(`${id} : gfx ${g} absent de spellfx.json (gfx)`);
        else {
          if (!existsSync(`public/assets/fx/fx_${g}.json`)) manque.push(`${id} : public/assets/fx/fx_${g}.json oublié dans git`);
          if (!lourds[`fx/fx_${g}.webp`]) manque.push(`${id} : fx_${g}.webp pas envoyé sur R2 (node tools/hebergement/envoi.mjs)`);
        }
      }
    }
    expect([...new Set(manque)]).toEqual([]);
  });
});

/** Monstres (demande de Mathis, 29 nov. 2026 : « il manque des animations de sort de monstres »).
 *  src/data/animations_officielles.json = relevé des spellscripts officiels (tools/extraction/animations_officielles.py) :
 *  geste (AnimAttaque<n>) et effets (gfx) de chaque sort, et gestes que le squelette du monstre n'a pas.
 *  Un nouveau monstre sans relevé, un sort sans son effet officiel ou une planche sans le geste du sort fait échouer npm test. */
const OFF = OFFICIEL as unknown as { sorts: Record<string, { geste: number; gfx: number[] }>; gestesAbsents: Record<string, number[]> };
/** Effets officiels faits uniquement de masques (non rendables, voir SANS_EFFET_OFFICIEL). */
const GFX_NON_RENDABLES = new Set([8355, 8356, 8708, 8709]);
type SortMonstre = { id: number; name: string; anim: number };
const MONS = Object.entries(MONSTRES as unknown as Record<string, { look?: string; spells?: SortMonstre[] }>);
const imagesPlanche = new Map<string, Set<string>>();
function planche(atlas: string): Set<string> {
  if (!imagesPlanche.has(atlas)) {
    const js = `public/assets/sprites/${atlas}.json`, n = new Set<string>();
    if (existsSync(js)) {
      const j = JSON.parse(readFileSync(js, 'utf8')) as { frames?: Record<string, unknown> | { filename: string }[]; textures?: { frames: { filename: string }[] }[] };
      for (const t of j.textures ?? [j]) {
        const f = t.frames ?? [];
        for (const k of Array.isArray(f) ? f.map(x => x.filename) : Object.keys(f)) n.add(k);
      }
    }
    imagesPlanche.set(atlas, n);
  }
  return imagesPlanche.get(atlas)!;
}

describe('chaque sort de monstre a son animation et son effet visuel officiels', () => {
  it('chaque sort de monstre est dans le relevé officiel (sinon : python3 tools/extraction/animations_officielles.py)', () => {
    const sans = MONS.flatMap(([k, m]) => (m.spells ?? []).filter(s => !OFF.sorts[s.id]).map(s => `${k} : ${s.name} (${s.id})`));
    expect(sans).toEqual([]);
  });

  it('chaque sort de monstre a le geste officiel (spellscripts : animId ou casterAnimation)', () => {
    const faux = MONS.flatMap(([k, m]) => (m.spells ?? []).filter(s => OFF.sorts[s.id] && s.anim !== OFF.sorts[s.id].geste)
      .map(s => `${k} : ${s.name} anim ${s.anim} au lieu de ${OFF.sorts[s.id].geste}`));
    expect(faux).toEqual([]);
  });

  it('chaque sort de monstre a ses effets visuels officiels (spellfx.json, rendus par spell_fx.py)', () => {
    const manque = new Set<string>();
    for (const [, m] of MONS) for (const s of m.spells ?? []) {
      const ont = new Set(gfxDe(FX.spells[`m${s.id}`]));
      for (const g of OFF.sorts[s.id]?.gfx ?? []) if (!ont.has(g) && !GFX_NON_RENDABLES.has(g)) manque.add(`${s.name} (m${s.id}) : gfx ${g}`);
    }
    expect([...manque]).toEqual([]);
  });

  it('chaque monstre joue le geste officiel de ses sorts (planche + looks.ts)', () => {
    const manque: string[] = [];
    for (const [k, m] of MONS) {
      const L = LOOKS[m.look ?? k];
      if (!L) continue;   // planche manquante : tests/planches-monstres.test.ts
      for (const s of m.spells ?? []) {
        const g = OFF.sorts[s.id]?.geste;
        if (g == null || OFF.gestesAbsents[k]?.includes(g)) continue;   // le squelette officiel n'a pas ce geste : attaque par défaut, comme Dofus
        const joue = (L.map[`windup${g}`] ?? L.map.windup)?.anim;
        if (joue !== `AnimAttaque${g}`) manque.push(`${k} : ${s.name} joue ${joue} au lieu de AnimAttaque${g} (looks.ts, MONSTER_MAP)`);
        else if (!planche(L.atlas).has(`AnimAttaque${g}_1_0`)) manque.push(`${k} : planche ${L.atlas} sans AnimAttaque${g} (monster_planche.py)`);
      }
    }
    expect(manque).toEqual([]);
  });
});
