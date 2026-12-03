import IDLE from '../../data/idle.json';
import type { EtatJoueur } from '../sauvegarde';
import type { Coffre } from '../coffre';
import { COFFRE } from '../coffre';
import type { Item } from '../items';
import type { SauvePilote } from './pilote';
import { jourAlmanax } from '../almanax';
import { ITEMS } from '../data';

/** Diablofus Idle (lignes « Ordres jeu : » et « Ordres jeu suite : », Mathis 2026-12-01) : le jeu à part, avec un groupe de
 *  2 à 4 héros, des objectifs longs qui ouvrent les places, des contrats du jour, des défis de la semaine, des succès de groupe,
 *  des expéditions et la renaissance manuelle (Éclats temporels, record + rattrapage, Recherche en 4 branches).
 *  Tout est pur et sans hasard du navigateur : les contrats sont tirés d'une graine faite de la date. L'état est celui du
 *  compte (un seul pour tous les héros) ; ce que chaque héros emporte en jeu passe par son pilote (EtatPilote.idle). */

export type Role = 'rempart' | 'degats' | 'soin' | 'soutien';
export const ROLES = IDLE.roles as Record<Role, { nom: string; texte: string }>;
export const REGLES = IDLE.regles as Record<string, { nom: string; texte: string; recherche?: string }>;
export const GROUPE = IDLE.groupe;
export const RENAISSANCE = IDLE.renaissance;
export const EXPEDITIONS = IDLE.expeditions;
export interface NoeudRecherche { id: string; b: string; nom: string; texte: string; rangs: number; cout: number; e: Record<string, number> }
export const RECHERCHE = IDLE.recherche as unknown as { branches: Record<string, { nom: string; couleur: string }>; noeuds: NoeudRecherche[] };
export interface Objectif { id: string; slot: number; nom: string; texte: string; c: { k: string; n: number }[] }
export const OBJECTIFS = IDLE.objectifs as unknown as Objectif[];
export interface SuccesIdle { id: string; nom: string; texte: string; k: string; n: number; eclats: number; apparat?: string }
export const SUCCES_IDLE = IDLE.succes as unknown as SuccesIdle[];
/** Apparats que Diablofus Idle fait gagner pour Diablofus (6B : le seul pont entre les deux jeux). */
export const APPARATS_IDLE = IDLE.apparats as string[];

export interface Contrat { id: string; k: string; texte: string; n: number; fait: number; eclats: number; kamas: number; pris?: boolean;
  /** Contrat de l'Almanax (« Idle menus : » 14B) : l'offrande du jour, prise dans le sac du chef à l'encaissement. */
  objet?: string }
/** Chapitre de la campagne d'Idle (6A) : des compteurs à atteindre, Éclats et kamas au chef. */
export interface Chapitre { id: string; nom: string; texte: string; c: { k: string; n: number }[]; eclats: number; kamas: number }
export const CAMPAGNE_IDLE = IDLE.campagne as unknown as Chapitre[];
export const BOUTIQUE_IDLE = IDLE.boutique as { file: number[]; eclair: number; parchemin: { xp: number; duree: number };
  marche: { id: string; nom: string; texte: string; potions: number; kamas: number }[] };
/** Boutique d'Idle (4A + 4D) : places de file achetées, cadres de portrait (articles Ogrines du compte) et fin du parchemin d'XP (ms). */
export interface BoutiqueIdle { file: number; cadre: string; parchemin: number }
/** Réglages d'Idle (17B) : caracs placées seules selon le rôle (9B), mode écran au départ, alertes du fil. */
export interface ReglagesIdle { caracsAuto: boolean; ecranDepart: boolean; alertes: boolean }
export interface HerosIdle { record: number; renaissances: number; /** Donjons finis depuis la dernière renaissance (bonus d'Éclats). */ donjons: number }
export interface Expedition { membres: number[]; donjon: string; debut: number; duree: number; niveau: number }
/** Moment fort du rapport d'absence (7B) et ce qu'il résume. */
export interface RapportIdle { quand: number; duree: number; moment: string; lignes: string[] }
/** Ce que le jeu compte, sur tout le compte (objectifs, succès, défis). */
export type Compteur = 'tuesGroupe' | 'donjonsGroupe' | 'renaissances' | 'bossMonde' | 'contrats' | 'expeditions' | 'defis' | 'niveauMax' | 'rolesDifferents';
/** Avancées mesurées sur un héros (différences de son bilan) : nourrissent contrats et défis. */
export interface Avancee { tues: number; donjons: number; niveaux: number; kamas: number; ordres: number; elites: number }

export interface EtatIdle {
  v: 1;
  maj: number;
  groupe: { membres: number[]; detaches: number[]; roles: Record<string, Role>; regles: string[] };
  heros: Record<string, HerosIdle>;
  compteurs: Partial<Record<Compteur, number>>;
  succes: string[];
  contrats: { jour: string; liste: Contrat[] };
  defis: { semaine: string; liste: Contrat[] };
  eclats: number;
  recherche: Record<string, number>;
  expedition: Expedition | null;
  apparats: string[];
  rapport: RapportIdle | null;
  /** Bilan déjà compté de chaque héros (emplacement → valeurs), pour ne compter chaque avancée qu'une fois. */
  vus: Record<string, Avancee>;
  boutique: BoutiqueIdle;
  reglages: ReglagesIdle;
  /** Chapitres de la campagne déjà encaissés (6A). */
  campagne: string[];
}

export function nouvelIdle(): EtatIdle {
  return { v: 1, maj: 0, groupe: { membres: [], detaches: [], roles: {}, regles: [...IDLE.reglesDepart] }, heros: {}, compteurs: {}, succes: [],
    contrats: { jour: '', liste: [] }, defis: { semaine: '', liste: [] }, eclats: 0, recherche: {}, expedition: null, apparats: [], rapport: null, vus: {},
    boutique: { file: 0, cadre: '', parchemin: 0 }, reglages: { caracsAuto: true, ecranDepart: false, alertes: true }, campagne: [] };
}
/** Relit un état sauvé (navigateur ou compte), en gardant ce qui est valable. */
export function lireIdle(s: unknown): EtatIdle {
  const e = nouvelIdle();
  if (!s || typeof s !== 'object') return e;
  const o = s as Partial<EtatIdle>;
  const ent = (l: unknown) => Array.isArray(l) ? [...new Set(l.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 16))] : [];
  if (o.groupe) {
    e.groupe.membres = ent(o.groupe.membres).slice(0, GROUPE.max);
    e.groupe.detaches = ent(o.groupe.detaches).filter(n => e.groupe.membres.includes(n));
    for (const [k, r] of Object.entries(o.groupe.roles ?? {})) if (r in ROLES) e.groupe.roles[k] = r as Role;
    if (Array.isArray(o.groupe.regles)) e.groupe.regles = o.groupe.regles.filter(r => typeof r === 'string' && r in REGLES);
  }
  for (const [k, h] of Object.entries(o.heros ?? {})) if (h && typeof h === 'object') e.heros[k] = { record: Number(h.record) || 0, renaissances: Number(h.renaissances) || 0, donjons: Number(h.donjons) || 0 };
  for (const [k, n] of Object.entries(o.compteurs ?? {})) if (Number.isFinite(n)) e.compteurs[k as Compteur] = n as number;
  e.succes = Array.isArray(o.succes) ? o.succes.filter(id => SUCCES_IDLE.some(x => x.id === id)) : [];
  if (o.contrats?.jour && Array.isArray(o.contrats.liste)) e.contrats = { jour: String(o.contrats.jour), liste: o.contrats.liste.filter(c => c && typeof c.k === 'string') };
  if (o.defis?.semaine && Array.isArray(o.defis.liste)) e.defis = { semaine: String(o.defis.semaine), liste: o.defis.liste.filter(c => c && typeof c.k === 'string') };
  e.eclats = Math.max(0, Number(o.eclats) || 0);
  for (const [k, n] of Object.entries(o.recherche ?? {})) { const nd = RECHERCHE.noeuds.find(x => x.id === k); if (nd && Number.isInteger(n) && n > 0) e.recherche[k] = Math.min(nd.rangs, n); }
  if (o.expedition && Array.isArray(o.expedition.membres) && Number.isFinite(o.expedition.debut)) e.expedition = { ...o.expedition, membres: ent(o.expedition.membres) };
  e.apparats = Array.isArray(o.apparats) ? o.apparats.filter(a => APPARATS_IDLE.includes(a)) : [];
  if (o.rapport && typeof o.rapport.moment === 'string') e.rapport = o.rapport;
  for (const [k, a] of Object.entries(o.vus ?? {})) if (a && typeof a === 'object') e.vus[k] = { ...avanceeVide(), ...a };
  if (o.boutique && typeof o.boutique === 'object') e.boutique = { file: Math.max(0, Math.min(BOUTIQUE_IDLE.file.length, Math.floor(Number(o.boutique.file) || 0))),
    cadre: typeof o.boutique.cadre === 'string' ? o.boutique.cadre : '', parchemin: Math.max(0, Number(o.boutique.parchemin) || 0) };
  if (o.reglages && typeof o.reglages === 'object') for (const k of ['caracsAuto', 'ecranDepart', 'alertes'] as const) if (typeof o.reglages[k] === 'boolean') e.reglages[k] = o.reglages[k];
  e.campagne = Array.isArray(o.campagne) ? o.campagne.filter(id => CAMPAGNE_IDLE.some(c => c.id === id)) : [];
  e.maj = Number(o.maj) || 0;
  return e;
}
export const avanceeVide = (): Avancee => ({ tues: 0, donjons: 0, niveaux: 0, kamas: 0, ordres: 0, elites: 0 });

// --- Recherche (Éclats temporels) ------------------------------------------------------------------------------------
/** Somme d'un effet de la Recherche (rangs pris × effet du nœud). */
export function effet(e: EtatIdle | null | undefined, k: string): number {
  let s = 0;
  if (e) for (const [id, r] of Object.entries(e.recherche)) s += (RECHERCHE.noeuds.find(n => n.id === id)?.e[k] ?? 0) * r;
  return s;
}
/** Prix du rang suivant d'un nœud (le coût monte avec les rangs). */
export const prixRang = (n: NoeudRecherche, rang: number) => n.cout * (rang + 1);
/** Éclats dépensés en tout dans la Recherche. */
export function eclatsDepenses(e: EtatIdle): number {
  let s = 0;
  for (const [id, r] of Object.entries(e.recherche)) { const n = RECHERCHE.noeuds.find(x => x.id === id); if (n) for (let i = 0; i < r; i++) s += prixRang(n, i); }
  return s;
}
/** Un rang se prend s'il reste des Éclats, que le nœud n'est pas au plafond et que le nœud d'avant dans sa branche a un rang. */
export function peutMonter(e: EtatIdle, id: string): boolean {
  const n = RECHERCHE.noeuds.find(x => x.id === id);
  if (!n) return false;
  const r = e.recherche[id] ?? 0;
  if (r >= n.rangs || e.eclats < prixRang(n, r)) return false;
  const br = RECHERCHE.noeuds.filter(x => x.b === n.b), i = br.indexOf(n);
  return i === 0 || (e.recherche[br[i - 1].id] ?? 0) > 0;
}
export function monterRang(e: EtatIdle, id: string): boolean {
  if (!peutMonter(e, id)) return false;
  const n = RECHERCHE.noeuds.find(x => x.id === id)!, r = e.recherche[id] ?? 0;
  e.eclats -= prixRang(n, r); e.recherche[id] = r + 1;
  return true;
}
/** « Tout réaffecter » (11C) : gratuit, tous les Éclats reviennent. */
export function reaffecter(e: EtatIdle) {
  e.eclats += eclatsDepenses(e); e.recherche = {};
  e.groupe.regles = e.groupe.regles.filter(r => regleOuverte(e, r));
}
export const regleOuverte = (e: EtatIdle, r: string) => !REGLES[r]?.recherche || (e.recherche[REGLES[r].recherche!] ?? 0) > 0;

// --- Groupe ------------------------------------------------------------------------------------------------------------
/** Places de héros ouvertes : 2 au départ, puis une par objectif rempli (3D). */
export function places(e: EtatIdle): number {
  let n = GROUPE.depart;
  for (const o of OBJECTIFS) if (objectifRempli(e, o)) n = Math.max(n, o.slot);
  return n;
}
export const objectifRempli = (e: EtatIdle, o: Objectif) => o.c.every(c => (e.compteurs[c.k as Compteur] ?? 0) >= c.n);
/** Rôle d'un héros : choisi, sinon celui de sa classe (5A + 5B). */
export const roleDe = (e: EtatIdle, slot: number, classe: string): Role => e.groupe.roles[slot] ?? (IDLE.roleClasse as Record<string, Role>)[classe] ?? 'degats';
/** Héros qui jouent ensemble (le premier est le chef) : membres du groupe sauf les détachés (2A + 2C). */
export const ensemble = (e: EtatIdle) => e.groupe.membres.filter(s => !e.groupe.detaches.includes(s));
/** Bonus de groupe varié (5B) : +5 % d'XP par rôle différent au-delà du premier, 15 % au plus (plus la Recherche). */
export function bonusVariete(e: EtatIdle, roles: Role[]): number {
  const n = new Set(roles).size;
  if (n < 2) return 0;
  return Math.min(GROUPE.varieteMax, GROUPE.variete * (n - 1)) + effet(e, 'variete') / 100;
}

// --- Ce que le pilote d'un héros emporte en jeu ------------------------------------------------------------------------
/** Bonus d'un héros (rangés dans EtatPilote.idle) : la Recherche, le rattrapage jusqu'à son record, le groupe varié, son rôle. */
export interface BonusIdle { sagesse: number; prospection: number; puissance: number; vitalite: number; dommages: number; resistance: number; soins: number;
  rattrapage: number; record: number; variete: number; role?: Role; regles: string[]; chef?: number;
  /** Places de file achetées à la boutique d'Idle (4A). */ file?: number }
export function bonusHeros(e: EtatIdle, slot: number, classe: string, roles: Role[]): BonusIdle {
  const h = e.heros[slot];
  return { sagesse: effet(e, 'sagesse'), prospection: effet(e, 'prospection'), puissance: effet(e, 'puissance'), vitalite: effet(e, 'vitalite'),
    dommages: effet(e, 'dommages'), resistance: effet(e, 'resistance'), soins: effet(e, 'soins'),
    rattrapage: RENAISSANCE.rattrapage + effet(e, 'rattrapage'), record: h?.record ?? 0, variete: Math.round(bonusVariete(e, roles) * 100),
    role: roleDe(e, slot, classe), regles: e.groupe.regles.filter(r => regleOuverte(e, r)), ...(e.boutique.file ? { file: e.boutique.file } : {}) };
}

// --- Contrats du jour et défis de la semaine ---------------------------------------------------------------------------
/** Graine d'une chaîne (FNV-1a), puis un petit tirage pseudo-aléatoire (mulberry32) : même date, mêmes contrats pour tous. */
function graine(s: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const texte = (t: string, n: number) => t.replace('{n}', n.toLocaleString('fr-FR')).replace('{s}', n > 1 ? 's' : '').replace('{x}', n > 1 ? 'x' : '');
/** Lundi de la semaine d'un jour (AAAA-MM-JJ). */
export function semaineDe(jour: string): string {
  const d = new Date(`${jour}T12:00:00Z`), j = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - j);
  return d.toISOString().slice(0, 10);
}
/** Les contrats du jour (7A) : tirés de la date, un par sorte au plus, difficulté 1 à 3. */
export function contratsDuJour(e: EtatIdle, jour: string): Contrat[] {
  const r = graine(`contrats:${jour}`), sortes = [...IDLE.contrats], out: Contrat[] = [];
  const n = IDLE.contratsParJour + effet(e, 'contrats'), bourse = 1 + effet(e, 'kamasContrats') / 100;
  while (out.length < n && sortes.length) {
    const c = sortes.splice(Math.floor(r() * sortes.length), 1)[0], d = Math.floor(r() * 3);
    out.push({ id: `${jour}:${c.k}`, k: c.k, texte: texte(c.texte, c.n[d]), n: c.n[d], fait: 0, eclats: c.eclats[d], kamas: Math.round(c.kamas[d] * bourse) });
  }
  const a = contratAlmanax(jour, bourse); if (a) out.push(a);
  return out;
}
/** 14B : l'Almanax devient un contrat du jour de plus (apporter l'offrande du jour). */
function contratAlmanax(jour: string, bourse = 1): Contrat | null {
  const j = jourAlmanax(jour); if (!j) return null;
  const nom = ITEMS.resources[j.offrande]?.name ?? 'offrande';
  return { id: `${jour}:almanax`, k: 'almanax', texte: `Almanax : ${j.n} ${nom}`, n: j.n, fait: 0, eclats: IDLE.almanax.eclats, kamas: Math.round(IDLE.almanax.kamas * bourse), objet: j.offrande };
}
/** Les défis de la semaine (7C). */
export function defisDeLaSemaine(semaine: string): Contrat[] {
  const r = graine(`defis:${semaine}`), sortes = [...IDLE.defis], out: Contrat[] = [];
  while (out.length < IDLE.defisParSemaine && sortes.length) {
    const c = sortes.splice(Math.floor(r() * sortes.length), 1)[0];
    out.push({ id: `${semaine}:${c.k}`, k: c.k, texte: texte(c.texte, c.n), n: c.n, fait: 0, eclats: c.eclats, kamas: 0 });
  }
  return out;
}
/** Nouveau jour, nouvelle semaine : nouveaux contrats et défis (ceux d'avant non pris sont perdus). */
export function renouveler(e: EtatIdle, jour: string) {
  if (e.contrats.jour !== jour) e.contrats = { jour, liste: contratsDuJour(e, jour) };
  else if (!e.contrats.liste.some(c => c.k === 'almanax')) { const a = contratAlmanax(jour); if (a) e.contrats.liste.push(a); }   // contrats d'avant le 14B
  const s = semaineDe(jour);
  if (e.defis.semaine !== s) e.defis = { semaine: s, liste: defisDeLaSemaine(s) };
}
const avancer = (l: Contrat[], k: string, n: number) => { for (const c of l) if (c.k === k && !c.pris) c.fait = Math.min(c.n, c.fait + n); };
export function compter(e: EtatIdle, k: Compteur, n: number) { e.compteurs[k] = (e.compteurs[k] ?? 0) + n; if (k === 'contrats' || k === 'expeditions') avancer(e.defis.liste, k, n); }
/** Une avancée d'un héros (enGroupe : il jouait avec d'autres) nourrit contrats, défis et compteurs. */
export function noterAvancee(e: EtatIdle, a: Avancee, enGroupe: boolean) {
  for (const k of ['tues', 'donjons', 'niveaux', 'kamas', 'ordres', 'elites'] as const) {
    const n = Math.max(0, a[k]); if (!n) continue;
    avancer(e.contrats.liste, k, n); avancer(e.defis.liste, k, n);
  }
  if (enGroupe) { if (a.tues > 0) compter(e, 'tuesGroupe', a.tues); if (a.donjons > 0) compter(e, 'donjonsGroupe', a.donjons); }
}
/** Le bilan d'un héros depuis la dernière fois (et le retient). Les bilans plus petits (renaissance, nouveau héros) repartent de zéro. */
export function avanceeDe(e: EtatIdle, slot: number, b: Avancee): Avancee {
  const v = e.vus[slot] ?? b, out = avanceeVide();
  // niveaux et kamas : seulement ce qui monte (une dépense ou une renaissance ne compte pas) ; le reste repart de zéro si le bilan l'a fait
  for (const k of Object.keys(out) as (keyof Avancee)[]) out[k] = b[k] >= v[k] ? b[k] - v[k] : k === 'niveaux' || k === 'kamas' ? 0 : b[k];
  e.vus[slot] = { ...b };
  return out;
}
/** Encaisser un contrat ou un défi rempli : Éclats (et kamas, rendus au héros qui l'encaisse). */
export function encaisser(e: EtatIdle, id: string, k = 1): { eclats: number; kamas: number; objet?: string; n: number } | null {
  const c = e.contrats.liste.find(x => x.id === id) ?? e.defis.liste.find(x => x.id === id);
  if (!c || c.pris || c.fait < c.n) return null;
  const eclats = Math.round(c.eclats * k);   // 14A : la difficulté des idoles du chef donne plus d'Éclats
  c.pris = true; e.eclats += eclats;
  if (e.contrats.liste.includes(c)) compter(e, 'contrats', 1); else compter(e, 'defis', 1);
  return { eclats, kamas: c.kamas, objet: c.objet, n: c.n };
}

// --- Succès de groupe (7D) et apparats pour Diablofus (6B) --------------------------------------------------------------
/** Les succès nouvellement gagnés (Éclats donnés, apparats rangés pour Diablofus). */
export function verifierSucces(e: EtatIdle): SuccesIdle[] {
  const out: SuccesIdle[] = [];
  for (const s of SUCCES_IDLE) {
    if (e.succes.includes(s.id) || (e.compteurs[s.k as Compteur] ?? 0) < s.n) continue;
    e.succes.push(s.id); e.eclats += s.eclats;
    if (s.apparat && !e.apparats.includes(s.apparat)) e.apparats.push(s.apparat);
    out.push(s);
  }
  return out;
}
export function noterMax(e: EtatIdle, k: Compteur, n: number) { if ((e.compteurs[k] ?? 0) < n) e.compteurs[k] = n; }

// --- Renaissance (9A + 9C, 10-14) ----------------------------------------------------------------------------------------
/** Éclats temporels d'une renaissance au niveau `niveau` (courbe qui monte fort vers 200) + donjons finis. */
export function eclatsRenaissance(e: EtatIdle, niveau: number, donjons: number): number {
  if (niveau < RENAISSANCE.niveauMin) return 0;
  const base = RENAISSANCE.base * Math.pow(niveau / RENAISSANCE.niveauMin, RENAISSANCE.exposant) + RENAISSANCE.parDonjon * donjons;
  return Math.round(base * (1 + effet(e, 'eclats') / 100));
}
/** Pastille de rappel (10C) : la renaissance vaut le coup quand elle rapporte au moins autant que tout ce qu'on a déjà dépensé
 *  plus ce qu'on a en poche, ou que le héros a dépassé son record de 20 niveaux. */
export function renaissanceConseillee(e: EtatIdle, slot: number, niveau: number): boolean {
  const h = e.heros[slot], gain = eclatsRenaissance(e, niveau, h?.donjons ?? 0);
  if (!gain) return false;
  return niveau >= (h?.record ?? 0) + 20 || gain >= Math.max(20, (e.eclats + eclatsDepenses(e)) * 0.5);
}
/** Niveau où l'on renaît (Recherche « Départ lancé »). */
export const niveauDepart = (e: EtatIdle) => 1 + effet(e, 'depart');

/** La renaissance d'un héros (13A) : son niveau repart du départ, l'équipement porté et le sac vont au coffre, la file d'ordres et
 *  l'arbre du pilote repartent de zéro ; le coffre, la Recherche et les objectifs restent. Renvoie les Éclats gagnés. */
export function renaitre(e: EtatIdle, slot: number, etat: EtatJoueur, coffre: Coffre, pilote: SauvePilote | null | undefined, xpBase: number): { eclats: number; etat: EtatJoueur; pilote: SauvePilote | null; ranges: number } {
  const h = e.heros[slot] ?? { record: 0, renaissances: 0, donjons: 0 };
  const gain = eclatsRenaissance(e, etat.level, h.donjons);
  const objets: Item[] = [...Object.values(etat.equipment ?? {}).filter((it): it is Item => !!it), ...(etat.bag ?? [])];
  for (const it of objets) {
    let t = coffre.onglets.find(o => o.length < COFFRE.places);
    if (!t) { t = []; coffre.onglets.push(t); }
    t.push(it);
  }
  const depart = Math.min(200, niveauDepart(e));
  const neuf: EtatJoueur = { ...etat, level: depart, xp: 0, points: Math.max(0, depart - 1) * 5, base: {}, bag: [], equipment: {}, learned: [], bar: [], variants: [] };
  void xpBase;
  e.heros[slot] = { record: Math.max(h.record, etat.level), renaissances: h.renaissances + 1, donjons: 0 };
  e.eclats += gain;
  compter(e, 'renaissances', 1);
  delete e.vus[slot];
  const p = pilote ? { ...pilote, file: [], cours: null, arbre: [], maitrise: 0, niveauVu: depart } as SauvePilote : null;
  return { eclats: gain, etat: neuf, pilote: p, ranges: objets.length };
}

// --- Expéditions (7B) ----------------------------------------------------------------------------------------------------
/** Durée réelle d'une expédition de `heures` (Recherche « Expéditions rapides »). */
export const dureeExpedition = (e: EtatIdle, heures: number) => Math.round(heures * 3600e3 * (1 - effet(e, 'expeditionDuree') / 100));
export function partirExpedition(e: EtatIdle, membres: number[], donjon: string, heures: number, niveau: number, maintenant: number): boolean {
  if (e.expedition || !membres.length || !EXPEDITIONS.durees.includes(heures)) return false;
  e.expedition = { membres: [...membres], donjon, debut: maintenant, duree: dureeExpedition(e, heures), niveau };
  return true;
}
export const expeditionFinie = (e: EtatIdle, maintenant: number) => !!e.expedition && maintenant >= e.expedition.debut + e.expedition.duree;
/** Ce que rapporte une expédition finie : XP (en niveaux du niveau moyen), kamas, donjons comptés. */
export function recompenseExpedition(e: EtatIdle): { heures: number; xpNiveaux: number; kamas: number; donjons: number; objets: number } | null {
  const x = e.expedition; if (!x) return null;
  const heures = x.duree / 3600e3 / (1 - effet(e, 'expeditionDuree') / 100), butin = 1 + effet(e, 'expeditionButin') / 100;
  return { heures, xpNiveaux: EXPEDITIONS.xpParHeure * heures, kamas: Math.round(EXPEDITIONS.kamasParHeure * x.niveau * heures * butin),
    donjons: Math.floor(EXPEDITIONS.donjonsParHeure * heures), objets: Math.round(EXPEDITIONS.objetsParHeure * heures * butin) };
}
export function rentrerExpedition(e: EtatIdle) {
  const r = recompenseExpedition(e);
  if (!r) return null;
  compter(e, 'expeditions', 1); compter(e, 'donjonsGroupe', r.donjons);
  avancer(e.contrats.liste, 'donjons', r.donjons); avancer(e.defis.liste, 'donjons', r.donjons);
  for (const s of e.expedition!.membres) { const h = e.heros[s] ?? (e.heros[s] = { record: 0, renaissances: 0, donjons: 0 }); h.donjons += r.donjons; }
  e.expedition = null;
  return r;
}

// --- Rapport d'absence : le moment fort (7B) ----------------------------------------------------------------------------
/** Le moment fort d'un rapport : la plus belle chose arrivée (objet rare, niveau, donjon, succès), en une phrase. */
export function momentFort(r: { niveaux: number; objets: { id: string; rarete: string }[]; tues: number; ordres: number }, noms: Record<string, string> = {}, nom = 'Ton groupe'): string {
  const ordre = ['dofus', 'unique', 'mythique', 'legendaire', 'epique'];
  const best = [...r.objets].sort((a, b) => ordre.indexOf(a.rarete) - ordre.indexOf(b.rarete)).find(o => ordre.includes(o.rarete));
  if (best && ordre.indexOf(best.rarete) <= 3) return `${nom} a trouvé ${noms[best.id] ?? 'un objet'} (${best.rarete}) !`;
  if (r.niveaux >= 2) return `${nom} a gagné ${r.niveaux} niveaux pendant ton absence.`;
  if (best) return `${nom} a ramassé ${noms[best.id] ?? 'un objet'} (${best.rarete}).`;
  if (r.ordres > 0) return `${nom} a fini ${r.ordres} ordre${r.ordres > 1 ? 's' : ''} et vaincu ${r.tues} monstres.`;
  return `${nom} a vaincu ${r.tues} monstres.`;
}

/** XP d'une expédition donnée à la fiche d'un héros : `niveaux` niveaux « de son niveau » (XP du niveau × niveaux), niveaux passés
 *  comme en jeu (5 points par niveau, plafond 200). Les sorts nouveaux sont appris au prochain lancement. */
export function gagnerNiveaux(etat: EtatJoueur, xpBase: number, niveaux: number, max = 200): number {
  let xp = Math.round(niveaux * xpBase * etat.level), n = 0;
  etat.xp += xp;
  while (etat.level < max && etat.xp >= xpBase * etat.level) { etat.xp -= xpBase * etat.level; etat.level++; etat.points += 5; n++; }
  if (etat.level >= max) etat.xp = 0;
  xp = 0;
  return n;
}

// --- Campagne d'Idle (6A), boutique (4A), caracs par rôle (9B) -----------------------------------------------------------
/** Le chapitre en cours : le premier pas encore encaissé (null : campagne finie). */
export const chapitreEnCours = (e: EtatIdle): Chapitre | null => CAMPAGNE_IDLE.find(c => !e.campagne.includes(c.id)) ?? null;
export const chapitreRempli = (e: EtatIdle, c: Chapitre) => c.c.every(x => (e.compteurs[x.k as Compteur] ?? 0) >= x.n);
/** Encaisser le chapitre en cours s'il est rempli : Éclats au groupe, kamas rendus (au chef). */
export function finirChapitre(e: EtatIdle): Chapitre | null {
  const c = chapitreEnCours(e);
  if (!c || !chapitreRempli(e, c)) return null;
  e.campagne.push(c.id); e.eclats += c.eclats;
  return c;
}
/** Prix de la prochaine place de file (null : toutes prises). */
export const prixPlaceFile = (e: EtatIdle): number | null => BOUTIQUE_IDLE.file[e.boutique.file] ?? null;
/** Achat en Éclats (4A) : une place de file de plus. */
export function acheterPlaceFile(e: EtatIdle): boolean {
  const prix = prixPlaceFile(e);
  if (prix == null || e.eclats < prix) return false;
  e.eclats -= prix; e.boutique.file++;
  return true;
}
/** Expédition éclair (4A) : l'expédition en cours rentre tout de suite. */
export function expeditionEclair(e: EtatIdle, maintenant: number): boolean {
  if (!e.expedition || expeditionFinie(e, maintenant) || e.eclats < BOUTIQUE_IDLE.eclair) return false;
  e.eclats -= BOUTIQUE_IDLE.eclair; e.expedition.duree = Math.max(0, maintenant - e.expedition.debut);
  return true;
}
/** Parchemin d'XP de groupe (4A) : +50 % d'XP jusqu'à la fin (prolongé s'il est déjà actif). */
export function lireParchemin(e: EtatIdle, maintenant: number) { e.boutique.parchemin = Math.max(e.boutique.parchemin, maintenant) + BOUTIQUE_IDLE.parchemin.duree * 1000; }
export const parcheminActif = (e: EtatIdle, maintenant: number) => e.boutique.parchemin > maintenant;
/** Caractéristique que monte un héros selon son rôle (9B) : Vitalité pour le rempart, Intelligence pour le soin,
 *  sinon celle de l'élément de ses sorts (terre Force, feu Intelligence, eau Chance, air Agilité). */
export function caracDuRole(role: Role, elements: string[]): 'vitalite' | 'force' | 'intelligence' | 'chance' | 'agilite' {
  if (role === 'rempart') return 'vitalite';
  if (role === 'soin') return 'intelligence';
  const n: Record<string, number> = {};
  for (const el of elements) n[el] = (n[el] ?? 0) + 1;
  const el = Object.entries(n).filter(([k]) => k !== 'neutre').sort((a, b) => b[1] - a[1])[0]?.[0];
  return el === 'feu' ? 'intelligence' : el === 'eau' ? 'chance' : el === 'air' ? 'agilite' : 'force';
}
