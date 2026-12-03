import type { World } from '../../sim/world';
import type { Player } from '../../sim/player';
import type { SimEvent } from '../../sim/events';
import { exporterJoueur } from '../../sim/sauvegarde';
import { exporterPilote, appliquerArbre, cleClasse } from '../../sim/idle/pilote';
import { ajouterCompagnon, type Compagnon } from '../../sim/idle/partie';
import { BOUTIQUE_IDLE, parcheminActif,
  avanceeDe, bonusHeros, compter, momentFort, ensemble, noterAvancee, noterMax, renouveler, roleDe, verifierSucces, type Avancee, type EtatIdle, type Role,
} from '../../sim/idle/etat';
import { lirePersos, sauverPersoSeul, type Perso } from '../persos';
import { lireEtatIdle, sauverEtatIdle } from './etat';
import { ITEMS } from '../../sim/data';
import type { RapportHorsLigne } from '../../sim/idle/partie';

/** Diablofus Idle côté scène : le groupe du héros lancé (2A) est posé dans le monde, chaque héros reçoit ses bonus (Recherche,
 *  rattrapage, groupe varié, rôle, règles), et ce que le groupe fait nourrit contrats, défis, objectifs et succès. */

/** Jour du joueur (AAAA-MM-JJ, heure du téléphone). */
export const jourIdle = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Les héros qui jouent avec `slot` (lui en premier) : son groupe s'il en fait partie et n'est pas détaché, sinon lui seul. */
export function groupeDe(e: EtatIdle, slot: number): number[] {
  const g = ensemble(e);
  if (!g.includes(slot)) return [slot];
  return [slot, ...g.filter(s => s !== slot)];
}

/** Pose les compagnons du héros lancé et donne à chacun ses bonus. Renvoie l'emplacement de chaque joueur (players[i]). */
export function preparerGroupe(w: World, slot: number): number[] {
  const e = lireEtatIdle(), persos = lirePersos(), slots = [slot];
  for (const s of groupeDe(e, slot).slice(1)) {
    const p = persos[s];
    if (!p || (e.expedition?.membres.includes(s))) continue;
    const c: Compagnon = { classId: p.classe, etat: p.etat ?? null, pilote: p.ordres ?? null };
    if (ajouterCompagnon(w, c)) slots.push(s);
  }
  majBonus(w, slots);
  return slots;
}

/** Bonus de chaque héros du groupe (à refaire quand la Recherche, les rôles ou les règles changent). */
let parcheminVu = false;
export function majBonus(w: World, slots: number[], e = lireEtatIdle()) {
  parcheminVu = parcheminActif(e, Date.now());
  const classes = w.players.map(q => cleClasse(q));
  const roles: Role[] = slots.map((s, i) => roleDe(e, s, classes[i]));
  w.players.forEach((q, i) => {
    if (!q.pilote || slots[i] == null) return;
    const bh = bonusHeros(e, slots[i], classes[i], slots.length > 1 ? roles : []);
    if (parcheminVu) bh.sagesse += BOUTIQUE_IDLE.parchemin.xp;   // « Idle menus : » 4A : parchemin d'XP de groupe
    q.pilote.idle = { ...bh, ...(i > 0 ? { compagnon: true } : {}) };
    appliquerArbre(q);
  });
}

/** Sauve les compagnons dans leur propre fiche (le chef, lui, est sauvé par la scène). */
export function sauverCompagnons(w: World, slots: number[]) {
  const persos = lirePersos(), t = Date.now();
  w.players.forEach((q, i) => {
    if (i === 0 || slots[i] == null || !q.pilote) return;
    const p = persos[slots[i]]; if (!p) return;
    const etat = w.commeJoueur(q, () => exporterJoueur(w));
    const fiche: Perso = { ...p, etat: { ...etat, quetes: etat.quetes ?? p.etat?.quetes }, ordres: exporterPilote(q.pilote), ordresQuitte: t, maj: t };
    sauverPersoSeul(slots[i], fiche);
  });
}

/** Les compagnons tels qu'ils sont dans leur fiche (pour le hors ligne du groupe). */
export function compagnonsDe(w: World): Compagnon[] {
  return w.players.slice(1).map(q => ({ classId: cleClasse(q), etat: w.commeJoueur(q, () => exporterJoueur(w)), pilote: q.pilote ? { ...exporterPilote(q.pilote), pause: false } : null }));
}
/** Après le hors ligne : chaque compagnon reprend dans sa fiche ce que le fil à part a joué. */
export function rangerCompagnons(slots: number[], cs: Compagnon[] | undefined, zone: string) {
  const persos = lirePersos(), t = Date.now();
  (cs ?? []).forEach((c, i) => {
    const s = slots[i + 1], p = s != null ? persos[s] : null;
    if (!p || !c.etat) return;
    sauverPersoSeul(s, { ...p, etat: { ...c.etat, zone, quetes: c.etat.quetes ?? p.etat?.quetes }, ordres: c.pilote ?? p.ordres, ordresQuitte: t, maj: t });
  });
}

const bilanDe = (q: Player): Avancee => {
  const b = q.pilote?.bilan;
  return { tues: b?.tues ?? 0, donjons: b?.donjons ?? 0, niveaux: q.level, kamas: q.kamas, ordres: b?.ordres ?? 0, elites: b?.elites ?? 0 };
};
/** Toutes les demi-secondes : ce que le groupe a fait depuis la dernière fois. Le chef compte les monstres, donjons et ordres (pour
 *  ne pas compter chaque monstre quatre fois) ; chacun compte ses niveaux et ses kamas. Vrai si un succès vient de tomber. */
export function comptabiliser(w: World, slots: number[], bossMonde = 0): string[] {
  const e = lireEtatIdle();
  renouveler(e, jourIdle());
  if (parcheminActif(e, Date.now()) !== parcheminVu) majBonus(w, slots, e);   // parchemin pris ou fini
  const enGroupe = slots.length > 1;
  let donjons = 0;
  w.players.forEach((q, i) => {
    const s = slots[i]; if (s == null) return;
    const a = avanceeDe(e, s, bilanDe(q));
    if (i === 0) { noterAvancee(e, a, enGroupe); donjons = a.donjons; }
    else noterAvancee(e, { ...a, tues: 0, donjons: 0, ordres: 0, elites: 0 }, false);
    noterMax(e, 'niveauMax', q.level);
  });
  if (donjons) for (const s of slots) { const h = e.heros[s] ?? (e.heros[s] = { record: 0, renaissances: 0, donjons: 0 }); h.donjons += donjons; }
  if (enGroupe) noterMax(e, 'rolesDifferents', new Set(slots.map((s, i) => roleDe(e, s, cleClasse(w.players[i])))).size);
  if (bossMonde) compter(e, 'bossMonde', bossMonde);
  const nouveaux = verifierSucces(e).map(x => x.nom);
  sauverEtatIdle(e);
  return nouveaux;
}
/** Événements de la partie qui comptent pour Diablofus Idle (boss du monde). */
export const bossMondeDe = (ev: SimEvent) => (ev.k === 'bossMondeVaincu' ? 1 : 0);

const nf = (n: number) => Math.round(n).toLocaleString('fr-FR');
/** Rapport d'absence (4A) avec son moment fort (7B), gardé pour l'accueil de Diablofus Idle. */
export function noterRapport(r: RapportHorsLigne, nom: string) {
  const e = lireEtatIdle();
  const noms = Object.fromEntries(r.objets.map(o => [o.id, ITEMS.equipment[o.id]?.name ?? o.id]));
  const lignes = [`${nf(r.tues)} monstres vaincus, +${nf(r.xp)} XP, +${nf(r.kamas)} kamas`];
  if (r.niveaux) lignes.push(`${nom} : +${r.niveaux} niveau${r.niveaux > 1 ? 'x' : ''}`);
  for (const [i, c] of (r.compagnons ?? []).entries()) if (c.niveaux) lignes.push(`Compagnon ${i + 1} : +${c.niveaux} niveau${c.niveaux > 1 ? 'x' : ''}`);
  if (r.objets.length) lignes.push(`${r.objets.length} objet${r.objets.length > 1 ? 's' : ''} ramassé${r.objets.length > 1 ? 's' : ''}`);
  if (r.morts) lignes.push(`${r.morts} chute${r.morts > 1 ? 's' : ''}`);
  e.rapport = { quand: Date.now(), duree: r.duree, moment: momentFort(r, noms, r.compagnons?.length ? `Le groupe de ${nom}` : nom), lignes };
  if (r.bossMonde) compter(e, 'bossMonde', r.bossMonde);
  sauverEtatIdle(e);
}
