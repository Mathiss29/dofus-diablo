import type { WorldData } from '../gridmap';
import { WorldGrid } from '../gridmap';
import { World } from '../world';
import type { Player } from '../player';
import { BOUTIQUES, FAMILIERS, GAME_DATA, ITEMS, QUETES, RECOLTES } from '../data';
import type { Coffre } from '../coffre';
import { exporterJoueur, restaurerJoueur, type EtatJoueur } from '../sauvegarde';
import { PLAN } from './planificateur';
import { entreesPilote, exporterPilote, regleSac, noter, nomOrdre, oublierMonde, restaurerPilote, bonus, appliquerArbre, type SauvePilote, type EtatPilote } from './pilote';
import type { PlayerInput } from '../input';

/** Diablofus Idle : un héros du groupe qui suit le chef (sa classe, sa sauvegarde, son pilote). */
export interface Compagnon { classId: string; etat: EtatJoueur | null; pilote: SauvePilote | null }

/** « Diablofus en ordres » : une partie sans affichage, conduite par le pilote (hors ligne dans un Web Worker, Coach, tests).
 *  Les changements de zone (portail Incarnam ↔ Astrub) recréent le monde, comme l'affichage le fait en relançant la scène. */
export interface PartieOpts { mondes: Record<string, WorldData>; zone: string; classId: string; seed: number; etat?: EtatJoueur | null; pilote?: SauvePilote | null; aujourdhui?: string;
  /** Coffre partagé des persos en ordres : l'ordre « Déposer au coffre » y range pendant le hors ligne. */
  coffre?: Coffre;
  /** Diablofus Idle : les autres héros du groupe, qui jouent avec le perso (le chef) dans le même monde. */
  compagnons?: Compagnon[] }

export class PartieOrdres {
  w!: World;
  /** Mondes qui manquent (zone vers laquelle le pilote est parti) : la partie s'arrête là. */
  manque: string | null = null;
  /** XP de chaque monstre vaincu (événements « xp »), pour l'estimation du hors ligne. */
  xps: number[] = [];
  /** Objets ramassés depuis le début (événements « loot »). */
  objetsVus = 0;
  /** Événements « bossMondeVaincu » vus (objectif du 4e héros). */
  bossMonde = 0;
  constructor(readonly o: PartieOpts) { this.creer(o.zone, o.etat ?? null, o.pilote ?? null, undefined, o.compagnons ?? []); }

  get p() { return this.w.player; }
  get e(): EtatPilote { return this.p.pilote!; }

  private creer(zone: string, etat: EtatJoueur | null, pilote: SauvePilote | null, arrivee?: [string, number], compagnons: Compagnon[] = []) {
    const monde = GAME_DATA.zones[zone]?.open?.world ?? zone, data = this.o.mondes[monde];
    if (!data) { this.manque = monde; return; }
    const seed = (this.o.seed + (this.w ? Math.floor(this.w.time * 1000) : 0)) >>> 0;
    const w = new World({ data: GAME_DATA, zone, map: new WorldGrid(data), seed, classId: this.o.classId, items: ITEMS, quetes: QUETES, boutiques: BOUTIQUES,
      familierXp: FAMILIERS.xp, recoltes: RECOLTES, coffre: this.w?.coffre ?? this.o.coffre, aujourdhui: this.o.aujourdhui ?? '2026-11-29', tuto: false, arrivee, reprise: etat?.quetes });
    if (etat) restaurerJoueur(w, etat);
    else w.player.learnSpells(null);
    w.player.pilote = restaurerPilote(w.player, pilote);
    oublierMonde(w.player.pilote, w.player);
    appliquerArbre(w.player);
    for (const c of compagnons) ajouterCompagnon(w, c);
    w.drainEvents();
    this.w = w;
  }

  /** Un pas de jeu. Faux si la partie ne peut pas continuer (monde manquant). */
  pas(dt: number): boolean {
    if (this.manque) return false;
    const w = this.w, p = w.player;
    w.step(dt, entreesPilote(w, p, dt), entreesCompagnons(w, dt));
    for (const ev of w.drainEvents()) {
      if (ev.k === 'xp') this.xps.push(ev.n);
      else if (ev.k === 'bossMondeVaincu') this.bossMonde++;
      else if (ev.k === 'loot') this.objetsVus++;
      else if (ev.k === 'changeZone') { this.changer(ev.zone, ev.arrivee); break; }
    }
    return !this.manque;
  }
  changer(zone: string, arrivee?: [string, number]) {
    const etat = exporterJoueur(this.w), sp = exporterPilote(this.e), cs = this.compagnons();
    this.creer(zone, { ...etat, zone }, sp, arrivee, cs.map(c => ({ ...c, etat: c.etat ? { ...c.etat, zone } : null })));
  }
  /** Fait tourner s secondes de jeu. */
  jouer(s: number, dt = 1 / 30) { for (let t = 0; t < s && !this.manque; t += dt) this.pas(dt); }
  exporter() { return { zone: this.w.opts.zone, etat: exporterJoueur(this.w), pilote: exporterPilote(this.e), compagnons: this.compagnons() }; }
  /** Les compagnons tels qu'ils sont maintenant (pour les sauver ou les recréer dans une autre zone). */
  compagnons(): Compagnon[] {
    const w = this.w;
    return w.players.slice(1).map(q => ({ classId: classeDe(q), etat: w.commeJoueur(q, () => exporterJoueur(w)), pilote: q.pilote ? exporterPilote(q.pilote) : null }));
  }
}

const classeDe = (q: Player) => Object.entries(GAME_DATA.classes).find(([, c]) => c === q.cls)?.[0] ?? '';
/** Pose un héros du groupe à côté du chef, avec sa sauvegarde et son pilote (en compagnon). */
export function ajouterCompagnon(w: World, c: Compagnon): Player | null {
  if (!w.opts.data.classes[c.classId]) return null;
  const q = w.ajouterJoueur(c.classId, c.etat?.quetes && w.zone.open ? { reprise: c.etat.quetes } : undefined);
  const x = q.x, y = q.y;
  w.commeJoueur(q, () => {
    if (c.etat) restaurerJoueur(w, c.etat);
    q.x = x; q.y = y; q.stopMove();
    q.learnSpells(null);   // niveaux gagnés en expédition, renaissance : les sorts du niveau
    q.pilote = restaurerPilote(q, c.pilote);
    q.pilote.idle = { ...(q.pilote.idle ?? { sagesse: 0, prospection: 0, puissance: 0, vitalite: 0, dommages: 0, resistance: 0, soins: 0, rattrapage: 0, record: 0, variete: 0, regles: [] }), compagnon: true };
    oublierMonde(q.pilote, q);
    appliquerArbre(q);
  });
  return q;
}
/** Entrées des compagnons pilotés, par id de joueur. */
export function entreesCompagnons(w: World, dt: number): Record<number, PlayerInput> | undefined {
  if (w.players.length < 2) return undefined;
  const out: Record<number, PlayerInput> = {};
  for (let i = 1; i < w.players.length; i++) { const q = w.players[i]; if (q.pilote) out[q.id] = entreesPilote(w, q, dt); }
  return out;
}

// --- Hors ligne (idée 33, ligne « Ordres V1 : 4A ») --------------------------------------------------------------------
export const HORS_LIGNE = {
  /** Tranches de 10 min ; dans chacune, S s de vraie partie, le reste estimé à partir d'elles. */
  tranche: 600,
  /** Chaque tranche est jouée en `parts` morceaux : `simule` s de vraie partie, puis l'estimation du reste du morceau. */
  parts: 3,
  /** Les secondes jouées rapportent un peu plus que la moyenne (groupes frais autour du perso) : le reste est compté à 85 %. */
  calage: 1,
  /** Durée d'un aller-retour au Bastion quand le sac est plein (s). */
  voyage: 70,
  simule: 15,
  /** Diablofus Idle : à plusieurs héros, chaque morceau joué est plus court (le pas coûte plus cher), l'estimation fait le reste. */
  groupe: 0.6,
  /** 100 % pendant 2 h (3 h avec l'arbre), puis 75 % jusqu'à 8 h, rien au-delà. */
  plein: 7200,
  reduit: 0.75,
  max: 8 * 3600,
};
export const rendementA = (t: number, e: EtatPilote | null) => (t < HORS_LIGNE.plein + bonus(e, 'pleinHorsLigne') ? 1 : t < HORS_LIGNE.max ? HORS_LIGNE.reduit : 0) * (1 + bonus(e, 'horsLigne'));

export interface RapportHorsLigne {
  duree: number; compte: number; tranches: number;
  xp: number; niveaux: number; kamas: number; tues: number; morts: number; ordres: number;
  ressources: Record<string, number>; objets: { id: string; rarete: string }[];
  defaites: string[]; coach: string[];
  /** Diablofus Idle : ce que chaque compagnon a gagné (dans l'ordre du groupe), et les boss du monde vaincus. */
  compagnons?: { xp: number; niveaux: number }[]; bossMonde?: number;
}

interface Mesure { objets: number; xp: number; niv: number; kamas: number; potions: number; tues: number; morts: number; ordres: number; res: Record<string, number>; bag: number }
const mesurer = (pa: PartieOrdres): Mesure => {
  const p = pa.p, e = pa.e;
  return { objets: pa.objetsVus, xp: xpTotale(pa), niv: p.level, kamas: p.kamas, potions: p.potions, tues: e.bilan.tues, morts: e.bilan.morts, ordres: e.bilan.ordres, res: { ...p.resources }, bag: p.bag.length };
};
/** XP cumulée depuis le niveau 1 (pour comparer deux instants malgré les niveaux gagnés). */
export function xpTotale(pa: PartieOrdres): number { return xpDe(pa.p); }
export function xpDe(p: Player): number {
  let s = p.xp;
  for (let l = 1; l < p.level; l++) s += p.cls.xpBase * l;
  return s;
}

/** Calcule une absence de `secondes` : par tranches de 10 min, S s de vraie partie puis le reste estimé (XP, kamas, ressources,
 *  monstres) au rendement du moment. L'équipement trouvé n'est que celui des secondes vraiment jouées. `avance` reçoit la part faite. */
export function horsLigne(pa: PartieOrdres, secondes: number, avance?: (part: number) => void): RapportHorsLigne {
  const total = Math.min(secondes, HORS_LIGNE.max), r: RapportHorsLigne = { duree: secondes, compte: 0, tranches: 0, xp: 0, niveaux: 0, kamas: 0, tues: 0, morts: 0, ordres: 0, ressources: {}, objets: [], defaites: [], coach: [] };
  const debut = mesurer(pa), objets0 = new Set(pa.p.bag.map(it => it.uid));
  const compagnons = () => pa.w.players.slice(1), c0 = compagnons().map(q => ({ xp: xpDe(q), niv: q.level })), boss0 = pa.bossMonde;
  noter(pa.e, `Hors ligne : ${Math.round(secondes / 60)} min à rattraper`, 'info');
  for (let t = 0; t < total && !pa.manque; t += HORS_LIGNE.tranche) {
    const long = Math.min(HORS_LIGNE.tranche, total - t), rend = rendementA(t, pa.e);
    r.compte += long * rend; r.tranches++;
    for (let k = 0; k < HORS_LIGNE.parts && !pa.manque; k++) {
      const part = long / HORS_LIGNE.parts, sim = Math.min(HORS_LIGNE.simule * (pa.w.players.length > 1 ? HORS_LIGNE.groupe : 1), part * rend);
      const a = mesurer(pa), o0 = pa.e.file[0], ca = compagnons().map(xpDe); pa.xps = [];
      pa.jouer(sim);
      const b = mesurer(pa), o1 = pa.e.file[0], cb = compagnons().map(xpDe);
      // le reste du morceau : estimé, seulement si l'ordre n'a pas changé (une file qui avance se joue pour de vrai)
      const reste = part * rend - sim;
      if (reste <= 0 || sim <= 0) continue;
      if (o0 === o1) {
        let f = reste / sim * HORS_LIGNE.calage;
        // le sac se remplit aussi pendant le reste : autant d'allers-retours au Bastion en moins de temps de chasse
        const objets = (b.objets - a.objets) * f, voyages = objets / Math.max(10, pa.p.tailleSac);
        if (voyages > 0 && regleSac(pa.e) !== 'defaire') f *= Math.max(0.3, 1 - voyages * HORS_LIGNE.voyage / reste);
        const c = pa.e.cours, dk = b.tues - a.tues;
        // ne pas dépasser la fin de l'ordre (monstres ou minutes)
        if (o1 && c && (o1.k === 'chasser' || o1.k === 'recolter')) {
          if (o1.fin.tues && dk > 0) f = Math.min(f, Math.max(0, (o1.fin.tues - c.tues) / dk));
          if (o1.fin.minutes) f = Math.min(f, Math.max(0, (o1.fin.minutes * 60 - c.duree) / sim));
        }
        const ordinaire = mediane(pa.xps) * pa.xps.length;
        appliquerEstime(pa, a, b, f, ordinaire);
        // les compagnons : leur XP du morceau, à la même part « ordinaire » que celle du chef
        const part = b.xp - a.xp > 0 ? Math.min(1, ordinaire / (b.xp - a.xp)) : 1;
        compagnons().forEach((q, i) => {
          const xp = Math.round(Math.max(0, (cb[i] ?? 0) - (ca[i] ?? 0)) * part * f);
          if (xp > 0 && cb.length === ca.length) pa.w.commeJoueur(q, () => q.gainXp(Math.round(xp / (1 + q.stat('sagesse') / 100)), pa.w));
        });
        pa.w.drainEvents();
        if (c) { c.duree += sim * f; c.tues += Math.round(dk * f); }
        pa.e.horloge += sim * f;
      } else pa.jouer(Math.min(reste, 60));   // l'ordre a changé : encore un peu de vraie partie, sans estimer
    }
    avance?.(Math.min(1, (t + long) / total));
  }
  const fin = mesurer(pa);
  r.xp = Math.round(fin.xp - debut.xp); r.niveaux = fin.niv - debut.niv; r.kamas = fin.kamas - debut.kamas; r.tues = fin.tues - debut.tues; r.morts = fin.morts - debut.morts; r.ordres = fin.ordres - debut.ordres;
  for (const [k, n] of Object.entries(fin.res)) { const d = n - (debut.res[k] ?? 0); if (d) r.ressources[k] = d; }
  r.objets = pa.p.bag.filter(it => !objets0.has(it.uid)).map(it => ({ id: it.id, rarete: it.rarity }));
  r.defaites = pa.e.journal.filter(l => l.genre === 'mort').slice(-5).map(l => l.texte);
  r.coach = coachSimple(pa);
  if (c0.length) r.compagnons = compagnons().map((q, i) => ({ xp: Math.round(xpDe(q) - (c0[i]?.xp ?? 0)), niveaux: q.level - (c0[i]?.niv ?? q.level) }));
  r.bossMonde = pa.bossMonde - boss0;
  noter(pa.e, `Retour : ${Math.round(r.compte / 60)} min comptées, +${r.xp} XP, +${r.kamas} kamas, ${r.tues} monstres`, 'info');
  return r;
}

/** Ajoute f fois ce qui a été gagné entre a et b (XP par gainXp pour passer les niveaux, kamas, ressources, monstres). */
/** XP du reste : XP « ordinaire » d'un monstre (médiane, sans les bonus d'une première carte vidée) × monstres. */
const mediane = (l: number[]) => { if (!l.length) return 0; const t = [...l].sort((x, y) => x - y); return t[Math.floor(t.length / 2)]; };
function appliquerEstime(pa: PartieOrdres, a: Mesure, b: Mesure, f: number, xpOrdinaire: number) {
  const p = pa.p, w = pa.w, e = pa.e;
  if (f <= 0) return;
  const xp = Math.round(Math.min(b.xp - a.xp, xpOrdinaire) * f);
  // gainXp ajoute la Sagesse : on la retire de ce qui a été mesuré (déjà compris dedans)
  if (xp > 0) w.commeJoueur(p, () => p.gainXp(Math.round(xp / (1 + p.stat('sagesse') / 100)), w));
  p.kamas += Math.max(0, Math.round((b.kamas - a.kamas) * f));
  for (const [k, n] of Object.entries(b.res)) {
    const d = n - (a.res[k] ?? 0);
    if (d > 0) p.resources[k] = (p.resources[k] ?? 0) + Math.round(d * f);
  }
  e.bilan.tues += Math.round((b.tues - a.tues) * f);
  e.bilan.morts += Math.round((b.morts - a.morts) * f);
  // les potions bues (ou regagnées) pendant le reste du morceau
  p.potions = Math.max(0, Math.min(p.potionsMax, p.potions + Math.round((b.potions - a.potions) * f)));
  w.drainEvents();
}

// --- Coach (idée 9) ------------------------------------------------------------------------------------------------
/** Coach simple : lit les défaites du journal et donne un conseil. */
export function coachSimple(pa: { e: EtatPilote; p: Player }): string[] { return coachConseils(pa).map(c => c.texte); }

/** Les conseils du Coach, chacun avec le réglage qu'« Appliquer » met en place (« Ordres téléphone : » 8B). */
export function coachConseils(pa: { e: EtatPilote; p: Player }): { texte: string; reglage?: { posture?: 'prudent'; potion?: number } }[] {
  const e = pa.e, p = pa.p, out: { texte: string; reglage?: { posture?: 'prudent'; potion?: number } }[] = [];
  const morts = e.journal.filter(l => l.genre === 'mort');
  if (!morts.length) return out;
  const tueurs = new Map<string, number>();
  for (const l of morts) { const m = /sous les coups de (.+)$/.exec(l.texte); if (m) tueurs.set(m[1], (tueurs.get(m[1]) ?? 0) + 1); }
  const pire = [...tueurs.entries()].sort((a, b) => b[1] - a[1])[0];
  if (pire && pire[1] >= 2) out.push({ texte: `${pire[0]} t'a fait tomber ${pire[1]} fois : passe en posture Prudent sur cet ordre, ou prends « Prudence » dans la branche Survie.`, reglage: e.reglages.posture !== 'prudent' ? { posture: 'prudent' } : undefined });
  if (p.potions <= 0) out.push({ texte: 'Plus aucune potion : il en reprend au Zaap. Monte le seuil de potion pour les boire plus tôt, ou prends « Gorgée ».', reglage: e.reglages.potion < 0.5 ? { potion: 0.5 } : undefined });
  if (e.reglages.potion < 0.3 && !pire) out.push({ texte: 'Ton seuil de potion est bas : il boit tard. Remonte-le à 40 % si les défaites continuent.', reglage: { potion: 0.4 } });
  if (morts.length >= 3 && !out.length) out.push({ texte: 'Trois défaites ou plus : choisis une sous-zone de quelques niveaux plus bas, puis reviens plus fort.' });
  return out;
}

/** Vrai Coach (8C, donjons) : rejoue le donjon depuis l'entrée avec le même perso et la même graine, avec 3 réglages,
 *  et dit lequel passe (ou va le plus loin). */
export function coachDonjon(o: PartieOpts, donjon: string, duree = 240): { reglage: string; reussi: boolean; vagues: number; morts: number }[] {
  const essais: { nom: string; posture: 'prudent' | 'equilibre' | 'agressif'; potion: number }[] = [
    { nom: 'Prudent, potion à 55 %', posture: 'prudent', potion: 0.55 },
    { nom: 'Équilibre, potion à 45 %', posture: 'equilibre', potion: 0.45 },
    { nom: 'Agressif, potion à 35 %', posture: 'agressif', potion: 0.35 },
  ];
  return essais.map(es => {
    const sp: SauvePilote = { ...(o.pilote ?? ({} as SauvePilote)), file: [{ k: 'donjon', zone: o.zone, nom: donjon, fois: 1 }], cours: null };
    const pa = new PartieOrdres({ ...o, pilote: sp });
    pa.e.reglages = { ...pa.e.reglages, posture: es.posture, potion: es.potion };
    // depuis l'entrée : le perso est posé devant la porte du donjon
    const po = pa.w.entreeDonjon(donjon);
    if (po && pa.w.opts.zone === o.zone) { const q = pa.w.map.nearestFree(po.ends[0].x, po.ends[0].y + 60); pa.p.x = q.x; pa.p.y = q.y; }
    const morts0 = pa.e.bilan.morts;
    let vagues = 0, reussi = false;
    for (let t = 0; t < duree && !pa.manque; t += 1 / 30) {
      pa.pas(1 / 30);
      const a = pa.w.arene;
      if (a) vagues = Math.max(vagues, (a as unknown as { vague?: number }).vague ?? 0);
      if (pa.e.bilan.morts > morts0) break;
      if (a?.fini) { reussi = true; break; }
    }
    return { reglage: es.nom, reussi, vagues, morts: pa.e.bilan.morts - morts0 };
  });
}

export { nomOrdre };

/** Alerte Discord (8B) : heure prévue où la file sera finie (temps de jeu converti en temps réel : 100 % 2 h, puis 75 %),
 *  ou bien la fin des 8 h comptées si la file ne s'arrête pas d'elle-même. `nom` : le nom du perso. */
/** « Ordres téléphone : » 2B : minutes de jeu qui restent à chaque ordre de la file (null : il ne s'arrête pas de lui-même). */
export function minutesOrdres(e: EtatPilote): (number | null)[] {
  return e.file.map((o, i) => {
    const c = i === 0 ? e.cours : null;
    if (o.k === 'chasser' || o.k === 'recolter') {
      let m = Infinity;
      if (o.fin.minutes) m = Math.min(m, o.fin.minutes - (c ? c.duree / 60 : 0));
      if (o.fin.tues) m = Math.min(m, (o.fin.tues - (c?.tues ?? 0)) / PLAN.tuesParMinute);
      return Number.isFinite(m) ? Math.max(0, m) : null;
    }
    if (o.k === 'donjon') return 5 * Math.max(0, o.fois - (c?.faits ?? 0));
    return o.k === 'vendre' ? 1.5 : o.k === 'coffre' ? (o.vendre ? 2 : 1) : o.k === 'quete' ? 10 : 1;
  });
}

/** Minutes réelles d'absence pour `jeu` minutes de jeu du pilote (100 % pendant 2 h, puis 75 %). */
export function reelDepuisJeu(e: EtatPilote, jeu: number): number {
  const plein = (HORS_LIGNE.plein + bonus(e, 'pleinHorsLigne')) / 60;
  return jeu <= plein ? jeu : plein + (jeu - plein) / HORS_LIGNE.reduit;
}

export function finEstimee(e: EtatPilote, depuis: number, nom: string): { fin: number; texte: string } {
  let jeu = 0, borne = e.file.length > 0;
  for (const m of minutesOrdres(e)) { if (m == null) { borne = false; break; } jeu += m; }
  const max = HORS_LIGNE.max / 60, reel = reelDepuisJeu(e, jeu);
  if (!borne || reel >= max) return { fin: depuis + max * 60e3, texte: `Diablofus Idle : ${nom} a fait ses 8 h d'absence, la plus longue qui compte. Reviens lui donner de nouveaux ordres !` };
  return { fin: depuis + reel * 60e3, texte: `Diablofus Idle : ${nom} a fini sa file d'ordres. Viens voir ce qu'il a rapporté !` };
}
