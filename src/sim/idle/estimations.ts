import type { Player } from '../player';
import type { EtatPilote } from './pilote';

/** « Ordres téléphone : » 12B, 12C et 21B : ce que le pilote va faire bientôt, estimé au rendement des dernières minutes
 *  (niveau suivant, sac plein). Les relevés sont pris toutes les ÉCHANTILLON s de jeu du pilote et ne sont pas sauvegardés :
 *  juste après une arrivée, il n'y a pas encore d'estimation. Rien ici ne tire au hasard. */
export const ESTIMATION = {
  /** Un relevé toutes les 30 s de jeu. */
  echantillon: 30,
  /** On garde 10 min de relevés. */
  garde: 20,
  /** Il faut au moins 90 s entre le premier et le dernier relevé pour estimer. */
  min: 90,
};

export interface Releve { t: number; xp: number; entres: number; sac: number }
const releves = new WeakMap<EtatPilote, Releve[]>();

/** XP cumulée depuis le niveau 1 (pour comparer deux instants malgré les niveaux gagnés). */
export function xpCumulee(p: Player): number {
  let s = p.xp;
  for (let l = 1; l < p.level; l++) s += p.cls.xpBase * l;
  return s;
}

/** À appeler à chaque pas du pilote : prend un relevé quand il le faut. */
export function relever(e: EtatPilote, p: Player) {
  let l = releves.get(e);
  if (!l) { l = []; releves.set(e, l); }
  const d = l[l.length - 1];
  if (d && e.horloge - d.t < ESTIMATION.echantillon && e.horloge >= d.t) return;
  if (d && e.horloge < d.t) l.length = 0;   // horloge revenue en arrière (partie rechargée) : on repart de zéro
  const sac = p.bag.length, entres = (d?.entres ?? 0) + Math.max(0, sac - (d?.sac ?? sac));
  l.push({ t: e.horloge, xp: xpCumulee(p), entres, sac });
  if (l.length > ESTIMATION.garde) l.splice(0, l.length - ESTIMATION.garde);
}

export interface Estimations {
  /** Secondes de jeu avant le niveau suivant (null : pas assez de relevés, ou aucune XP gagnée). */
  niveau: number | null;
  /** Secondes de jeu avant le sac plein (0 : déjà plein ; null : il ne se remplit pas). */
  sacPlein: number | null;
  /** XP et objets par minute, pour l'affichage. */
  xpMin: number;
  objetsMin: number;
}

export function estimer(e: EtatPilote, p: Player): Estimations {
  const l = releves.get(e) ?? [], a = l[0], b = l[l.length - 1];
  const r: Estimations = { niveau: null, sacPlein: p.bag.length >= p.tailleSac ? 0 : null, xpMin: 0, objetsMin: 0 };
  if (!a || !b || b.t - a.t < ESTIMATION.min) return r;
  const dt = b.t - a.t, xps = (b.xp - a.xp) / dt, ops = (b.entres - a.entres) / dt;
  r.xpMin = xps * 60; r.objetsMin = ops * 60;
  const reste = p.xpNeeded - p.xp;
  if (xps > 0 && reste > 0) r.niveau = reste / xps;
  if (r.sacPlein == null && ops > 0) r.sacPlein = (p.tailleSac - p.bag.length) / ops;
  return r;
}

/** Relevés du pilote (tests). */
export const relevesDe = (e: EtatPilote) => releves.get(e) ?? [];

/** Niveau atteint après `minutes` de jeu au rythme `xpMin` (XP par minute), pour « niveau 20 au réveil » (6B). */
export function niveauApres(p: Player, xpMin: number, minutes: number): number {
  let xp = p.xp + xpMin * Math.max(0, minutes), lv = p.level;
  while (lv < p.cls.maxLevel && xp >= p.cls.xpBase * lv) { xp -= p.cls.xpBase * lv; lv++; }
  return lv;
}
