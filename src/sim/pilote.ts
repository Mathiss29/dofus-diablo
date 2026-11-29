import type { World } from './world';
import type { Player } from './player';
import type { Monster } from './monster';
import type { Vec } from './iso';
import type { SkillId } from './defs';
import { NO_INPUT, type PlayerInput } from './input';
import { porteeSort } from './apercu';
import { World as W } from './world';

/** « Diablofus en ordres » (étape 1, 2026-11-29) : le pilote joue le perso tout seul. Il ne fait que produire les entrées
 *  d'un pas (comme un joueur au clavier), la partie reste celle du jeu. Un seul ordre pour l'instant : « Chasser ici ».
 *  Tout le hasard passe par world.rng ; l'état du pilote est rangé dans le perso (Player.pilote), jamais dans le monde. */
export interface OrdreChasser {
  k: 'chasser';
  /** Cartes du terrain de chasse (tags) : celle où l'ordre a été donné et ses voisines. */
  cartes: string[];
}
export type Ordre = OrdreChasser;

export interface EtatPilote {
  ordre: Ordre;
  /** Monstre visé, et ses PV au dernier contrôle (pour voir si le combat avance). */
  cible: number | null;
  cibleHp: number;
  /** Point de promenade quand aucun monstre n'est en vue. */
  vers: Vec | null;
  /** Monstres écartés (injoignables) jusqu'à cette heure du monde. */
  ecartes: Record<number, number>;
  /** Contrôle des blocages : position et heure du dernier contrôle, et durée passée sans rien faire avancer. */
  repere: Vec;
  repereT: number;
  bloqueT: number;
  /** Temps passé à terre (le pilote se relève seul au bout de PILOTE.releve s). */
  aTerreT: number;
  /** Ce que le pilote a fait (rapport, et tests). */
  bilan: { tues: number; morts: number; potions: number; sorts: number; ramasses: number; blocages: number };
}

export const PILOTE = {
  /** Distance max (px) d'un monstre qu'il va chercher. */
  vue: 900,
  /** Boit une potion sous cette part de PV. */
  potion: 0.45,
  /** Contrôle des blocages toutes les N s ; un monstre qui ne bouge plus d'un PV en tout ce temps est écarté. */
  controle: 3,
  ecarte: 20,
  /** Ramasse les objets qui ne viennent pas seuls dans ce rayon (px). */
  ramasse: 500,
  /** Se relève après N s à terre. */
  releve: 3,
  /** Distance (px) aux portes en dessous de laquelle on ne choisit pas de point de promenade. */
  porte: 160,
};

/** « Chasser ici » : la carte du perso et ses huit voisines (celles qui existent). */
export function ordreChasserIci(w: World, p: Player): OrdreChasser {
  const wg = w.worldGrid, m = wg?.mapAt(p.x, p.y);
  if (!wg || !m) return { k: 'chasser', cartes: [] };
  const cartes: string[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const v = dx || dy ? wg.mapByCoords(m.x + dx, m.y + dy) : m;
    if (v && wg.freeByMap.get(v.tag)?.length) cartes.push(v.tag);
  }
  return { k: 'chasser', cartes };
}

export function demarrerPilote(w: World, p: Player, ordre: Ordre = ordreChasserIci(w, p)) {
  p.pilote = { ordre, cible: null, cibleHp: 0, vers: null, ecartes: {}, repere: { x: p.x, y: p.y }, repereT: w.time, bloqueT: 0, aTerreT: 0,
    bilan: { tues: 0, morts: 0, potions: 0, sorts: 0, ramasses: 0, blocages: 0 } };
}
export function arreterPilote(p: Player) { p.pilote = null; p.stopMove(); }

/** Entrées du pas pour un perso piloté (à appeler juste avant world.step). */
export function entreesPilote(w: World, p: Player, dt: number): PlayerInput {
  const e = p.pilote;
  if (!e) return { ...NO_INPUT, aim: { x: p.x, y: p.y } };
  return w.commeJoueur(p, () => pas(w, p, e, dt));
}

function pas(w: World, p: Player, e: EtatPilote, dt: number): PlayerInput {
  const ici = { x: p.x, y: p.y };
  if (p.dead) {
    if (e.aTerreT === 0) { e.bilan.morts++; e.cible = null; e.vers = null; }
    e.aTerreT += dt;
    if (e.aTerreT >= PILOTE.releve) { w.respawnPlayer(); e.aTerreT = 0; e.repere = { x: p.x, y: p.y }; e.repereT = w.time; }
    return { ...NO_INPUT, aim: ici };
  }
  e.aTerreT = 0;
  controler(w, p, e);
  const potion = p.hp < p.maxHp * PILOTE.potion && p.potions > 0 && p.potionCd <= 0;
  if (potion) e.bilan.potions++;

  // 1. un monstre : le garder tant qu'il vit, sinon le plus proche du terrain de chasse
  let m = e.cible != null ? w.monsters.find(q => q.id === e.cible && vivant(q)) : undefined;
  if (!m) {
    if (e.cible != null) e.bilan.tues++;   // il n'est plus là : tombé (ou parti, rare)
    m = choisirCible(w, p, e);
    e.cible = m?.id ?? null; e.cibleHp = m?.hp ?? 0;
    if (m) e.vers = null;
  }
  if (m) {
    const aim = { x: m.x, y: m.y }, d = Math.hypot(m.x - p.x, m.y - p.y);
    const sort = sortPret(w, p, d - m.radius);
    if (sort) { e.bilan.sorts++; return { ...NO_INPUT, aim, pressed: sort, castOn: m.id, approach: true, potion }; }
    return { ...NO_INPUT, aim, target: m.id, holdAttack: true, potion };
  }

  // 2. rien à frapper : ramasser ce qui ne vient pas seul
  const drop = w.drops.find(d => d.t >= 0.5 && !W.magnetic(d) && w.shown(d) && Math.hypot(d.x - p.x, d.y - p.y) <= PILOTE.ramasse && (!d.item || p.bag.length < p.tailleSac));
  if (drop) {
    if (p.pickupId !== drop.uid) e.bilan.ramasses++;
    return { ...NO_INPUT, aim: { x: drop.x, y: drop.y }, pickup: drop.uid, potion };
  }

  // 3. se promener sur le terrain de chasse (les monstres sont posés autour du perso en marchant)
  if (!surLeTerrain(w, e, p.x, p.y) && w.worldGrid?.mapAt(p.x, p.y)?.inside) e.vers = null;   // dans une maison : on ressort d'abord
  else if (!e.vers || Math.hypot(e.vers.x - p.x, e.vers.y - p.y) < 40) e.vers = pointDePromenade(w, p, e);
  if (!e.vers) {   // aucun point joignable d'ici (entré dans une maison en marchant sur sa porte, relevé loin) : on ressort par une porte
    const po = porteDeSortie(w, p, e);
    return po ? { ...NO_INPUT, aim: po, dest: po, potion } : { ...NO_INPUT, aim: ici, potion };
  }
  return { ...NO_INPUT, aim: e.vers, dest: e.vers, potion };
}

function vivant(m: Monster): boolean { return !m.dead && m.state !== 'spawn' && !m.mannequin && !m.summoner; }

function surLeTerrain(w: World, e: EtatPilote, x: number, y: number): boolean {
  const wg = w.worldGrid;
  if (!wg || !e.ordre.cartes.length) return true;
  const t = wg.mapAt(x, y)?.tag;
  return !!t && e.ordre.cartes.includes(t);
}

function choisirCible(w: World, p: Player, e: EtatPilote): Monster | undefined {
  let best: Monster | undefined, bd = PILOTE.vue;
  for (const m of w.monsters) {
    if (!vivant(m) || (e.ecartes[m.id] ?? 0) > w.time) continue;
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    // hors du terrain : seulement s'il vient au contact (on ne se laisse pas frapper sans répondre)
    if (d >= bd || (!surLeTerrain(w, e, m.x, m.y) && (m.state === 'idle' || d > 300))) continue;
    bd = d; best = m;
  }
  return best;
}

/** Premier sort de la barre prêt et à portée (les sorts de déplacement et les invocations restent au joueur pour l'instant). */
function sortPret(w: World, p: Player, dist: number): SkillId | null {
  for (const id of p.bar) {
    if (!id || id === p.autoAttack || id === 'arme') continue;
    const sp = p.spell(id);
    if (!sp || sp.move || sp.invoque || !p.canStart(id)) continue;
    const r = porteeSort(w, id);
    if (r > 0 ? dist <= r : dist <= p.attackReach()) return id;
  }
  return null;
}

function pointDePromenade(w: World, p: Player, e: EtatPilote): Vec | null {
  const wg = w.worldGrid;
  for (let i = 0; i < 6; i++) {
    let pt: Vec | null;
    if (wg && e.ordre.cartes.length) {
      const cases = wg.freeByMap.get(w.rng.pick(e.ordre.cartes));
      pt = cases?.length ? wg.cellToWorld(w.rng.pick(cases)) : null;
    } else pt = w.map.nearestFreeNear({ x: p.x + w.rng.range(-600, 600), y: p.y + w.rng.range(-600, 600) }, 200);
    if (!pt || presDUnePorte(w, pt)) continue;
    const ch = w.findPath(p, pt), bout = ch[ch.length - 1];   // findPath va « au plus près » d'un point injoignable
    if (bout && Math.hypot(bout.x - pt.x, bout.y - pt.y) < 60) return pt;
  }
  return null;
}

/** Toutes les PILOTE.controle s : le perso a-t-il bougé, ou sa cible perdu des PV ? Sinon il est bloqué : il change de cible ou de chemin. */
function controler(w: World, p: Player, e: EtatPilote) {
  if (w.time - e.repereT < PILOTE.controle) return;
  const bouge = Math.hypot(p.x - e.repere.x, p.y - e.repere.y) > 30;
  const m = e.cible != null ? w.monsters.find(q => q.id === e.cible) : undefined;
  const frappe = !!m && m.hp < e.cibleHp;
  if (bouge || frappe) e.bloqueT = 0;
  else {
    e.bloqueT += w.time - e.repereT; e.bilan.blocages++;
    if (m) { e.ecartes[m.id] = w.time + PILOTE.ecarte; e.cible = null; }
    e.vers = null; p.stopMove();
  }
  if (m) e.cibleHp = m.hp;
  for (const k of Object.keys(e.ecartes)) if (e.ecartes[+k] <= w.time) delete e.ecartes[+k];
  e.repere = { x: p.x, y: p.y }; e.repereT = w.time;
}

/** Un point de promenade loin des portes (marcher droit dans une porte la fait passer). */
function presDUnePorte(w: World, pt: Vec): boolean {
  return w.portes.some(po => po.ends.some(b => Math.abs(b.x - pt.x) + Math.abs(b.y - pt.y) < PILOTE.porte));
}

/** La porte de la carte du perso qui mène au terrain de chasse (sinon n'importe quelle porte libre de cette carte). */
function porteDeSortie(w: World, p: Player, e: EtatPilote): Vec | null {
  const tag = w.worldGrid?.mapAt(p.x, p.y)?.tag;
  if (!tag) return null;
  let autre: Vec | null = null;
  for (const po of w.portes) for (let i = 0; i < 2; i++) {
    const de = po.ends[i], vers = po.ends[1 - i];
    if (de.tag !== tag || (i === 1 && po.sens) || po.verrou || po.cle || po.prix || po.vers) continue;
    if (e.ordre.cartes.includes(vers.tag)) return de;
    autre ??= de;
  }
  return autre;
}
