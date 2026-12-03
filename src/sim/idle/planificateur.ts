import type { World } from '../world';
import type { Player } from '../player';
import { bonus, CHASSE_V1, type Ordre } from './pilote';

/** « Diablofus en ordres » (idée 7, objectifs de fabrication) : pour une recette, ce qu'il manque, où l'obtenir (récolte dans
 *  une zone de la V1, ou butin d'un monstre d'une sous-zone de chasse), en combien de temps à peu près, et les ordres à mettre
 *  dans la file pour y arriver. Tout vient des données (recettes, butin officiel des monstres, emplacements de récolte). */

export const PLAN = {
  /** Monstres vaincus par minute en chasse (mesuré : ≈ 25 à 27 par minute en Incarnam, niveaux 1 à 14). */
  tuesParMinute: 25,
  /** Ressources récoltées par minute (marche comprise). */
  recoltesParMinute: 6,
  /** Une sous-zone se chasse jusqu'à 5 niveaux au-dessus du perso. */
  ecartNiveau: 5,
};

export interface EtapePlan {
  /** avoir : déjà dans le sac ; recolter / chasser : à aller chercher ; fabriquer : la recette elle-même ; introuvable : ni récolte ni butin en V1. */
  k: 'avoir' | 'recolter' | 'chasser' | 'fabriquer' | 'introuvable';
  id: string;
  nom: string;
  /** Il en faut n, il en manque `manque`. */
  n: number;
  manque: number;
  /** Où (zone, sous-zone, monstre) et temps estimé (min). */
  ou?: string;
  minutes?: number;
  ordre?: Ordre;
}
export interface Plan { recette: number; nom: string; fois: number; etapes: EtapePlan[]; ordres: Ordre[]; minutes: number; possible: boolean }

const nomRes = (w: World, id: string) => w.opts.items?.resources[id]?.name ?? w.opts.items?.equipment[id]?.name ?? id;
export const nomRecette = (w: World, i: number) => { const r = w.opts.items?.recipes?.[i]; return r ? nomRes(w, r.result) : '?'; };

/** Où récolter une ressource dans la V1 (zone qui a des emplacements de cette ressource). */
function ouRecolter(w: World, p: Player, id: string): { zone: string; minutes: (n: number) => number; metierOk: boolean } | null {
  const R = w.opts.recoltes, def = R?.ressources[id];
  if (!R || !def) return null;
  const zones = Object.keys(CHASSE_V1).filter(z => ((R as unknown as Record<string, [string, number, string][]>)[z] ?? []).some(l => l[2] === id));
  if (!zones.length) return null;
  const zone = zones.includes(w.opts.zone) ? w.opts.zone : zones[0];
  const metierOk = !def.metier || Math.max(1, p.metierLevel(def.metier)) >= def.niveau;
  const vite = PLAN.recoltesParMinute * (1 + bonus(p.pilote, 'recolte'));
  return { zone, minutes: n => n / vite, metierOk };
}

/** Le meilleur endroit de chasse pour un butin : la sous-zone de la V1 (pas trop haute) où il tombe le plus vite. */
function ouChasser(w: World, p: Player, id: string): { zone: string; sub: number; nomSub: string; monstre: string; parMinute: number } | null {
  const I = w.opts.items, zones = w.opts.data.zones, mons = w.opts.data.monsters as Record<string, { name?: string }>;
  if (!I) return null;
  let best: { zone: string; sub: number; nomSub: string; monstre: string; parMinute: number } | null = null;
  for (const [zone, subs] of Object.entries(CHASSE_V1)) for (const sub of subs) {
    const s = zones[zone]?.open?.subareas[String(sub)];
    if (!s || s.level > p.level + PLAN.ecartNiveau || !s.monsters?.length) continue;
    for (const m of s.monsters) {
      const d = I.drops[m]?.find(x => x.item === id && !x.cond && !x.metier);
      if (!d) continue;
      const parMinute = PLAN.tuesParMinute / s.monsters.length * Math.min(1, d.chance / 100) * (1 + p.stat('prospection') / 100 * 0.1);
      if (!best || parMinute > best.parMinute) best = { zone, sub, nomSub: s.name, monstre: mons[m]?.name ?? m, parMinute };
    }
  }
  return best;
}

/** Plan pour fabriquer `fois` fois la recette i. Les ingrédients qui se fabriquent eux-mêmes sont planifiés un cran plus bas. */
export function planifier(w: World, p: Player, i: number, fois = 1): Plan {
  const r = w.opts.items?.recipes?.[i];
  const plan: Plan = { recette: i, nom: nomRecette(w, i), fois, etapes: [], ordres: [], minutes: 0, possible: !!r };
  if (!r) return plan;
  const besoins = new Map<string, number>();
  const ajouter = (id: string, n: number) => besoins.set(id, (besoins.get(id) ?? 0) + n);
  const sousRecettes: { i: number; n: number }[] = [];
  for (const [id, n] of r.ingredients) {
    const manque = n * fois - (p.resources[id] ?? 0);
    const j = w.opts.items!.recipes!.findIndex(x => x.result === id);
    // un ingrédient qui se fabrique et qu'on ne trouve ni en récolte ni en butin : on planifie sa recette
    if (manque > 0 && j >= 0 && !ouRecolter(w, p, id) && !ouChasser(w, p, id)) {
      const k = w.opts.items!.recipes![j];
      for (const [id2, n2] of k.ingredients) ajouter(id2, n2 * manque);
      sousRecettes.push({ i: j, n: manque });
      ajouter(id, n * fois - manque);
    } else ajouter(id, n * fois);
  }
  for (const [id, n] of besoins) {
    if (n <= 0) continue;
    const a = p.resources[id] ?? 0, manque = Math.max(0, n - a), nom = nomRes(w, id);
    if (!manque) { plan.etapes.push({ k: 'avoir', id, nom, n, manque: 0 }); continue; }
    const rec = ouRecolter(w, p, id);
    if (rec) {
      const minutes = rec.minutes(manque);
      const ordre: Ordre = { k: 'recolter', zone: rec.zone, item: id, fin: { objet: { id, n } } };
      plan.etapes.push({ k: 'recolter', id, nom, n, manque, ou: `${w.opts.data.zones[rec.zone]?.name ?? rec.zone}${rec.metierOk ? '' : ' (niveau de métier trop bas)'}`, minutes, ordre });
      if (rec.metierOk) { plan.ordres.push(ordre); plan.minutes += minutes; } else plan.possible = false;
      continue;
    }
    const ch = ouChasser(w, p, id);
    if (ch) {
      const minutes = manque / ch.parMinute;
      const ordre: Ordre = { k: 'chasser', zone: ch.zone, sub: ch.sub, cartes: [], nom: ch.nomSub, fin: { objet: { id, n } } };
      plan.etapes.push({ k: 'chasser', id, nom, n, manque, ou: `${ch.monstre}, ${ch.nomSub}`, minutes, ordre });
      plan.ordres.push(ordre); plan.minutes += minutes;
      continue;
    }
    plan.etapes.push({ k: 'introuvable', id, nom, n, manque, ou: 'ni récolte ni butin dans Incarnam et Astrub' });
    plan.possible = false;
  }
  for (const s of sousRecettes) {
    const ordre: Ordre = { k: 'fabriquer', recette: s.i, n: s.n };
    plan.etapes.push({ k: 'fabriquer', id: w.opts.items!.recipes![s.i].result, nom: nomRecette(w, s.i), n: s.n, manque: s.n, ordre, minutes: 1 });
    plan.ordres.push(ordre); plan.minutes += 1;
  }
  const ordre: Ordre = { k: 'fabriquer', recette: i, n: fois };
  plan.etapes.push({ k: 'fabriquer', id: r.result, nom: plan.nom, n: fois, manque: fois, ou: w.opts.items?.metiers?.[r.metier]?.name ?? r.metier, ordre, minutes: 1 });
  plan.ordres.push(ordre); plan.minutes += 1;
  if (Math.max(1, p.metierLevel(r.metier)) < r.level) plan.possible = false;
  return plan;
}

/** Recettes qu'on peut viser : métier au niveau, résultat connu. Triées par niveau. */
export function recettesVisables(w: World, p: Player): { i: number; nom: string; metier: string; level: number }[] {
  const out: { i: number; nom: string; metier: string; level: number }[] = [];
  (w.opts.items?.recipes ?? []).forEach((r, i) => {
    if (Math.max(1, p.metierLevel(r.metier)) < r.level) return;
    out.push({ i, nom: nomRes(w, r.result), metier: w.opts.items?.metiers?.[r.metier]?.name ?? r.metier, level: r.level });
  });
  return out.sort((a, b) => a.level - b.level || a.nom.localeCompare(b.nom));
}
