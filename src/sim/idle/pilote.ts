import type { World } from '../world';
import type { Player } from '../player';
import type { Monster } from '../monster';
import type { Vec } from '../iso';
import type { SkillId } from '../defs';
import type { Stat } from '../items';
import { RARITIES, type Rarity } from '../items';
import { NO_INPUT, type PlayerInput } from '../input';
import { porteeSort } from '../apercu';
import { liensAPied, plusCourt, type Lien } from '../trajet';
import ORDRES from '../../data/ordres.json';
import { GAME_DATA } from '../data';
import { COFFRE } from '../coffre';
import { relever } from './estimations';
import { GROUPE, type BonusIdle } from './etat';

/** « Diablofus en ordres » (V1, 2026-11-29) : le pilote joue le perso tout seul. Il ne fait que produire les entrées d'un pas
 *  (comme un joueur au clavier) ; la partie reste celle de Diablofus. Le joueur lui donne une file d'ordres (Chasser, Donjon,
 *  Récolter, Fabriquer, Vendre), règle sa façon de combattre et dépense ses points de Maîtrise dans l'arbre du pilote.
 *  Tout le hasard passe par world.rng ; l'état du pilote est rangé dans le perso (Player.pilote), jamais dans le monde. */

// --- Les ordres ----------------------------------------------------------------------------------------------------
/** Conditions d'arrêt d'un ordre (la première atteinte l'arrête ; aucune = jusqu'à ce que tu le changes). */
export interface Fin { tues?: number; minutes?: number; niveau?: number; objet?: { id: string; n: number } }
export type Ordre =
  /** Chasser dans une sous-zone (sub) ou sur des cartes précises (« Chasser ici » : la carte et ses voisines). */
  | { k: 'chasser'; zone: string; sub: number | null; cartes: string[]; nom: string; fin: Fin }
  /** Faire un donjon (arène en vagues) n fois ; la clé est achetée si besoin. */
  | { k: 'donjon'; zone: string; nom: string; fois: number }
  /** Récolter une ressource (son métier doit avoir le niveau). */
  | { k: 'recolter'; zone: string; item: string; fin: Fin }
  /** Fabriquer n fois une recette (index dans items.recipes), à un atelier de la zone. */
  | { k: 'fabriquer'; recette: number; n: number }
  /** Aller au Bastion : défaire l'équipement en trop chez Kerubim et vendre les ressources aux marchands. */
  | { k: 'vendre' }
  /** « Ordres téléphone : » 20A + 20C : aller au coffre partagé le plus proche (Banque d'Astrub ou Havre-Sac), y ranger
   *  l'équipement de rareté `min` et plus, puis (si `vendre`) passer chez Kerubim et les marchands pour le reste. */
  | { k: 'coffre'; min: Rarity; vendre: boolean }
  /** Diablofus Idle (« Idle menus : » 5A) : jouer une quête de Diablofus déjà prise (aller, parler, vaincre, élite, objets de
   *  monstres, donjon). Une étape d'un autre genre (fabriquer, équiper, défense…) : l'ordre s'arrête et le dit. */
  | { k: 'quete'; id: string; nom: string };
/** « Ordres téléphone : » 21A : ce que fait le pilote quand le sac est plein. */
export type RegleSac = 'coffre' | 'vendre' | 'defaire' | 'demander';

export type Posture = 'prudent' | 'equilibre' | 'agressif';
/** Règle d'un sort : toujours, seulement sur un groupe (3 monstres ou plus autour), seulement sur un élite ou un boss, jamais,
 *  ou seulement quand ses PV sont bas (soins). */
export type RegleSort = 'toujours' | 'groupe' | 'elite' | 'jamais' | 'pvBas';
export interface Reflexes { sacPlein: boolean; archi: boolean; pvBas: boolean; defaites: boolean }
export interface Reglages { posture: Posture; potion: number; sorts: Record<string, RegleSort>; reflexes: Reflexes; distance: number; soin: number;
  /** Message privé Discord quand la file est finie ou le hors ligne plein (page ordres, connecté). */
  alerte?: boolean;
  /** Sac plein (21A). Absent (parties d'avant) : le réflexe « demander », sinon vendre. */
  sac?: RegleSac;
  /** Diablofus Idle (8B) : équiper seul ce qui vaut mieux (absent = oui). */
  equiperAuto?: boolean }

export interface Decision { id: 'archi' | 'sacPlein' | 'defaites' | 'legendaire'; texte: string; options: string[]; defaut: number; reste: number; total: number; m?: number; uid?: number }
export interface LigneJournal { t: number; texte: string; genre: 'ordre' | 'mort' | 'butin' | 'niveau' | 'decision' | 'info' }
/** Où en est l'ordre en tête de file. */
export interface Cours { duree: number; tues: number; faits: number; morts: number[]; phase: string; t: number; n0: number; niv0: number }

export interface EtatPilote {
  file: Ordre[];
  cours: Cours | null;
  reglages: Reglages;
  /** Nœuds de l'arbre pris, et points de Maîtrise gagnés (un par niveau gagné en jouant ici, plus un toutes les 2 h de jeu). */
  arbre: string[];
  maitrise: number;
  /** Décision en direct (8 s) : sans réponse, le choix par défaut s'applique. */
  decision: Decision | null;
  /** Temps de jeu du pilote (s) : sert d'horloge à tout ce qui doit survivre à un changement de zone. */
  horloge: number;
  journal: LigneJournal[];
  bilan: { tues: number; morts: number; potions: number; sorts: number; ramasses: number; blocages: number; ordres: number; kamas: number; donjons?: number; elites?: number };
  /** Diablofus Idle : bonus du héros (Recherche, rattrapage, groupe varié), son rôle et les règles du groupe ; compagnon : il suit le chef (players[0]). */
  idle?: BonusIdle & { compagnon?: boolean };
  /** Ce qui ne survit pas à un changement de monde (identifiants de monstres, points de passage). */
  cible: number | null;
  cibleHp: number;
  vers: Vec | null;
  /** Pas de côté avant de reprendre la porte par laquelle il vient d'arriver. */
  ecart?: Vec | null;
  /** En pause (page ordres) : le perso attend, la file et l'arbre sont gardés. */
  pause?: boolean;
  potionsVues?: number;
  ecartes: Record<number, number>;
  repere: Vec;
  repereT: number;
  bloqueT: number;
  aTerreT: number;
  /** Itinéraire vers une autre carte ou zone (portes, portails, passages). */
  voie: { but: string; liens: Lien[]; t: number } | null;
  /** Monstres de la file déjà connus (archimonstres signalés) ; niveau au dernier contrôle (Maîtrise). */
  vus: number[];
  niveauVu: number;
  /** Règle du sac plein déjà appliquée pour ce sac plein (pas de boucle si rien ne peut sortir du sac). */
  sacVu?: boolean;
  /** Diablofus Idle : dernier départ en Zaap vers une autre zone. */
  zaapT?: number;
}

export const PILOTE = {
  vue: 900,
  potion: 0.45,
  controle: 3,
  ecarte: 20,
  ramasse: 500,
  releve: 3,
  porte: 160,
  /** Décisions en direct (8 s, idée 25). */
  decision: 8,
  /** File : 5 ordres, plus ceux de l'arbre (Stratège). */
  file: 5,
  /** Vendre : aller-retour au Bastion (s). */
  voyage: 40,
  /** Prix des ressources chez les marchands : kamas par niveau de l'objet (au moins 1). */
  prixRessource: 0.6,
  /** Deux morts sur le même ordre en moins de 10 min : réflexe « 2 défaites ». */
  defaites: 600,
  /** Point de Maîtrise en plus toutes les N s de jeu du pilote. */
  maitriseT: 7200,
  /** Combien de lignes de journal on garde. */
  journal: 80,
};

type DefClasse = { posture: Posture; potion: number; distance?: number; soin?: number; texte: string };
const CLASSES = ORDRES.classes as Record<string, DefClasse>;
export interface NoeudArbre { id: string; b: string; nom: string; texte: string; e: Record<string, number> }
export const ARBRE = ORDRES.arbre as unknown as NoeudArbre[];
/** Sous-zones de chasse et donjons des ordres : tirés des cartes du jeu (chaque nouvelle région arrive dans Idle toute seule).
 *  Chasse = sous-zones avec des groupes de monstres, sauf `ORDRES.chasseExclues` ; donjons = toutes les listes de donjons des zones. */
type SousZoneVue = { monsters: string[]; groupsPerMap: number; level: number };
type ZoneVue = { open?: { subareas?: Record<string, SousZoneVue>; donjons?: { nom: string }[]; donjonsTest?: { nom: string }[]; donjonsV06?: { nom: string }[]; donjonsV07?: { nom: string }[] } };
export function listesOrdres(zones: Record<string, ZoneVue>): { chasse: Record<string, number[]>; donjons: Record<string, string[]> } {
  const exclues = new Set(ORDRES.chasseExclues as number[]), chasse: Record<string, number[]> = {}, donjons: Record<string, string[]> = {};
  for (const [z, d] of Object.entries(zones)) {
    const o = d.open; if (!o) continue;
    const c = Object.entries(o.subareas ?? {}).filter(([k, s]) => s.monsters.length && s.groupsPerMap > 0 && !exclues.has(+k)).sort((a, b) => a[1].level - b[1].level).map(([k]) => +k);
    if (c.length) chasse[z] = c;
    const l = [...new Set([...(o.donjons ?? []), ...(o.donjonsTest ?? []), ...(o.donjonsV06 ?? []), ...(o.donjonsV07 ?? [])].map(x => x.nom))];
    if (l.length) donjons[z] = l;
  }
  return { chasse, donjons };
}
const LISTES = listesOrdres(GAME_DATA.zones as unknown as Record<string, ZoneVue>);
export const CHASSE_V1 = LISTES.chasse;
export const DONJONS_V1 = LISTES.donjons;
export const BRANCHES = ORDRES.branches as Record<string, { nom: string; couleur: string; texte: string }>;

// --- Démarrage, réglages par classe ---------------------------------------------------------------------------------
/** Clé de la classe du perso (« iop », « cra »…). */
export const cleClasse = (p: Player) => Object.entries(GAME_DATA.classes).find(([, c]) => c === p.cls || c.name === p.cls.name)?.[0] ?? '';
export function reglagesDeClasse(p: Player): Reglages {
  const d = CLASSES[cleClasse(p)] ?? { posture: 'equilibre', potion: PILOTE.potion, texte: '' };
  const sorts: Record<string, RegleSort> = {};
  for (const [id, sp] of Object.entries(p.cls.spells)) {
    if (sp.soin && sp.soinLanceur !== false) sorts[id] = 'pvBas';   // Eniripsa : ses mots soignent d'abord lui-même
    else if (sp.hit?.shape === 'circle' && !sp.move && sp.hit.radius >= 90) sorts[id] = 'groupe';   // grande zone : sur un groupe
  }
  return { posture: d.posture, potion: d.potion, sorts, reflexes: { sacPlein: true, archi: true, pvBas: true, defaites: true }, distance: d.distance ?? 0, soin: d.soin ?? 0.6, sac: 'coffre' };
}
export const texteClasse = (cls: string) => CLASSES[cls]?.texte ?? '';

export function nouveauPilote(p: Player, file: Ordre[] = []): EtatPilote {
  return { file, cours: null, reglages: reglagesDeClasse(p), arbre: [], maitrise: 0, decision: null, horloge: 0, journal: [],
    bilan: { tues: 0, morts: 0, potions: 0, sorts: 0, ramasses: 0, blocages: 0, ordres: 0, kamas: 0 },
    cible: null, cibleHp: 0, vers: null, ecartes: {}, repere: { x: p.x, y: p.y }, repereT: 0, bloqueT: 0, aTerreT: 0, voie: null, vus: [], niveauVu: p.level };
}

/** « Chasser ici » : la carte du perso et ses huit voisines (celles qui existent). */
export function ordreChasserIci(w: World, p: Player): Ordre {
  const wg = w.worldGrid, m = wg?.mapAt(p.x, p.y);
  if (!wg || !m) return { k: 'chasser', zone: w.opts.zone, sub: null, cartes: [], nom: 'ici', fin: {} };
  if (m.inside) {   // dans une maison : autour de la carte où sa porte mène
    const po = w.portes.find(q => !q.vers && q.ends.some(b => b.tag === m.tag) && q.ends.some(b => !wg.mapByTag(b.tag)?.inside));
    const dehors = po && wg.mapByTag(po.ends.find(b => !wg.mapByTag(b.tag)?.inside)!.tag);
    if (dehors) return ordreChasserIci(w, { x: wg.cellToWorld(wg.freeByMap.get(dehors.tag)![0]).x, y: wg.cellToWorld(wg.freeByMap.get(dehors.tag)![0]).y } as Player);
  }
  const cartes: string[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const v = dx || dy ? wg.mapByCoords(m.x + dx, m.y + dy) : m;
    if (v && !v.inside && wg.freeByMap.get(v.tag)?.length) cartes.push(v.tag);
  }
  if (!cartes.length) cartes.push(m.tag);
  const sz = w.zone.open?.subareas[String(m.sub)]?.name;
  return { k: 'chasser', zone: w.opts.zone, sub: null, cartes, nom: sz ? `autour de [${m.x},${m.y}] (${sz})` : `autour de [${m.x},${m.y}]`, fin: {} };
}

/** Démarre le pilote (« Chasser ici » si la file est vide), ou le relance s'il était en pause. */
export function demarrerPilote(w: World, p: Player, ordre?: Ordre) {
  if (!p.pilote) p.pilote = nouveauPilote(p);
  const e = p.pilote;
  if (ordre) { e.file = [ordre]; e.cours = null; noter(e, `Nouvel ordre : ${nomOrdre(w, ordre)}`, 'ordre'); }
  else if (!e.file.length) e.file = [ordreChasserIci(w, p)];
  oublierMonde(e, p);
  appliquerArbre(p);
}
/** Coupe le pilote (partie de test : le clavier reprend la main). */
export function arreterPilote(p: Player) { p.pilote = null; p.stopMove(); }
/** Pause de la page ordres : le perso attend sur place, la file, les réglages et l'arbre restent. */
export function pauserPilote(p: Player, oui: boolean) {
  const e = p.pilote; if (!e) return;
  e.pause = oui; if (oui) p.stopMove(); else oublierMonde(e, p);
  noter(e, oui ? 'Pause' : 'Reprend les ordres', 'info');
}

/** Après un changement de monde (zone, rechargement) : les identifiants de monstres et les points de passage ne valent plus. */
export function oublierMonde(e: EtatPilote, p: Player) {
  e.cible = null; e.cibleHp = 0; e.vers = null; e.ecartes = {}; e.repere = { x: p.x, y: p.y }; e.repereT = e.horloge; e.bloqueT = 0; e.voie = null; e.ecart = null; e.vus = [];
  if (e.decision?.m != null) e.decision = null;
}

// --- Sauvegarde ---------------------------------------------------------------------------------------------------
export type SauvePilote = Pick<EtatPilote, 'file' | 'cours' | 'reglages' | 'arbre' | 'maitrise' | 'horloge' | 'journal' | 'bilan' | 'niveauVu'> & { pause?: boolean; idle?: EtatPilote['idle'] };
export function exporterPilote(e: EtatPilote, pause = false): SauvePilote {
  const { file, cours, reglages, arbre, maitrise, horloge, journal, bilan, niveauVu, idle } = e;
  return JSON.parse(JSON.stringify({ file, cours, reglages, arbre, maitrise, horloge, journal, bilan, niveauVu, pause: pause || !!e.pause, ...(idle ? { idle } : {}) })) as SauvePilote;
}
export function restaurerPilote(p: Player, s: SauvePilote | null | undefined): EtatPilote {
  const e = nouveauPilote(p);
  if (s && typeof s === 'object') {
    if (Array.isArray(s.file)) e.file = s.file.filter(o => o && typeof o === 'object' && typeof o.k === 'string');
    if (s.cours && typeof s.cours === 'object') e.cours = { ...s.cours, morts: Array.isArray(s.cours.morts) ? s.cours.morts : [] };
    if (s.reglages) e.reglages = { ...e.reglages, ...s.reglages, reflexes: { ...e.reglages.reflexes, ...s.reglages.reflexes }, sorts: { ...e.reglages.sorts, ...s.reglages.sorts } };
    e.arbre = Array.isArray(s.arbre) ? s.arbre.filter(id => ARBRE.some(n => n.id === id)) : [];
    e.maitrise = Number(s.maitrise) || 0; e.horloge = Number(s.horloge) || 0;
    e.journal = Array.isArray(s.journal) ? s.journal.slice(-PILOTE.journal) : [];
    e.bilan = { ...e.bilan, ...s.bilan };
    e.niveauVu = Number(s.niveauVu) || p.level;
    e.pause = !!s.pause;
    if (s.idle && typeof s.idle === 'object') e.idle = { ...s.idle, regles: Array.isArray(s.idle.regles) ? s.idle.regles : [] };
  }
  e.repereT = e.horloge;
  return e;
}

// --- Arbre du pilote -------------------------------------------------------------------------------------------------
/** Somme d'un effet de l'arbre (nœuds pris). */
export function bonus(e: EtatPilote | null | undefined, k: string): number {
  let s = 0;
  if (e) for (const id of e.arbre) s += ARBRE.find(n => n.id === id)?.e[k] ?? 0;
  return s;
}
export const pointsLibres = (e: EtatPilote) => e.maitrise - e.arbre.length;
/** Un nœud se prend s'il reste un point et que le précédent de sa branche est pris. */
export function peutPrendre(e: EtatPilote, id: string): boolean {
  const n = ARBRE.find(x => x.id === id);
  if (!n || e.arbre.includes(id) || pointsLibres(e) <= 0) return false;
  const br = ARBRE.filter(x => x.b === n.b), i = br.indexOf(n);
  return i === 0 || e.arbre.includes(br[i - 1].id);
}
export function prendreNoeud(p: Player, id: string): boolean {
  const e = p.pilote;
  if (!e || !peutPrendre(e, id)) return false;
  e.arbre.push(id); appliquerArbre(p);
  noter(e, `Arbre : ${ARBRE.find(n => n.id === id)!.nom}`, 'info');
  return true;
}
/** Rend tous les points de l'arbre (gratuit en V1). */
export function oublierArbre(p: Player) { if (p.pilote) { p.pilote.arbre = []; appliquerArbre(p); } }
/** Les nœuds à caractéristiques (Puissance, Vitalité %, Prospection) deviennent des bonus du perso tant que le pilote joue. */
export function appliquerArbre(p: Player) {
  p.mods = p.mods.filter(m => m.src !== 'arbre');
  const e = p.pilote;
  if (e) {
    const pu = bonus(e, 'puissance'), pr = bonus(e, 'prospection'), vi = bonus(e, 'vitalite');
    if (pu) p.addMod('puissance' as Stat, pu, Infinity, 'arbre');
    if (pr) p.addMod('prospection' as Stat, pr, Infinity, 'arbre');
    if (vi) p.addMod('vitalite' as Stat, Math.round((p.maxHp * vi) / 100), Infinity, 'arbre');
  }
  appliquerIdle(p);
  const hp = p.hp; p.recompute(); p.hp = Math.min(hp, p.maxHp);
}
/** Diablofus Idle : Recherche, rattrapage XP ×2 jusqu'au record (12A) et bonus de groupe varié, en bonus du perso (source « idle »). */
export function appliquerIdle(p: Player) {
  p.mods = p.mods.filter(m => m.src !== 'idle');
  const b = p.pilote?.idle;
  if (!b) return;
  const sag = b.sagesse + b.variete + (p.level < b.record ? b.rattrapage : 0);
  const ajoute = (k: string, n: number) => { if (n) p.addMod(k as Stat, n, Infinity, 'idle'); };
  ajoute('sagesse', sag); ajoute('prospection', b.prospection); ajoute('puissance', b.puissance); ajoute('dommages', b.dommages); ajoute('soins', b.soins);
  if (b.vitalite) ajoute('vitalite', Math.round(p.cls.hp * b.vitalite / 100 * Math.max(1, p.level / 10)));
  for (const r of ['resTerre', 'resFeu', 'resEau', 'resAir', 'resNeutre']) ajoute(r, b.resistance);
}
export const tailleFile = (e: EtatPilote) => PILOTE.file + bonus(e, 'file') + (e.idle?.file ?? 0);   // Idle 4A : places achetées

// --- File ------------------------------------------------------------------------------------------------------------
export function ajouterOrdre(w: World, p: Player, o: Ordre, enTete = false): boolean {
  if (!p.pilote) p.pilote = nouveauPilote(p, []);
  const e = p.pilote;
  if (e.file.length >= tailleFile(e)) return false;
  // un ordre court (vendre, coffre, fabriquer) ajouté derrière une chasse ou une récolte sans fin ne serait jamais joué :
  // il passe devant elle, et elle reprend après (2026-12-01, « l'ordre du dépôt au coffre ne fonctionne pas »)
  const court = o.k === 'vendre' || o.k === 'coffre' || o.k === 'fabriquer';
  const sansFin = court && !enTete ? e.file.findIndex(x => (x.k === 'chasser' || x.k === 'recolter') && !Object.values(x.fin).some(v => v != null)) : -1;
  if (sansFin === 0) enTete = true;
  if (enTete) { e.file.unshift(o); e.cours = null; e.cible = null; e.voie = null; }
  else if (sansFin > 0) e.file.splice(sansFin, 0, o);
  else e.file.push(o);
  noter(e, `${enTete ? 'Tout de suite' : 'Ajouté'} : ${nomOrdre(w, o)}`, 'ordre');
  return true;
}
export function retirerOrdre(p: Player, i: number) {
  const e = p.pilote; if (!e || i < 0 || i >= e.file.length) return;
  e.file.splice(i, 1);
  if (i === 0) { e.cours = null; e.cible = null; e.voie = null; e.vers = null; p.stopMove(); }
}
export function monterOrdre(p: Player, i: number) {
  const e = p.pilote; if (!e || i <= 0 || i >= e.file.length) return;
  [e.file[i - 1], e.file[i]] = [e.file[i], e.file[i - 1]];
  if (i === 1) { e.cours = null; e.cible = null; e.voie = null; e.vers = null; }
}

export function nomOrdre(w: World | null, o: Ordre): string {
  const nomZone = (z: string) => w?.opts.data.zones[z]?.name ?? z;
  const fin = (f: Fin) => {
    const l: string[] = [];
    if (f.tues) l.push(`${f.tues} monstres`);
    if (f.minutes) l.push(`${f.minutes} min`);
    if (f.niveau) l.push(`niveau ${f.niveau}`);
    if (f.objet) l.push(`${f.objet.n} × ${w?.opts.items?.resources[f.objet.id]?.name ?? f.objet.id}`);
    return l.length ? ` (${l.join(' ou ')})` : '';
  };
  switch (o.k) {
    case 'chasser': return `Chasser ${o.sub == null ? o.nom : `à ${o.nom}`}${fin(o.fin)}`;
    case 'donjon': return `${o.nom} × ${o.fois}`;
    case 'recolter': return `Récolter ${w?.opts.recoltes?.ressources[o.item]?.nom ?? o.item} (${nomZone(o.zone)})${fin(o.fin)}`;
    case 'fabriquer': { const r = w?.opts.items?.recipes?.[o.recette]; const n = r ? (w?.opts.items?.equipment[r.result]?.name ?? w?.opts.items?.resources[r.result]?.name ?? r.result) : '?'; return `Fabriquer ${n} × ${o.n}`; }
    case 'vendre': return 'Vendre au Bastion';
    case 'coffre': return `Déposer au coffre${o.vendre ? ' puis vendre' : ''}`;
    case 'quete': return `Quête : ${o.nom}`;
  }
}

export function noter(e: EtatPilote, texte: string, genre: LigneJournal['genre']) {
  e.journal.push({ t: e.horloge, texte, genre });
  if (e.journal.length > PILOTE.journal) e.journal.splice(0, e.journal.length - PILOTE.journal);
}

/** Décisions en direct : réponse du joueur (index de l'option). */
export function repondre(w: World, p: Player, i: number) {
  const e = p.pilote, d = e?.decision;
  if (!e || !d || i < 0 || i >= d.options.length) return;
  e.decision = null;
  appliquerDecision(w, p, e, d, i, true);
}

// --- Le pas du pilote --------------------------------------------------------------------------------------------------
/** Entrées du pas pour un perso piloté (à appeler juste avant world.step). */
export function entreesPilote(w: World, p: Player, dt: number): PlayerInput {
  const e = p.pilote;
  if (!e || e.pause) return { ...NO_INPUT, aim: { x: p.x, y: p.y } };
  return w.commeJoueur(p, () => pas(w, p, e, dt));
}

const ici = (p: Player) => ({ ...NO_INPUT, aim: { x: p.x, y: p.y } });

function pas(w: World, p: Player, e: EtatPilote, dt: number): PlayerInput {
  e.horloge += dt;
  relever(e, p);   // « Ordres téléphone : » 12B, 12C, 21B : rendement des dernières minutes
  if (e.potionsVues != null && p.potions < e.potionsVues) e.bilan.potions += e.potionsVues - p.potions;   // potions vraiment bues
  e.potionsVues = p.potions;
  if (p.level > e.niveauVu) {   // Maîtrise : un point par niveau gagné pendant qu'il joue ici
    e.maitrise += p.level - e.niveauVu;
    noter(e, `Niveau ${p.level} ! +${p.level - e.niveauVu} point${p.level - e.niveauVu > 1 ? 's' : ''} de Maîtrise`, 'niveau');
    e.niveauVu = p.level; appliquerArbre(p);
  }
  if (Math.floor(e.horloge / PILOTE.maitriseT) > Math.floor((e.horloge - dt) / PILOTE.maitriseT)) { e.maitrise++; noter(e, '2 h de jeu : +1 point de Maîtrise', 'niveau'); }
  if (e.decision && (e.decision.reste -= dt) <= 0) { const d = e.decision; e.decision = null; appliquerDecision(w, p, e, d, d.defaut, false); }

  if (p.dead) {
    if (e.aTerreT === 0) mourir(w, p, e);
    e.aTerreT += dt;
    if (e.aTerreT >= Math.max(0.5, PILOTE.releve - bonus(e, 'releve')) && !w.opts.partieServeur) { w.respawnPlayer(); e.aTerreT = 0; oublierMonde(e, p); }
    return ici(p);
  }
  e.aTerreT = 0;
  if (w.passage || w.zaapDepart) return ici(p);   // devant une porte : le fondu passe
  controler(w, p, e);
  equiperMieux(w, p);
  if (e.idle?.compagnon && w.players[0] !== p) return suivre(w, p, e);
  reflexes(w, p, e);

  const o = e.file[0] ?? null;
  if (!o) { e.file.push(ordreChasserIci(w, p)); noter(e, 'File vide : il chasse sur place', 'ordre'); return ici(p); }
  if (!e.cours) { e.cours = { duree: 0, tues: 0, faits: 0, morts: [], phase: '', t: 0, n0: objetsDe(p, o), niv0: p.level }; noter(e, `En route : ${nomOrdre(w, o)}`, 'ordre'); }
  const c = e.cours;
  c.duree += dt;
  if (ordreFini(p, o, c)) { finirOrdre(w, p, e, o, true); return ici(p); }
  switch (o.k) {
    case 'chasser': return chasser(w, p, e, o);
    case 'donjon': return donjon(w, p, e, o, c, dt);
    case 'recolter': return recolter(w, p, e, o, c, dt);
    case 'fabriquer': return fabriquer(w, p, e, o, c, dt);
    case 'vendre': return vendre(w, p, e, c, dt);
    case 'coffre': return deposer(w, p, e, o, c, dt);
    case 'quete': return quete(w, p, e, o, c, dt);
  }
}

function objetsDe(p: Player, o: Ordre): number {
  const f = o.k === 'chasser' || o.k === 'recolter' ? o.fin.objet : null;
  const id = f?.id ?? (o.k === 'recolter' ? o.item : null);
  return id ? p.resources[id] ?? 0 : 0;
}

function ordreFini(p: Player, o: Ordre, c: Cours): boolean {
  if (o.k === 'chasser' || o.k === 'recolter') {
    const f = o.fin;
    if (f.tues && c.tues >= f.tues) return true;
    if (f.minutes && c.duree >= f.minutes * 60) return true;
    if (f.niveau && p.level >= f.niveau) return true;
    if (f.objet && (p.resources[f.objet.id] ?? 0) >= f.objet.n) return true;
    return false;
  }
  if (o.k === 'donjon') return c.faits >= o.fois;
  if (o.k === 'fabriquer') return c.faits >= o.n;
  return c.phase === 'fini';
}

/** L'ordre en tête est fini (ou abandonné) : on passe au suivant. */
export function finirOrdre(w: World, p: Player, e: EtatPilote, o: Ordre, ok: boolean, raison?: string) {
  e.file.shift(); e.cours = null; e.cible = null; e.voie = null; e.vers = null; p.stopMove();
  if (ok) e.bilan.ordres++;
  noter(e, `${ok ? 'Fini' : 'Abandonné'} : ${nomOrdre(w, o)}${raison ? ` (${raison})` : ''}`, 'ordre');
}

function mourir(w: World, p: Player, e: EtatPilote) {
  e.bilan.morts++; e.cible = null; e.vers = null; e.voie = null;
  const tueur = dernierTueur(w, p);
  noter(e, `Tombé${tueur ? ` sous les coups de ${tueur}` : ''}`, 'mort');
  const c = e.cours, o = e.file[0];
  if (!c || !o) return;
  c.morts.push(e.horloge);
  c.morts = c.morts.filter(t => e.horloge - t <= PILOTE.defaites);
  if (c.morts.length >= 2 && e.reglages.reflexes.defaites && !e.decision) {
    c.morts = [];
    const plusFacile = o.k === 'chasser' ? zoneDAvant(w, p, o) : null;
    const options = plusFacile ? [`Aller à ${plusFacile.nom}`, 'Continuer ici', 'Passer à l\'ordre suivant'] : ['Continuer', 'Passer à l\'ordre suivant'];
    const defaut = plusFacile ? 0 : o.k === 'donjon' ? 1 : 0;   // un donjon raté deux fois : on passe ; le reste continue
    poserDecision(e, { id: 'defaites', texte: `Deux défaites sur « ${nomOrdre(w, o)} ».`, options, defaut, reste: 0, total: 0 }, bonus(e, 'planB') > 0);
  }
}

/** Le monstre qui a frappé le dernier (le plus proche encore en vie). */
function dernierTueur(w: World, p: Player): string | null {
  let best: Monster | null = null, bd = 400;
  for (const m of w.monsters) { if (m.dead) continue; const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < bd) { bd = d; best = m; } }
  return best?.def.name ?? null;
}

/** Choix de la décision « Sac plein » (règle « Me demander »), dans l'ordre de appliquerSac. */
export const SAC_OPTIONS = ['Coffre puis vendre', 'Aller vendre au Bastion', 'Défaire le Commun et le Rare ici', 'Continuer sans ramasser'];
export const regleSac = (e: EtatPilote): RegleSac => e.reglages.sac ?? (e.reglages.reflexes.sacPlein ? 'demander' : 'vendre');
/** Ordre placé en tête même si la file est pleine (le sac plein passe avant tout). */
function enTete(w: World, e: EtatPilote, o: Ordre) {
  e.file.unshift(o); e.cours = null; e.cible = null; e.voie = null; e.vers = null;
  noter(e, `Sac plein : ${nomOrdre(w, o)}`, 'ordre');
}
/** Sac plein, règle choisie (21A) : il le fait tout seul, puis revient à son ordre. */
function appliquerSac(w: World, e: EtatPilote, r: Exclude<RegleSac, 'demander'>) {
  if (r === 'coffre') enTete(w, e, { k: 'coffre', min: 'rare', vendre: true });
  else if (r === 'vendre') enTete(w, e, { k: 'vendre' });
  else { const n = w.briserLot('rare'); noter(e, `Sac plein : ${n} objet${n > 1 ? 's' : ''} Commun et Rare défait${n > 1 ? 's' : ''} sur place`, 'info'); }
}

function poserDecision(e: EtatPilote, d: Decision, toutDeSuite = false) {
  const total = toutDeSuite ? 0 : PILOTE.decision + bonus(e, 'decision');
  e.decision = { ...d, reste: total, total };
  noter(e, `${d.texte} ${toutDeSuite ? `→ ${d.options[d.defaut]}` : `(${d.options.join(' / ')})`}`, 'decision');
}

function appliquerDecision(w: World, p: Player, e: EtatPilote, d: Decision, i: number, parToi: boolean) {
  const choix = d.options[i];
  if (parToi) noter(e, `Tu as choisi : ${choix}`, 'decision');
  const o = e.file[0];
  switch (d.id) {
    case 'archi':
      if (i === 0 && d.m != null) { e.cible = d.m; e.cibleHp = w.monsters.find(m => m.id === d.m)?.hp ?? 0; }
      else if (d.m != null) e.ecartes[d.m] = e.horloge + 600;
      break;
    case 'sacPlein': {
      const r = (['coffre', 'vendre', 'defaire', null] as const)[i];
      if (r) appliquerSac(w, e, r);
      break;
    }
    case 'defaites':
      if (!o || !e.cours) break;
      if (d.options.length === 3 && i === 0 && o.k === 'chasser') {
        const z = zoneDAvant(w, p, o);
        if (z) { e.file[0] = { ...o, sub: z.sub, cartes: [], nom: z.nom }; e.cours = null; e.voie = null; e.cible = null; noter(e, `Repli sur ${z.nom}`, 'ordre'); }
      } else if (choix === 'Passer à l\'ordre suivant') finirOrdre(w, p, e, o, false, 'deux défaites');
      break;
    case 'legendaire':
      if (i === 0 && d.uid != null) { const it = p.bag.find(x => x.uid === d.uid); if (it) p.equip(it.uid); }
      break;
  }
}

// --- Réflexes (sac plein, archimonstre, PV bas, 2 défaites) -----------------------------------------------------------
function reflexes(w: World, p: Player, e: EtatPilote) {
  const R = e.reglages.reflexes;
  if (!e.decision && p.bag.length >= p.tailleSac && !e.file.some(o => o.k === 'vendre' || o.k === 'coffre')) {
    const r = regleSac(e);
    if (r === 'demander') poserDecision(e, { id: 'sacPlein', texte: 'Sac plein.', options: SAC_OPTIONS, defaut: 0, reste: 0, total: 0 });
    else if (!e.sacVu) { e.sacVu = true; appliquerSac(w, e, r); }
  } else if (p.bag.length < p.tailleSac) e.sacVu = false;
  if (R.archi && !e.decision) {
    for (const m of w.monsters) {
      if (m.dead || !m.def.archiDe || e.vus.includes(m.id) || Math.hypot(m.x - p.x, m.y - p.y) > PILOTE.vue) continue;
      e.vus.push(m.id);
      poserDecision(e, { id: 'archi', texte: `Archimonstre en vue : ${m.def.name}.`, options: ['L\'attaquer', 'L\'éviter'], defaut: 0, reste: 0, total: 0, m: m.id });
      break;
    }
  }
}

/** Équipe un objet ramassé meilleur que celui porté (Légendaire et plus : il te demande d'abord). */
/** Diablofus Idle (« Idle menus : » 8A) : « Équiper le meilleur » tout de suite, légendaires compris. Rend le nombre d'objets mis. */
export function equiperLeMieux(w: World, p: Player): number {
  return w.commeJoueur(p, () => { let n = 0; for (const it of [...p.bag]) if (w.meilleurQuePorte(it) && p.equip(it.uid)) n++; return n; });
}
function equiperMieux(w: World, p: Player) {
  if (p.pilote!.reglages.equiperAuto === false) return;   // Idle 8B : la règle peut être coupée
  if (Math.floor(p.pilote!.horloge) === Math.floor(p.pilote!.horloge - 1 / 60)) return;   // une fois par seconde
  for (const it of p.bag) {
    if (!w.meilleurQuePorte(it)) continue;
    const e = p.pilote!;
    if (RARITIES.indexOf(it.rarity) >= RARITIES.indexOf('legendaire')) {
      if (!e.decision && !e.vus.includes(-it.uid)) {
        e.vus.push(-it.uid);
        const nom = w.opts.items?.equipment[it.id]?.name ?? it.id;
        poserDecision(e, { id: 'legendaire', texte: `${nom} (${it.rarity}) vaut mieux que ce qu'il porte.`, options: ['L\'équiper', 'Le garder dans le sac'], defaut: 0, reste: 0, total: 0, uid: it.uid });
      }
      continue;
    }
    if (p.equip(it.uid)) { noter(p.pilote!, `Équipe ${w.opts.items?.equipment[it.id]?.name ?? it.id}`, 'butin'); return; }
  }
}

// --- Combat ------------------------------------------------------------------------------------------------------------
function vivant(m: Monster): boolean { return !m.dead && m.state !== 'spawn' && !m.mannequin && !m.summoner; }

function surLeTerrain(w: World, cartes: string[] | null, x: number, y: number): boolean {
  const wg = w.worldGrid;
  if (!wg || !cartes?.length) return true;
  const t = wg.mapAt(x, y)?.tag;
  return !!t && cartes.includes(t);
}

/** Cartes d'un ordre Chasser (sous-zone : toutes ses cartes du dehors). */
function cartesDe(w: World, o: Extract<Ordre, { k: 'chasser' }>): string[] {
  if (o.sub == null) return o.cartes;
  if (!o.cartes.length) {
    const wg = w.worldGrid;
    if (wg && o.zone === w.opts.zone) o.cartes = wg.world.maps.filter(m => m.sub === o.sub && !m.inside && wg.freeByMap.get(m.tag)?.length).map(m => m.tag);
  }
  return o.cartes;
}

/** Une sous-zone plus facile de la même zone (réflexe « 2 défaites ») : la plus haute sous le niveau de celle-ci. */
function zoneDAvant(w: World, p: Player, o: Extract<Ordre, { k: 'chasser' }>): { sub: number; nom: string } | null {
  const S = w.opts.data.zones[o.zone]?.open?.subareas; if (!S) return null;
  const ici = o.sub != null ? S[String(o.sub)]?.level ?? p.level : p.level;
  let best: { sub: number; nom: string; l: number } | null = null;
  for (const [k, s] of Object.entries(S)) {
    if (!(CHASSE_V1[o.zone] ?? []).includes(+k) || s.level >= ici) continue;
    if (!best || s.level > best.l) best = { sub: +k, nom: s.name, l: s.level };
  }
  return best;
}

function chasser(w: World, p: Player, e: EtatPilote, o: Extract<Ordre, { k: 'chasser' }> | null): PlayerInput {
  // le terrain est dans une autre zone ou loin : on y va d'abord
  if (o && o.zone !== w.opts.zone) return voyager(w, p, e, `zone:${o.zone}`);
  const cartes = o ? cartesDe(w, o) : null;
  // en promenade vers une carte du terrain, il peut couper par une carte voisine (pont, col) : il continue sa promenade au lieu
  // de rebrousser chemin vers la carte du terrain la plus proche (aller-retour sans fin sur le pont des Bwaks, retour Discord)
  const enPromenade = !!e.vers && surLeTerrain(w, cartes, e.vers.x, e.vers.y) && e.bloqueT === 0;
  if (o && cartes?.length && !surLeTerrain(w, cartes, p.x, p.y) && !enPromenade && !combatEnCours(w, p, e)) {
    const but = carteLaPlusProche(w, p, cartes);
    if (but) return voyager(w, p, e, but);
  }
  return combattre(w, p, e, cartes) ?? ramasser(w, p, e) ?? promener(w, p, e, cartes);
}

/** Un monstre éveillé est au contact : on ne part pas en voyage en se faisant frapper. */
function combatEnCours(w: World, p: Player, e: EtatPilote): boolean {
  return e.cible != null || w.monsters.some(m => vivant(m) && m.state !== 'idle' && Math.hypot(m.x - p.x, m.y - p.y) < 300);
}

/** Frappe : cible gardée tant qu'elle vit, sorts selon les règles, potion, recul, esquive des zones annoncées. Null s'il n'y a personne. */
function combattre(w: World, p: Player, e: EtatPilote, cartes: string[] | null, defense = false): PlayerInput | null {
  const R = e.reglages;
  const seuil = Math.min(0.9, R.potion + bonus(e, 'potion') + (R.posture === 'prudent' ? 0.1 : R.posture === 'agressif' ? -0.05 : 0));
  const potion = p.hp < p.maxHp * seuil && p.potions > 0 && p.potionCd <= 0 && R.reflexes.pvBas;
  let m = e.cible != null ? w.monsters.find(q => q.id === e.cible && vivant(q)) : undefined;
  if (!m) { m = choisirCible(w, p, e, cartes, defense); e.cible = m?.id ?? null; e.cibleHp = m?.hp ?? 0; if (m) e.vers = null; }
  if (!m) return null;
  // esquive : sortir d'une zone annoncée au sol (grands sorts des élites et des boss)
  const fuite = esquive(w, p, e);
  if (fuite) return { ...NO_INPUT, aim: { x: m.x, y: m.y }, dest: fuite, potion };
  // repli : plus de potion et PV au plus bas
  if ((R.posture === 'prudent' || bonus(e, 'repli') > 0) && p.potions <= 0 && p.hp < p.maxHp * 0.25) {
    const r = reculer(w, p, m, 320);
    if (r) return { ...NO_INPUT, aim: { x: m.x, y: m.y }, dest: r };
  }
  const aim = { x: m.x, y: m.y }, d = Math.hypot(m.x - p.x, m.y - p.y);
  // Diablofus Idle : le soigneur du groupe soigne d'abord l'allié le plus blessé
  const soinA = e.idle && w.players.length > 1 ? soinAllie(w, p, e, potion) : null;
  if (soinA) return soinA;
  // soin sur soi (Eniripsa) quand les PV baissent
  const soin = sortDeSoin(p, e);
  if (soin) { e.bilan.sorts++; return { ...NO_INPUT, aim: { x: p.x, y: p.y }, pressed: soin, potion }; }
  // à distance (Crâ, Sadida…) : garder ses distances avec un monstre éveillé trop proche
  const dist = e.idle?.role === 'rempart' ? 0 : e.idle?.role === 'soutien' || e.idle?.role === 'soin' ? Math.max(R.distance, 220) : R.distance;
  if (dist > 0 && m.state !== 'idle' && d < dist * 0.45 && p.pm >= 1) {
    const r = reculer(w, p, m, dist * 0.7);
    if (r && Math.floor(e.horloge * 2) % 3 === 0) return { ...NO_INPUT, aim, dest: r, potion };
  }
  const sort = sortPret(w, p, e, m, d - m.radius);
  if (sort) { e.bilan.sorts++; return { ...NO_INPUT, aim, pressed: sort, castOn: m.id, approach: true, potion }; }
  // coup de base : la poursuite le donne d'elle-même une fois à portée ; « frapper sur place » trop tôt brassait l'air et coupait la course
  return { ...NO_INPUT, aim, target: m.id, holdAttack: d <= p.attackReach() + m.radius || p.attackReach() > 150, potion };
}

function choisirCible(w: World, p: Player, e: EtatPilote, cartes: string[] | null, defense = false): Monster | undefined {
  const R = e.reglages, vue = PILOTE.vue * (1 + bonus(e, 'vue'));
  const elites = R.posture === 'agressif' || bonus(e, 'elites') > 0, prudence = R.posture === 'prudent' || bonus(e, 'prudence') > 0;
  let best: Monster | undefined, bs = Infinity;
  for (const m of w.monsters) {
    if (!vivant(m) || (e.ecartes[m.id] ?? 0) > e.horloge) continue;
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d > vue) continue;
    const contact = m.state !== 'idle' && d < 300;
    if (defense && !contact) continue;   // en route : seulement ceux qui l'attaquent
    // hors du terrain : seulement s'il vient au contact (on ne se laisse pas frapper sans répondre)
    if (!contact && !surLeTerrain(w, cartes, m.x, m.y) && !w.arene) continue;
    if (!contact && prudence && (m.def.boss || w.monsterLevel(m) > p.level + 5)) continue;
    let s = d;
    if (contact) s -= 400;
    if (elites && (m.def.elite || m.def.boss)) s -= 300;
    if (bonus(e, 'achever') > 0 && d < 250) s -= (1 - m.hp / m.maxHp) * 200;
    if (e.idle && w.players.length > 1) { const g = scoreGroupe(w, p, e, m, contact); if (g == null) continue; s += g; }
    if (s < bs) { bs = s; best = m; }
  }
  return best;
}

// --- Diablofus Idle : le groupe de héros (« Ordres jeu : » 2A, 5A-5C) ---------------------------------------------------
/** Ce que les règles du groupe ajoutent au score d'un monstre (plus bas = choisi d'abord) ; null : on le laisse. */
function scoreGroupe(w: World, p: Player, e: EtatPilote, m: Monster, contact: boolean): number | null {
  const R = e.idle!.regles, chef = w.players[0];
  let s = 0;
  // un compagnon reste près du chef : rien au-delà de sa laisse (sauf ce qui le frappe)
  if (e.idle!.compagnon && chef !== p && !contact && Math.hypot(m.x - chef.x, m.y - chef.y) > (R.includes('groupes') ? GROUPE.laisse : GROUPE.laisseLarge) + 250) return null;
  if (R.includes('boss') && (m.def.elite || m.def.boss)) s -= 350;
  if (R.includes('achever')) s -= (1 - m.hp / m.maxHp) * 260;
  if (R.includes('soigneur')) {
    const soigneur = w.players.find(q => q !== p && !q.dead && q.pilote?.idle?.role === 'soin');
    if (soigneur && m.state !== 'idle' && Math.hypot(m.x - soigneur.x, m.y - soigneur.y) < 170) s -= 450;
  }
  const autres = w.players.filter(q => q !== p && q.pilote?.cible === m.id).length;
  if (R.includes('chacun')) s += autres * 260;
  else if (chef !== p && chef.pilote?.cible === m.id) s -= 250;
  // « Le Rempart ouvre » : tant que le Rempart n'est pas au contact, les autres ne réveillent rien
  if (R.includes('rempartDabord') && e.idle!.role !== 'rempart' && !contact && m.state === 'idle') {
    const rem = w.players.find(q => q !== p && !q.dead && q.pilote?.idle?.role === 'rempart');
    if (rem && Math.hypot(rem.x - m.x, rem.y - m.y) > 160) return null;
  }
  return s;
}

/** Soigneur du groupe : l'allié le plus blessé sous son seuil reçoit un sort de soin (visé sur lui), sinon rien. */
function soinAllie(w: World, p: Player, e: EtatPilote, potion: boolean): PlayerInput | null {
  if (e.idle?.role !== 'soin') return null;
  let q: Player | null = null, pire = e.reglages.soin;
  for (const a of w.players) { if (a === p || a.dead) continue; const r = a.hp / a.maxHp; if (r < pire) { pire = r; q = a; } }
  if (!q) return null;
  for (const id of p.bar) {
    if (!id) continue;
    const sp = p.spell(id);
    if (!sp?.soin || sp.move || !p.canStart(id)) continue;
    const r = porteeSort(w, id) || 200, d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d > r) return { ...NO_INPUT, aim: { x: q.x, y: q.y }, dest: { x: q.x, y: q.y }, potion };
    e.bilan.sorts++;
    return { ...NO_INPUT, aim: { x: q.x, y: q.y }, pressed: id, potion };
  }
  return null;
}

/** Un compagnon suit le chef : il se regroupe s'il est trop loin (autre carte, donjon, chute), recule sous 30 % avec la règle Repli,
 *  soigne s'il est soigneur, se bat avec le groupe, et sinon marche dans les pas du chef. */
function suivre(w: World, p: Player, e: EtatPilote): PlayerInput {
  const chef = w.players[0], B = e.idle!;
  const d = Math.hypot(chef.x - p.x, chef.y - p.y);
  const wg = w.worldGrid, carteP = wg?.mapAt(p.x, p.y)?.tag, carteC = wg?.mapAt(chef.x, chef.y)?.tag;
  if (!chef.dead && (d > GROUPE.rappel || (carteP !== carteC && d > 420))) {
    const q = w.map.nearestFree(chef.x + w.rng.range(-70, 70), chef.y + w.rng.range(-50, 50));
    p.x = q.x; p.y = q.y; p.stopMove(); oublierMonde(e, p);
    return ici(p);
  }
  if (B.regles.includes('repli') && p.hp < p.maxHp * 0.3 && (p.potions <= 0 || p.potionCd > 0)) {
    const m = w.monsters.find(x => vivant(x) && x.state !== 'idle' && Math.hypot(x.x - p.x, x.y - p.y) < 300);
    if (m) {
      const dx = chef.x - m.x, dy = chef.y - m.y, n = Math.hypot(dx, dy) || 1;
      const derriere = w.map.nearestFree(chef.x + dx / n * 140, chef.y + dy / n * 140);
      return { ...NO_INPUT, aim: { x: m.x, y: m.y }, dest: derriere, potion: p.potions > 0 && p.potionCd <= 0 };
    }
  }
  const f = combattre(w, p, e, null);
  if (f) return f;
  const r = ramasser(w, p, e);
  if (r && Math.hypot(chef.x - p.x, chef.y - p.y) < (B.regles.includes('groupes') ? GROUPE.laisse : GROUPE.laisseLarge)) return r;
  if (d > 140 && !chef.dead) {
    const ang = (w.players.indexOf(p) * 2.1) % (Math.PI * 2), q = { x: chef.x + Math.cos(ang) * 70, y: chef.y + Math.sin(ang) * 50 };
    return { ...NO_INPUT, aim: q, dest: w.walkable(q.x, q.y) ? q : { x: chef.x, y: chef.y } };
  }
  return ici(p);
}

/** Premier sort de la barre prêt, à portée et permis par sa règle. */
function sortPret(w: World, p: Player, e: EtatPilote, m: Monster, dist: number): SkillId | null {
  const R = e.reglages, autour = w.monsters.filter(q => vivant(q) && Math.hypot(q.x - m.x, q.y - m.y) < 200).length;
  const groupe = autour >= (bonus(e, 'groupe') > 0 ? 2 : 3), elite = !!(m.def.elite || m.def.boss);
  // garder de quoi lancer : en Prudent, pas sous 2 PA (sauf l'arbre)
  const reserve = R.posture === 'prudent' && !bonus(e, 'reserve') ? 2 : 0;
  for (const id of p.bar) {
    if (!id || id === p.autoAttack || id === 'arme') continue;
    const sp = p.spell(id);
    if (!sp || sp.move || sp.invoque || !p.canStart(id)) continue;
    // un sort qui attire sans frapper (Attirance) ne sert qu'à faire venir un monstre éloigné : pas sur celui déjà au contact
    const tire = sp as { attire?: { vers?: string }; dmg?: number };
    if (tire.attire?.vers === 'lanceur' && !tire.dmg && dist < p.attackReach() + 90) continue;
    const regle = R.sorts[id] ?? 'toujours';
    if (regle === 'jamais' || regle === 'pvBas') continue;
    if (regle === 'groupe' && !groupe && !elite) continue;
    if (regle === 'elite' && !elite) continue;
    if (reserve && p.pa - p.paCost(id) < reserve && !elite) continue;
    const r = porteeSort(w, id);
    if (r > 0 ? dist <= r : dist <= p.attackReach()) return id;
  }
  return null;
}

function sortDeSoin(p: Player, e: EtatPilote): SkillId | null {
  if (p.hp >= p.maxHp * e.reglages.soin) return null;
  for (const id of p.bar) {
    if (!id || e.reglages.sorts[id] !== 'pvBas') continue;
    const sp = p.spell(id);
    if (sp && !sp.move && p.canStart(id)) return id;
  }
  return null;
}

function esquive(w: World, p: Player, e: EtatPilote): Vec | null {
  const marge = 30 + 40 * bonus(e, 'esquive') / 0.25;
  for (const t of w.telegraphs) {
    if (!t.danger || t.kind !== 'circle' || t.progress > 0.92) continue;
    const d = Math.hypot(p.x - t.x, p.y - t.y);
    if (d > t.r + 10) continue;
    const ux = d > 1 ? (p.x - t.x) / d : 1, uy = d > 1 ? (p.y - t.y) / d : 0;
    const q = { x: t.x + ux * (t.r + marge), y: t.y + uy * (t.r + marge) };
    if (w.walkable(q.x, q.y)) return q;
    const f = w.map.nearestFreeNear(q, 3);
    if (f && Math.hypot(f.x - t.x, f.y - t.y) > t.r) return f;
  }
  return null;
}

function reculer(w: World, p: Player, m: Monster, dist: number): Vec | null {
  const d = Math.hypot(p.x - m.x, p.y - m.y) || 1;
  for (const a of [0, 0.6, -0.6, 1.2, -1.2]) {
    const ux = (p.x - m.x) / d, uy = (p.y - m.y) / d, c = Math.cos(a), s = Math.sin(a);
    const q = { x: p.x + (ux * c - uy * s) * dist, y: p.y + (ux * s + uy * c) * dist };
    if (w.walkable(q.x, q.y) && w.worldGrid?.clearLine?.(p, q) !== false) return q;
  }
  return null;
}

function ramasser(w: World, p: Player, e: EtatPilote): PlayerInput | null {
  if (e.decision?.id === 'sacPlein' || p.bag.length >= p.tailleSac) return null;
  const r = PILOTE.ramasse * (1 + bonus(e, 'ramasse'));
  const drop = w.drops.find(d => d.t >= 0.5 && !isMagnetic(d) && w.shown(d) && Math.hypot(d.x - p.x, d.y - p.y) <= r);
  if (!drop) return null;
  if (p.pickupId !== drop.uid) e.bilan.ramasses++;
  return { ...NO_INPUT, aim: { x: drop.x, y: drop.y }, pickup: drop.uid };
}
const isMagnetic = (d: World['drops'][number]) => !d.apparat && (!d.item || d.item.rarity === 'commun');

function promener(w: World, p: Player, e: EtatPilote, cartes: string[] | null): PlayerInput {
  const dedans = w.worldGrid?.mapAt(p.x, p.y);
  if (dedans?.inside && !cartes?.includes(dedans.tag)) e.vers = null;   // dans une maison : on ressort d'abord
  else if (!e.vers || Math.hypot(e.vers.x - p.x, e.vers.y - p.y) < 40) e.vers = pointDePromenade(w, p, cartes);
  if (!e.vers) {
    const po = porteDeSortie(w, p, cartes);
    if (!po) return ici(p);
    return versPorte(w, p, e, po);
  }
  return { ...NO_INPUT, aim: e.vers, dest: e.vers };
}

function pointDePromenade(w: World, p: Player, cartes: string[] | null): Vec | null {
  const wg = w.worldGrid;
  for (let i = 0; i < 6; i++) {
    let pt: Vec | null;
    if (wg && cartes?.length) {
      // de préférence une carte voisine de celle où il est (les monstres sont posés autour du perso en marchant)
      const proches = cartes.filter(t => { const a = wg.mapByTag(t), b = wg.mapAt(p.x, p.y); return a && b && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 2; });
      const cases = wg.freeByMap.get(w.rng.pick(proches.length ? proches : cartes));
      pt = cases?.length ? wg.cellToWorld(w.rng.pick(cases)) : null;
    } else pt = w.map.nearestFreeNear({ x: p.x + w.rng.range(-600, 600), y: p.y + w.rng.range(-600, 600) }, 200);
    if (!pt || presDUnePorte(w, pt)) continue;
    if (joignable(w, p, pt)) return pt;
  }
  return null;
}

/** findPath va « au plus près » d'un point injoignable : on vérifie que le bout du chemin est bien le point. */
function joignable(w: World, p: Vec, pt: Vec): boolean {
  const ch = w.findPath(p, pt), bout = ch[ch.length - 1];
  return !!bout && Math.hypot(bout.x - pt.x, bout.y - pt.y) < 60;
}

function presDUnePorte(w: World, pt: Vec): boolean {
  return w.portes.some(po => po.ends.some(b => Math.abs(b.x - pt.x) + Math.abs(b.y - pt.y) < PILOTE.porte));
}

/** La porte de la carte du perso qui mène au terrain (sinon n'importe quelle porte libre de cette carte). */
function porteDeSortie(w: World, p: Player, cartes: string[] | null): Vec | null {
  const tag = w.worldGrid?.mapAt(p.x, p.y)?.tag;
  if (!tag) return null;
  let autre: Vec | null = null;
  for (const po of w.portes) for (let i = 0; i < 2; i++) {
    const de = po.ends[i], vers = po.ends[1 - i];
    if (de.tag !== tag || (i === 1 && po.sens) || po.verrou || po.cle || po.prix || po.vers) continue;
    if (cartes?.includes(vers.tag)) return de;
    autre ??= de;
  }
  return autre;
}

function carteLaPlusProche(w: World, p: Player, cartes: string[]): string | null {
  const wg = w.worldGrid, ici = wg?.mapAt(p.x, p.y);
  if (!wg || !ici) return cartes[0] ?? null;
  let best: string | null = null, bd = Infinity;
  for (const t of cartes) { const m = wg.mapByTag(t); if (!m) continue; const d = Math.abs(m.x - ici.x) + Math.abs(m.y - ici.y); if (d < bd) { bd = d; best = t; } }
  return best;
}

// --- Voyage : cartes, portes et portails ------------------------------------------------------------------------------
const aPied = new WeakMap<object, Map<string, Lien[]>>();
function liens(w: World, tag: string): Lien[] {
  const wg = w.worldGrid!;
  let l = aPied.get(wg); if (!l) { l = liensAPied(wg); aPied.set(wg, l); }
  const out = [...l.get(tag) ?? []];
  for (const po of w.portes) {
    if (po.vers) { if (po.ends[0].tag === tag) out.push({ vers: `zone:${po.vers.zone}`, genre: 'portail', de: po.ends[0], cout: 1, nom: po.nom }); continue; }
    if (po.verrou || po.cle || po.prix) continue;
    for (let i = 0; i < 2; i++) {
      if (i === 1 && po.sens) continue;
      if (po.ends[i].tag === tag && po.ends[1 - i].tag !== tag) out.push({ vers: po.ends[1 - i].tag, genre: 'porte', de: po.ends[i], a: po.ends[1 - i], cout: 1, nom: po.nom });
    }
  }
  return out;
}

/** Une étape du trajet vers une carte (tag) ou une zone (« zone:astrub »). */
function voyager(w: World, p: Player, e: EtatPilote, but: string): PlayerInput {
  const wg = w.worldGrid, tag = wg?.mapAt(p.x, p.y)?.tag;
  if (!wg || !tag) return ici(p);
  if (!e.voie || e.voie.but !== but || e.horloge - e.voie.t > 5 || e.voie.liens[0]?.vers === tag) {
    const ch = plusCourt(tag, but, t => liens(w, t));
    e.voie = ch ? { but, liens: ch, t: e.horloge } : null;
    if (!ch && e.idle && !combatEnCours(w, p, e)) return parZaap(w, p, e, but);   // Diablofus Idle (8A) : tout le monde s'ouvre, le Zaap y mène
    if (!ch) {   // pas de chemin : on finit l'ordre plutôt que de tourner en rond
      const o = e.file[0];
      if (o) finirOrdre(w, p, e, o, false, 'chemin introuvable');
      return ici(p);
    }
  }
  const l = e.voie?.liens[0];
  if (!l) { e.voie = null; return ici(p); }
  // se défendre en route
  const f = combattre(w, p, e, null, true); if (f) return f;
  if (l.genre === 'portail') return { ...NO_INPUT, aim: l.de, dest: l.de, versPortail: l.nom ?? null };
  if (l.genre === 'chemin' && l.a && Math.hypot(l.de.x - p.x, l.de.y - p.y) < 40) return { ...NO_INPUT, aim: l.a, dest: l.a };
  return l.genre === 'porte' ? versPorte(w, p, e, l.de) : { ...NO_INPUT, aim: l.de, dest: l.de };
}

/** Diablofus Idle : pas de chemin à pied (île, autre région) : le héros prend le Zaap. Une carte du même monde : il y est posé ;
 *  une autre zone : le monde change, comme par un Zaap (une fois toutes les 10 s au plus). */
function parZaap(w: World, p: Player, e: EtatPilote, but: string): PlayerInput {
  const wg = w.worldGrid;
  if (but.startsWith('zone:')) {
    const z = but.slice(5);
    if ((e.zaapT ?? -99) > e.horloge - 10 || !w.opts.data.zones[z]?.open) { if (e.file[0]) finirOrdre(w, p, e, e.file[0], false, 'chemin introuvable'); return ici(p); }
    e.zaapT = e.horloge;
    noter(e, `Prend le Zaap vers ${w.opts.data.zones[z].name}`, 'info');
    w.emit({ k: 'changeZone', zone: z, nom: w.opts.data.zones[z].name });
    return ici(p);
  }
  const cases = wg?.freeByMap.get(but);
  if (!cases?.length) { if (e.file[0]) finirOrdre(w, p, e, e.file[0], false, 'chemin introuvable'); return ici(p); }
  const q = wg!.cellToWorld(cases[Math.floor(cases.length / 2)]);
  noter(e, `Prend le Zaap vers [${wg!.mapByTag(but)?.x},${wg!.mapByTag(but)?.y}]`, 'info');
  p.x = q.x; p.y = q.y; p.stopMove(); oublierMonde(e, p);
  return ici(p);
}

/** Va prendre une porte. S'il vient d'arriver par elle, elle ne le reprend pas tant qu'il ne s'en est pas éloigné :
 *  un pas de côté d'abord, puis il y retourne. */
function versPorte(w: World, p: Player, e: EtatPilote, po: Vec): PlayerInput {
  const lock = p.monde.portalLock;
  if (e.ecart && (Math.hypot(e.ecart.x - p.x, e.ecart.y - p.y) < 40 || e.bloqueT > 0 || !lock)) e.ecart = null;
  if (!e.ecart && lock && Math.hypot(lock.x - po.x, lock.y - po.y) < 1 && Math.hypot(po.x - p.x, po.y - p.y) < 120) {
    const tag = w.worldGrid?.mapAt(p.x, p.y)?.tag, cases = tag ? w.worldGrid!.freeByMap.get(tag) : undefined;
    const loin = cases?.map(c => w.worldGrid!.cellToWorld(c)).filter(q => Math.hypot(q.x - po.x, q.y - po.y) > 140) ?? [];
    for (let i = 0; i < 6 && loin.length && !e.ecart; i++) { const q = w.rng.pick(loin); if (joignable(w, p, q)) e.ecart = q; }
  }
  if (e.ecart) return { ...NO_INPUT, aim: e.ecart, dest: e.ecart };
  return { ...NO_INPUT, aim: po, dest: po };
}

// --- Donjon ------------------------------------------------------------------------------------------------------------
function donjon(w: World, p: Player, e: EtatPilote, o: Extract<Ordre, { k: 'donjon' }>, c: Cours, dt: number): PlayerInput {
  if (w.arene) {
    const a = w.arene;
    if (c.phase !== 'sortie') c.phase = 'arene';   // sans ce garde, une arène finie comptait un passage par image (× 3 d'un coup)
    if (!a.fini) return combattre(w, p, e, null) ?? ramasser(w, p, e) ?? { ...NO_INPUT, aim: a.pts.arrivee, dest: a.pts.arrivee };
    const r = ramasser(w, p, e); if (r) return r;
    if (!a.coffreOuvert) return { ...NO_INPUT, aim: a.pts.coffre, dest: a.pts.coffre };
    if (c.phase !== 'sortie') { c.faits++; e.bilan.donjons = (e.bilan.donjons ?? 0) + 1; noter(e, `${o.nom} terminé (${c.faits} / ${o.fois})`, 'ordre'); }
    c.phase = 'sortie';
    return { ...NO_INPUT, aim: a.pts.sortie, dest: a.pts.sortie };
  }
  if (c.phase === 'sortie' || c.phase === 'arene') c.phase = '';
  if (o.zone !== w.opts.zone) return voyager(w, p, e, `zone:${o.zone}`);
  const po = w.entreeDonjon(o.nom);
  if (!po) { finirOrdre(w, p, e, o, false, 'donjon introuvable'); return ici(p); }
  const ent = po.ends[0], tag = w.worldGrid?.mapAt(p.x, p.y)?.tag;
  // donjon en couloirs (Grange du Tournesol Affamé…) : entré, il traverse l'antichambre, les salles et les couloirs jusqu'à
  // l'arène au lieu de chercher à ressortir (retour Discord « Donjon champ » du 2026-12-02 : il entrait et ressortait aussitôt)
  const def = w.zone.open?.donjons?.find(x => x.nom === o.nom), cl = def && w.couloirs(def);
  if (cl && def.arene && tag && (tag === po.ends[1].tag || w.dansDonjon(o.nom))) {
    c.phase = 'couloirs';
    const f = combattre(w, p, e, null, true); if (f) return f;
    const r = ramasser(w, p, e); if (r) return r;
    const suite = w.portes.find(x => x.ends[0].tag === tag && x.nom === o.nom && !x.verrou && x.ends[1].tag !== ent.tag);
    if (suite) return versPorte(w, p, e, suite.ends[0]);
    const wg = w.worldGrid!, but = wg.cellToWorld(def.arene.arrivee);
    return { ...NO_INPUT, aim: but, dest: but };
  }
  if (tag !== ent.tag) return voyager(w, p, e, ent.tag);
  // la clé : achetée au vendeur si on ne l'a pas
  if (po.cle && !(p.resources[po.cle] > 0) && !w.cleValable(o.nom)) {
    const v = w.quetes?.vendeurDe(po.cle);
    if (!v || !w.acheter(v, po.cle)) { finirOrdre(w, p, e, o, false, 'pas de clé, pas assez de kamas'); return ici(p); }
    noter(e, `Achète la clé de ${o.nom}`, 'info');
  }
  if (Math.hypot(ent.x - p.x, ent.y - p.y) > 150) return { ...NO_INPUT, aim: ent, dest: ent };
  if (!w.entrerDonjon(o.nom)) { if ((c.t += dt) > 10) { finirOrdre(w, p, e, o, false, 'entrée refusée'); } return ici(p); }
  c.t = 0;
  return ici(p);
}

// --- Quête (Idle 5A) --------------------------------------------------------------------------------------------------
/** Genres d'objectifs que le pilote sait jouer seul. */
export const OBJECTIFS_PILOTE = new Set(['aller', 'parler', 'vaincre', 'elite', 'ramasser', 'donjon']);
function quete(w: World, p: Player, e: EtatPilote, o: Extract<Ordre, { k: 'quete' }>, c: Cours, dt: number): PlayerInput {
  const Q = p.quetes ?? w.quetes;
  if (!Q) { finirOrdre(w, p, e, o, false, 'pas de quêtes ici'); return ici(p); }
  // un dialogue ouvert : accepter la quête si c'est elle, sinon le fermer (les rendus et « parler » se font à l'ouverture)
  const d = Q.dialogue;
  if (d) { const i = d.reponses.findIndex(r => r.a === 'accepter' && r.quete === o.id); Q.repondre(i); return ici(p); }
  const cours = Q.enCours.find(x => x.id === o.id);
  if (!cours) { if (Q.finies.has(o.id)) c.phase = 'fini'; else finirOrdre(w, p, e, o, false, 'quête pas prise'); return ici(p); }
  { const f = combattre(w, p, e, null, true); if (f) return f; }   // se défendre d'abord
  const etape = Q.etapeDe(cours);
  const reste = cours.aRendre || !etape ? [] : etape.objectifs.filter((x, i) => cours.compte[i] < Q.total(x));
  const autre = reste.find(x => !OBJECTIFS_PILOTE.has(x.t));
  if (autre) { finirOrdre(w, p, e, o, false, `étape à jouer soi-même : ${autre.texte}`); return ici(p); }
  const dj = reste.find(x => x.t === 'donjon');
  if (dj && dj.t === 'donjon') return donjon(w, p, e, { k: 'donjon', zone: Q.zoneDe(o.id), nom: dj.donjon, fois: 1 }, c, dt);
  const but = Q.butDe(o.id), wg = w.worldGrid;
  const chasse = reste.some(x => x.t === 'vaincre' || x.t === 'ramasser' || x.t === 'elite');
  if (!but || !wg) {
    const zb = Q.zoneDe(o.id);
    if (zb !== w.opts.zone && !reste.some(x => 'sousZone' in x && x.sousZone != null && wg?.mapAt(p.x, p.y)?.sub === x.sousZone)) return voyager(w, p, e, `zone:${zb}`);
    // monstres d'une liste, sans lieu : la sous-zone de chasse la plus basse qui en a
    const v = reste.find(x => (x.t === 'vaincre' || x.t === 'ramasser') && x.monstres?.length && x.sousZone == null);
    const sz = v && (v.t === 'vaincre' || v.t === 'ramasser') ? sousZoneAvec(w, v.monstres!) : null;
    if (sz != null && wg && wg.mapAt(p.x, p.y)?.sub !== sz) {
      const m = wg.world.maps.find(x => x.sub === sz && !x.inside && wg.freeByMap.get(x.tag)?.length);
      if (m) return voyager(w, p, e, m.tag);
    }
    if (chasse) return combattre(w, p, e, null) ?? ramasser(w, p, e) ?? promener(w, p, e, null);
    if ((c.t += dt) > 20) finirOrdre(w, p, e, o, false, 'pas de but trouvé');
    return ici(p);
  }
  c.t = 0;
  const la = wg.mapAt(but.x, but.y)?.tag, tag = wg.mapAt(p.x, p.y)?.tag;
  if (la && tag !== la) return voyager(w, p, e, la);
  // un PNJ à voir : rendre la quête, ou lui parler
  const def = Q.def(o.id);
  const pnj = cours.aRendre ? def.rendre : (reste.find(x => x.t === 'parler') as { pnj?: string } | undefined)?.pnj;
  if (pnj) {
    if (Math.hypot(but.x - p.x, but.y - p.y) > 100) return { ...NO_INPUT, aim: but, dest: but };
    Q.cliquer(pnj); return ici(p);
  }
  if (chasse) return combattre(w, p, e, la ? [la] : null) ?? ramasser(w, p, e) ?? promener(w, p, e, la ? [la] : null);
  return { ...NO_INPUT, aim: but, dest: but };
}
/** La sous-zone de chasse la plus basse où vit un de ces monstres. */
function sousZoneAvec(w: World, monstres: string[]): number | null {
  let best: { k: number; l: number } | null = null;
  for (const [k, s] of Object.entries(w.zone.open?.subareas ?? {}))
    if (s.groupsPerMap > 0 && s.monsters.some(m => monstres.includes(m)) && (!best || s.level < best.l)) best = { k: +k, l: s.level };
  return best?.k ?? null;
}

// --- Récolte -------------------------------------------------------------------------------------------------------
function recolter(w: World, p: Player, e: EtatPilote, o: Extract<Ordre, { k: 'recolter' }>, c: Cours, dt: number): PlayerInput {
  if (o.zone !== w.opts.zone) return voyager(w, p, e, `zone:${o.zone}`);
  const R = w.opts.recoltes, def = R?.ressources[o.item];
  if (!def) { finirOrdre(w, p, e, o, false, 'ressource inconnue'); return ici(p); }
  if (def.metier && p.metierLevel(def.metier) < def.niveau && Math.max(1, p.metierLevel(def.metier)) < def.niveau) { finirOrdre(w, p, e, o, false, `${R!.metiers[def.metier]?.nom ?? 'métier'} niveau ${def.niveau} requis`); return ici(p); }
  // les monstres qui l'attaquent passent avant
  { const f = combattre(w, p, e, null, true); if (f) return f; }
  const n = p.resources[o.item] ?? 0;
  if (n > c.n0) { c.faits += n - c.n0; c.tues = c.faits; c.n0 = n; }
  if (p.monde.enRecolte) { c.t = 0; return ici(p); }
  // la ressource choisie (gardée tant qu'elle est là), sinon la plus proche ; 20 s sans y arriver : on en prend une autre
  const id = c.phase.startsWith('r') ? +c.phase.slice(1) : -1;
  let r = w.recoltes.find(x => x.id === id && x.repousse <= 0);
  if (r && (c.t += dt) > 20) { e.ecartes[-r.id] = e.horloge + 120; r = undefined; }
  if (!r) {
    r = w.recoltes.filter(x => x.item === o.item && x.repousse <= 0 && (e.ecartes[-x.id] ?? 0) <= e.horloge)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    c.t = 0;
  }
  if (!r) { c.phase = 'attente'; return promener(w, p, e, null); }   // tout repousse : il se promène en attendant
  c.phase = `r${r.id}`; e.cible = null;
  const ap = w.map.nearestFree(r.x, r.y);
  return { ...NO_INPUT, aim: { x: r.x, y: r.y }, recolte: r.id, dest: ap };
}

// --- Fabrication -----------------------------------------------------------------------------------------------------
function fabriquer(w: World, p: Player, e: EtatPilote, o: Extract<Ordre, { k: 'fabriquer' }>, c: Cours, dt: number): PlayerInput {
  const r = w.opts.items?.recipes?.[o.recette];
  if (!r) { finirOrdre(w, p, e, o, false, 'recette inconnue'); return ici(p); }
  if (w.enFabrication) return ici(p);
  if (c.phase === 'fabrique') { c.phase = ''; }
  const max = w.craftMax(o.recette, null);
  if (max <= 0) { finirOrdre(w, p, e, o, false, c.faits ? `ingrédients épuisés après ${c.faits}` : 'ingrédients ou niveau de métier manquants'); return ici(p); }
  if (w.atelierIci(r.metier) !== null) {
    const n = Math.min(max, o.n - c.faits);
    if (w.lancerFabrication(o.recette, n)) { c.faits += n; c.phase = 'fabrique'; noter(e, `Fabrique ${n} × ${nomOrdre(w, o).replace(/^Fabriquer | × \d+$/g, '')}`, 'butin'); }
    return ici(p);
  }
  const po = w.postes.filter(x => x.metiers.includes(r.metier)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  if (!po) { finirOrdre(w, p, e, o, false, 'pas d\'atelier dans cette zone'); return ici(p); }
  const tag = w.worldGrid?.mapAt(p.x, p.y)?.tag;
  if (po.tag !== tag) return voyager(w, p, e, po.tag);
  if ((c.t += dt) > 30) { finirOrdre(w, p, e, o, false, 'atelier injoignable'); return ici(p); }
  return { ...NO_INPUT, aim: { x: po.x, y: po.y }, atelier: po.id, dest: w.map.nearestFree(po.x, po.y) };
}

// --- Vente (Kerubim et marchands du Bastion) -------------------------------------------------------------------------
/** Kamas qu'un marchand donne pour une ressource : selon son niveau. */
export function prixMarchand(w: World, id: string): number {
  const def = w.opts.items?.resources[id] as { level?: number } | undefined;
  return Math.max(1, Math.round((def?.level ?? 1) * PILOTE.prixRessource));
}
/** Ressources qu'on garde en vendant : clés, monnaies, potions et ingrédients de la file (et des recettes suivies avec l'arbre). */
function aGarder(w: World, p: Player, e: EtatPilote): Set<string> {
  const g = new Set<string>(['pepite', 'cawotte']);
  for (const o of e.file) {
    if (o.k === 'fabriquer') for (const [id] of w.opts.items?.recipes?.[o.recette]?.ingredients ?? []) g.add(id);
    if ((o.k === 'chasser' || o.k === 'recolter') && o.fin.objet) g.add(o.fin.objet.id);
    if (o.k === 'recolter') g.add(o.item);
  }
  // ce qui se fabrique (potions, objets d'artisan) n'est jamais vendu : seulement les ressources brutes
  for (const r of w.opts.items?.recipes ?? []) if (p.resources[r.result]) g.add(r.result);
  if (bonus(e, 'garder') && p.recetteSuivie) { const r = w.opts.items?.recipes?.find(x => x.result === p.recetteSuivie); for (const [id] of r?.ingredients ?? []) g.add(id); }
  return g;
}
function vendre(w: World, p: Player, e: EtatPilote, c: Cours, dt: number): PlayerInput {
  { const f = combattre(w, p, e, null, true); if (f) return f; }
  if (c.phase === '') { c.phase = 'voyage'; c.t = PILOTE.voyage * (1 - bonus(e, 'voyage')); noter(e, 'Part au Bastion vendre son butin', 'ordre'); p.stopMove(); }
  if (c.phase === 'voyage') {
    if ((c.t -= dt) > 0) return ici(p);
    auBastion(w, p, e);
    c.phase = 'retour'; c.t = PILOTE.voyage * (1 - bonus(e, 'voyage')) / 2;
    return ici(p);
  }
  if (c.phase === 'retour' && (c.t -= dt) <= 0) c.phase = 'fini';
  return ici(p);
}

/** Chez Kerubim et les marchands du Bastion (ordre Vendre, et la fin de « Déposer au coffre puis vendre »). */
function auBastion(w: World, p: Player, e: EtatPilote) {
  {
    // chez Kerubim : tout l'équipement jusqu'à Épique (sauf cadenas et ce qui vaut mieux que le porté)
    const avant = p.kamas, I = w.opts.items;
    // (le cadenas posé tout seul sur les objets de panoplie ne les protège pas ici : seuls les Légendaires et mieux restent)
    const aDefaire = p.bag.filter(it => RARITIES.indexOf(it.rarity) <= RARITIES.indexOf('epique') && !w.meilleurQuePorte(it) && !I?.equipment[it.id]?.familier);
    for (const it of aDefaire) it.cadenas = false;
    const uids = aDefaire.map(it => it.uid);
    const n = w.briserChoix(uids);
    // chez les marchands : les ressources qui ne servent pas à la file
    const garde = aGarder(w, p, e), boost = 1 + bonus(e, 'vente');
    let k = 0, nr = 0;
    for (const [id, q] of Object.entries(p.resources)) {
      if (garde.has(id) || !I?.resources[id] || q <= 0 || /^rune|cle|pierre/.test(id)) continue;
      k += Math.round(prixMarchand(w, id) * q * boost); nr += q; delete p.resources[id];
    }
    p.kamas += k;
    const gain = p.kamas - avant; e.bilan.kamas += gain;
    noter(e, `Bastion : ${n} objet${n > 1 ? 's' : ''} défait${n > 1 ? 's' : ''}, ${nr} ressource${nr > 1 ? 's' : ''} vendue${nr > 1 ? 's' : ''}, +${gain} kamas`, 'butin');
  }
}

/** « Déposer au coffre » (20A + 20C) : voyage jusqu'au coffre partagé le plus proche (Banque d'Astrub ou Havre-Sac), range
 *  l'équipement de rareté `min` et plus (sans les familiers ni ce qui vaut mieux que le porté), puis vend le reste au Bastion.
 *  Coffre plein (21C) : ce qui n'a pas trouvé de place est vendu, et le journal le dit. */
function deposer(w: World, p: Player, e: EtatPilote, o: Extract<Ordre, { k: 'coffre' }>, c: Cours, dt: number): PlayerInput {
  { const f = combattre(w, p, e, null, true); if (f) return f; }
  const voyage = PILOTE.voyage * (1 - bonus(e, 'voyage'));
  if (c.phase === '') { c.phase = 'voyage'; c.t = voyage * 0.6; noter(e, 'Part ranger son butin au coffre', 'ordre'); p.stopMove(); }
  if (c.phase === 'voyage') {
    if ((c.t -= dt) > 0) return ici(p);
    const I = w.opts.items, seuil = RARITIES.indexOf(o.min);
    // Diablofus Idle : les compagnons suivent le chef sans prendre d'ordres ; quand le chef range, tout le groupe range (2026-12-01)
    const sacs = w.players[0] === p ? w.players.filter(q => q === p || q.pilote?.idle?.compagnon) : [p];
    let n = 0, refus = 0;
    for (const q of sacs) {
      const l = w.commeJoueur(q, () => q.bag.filter(it => RARITIES.indexOf(it.rarity) >= seuil && !I?.equipment[it.id]?.familier && !w.meilleurQuePorte(it)));
      for (const it of l) {
        const onglet = w.coffre.onglets.find(t => t.length < COFFRE.places);
        if (!onglet) { refus++; it.cadenas = false; continue; }
        const i = q.bag.indexOf(it); if (i < 0) continue;
        onglet.push(q.bag.splice(i, 1)[0]); n++;
      }
    }
    if (n) w.emit({ k: 'coffre' });
    noter(e, `Coffre : ${n} objet${n > 1 ? 's' : ''} rangé${n > 1 ? 's' : ''}${refus ? `, coffre plein : ${refus} à vendre` : ''}`, 'butin');
    if (o.vendre || refus) { c.phase = 'bastion'; c.t = voyage * 0.5; return ici(p); }
    c.phase = 'retour'; c.t = voyage * 0.4;
    return ici(p);
  }
  if (c.phase === 'bastion') {
    if ((c.t -= dt) > 0) return ici(p);
    auBastion(w, p, e);
    c.phase = 'retour'; c.t = voyage * 0.4;
    return ici(p);
  }
  if (c.phase === 'retour' && (c.t -= dt) <= 0) c.phase = 'fini';
  return ici(p);
}

// --- Contrôle des blocages ---------------------------------------------------------------------------------------------
/** Toutes les PILOTE.controle s : le perso a-t-il bougé, sa cible perdu des PV, ou fait-il quelque chose d'immobile (récolte,
 *  atelier, voyage au Bastion) ? Sinon il est bloqué : il change de cible ou de chemin. */
function controler(w: World, p: Player, e: EtatPilote) {
  if (e.horloge - e.repereT < PILOTE.controle) return;
  const bouge = Math.hypot(p.x - e.repere.x, p.y - e.repere.y) > 30;
  const m = e.cible != null ? w.monsters.find(q => q.id === e.cible) : undefined;
  const frappe = !!m && m.hp < e.cibleHp;
  const occupe = !!p.monde.enRecolte || !!w.enFabrication || ['voyage', 'retour', 'attente', 'fabrique'].includes(e.cours?.phase ?? '') || p.state !== 'free';
  if (bouge || frappe || occupe) e.bloqueT = 0;
  else {
    e.bloqueT += e.horloge - e.repereT; e.bilan.blocages++;
    if (m) { e.ecartes[m.id] = e.horloge + PILOTE.ecarte; e.cible = null; }
    e.vers = null; e.voie = null; p.stopMove();
  }
  if (m) e.cibleHp = m.hp;
  for (const k of Object.keys(e.ecartes)) if (e.ecartes[+k] <= e.horloge) delete e.ecartes[+k];
  e.repere = { x: p.x, y: p.y }; e.repereT = e.horloge;
}

/** Appelé par le monde quand un monstre tombe : compte pour l'ordre en cours de chaque perso piloté proche. */
export function notePilote(p: Player, m?: Monster) {
  const e = p.pilote; if (!e) return;
  e.bilan.tues++;
  if (m && (m.def.elite || m.def.boss)) e.bilan.elites = (e.bilan.elites ?? 0) + 1;
  if (e.cours) e.cours.tues++;
}
