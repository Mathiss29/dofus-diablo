import DATA from '../data/montures.json';
import recoltes from '../data/recoltes.json';
import type { Stat, Stats } from './items';
import type { Monster } from './monster';
import type { PlayerInput } from './input';
import type { Player } from './player';
import type { World } from './world';

/** Montures de la 0.7 (17A Dragodindes des Koalaks, 17C Muldos de Sufokia) et leur élevage (ligne « Élevage : »).
 *  Données officielles (src/data/montures.json, tools/extraction/montures_export.py) ; croissance maison :
 *  trois traits (Fougue, Robustesse, Flair) qui montent en chassant (2A), selon les voisins d'enclos (2B), en mangeant
 *  des récoltes (2C) et en expédition (2D). Le temps de l'enclos est celui de l'horloge réelle, même partie fermée (3A). */

export type Famille = 'dragodinde' | 'muldo';
/** `icone` : icône officielle du certificat de la race (table items, via mounts.certificateId). */
export interface RaceDef { nom: string; famille: Famille; gen: number; couleurs: string[]; teinte: number[]; stats: [Stat, number][]; icone?: number }
export const RACES = DATA.races as unknown as Record<string, RaceDef>;
/** Monstre sauvage -> race capturée. */
export const SAUVAGES = DATA.sauvages as Record<string, string>;
export const CAPACITES = DATA.capacites as Record<string, { nom: string; officiel: string }>;
export const PLANCHES = DATA.planches as Record<Famille, string>;
export const ZONES = DATA.zones as Partial<Record<Famille, string>>;

export type Trait = 'fougue' | 'robustesse' | 'flair';
export const TRAITS: Trait[] = ['fougue', 'robustesse', 'flair'];
export const NOM_TRAIT: Record<Trait, string> = { fougue: 'Fougue', robustesse: 'Robustesse', flair: 'Flair' };
/** 2B : tempérament -> trait qu'il transmet à ses voisins d'enclos (Joueuse : un peu des trois). */
export type Temperament = 'fougueuse' | 'docile' | 'curieuse' | 'joueuse';
export const TEMPERAMENTS: Record<Temperament, { nom: string; trait: Trait | null }> = {
  fougueuse: { nom: 'Fougueuse', trait: 'fougue' }, docile: { nom: 'Docile', trait: 'robustesse' },
  curieuse: { nom: 'Curieuse', trait: 'flair' }, joueuse: { nom: 'Joueuse', trait: null },
};

/** Capacités officielles (mountbehaviors), effets en temps réel (5C). */
export const CAPA = { infatigable: 1, porteuse: 2, reproductrice: 3, sage: 4, endurante: 5, amoureuse: 6, precoce: 7, predisposee: 8, cameleone: 9 } as const;

export const MONTURE = {
  /** 17A : +40 % de vitesse hors combat, la même pour toutes (17E : les apparences ne changent rien). */
  vitesse: 0.4,
  /** Fougue 100 : +10 % de plus. */
  vitesseFougue: 0.1,
  /** Secondes sans coup donné ni reçu avant de pouvoir remonter. */
  horsCombat: 3,
  niveauMax: 100,
  /** 4C : gestation d'une heure, 1 à 3 petits, stérile après 20 portées. */
  gestation: 3600, sterile: 20,
  /** Âge (s, horloge réelle) où un petit peut s'accoupler (« environ 2 h ») ; Précoce : moitié. */
  maturite: 7200,
  /** 1A : places de l'enclos du Havre-Sac ; 1C : enclos d'Amakna loué à la semaine. */
  enclos: 10, enclosLoue: 10, loyer: 20000, semaine: 7 * 86400,
  /** Montures gardées en tout (étable). */
  etable: 60,
  /** « Montures : » 9A : part de l'XP du perso qu'on peut donner à la monture (0 à 90 %, comme dans Dofus). */
  partXpMax: 90,
  /** 1D : bonus de capture d'une bête de 1re génération, malus par génération au-dessus ; jamais sous 5 %. */
  bonusGen1: 0.05, malusGen: 0.03, chanceMin: 0.05,
  /** 12A : une sauvage sur 100 est d'une génération plus haute (liseré doré). */
  rare: 0.01, genRare: 3,
  /** 5B : la Charge en descendant (bond, dégâts, poussée) : portée (px), durée du bond (s), poussée. */
  chargePortee: 340, chargeDuree: 0.22, chargePoussee: 420,
  /** 6C : Galop, 2 s de sprint (+ Fougue/50 s) toutes les 10 s, monté seulement. */
  galop: 2, galopRecharge: 10, galopVitesse: 0.5,
  /** 10A : course automatique ; étape de chemin visée (px), arrivée (px). */
  courseEtape: 700, courseArrivee: 70,
  /** 2B : gain d'un trait par heure dans l'enclos, par voisin du bon tempérament. */
  voisinage: 1.5,
  /** 7B : Arène de dressage = XP par heure dans l'enclos ; Abri = gestation ×0,75 ; Mangeoire = nourriture ×2. */
  areneXp: 400, abri: 0.75, mangeoire: 2,
} as const;

export interface Monture {
  uid: number; race: string; nom: string; male: boolean;
  niveau: number; xp: number;
  fougue: number; robustesse: number; flair: number;
  temp: Temperament; capa: number[];
  portees: number;
  /** Horloge (s) de naissance ou de capture. */
  nee: number;
  /** Fécondée : naissance à `fin` (horloge), avec ce qu'apporte le père. */
  gestation?: { fin: number; pere: string; pereCapa: number[]; pereTraits: [number, number, number];
    /** « Enclos : 7B » : nom et parents (races) du père, pour l'arbre généalogique des petits. */
    pereNom?: string; pereParents?: [string, string] | null } | null;
  /** 2D : partie en expédition jusqu'à `fin`, dans la sous-zone `sub`. */
  expedition?: { sub: string; fin: number; duree: number } | null;
  parents?: [string, string];
  /** « Enclos : 7B » : noms de la mère et du père, et parents (races) de chacun (grands-parents). */
  parentsNoms?: [string, string]; grands?: [[string, string] | null, [string, string] | null];
  /** « Enclos : 6A » : devenue adulte (annoncé une fois). */
  adulte?: boolean;
  /** 2B : dernière heure (horloge) où l'enclos lui a été compté. */
  enclosA?: number;
}

/** Ce que chaque joueur possède (sauvegardé avec le perso, persos.ts). */
export interface Ecurie {
  montures: Monture[];
  /** uid de la monture équipée (0 : aucune) ; montée ou non. */
  active: number;
  /** Ordre des montures dans l'enclos du Havre-Sac (2B : les voisins comptent). */
  enclos: number[];
  /** 1C : enclos d'Amakna loué jusqu'à cette heure (horloge). */
  loueJusqua: number; enclosLoue: number[];
  /** 7B : objets du Bricoleur posés dans l'enclos. */
  objets: string[];
  /** 10A : générations déjà obtenues par famille (succès). */
  generations: Record<Famille, number>;
  /** 17E : apparence d'Ogrines posée (race d'apparat), '' sinon. */
  apparence: string;
  apparences: string[];
  prochainUid: number;
  /** « Montures : » 2A : objet de l'emplacement Capture (Filet de capture ou pierre d'âme), '' sinon. */
  capture: string;
  /** 9A : part de l'XP du perso donnée à la monture équipée (0 à 90). */
  partXp: number;
  /** 1E : captures réussies (la toute première est sûre). */
  captures: number;
  /** 11A : races déjà obtenues (carnet). 11B : petits nés (succès officiels). */
  races: string[]; naissances: number;
  /** 4B : remonter tout seul hors combat (réglage de la fenêtre). */
  remonte: boolean;
  /** 3C + 7C : bulles d'aide déjà vues. */
  aides: string[];
  /** « Enclos : 5A » : ce qui s'est passé à l'enclos (horloge `t`), pour le résumé « Pendant ton absence ». */
  journal: JournalEnclos[];
  /** 5A : dernière heure (horloge) où l'élevage a avancé en jeu ; `depuis` = celle de la sauvegarde relue (début de l'absence). */
  vuA: number; depuis?: number;
  /** 6C : nouvelles pas encore vues dans la fenêtre (pastille sur l'icône Montures). */
  nouvelles: number;
}
/** « Enclos : 5A » : une ligne du journal de l'enclos. */
export type JournalEnclos =
  | { t: number; k: 'naissance'; nom: string; race: string; nouvelle: boolean }
  | { t: number; k: 'plein'; nom: string }
  | { t: number; k: 'adulte'; nom: string }
  | { t: number; k: 'expedition'; nom: string; n: number }
  | { t: number; k: 'traits'; fougue: number; robustesse: number; flair: number };
export const ecurieVide = (): Ecurie => ({ montures: [], active: 0, enclos: [], loueJusqua: 0, enclosLoue: [], objets: [], generations: { dragodinde: 0, muldo: 0 }, apparence: '', apparences: [], prochainUid: 1,
  capture: '', partXp: 0, captures: 0, races: [], naissances: 0, remonte: true, aides: [], journal: [], vuA: 0, nouvelles: 0 });
/** 5A : garde le journal court (40 lignes, 7 jours). */
function noter(e: Ecurie, l: JournalEnclos) {
  e.journal.push(l);
  e.journal = e.journal.filter(x => x.t > l.t - 7 * 86400).slice(-40);
}

/** « Montures : » 1A-1D : Filets de capture officiels (items de Dofus 3) ; le renforcé ne prend que sa famille. */
export const FILETS: Record<string, { chance: number; famille?: Famille }> = {
  '32521': { chance: 0.2 }, '32522': { chance: 0.4, famille: 'dragodinde' }, '32524': { chance: 0.4, famille: 'muldo' },
};
export const FILET_UNIVERSEL = '32521';
/** Pierre d'âme des archimonstres (ARCHI.pierre de world.ts, ici pour ne pas importer world). */
export const PIERRE_AME = '9686';
export const objetCapture = (id: string) => !!FILETS[id] || id === PIERRE_AME;

/** Horloge réelle (s) : celle de l'écran ; sans horloge (tests, serveur), le temps de la partie. */
export const horloge = (w: World) => { const h = w.opts.horloge; return h ? h() : w.time; };

/** XP pour passer du niveau n au suivant. */
export const xpNiveau = (n: number) => Math.round(60 * n ** 1.55);

export const monture = (p: Player, uid = p.ecurie.active) => p.ecurie.montures.find(m => m.uid === uid);
export const race = (m: Monture) => RACES[m.race];
export const a = (m: Monture, c: number) => m.capa.includes(c);

/** 5A : bonus officiels de la race au niveau de la monture, + ce que donnent Robustesse et Flair. */
export function statsMonture(m: Monture): Stats {
  const s: Stats = {};
  for (const [k, v] of race(m)?.stats ?? []) s[k] = (s[k] ?? 0) + Math.round(v * m.niveau / MONTURE.niveauMax);
  const r = Math.floor(m.robustesse), f = Math.floor(m.flair);
  if (r) { s.vitalite = (s.vitalite ?? 0) + r; for (const k of ['resTerre', 'resFeu', 'resEau', 'resAir', 'resNeutre'] as Stat[]) s[k] = (s[k] ?? 0) + Math.floor(r / 20); }
  if (f) s.prospection = (s.prospection ?? 0) + Math.floor(f / 2);
  if (a(m, CAPA.porteuse)) s.pods = (s.pods ?? 0) + 500;
  return s;
}

/** Facteur de vitesse : monté et hors combat seulement. */
export function vitesseMonture(p: Player): number {
  if (!p.monte) return 1;
  const m = monture(p);
  return m ? 1 + MONTURE.vitesse + MONTURE.vitesseFougue * m.fougue / 100 + (p.galopT > 0 ? MONTURE.galopVitesse : 0) : 1;
}

/** Monter / descendre (touche de la monture). */
export function basculerMonture(p: Player, w: World, auto = false): boolean {
  if (p.monte) { descendre(p, w); p.aPied = true; return true; }   // 4B : descendu à la main, il ne remonte pas tout seul
  const m = monture(p);
  if (!m || m.expedition || p.dead) return false;
  if (p.age - p.coupA < MONTURE.horsCombat) {
    w.emit({ k: 'status', x: p.x, y: p.y - 70, text: 'Pas en plein combat', color: '#e0a060' });
    return false;
  }
  p.monte = true; p.montee = p.ecurie.apparence || m.race;
  if (!auto) p.aPied = false;
  w.emit({ k: 'monture', joueur: p.id, monte: true, race: m.race });
  return true;
}

export function descendre(p: Player, w: World) {
  if (!p.monte) return;
  p.monte = false; p.montee = ''; p.galopT = 0; p.course = null;
  w.emit({ k: 'monture', joueur: p.id, monte: false, race: monture(p)?.race ?? '' });
}

/** « On descend tout seul au premier coup donné ou reçu » (17A). */
export function coupEchange(p: Player, w: World) {
  p.coupA = p.age;
  if (p.monte) descendre(p, w);
}

function nouvelle(p: Player, w: World, raceId: string, opts: Partial<Monture> = {}): Monture | null {
  const e = p.ecurie;
  if (e.montures.length >= MONTURE.etable) return null;
  const r = w.rng, temps = Object.keys(TEMPERAMENTS) as Temperament[];
  const m: Monture = {
    uid: e.prochainUid++, race: raceId, nom: RACES[raceId].nom, male: r.next() < 0.5, niveau: 1, xp: 0,
    fougue: 0, robustesse: 0, flair: 0, temp: temps[Math.floor(r.next() * temps.length)], capa: [], portees: 0, nee: horloge(w), ...opts,
  };
  e.montures.push(m);
  const fam = RACES[raceId].famille, g = RACES[raceId].gen;
  if (g > (e.generations[fam] ?? 0)) e.generations[fam] = g;
  const q = w.quetes, k = fam === 'dragodinde' ? 'genDragodinde' : 'genMuldo';   // 10A : succès par génération (perso de cet écran)
  if (q && p === w.players[0] && e.generations[fam] > (q.compteurs[k] ?? 0)) q.compteurs[k] = e.generations[fam];
  if (!e.active) e.active = m.uid;
  if (!e.races.includes(raceId)) e.races.push(raceId);   // 11A : carnet des races
  if (q && p === w.players[0]) { q.compteurs.racesMontures = e.races.length; majPrelevements(p, q.compteurs); }
  return m;
}
/** 11B : succès officiels « Ce n'est qu'un prélèvement » (les Dragodindes sauvages) et « Prélèvement marin » (les Muldos). */
function majPrelevements(p: Player, c: Record<string, number>) {
  for (const fam of ['dragodinde', 'muldo'] as Famille[]) {
    const l = [...new Set(Object.values(SAUVAGES))].filter(r => RACES[r]?.famille === fam);
    c[fam === 'dragodinde' ? 'prelevementDragodinde' : 'prelevementMuldo'] = l.filter(r => p.ecurie.races.includes(r)).length >= l.length ? 1 : 0;
  }
}
/** 10B : monture donnée en récompense (Dragodinde Ivoire et Prune de la 10e génération). */
export function donnerMonture(p: Player, w: World, raceId: string): Monture | null {
  if (!RACES[raceId]) return null;
  const m = nouvelle(p, w, raceId, { niveau: 1 });
  if (m) { (enclosLibre(p, horloge(w)) ?? null)?.push(m.uid); w.emit({ k: 'montureNee', joueur: p.id, race: raceId, nom: m.nom, gen: RACES[raceId].gen }); }
  return m;
}

/** « Montures : » 1D : chance d'un filet sur cette race (plus pour la 1re génération, moins pour une rare). */
export function chanceFilet(filet: string, raceId: string): number {
  const f = FILETS[filet], r = RACES[raceId];
  if (!f || !r || (f.famille && f.famille !== r.famille)) return 0;
  const g = r.gen <= 1 ? MONTURE.bonusGen1 : -MONTURE.malusGen * (r.gen - 1);
  return Math.max(MONTURE.chanceMin, Math.min(1, f.chance + g));
}
const enSac = (p: Player, id: string) => (p.resources[id] ?? 0) > 0;
/** 2C : le filet qui sert pour cette race : celui de l'emplacement s'il prend, sinon le meilleur du sac passe dans l'emplacement. */
export function filetPour(p: Player, raceId: string): string | null {
  const e = p.ecurie, ok = (id: string) => enSac(p, id) && chanceFilet(id, raceId) > 0;
  if (FILETS[e.capture] && ok(e.capture)) return e.capture;
  const l = Object.keys(FILETS).filter(ok).sort((a, b) => chanceFilet(b, raceId) - chanceFilet(a, raceId));
  if (l[0]) e.capture = l[0];
  return l[0] ?? null;
}
/** 2C : la pierre d'âme passe dans l'emplacement devant un archimonstre ; null si le perso n'en a pas. */
export function pierrePour(p: Player): string | null {
  if (!enSac(p, PIERRE_AME)) return null;
  p.ecurie.capture = PIERRE_AME;
  return PIERRE_AME;
}
/** 2A : poser un objet dans l'emplacement Capture ('' : le vider). */
export function equiperCapture(p: Player, id: string): boolean {
  if (id && (!objetCapture(id) || !enSac(p, id))) return false;
  p.ecurie.capture = id;
  return true;
}
function consommer(p: Player, id: string) { p.resources[id]--; if (p.resources[id] <= 0) delete p.resources[id]; }

/** 12A : race d'une sauvage rare (une couleur de la génération 3 de sa famille). */
export function raceRare(w: World, type: string): string | null {
  const r = RACES[SAUVAGES[type]];
  if (!r) return null;
  const l = Object.keys(RACES).filter(k => RACES[k].famille === r.famille && RACES[k].gen === MONTURE.genRare && RACES[k].couleurs.length === 1);
  return l.length ? l[Math.floor(w.rng.next() * l.length)] : null;
}

/** 17A / 17C + « Montures : » 1A-1E, 2C : une bête sauvage tuée avec un Filet de capture est capturée selon la chance du filet
 *  (la toute première à coup sûr) ; réussi ou raté, le filet est utilisé. Les traits de la monture équipée montent un peu. */
export function chasseMonture(w: World, m: Monster, joueurs: Player[]) {
  const raceId = m.raceRare || SAUVAGES[m.type];
  for (const p of joueurs) {
    if (!p.v07) continue;
    if (raceId && RACES[raceId]) {
      const f = filetPour(p, raceId);
      if (!f) aide(p, w, 'filet', "Il te faut un Filet de capture pour la garder : l'Éleveur de dragodindes en vend (Village d'Amakna).", m);
      else {
        consommer(p, f);
        const premiere = p.ecurie.captures === 0;
        if (premiere || w.rng.next() < chanceFilet(f, raceId)) {
          const c = nouvelle(p, w, raceId);
          if (c) {
            p.ecurie.captures++;
            if (w.rng.next() < 0.1) c.capa.push(1 + Math.floor(w.rng.next() * 9));
            w.emit({ k: 'status', x: m.x, y: m.y - 60, text: `${c.nom} capturée !`, color: '#f2c45a' });
            w.emit({ k: 'montureCapturee', joueur: p.id, race: raceId, nom: c.nom, rare: !!m.raceRare });
          }
        } else {
          w.emit({ k: 'status', x: m.x, y: m.y - 60, text: 'Le filet a cédé', color: '#e07a5a' });
          w.emit({ k: 'filetCede', joueur: p.id, nom: RACES[raceId].nom });
        }
      }
    }
    const mo = monture(p);
    if (mo && !mo.expedition) monterTrait(mo, p.monte ? 'fougue' : 'robustesse', 0.08 * (!p.monte && a(mo, CAPA.endurante) ? 2 : 1));
  }
}

/** 9A + 9D : la part choisie de l'XP gagnée par le perso part à sa monture équipée (Sage la double) ; renvoie ce qui reste au perso. */
export function partMonture(p: Player, xp: number, w: World): number {
  const mo = p.v07 ? monture(p) : undefined, k = Math.max(0, Math.min(MONTURE.partXpMax, p.ecurie.partXp)) / 100;
  if (!mo || mo.expedition || mo.niveau >= MONTURE.niveauMax || !k || xp <= 0) return xp;
  const don = Math.round(xp * k);
  gagnerXpMonture(mo, don, null, w, p);
  return xp - don;
}

/** 3C + 7C : bulle d'aide, une seule fois par perso. */
export function aide(p: Player, w: World, cle: string, texte: string, ou?: { x: number; y: number }) {
  if (p.ecurie.aides.includes(cle)) return;
  p.ecurie.aides.push(cle);
  w.emit({ k: 'aideMonture', joueur: p.id, cle, texte, x: ou?.x ?? p.x, y: ou?.y ?? p.y });
}

/** 3C : première bête sauvage à moins de 450 px : « Bats-la pour la capturer » (vérifié deux fois par seconde). */
const vuA = new WeakMap<Player, number>();
export function aideSauvage(p: Player, w: World) {
  if (p.ecurie.aides.includes('sauvage') || w.time - (vuA.get(p) ?? -1) < 0.5) return;
  vuA.set(p, w.time);
  const m = w.monsters.find(q => !q.dead && SAUVAGES[q.type] && Math.hypot(q.x - p.x, q.y - p.y) < 450);
  if (m) aide(p, w, 'sauvage', `${m.def.name ?? 'Bête sauvage'} : bats-la avec un Filet de capture équipé pour la capturer.`, m);
}

/** Ce que la monture fait à chaque pas du perso (Player.update) : Galop (6C), remontée (4B), course automatique (10A-B),
 *  Charge (5B). Vrai pendant le bond de la Charge : le perso ne fait rien d'autre. */
export function majMonture(p: Player, input: PlayerInput, w: World, dt: number): boolean {
  if (p.galopT > 0) p.galopT = Math.max(0, p.galopT - dt);
  if (p.galopCd > 0) p.galopCd = Math.max(0, p.galopCd - dt);
  const c = p.charge;
  if (c) {
    c.t += dt;
    const k = Math.min(1, c.t / MONTURE.chargeDuree), e = 1 - (1 - k) ** 3;
    p.x = c.sx + (c.tx - c.sx) * e; p.y = c.sy + (c.ty - c.sy) * e; p.z = Math.sin(k * Math.PI) * 30;
    if (k >= 1) { p.charge = null; p.z = 0; frapperCharge(p, w, c.cible, c.fougue); }
    return true;
  }
  if (!p.v07) return false;
  const e = p.ecurie, mo = monture(p);
  if (input.galop) galoper(p, w);
  // 10A-B : course automatique, arrêtée par le moindre geste
  if (p.course && (input.move.x || input.move.y || input.dest || input.target != null || input.pressed || input.talk || input.pickup != null || !p.monte)) p.course = null;
  if (p.course) courir(p, w);
  // 4B : hors combat depuis 3 s et en train de courir : il remonte tout seul (sauf s'il est descendu à la main)
  const bouge = !!(input.move.x || input.move.y || p.enMarche || p.path.length);
  if (e.remonte && !p.monte && !p.aPied && mo && !mo.expedition && bouge && p.state === 'free' && p.age - p.coupA >= MONTURE.horsCombat && !w.arene) basculerMonture(p, w, true);
  return false;
}

/** 6C : Galop (2 s de plus de vitesse, plus long avec la Fougue). */
export function galoper(p: Player, w: World): boolean {
  const mo = monture(p);
  if (!p.monte || !mo) return false;
  if (p.galopCd > 0) { w.emit({ k: 'status', x: p.x, y: p.y - 70, text: `Galop dans ${Math.ceil(p.galopCd)} s`, color: '#c8b88a' }); return false; }
  p.galopT = MONTURE.galop + mo.fougue / 50; p.galopCd = MONTURE.galopRecharge;
  w.emit({ k: 'galop', joueur: p.id, t: p.galopT });
  return true;
}

/** 10A : la monture court vers ce point (carte M) ; 10B : vers le but de la quête suivie (quete = true). */
export function lancerCourse(p: Player, w: World, but: { x: number; y: number } | null, quete = false): string | null {
  if (!p.v07) return null;
  if (!p.monte && !basculerMonture(p, w)) return 'Il faut être sur sa monture.';
  if (!but && !quete) { p.course = null; return null; }
  p.course = { x: but?.x ?? p.x, y: but?.y ?? p.y, quete, t: 0 };
  w.emit({ k: 'status', x: p.x, y: p.y - 80, text: 'En route !', color: '#9ad15a' });
  return null;
}
function courir(p: Player, w: World) {
  const c = p.course!;
  if (c.quete) {   // 10B : le prochain point du trajet de la quête suivie (porte, Zaap, passage ou le but)
    const it = p === w.players[0] ? w.quetes?.itineraire() : null, pt = it?.pts[0];
    if (!pt) { p.course = null; w.emit({ k: 'status', x: p.x, y: p.y - 80, text: 'Pas de quête à suivre ici', color: '#c8b88a' }); return; }
    c.x = pt.x; c.y = pt.y;
  }
  const d = Math.hypot(c.x - p.x, c.y - p.y);
  if (d <= MONTURE.courseArrivee) { if (!c.quete) { p.course = null; p.stopMove(); } return; }
  if (w.time < c.t && p.path.length) return;
  c.t = w.time + 0.5;
  // une étape à la fois (le chemin A* reste court), en essayant de biais si la ligne droite est bouchée
  const k = Math.min(1, MONTURE.courseEtape / d), a0 = Math.atan2(c.y - p.y, c.x - p.x), r = Math.min(d, MONTURE.courseEtape);
  for (const da of [0, 0.5, -0.5, 1, -1]) {
    const q = da ? { x: p.x + Math.cos(a0 + da) * r, y: p.y + Math.sin(a0 + da) * r } : { x: p.x + (c.x - p.x) * k, y: p.y + (c.y - p.y) * k };
    const ch = w.walkable(q.x, q.y) ? w.findPath(p, q) : [];
    if (ch.length) { p.path = ch; return; }
  }
  p.course = null;
  w.emit({ k: 'status', x: p.x, y: p.y - 80, text: 'Chemin bouché', color: '#e0a060' });
}

/** 5B : première attaque depuis la selle = Charge vers la cible proche (sinon simple descente). Vrai si la charge part. */
export function chargeOuDescendre(p: Player, w: World, cible: Monster | undefined): boolean {
  const mo = monture(p), fougue = mo?.fougue ?? 0;
  coupEchange(p, w);
  if (!mo || !cible || cible.dead || !p.v07) return false;
  const d = Math.hypot(cible.x - p.x, cible.y - p.y);
  if (d > MONTURE.chargePortee || d < 1) return false;
  const arret = Math.max(0, d - cible.radius - 18), ux = (cible.x - p.x) / d, uy = (cible.y - p.y) / d;
  let tx = p.x + ux * arret, ty = p.y + uy * arret;
  if (!w.walkable(tx, ty)) { tx = p.x; ty = p.y; }
  p.charge = { sx: p.x, sy: p.y, tx, ty, t: 0, cible: cible.id, fougue };
  p.facing = Math.atan2(uy, ux); p.stopMove();
  p.invuln = Math.max(p.invuln, MONTURE.chargeDuree);
  w.emit({ k: 'chargeMonture', joueur: p.id, x: p.x, y: p.y, tx, ty });
  return true;
}
function frapperCharge(p: Player, w: World, id: number, fougue: number) {
  const m = w.monsters.find(q => q.id === id && !q.dead);
  if (!m) return;
  const dmg = (10 + p.level * 1.5) * (1 + fougue / 100);
  w.commeJoueur(p, () => w.applyHits(q => q === m, { dmg, knock: MONTURE.chargePoussee, element: 'neutre' }, p.x, p.y, 0.3, Math.atan2(m.y - p.y, m.x - p.x)));
  w.emit({ k: 'impact', hitstop: 0.06, shake: 0.012, big: false });
}

/** 2A : XP de chasse ; le trait le plus sollicité monte un peu (monté = Fougue, à pied = Robustesse, butin ramassé = Flair). */
export function gagnerXpMonture(m: Monture, xp: number, trait: Trait | null, w: World, p?: Player) {
  if (m.niveau < MONTURE.niveauMax) {
    m.xp += xp * (a(m, CAPA.sage) ? 2 : 1);
    while (m.niveau < MONTURE.niveauMax && m.xp >= xpNiveau(m.niveau)) {
      m.xp -= xpNiveau(m.niveau); m.niveau++;
      if (p) { p.recompute(); w.emit({ k: 'status', x: p.x, y: p.y - 90, text: `${m.nom} : niveau ${m.niveau}`, color: '#9ad15a' }); }
    }
    if (m.niveau >= MONTURE.niveauMax) m.xp = 0;
  }
  if (trait) monterTrait(m, trait, 0.08 * (trait === 'robustesse' && a(m, CAPA.endurante) ? 2 : 1));
}

export function monterTrait(m: Monture, t: Trait, n: number) { m[t] = Math.min(100, Math.round((m[t] + n) * 100) / 100); }

/** 2C : trait nourri par une ressource de récolte (céréales = Fougue, poissons = Robustesse, plantes = Flair). */
const METIER_TRAIT: Record<string, Trait> = { paysan: 'fougue', pecheur: 'robustesse', alchimiste: 'flair' };
const RES = (recoltes as { ressources: Record<string, { metier: string; niveauObjet: number }> }).ressources;
export function traitNourriture(res: string): Trait | null { const r = RES[res]; return r ? METIER_TRAIT[r.metier] ?? null : null; }

/** 2C : donne `n` ressources à manger ; renvoie le nombre mangé (jusqu'à 100 dans le trait). */
export function nourrir(p: Player, uid: number, res: string, n: number): number {
  const m = monture(p, uid), t = traitNourriture(res);
  if (!m || !t || m.expedition) return 0;
  const k = (0.25 + (RES[res]?.niveauObjet ?? 1) / 100) * (p.ecurie.objets.includes('mangeoire') ? MONTURE.mangeoire : 1);
  let mange = 0;
  while (mange < n && (p.resources[res] ?? 0) > 0 && m[t] < 100) { p.resources[res]--; mange++; monterTrait(m, t, k); }
  if (!p.resources[res]) delete p.resources[res];
  return mange;
}

export const mure = (m: Monture, now: number) => now - m.nee >= MONTURE.maturite * (a(m, CAPA.precoce) ? 0.5 : 1);
export const feconde = (m: Monture, now: number) => mure(m, now) && m.portees < MONTURE.sterile && !m.gestation && !m.expedition;

/** 4A : accouplement de deux montures de l'enclos (une femelle, un mâle, même famille). */
export function accoupler(p: Player, w: World, a1: number, a2: number): string | null {
  const x = monture(p, a1), y = monture(p, a2), now = horloge(w);
  if (!x || !y || x === y) return 'Choisis deux montures.';
  if (race(x).famille !== race(y).famille) return 'Une Dragodinde et un Muldo ne se croisent pas.';
  if (x.male === y.male) return 'Il faut un mâle et une femelle.';
  const f = x.male ? y : x, m = x.male ? x : y;
  const enclos = [...p.ecurie.enclos, ...(p.ecurie.loueJusqua > now ? p.ecurie.enclosLoue : [])];
  if (!enclos.includes(f.uid) || !enclos.includes(m.uid)) return 'Les deux doivent être dans un enclos.';
  if (!feconde(f, now) || !feconde(m, now)) return 'Elles doivent être adultes, fertiles et disponibles.';
  const duree = MONTURE.gestation * (p.ecurie.objets.includes('abri') ? MONTURE.abri : 1) * (a(f, CAPA.amoureuse) || a(m, CAPA.amoureuse) ? 0.7 : 1);
  f.gestation = { fin: now + duree, pere: m.race, pereCapa: [...m.capa], pereTraits: [m.fougue, m.robustesse, m.flair], pereNom: m.nom, pereParents: m.parents ?? null };
  m.portees++;
  w.emit({ k: 'status', x: p.x, y: p.y - 70, text: `${f.nom} attend des petits`, color: '#f2a0c0' });
  return null;
}

/** Races qu'un croisement peut donner (4A, arbre officiel) : celles des parents, la bicolore de leurs couleurs, et
 *  quand les deux parents sont de la génération qui précède une couleur nouvelle, ces couleurs-là. */
export function enfantsPossibles(ra: string, rb: string): { race: string; poids: number }[] {
  const A = RACES[ra], B = RACES[rb], fam = A.famille, out = new Map<string, number>();
  const ajoute = (id: string | undefined, n: number) => { if (id && RACES[id]) out.set(id, (out.get(id) ?? 0) + n); };
  ajoute(ra, 3); ajoute(rb, 3);
  const parCouleurs = (cs: string[]) => Object.entries(RACES).find(([, r]) => r.famille === fam && r.couleurs.length === cs.length && cs.every(c => r.couleurs.includes(c)))?.[0];
  for (const ca of A.couleurs) for (const cb of B.couleurs) if (ca !== cb) ajoute(parCouleurs([ca, cb]), 2);
  const gm = Math.max(A.gen, B.gen);
  if (gm % 2 === 0 && Math.min(A.gen, B.gen) >= gm - 1) {   // deux parents de la génération bicolore : la couleur suivante peut naître
    const g = gm + 1;
    for (const [id, r] of Object.entries(RACES)) if (r.famille === fam && r.couleurs.length === 1 && r.gen === g) ajoute(id, 1);
  }
  return [...out].map(([race, poids]) => ({ race, poids }));
}

function tirerEnfant(w: World, ra: string, rb: string, predispose: boolean): string {
  const l = enfantsPossibles(ra, rb).map(e => ({ ...e, poids: e.poids * (predispose && (e.race === ra || e.race === rb) ? 1.5 : 1) }));
  let t = w.rng.next() * l.reduce((s, e) => s + e.poids, 0);
  for (const e of l) { t -= e.poids; if (t <= 0) return e.race; }
  return ra;
}

/** Fait avancer l'élevage d'un joueur à l'horloge réelle : naissances, expéditions, voisinage et dressage de l'enclos. */
export function majElevage(p: Player, w: World) {
  const e = p.ecurie, now = horloge(w);
  if (!e.montures.length) return;
  if (e.loueJusqua && e.loueJusqua <= now && e.enclosLoue.length) {   // 1C : bail fini, les bêtes rentrent au Havre-Sac
    for (const u of e.enclosLoue) if (e.enclos.length < MONTURE.enclos) e.enclos.push(u);
    e.enclosLoue = [];
  }
  for (const f of [...e.montures]) {
    const g = f.gestation;
    if (g && g.fin <= now) {
      f.gestation = null; f.portees++;
      const n = 1 + Math.floor(w.rng.next() * 3) + (a(f, CAPA.reproductrice) ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const pre = a(f, CAPA.predisposee) || g.pereCapa.includes(CAPA.predisposee);
        const r = tirerEnfant(w, f.race, g.pere, pre);
        const capa = [...new Set([...f.capa, ...g.pereCapa])].filter(() => w.rng.next() < (pre ? 0.75 : 0.5));
        if (w.rng.next() < 0.05) capa.push(1 + Math.floor(w.rng.next() * 9));
        // les petits naissent avec un quart des traits moyens des parents
        const tr = TRAITS.map((t, k) => Math.round((f[t] + g.pereTraits[k]) / 8));
        const neuve = !e.races.includes(r);
        const b = nouvelle(p, w, r, { capa: [...new Set(capa)], parents: [f.race, g.pere], nee: g.fin, fougue: tr[0], robustesse: tr[1], flair: tr[2],
          parentsNoms: [f.nom, g.pereNom ?? RACES[g.pere]?.nom ?? '?'], grands: [f.parents ?? null, g.pereParents ?? null] });   // 7B
        if (!b) break;
        const place = enclosLibre(p, now);
        if (place) { place.push(b.uid); b.enclosA = now; }
        else { noter(e, { t: g.fin, k: 'plein', nom: b.nom }); w.emit({ k: 'enclosPlein', joueur: p.id, nom: b.nom }); }   // 6B : plus de place, elle attend à l'étable
        noter(e, { t: g.fin, k: 'naissance', nom: b.nom, race: r, nouvelle: neuve }); e.nouvelles++;
        e.naissances++;
        if (w.quetes && p === w.players[0]) w.quetes.compteurs.naissancesMontures = e.naissances;   // 11B : succès officiels des naissances
        w.emit({ k: 'montureNee', joueur: p.id, race: r, nom: b.nom, gen: RACES[r].gen });
      }
    }
    const x = f.expedition;
    if (x && x.fin <= now) { f.expedition = null; const n = retourExpedition(p, w, f, x); noter(e, { t: x.fin, k: 'expedition', nom: f.nom, n }); e.nouvelles++; }
  }
  // 6A : devenue adulte (annoncée une fois ; une monture déjà adulte depuis plus d'une semaine l'est sans bruit), petits nés à l'instant compris
  for (const f of e.montures) if (!f.adulte && mure(f, now)) {
    f.adulte = true;
    const quand = f.nee + MONTURE.maturite * (a(f, CAPA.precoce) ? 0.5 : 1);
    if (quand > now - 7 * 86400) { noter(e, { t: quand, k: 'adulte', nom: f.nom }); e.nouvelles++; if (quand > now - 60) w.emit({ k: 'montureAdulte', joueur: p.id, nom: f.nom }); }
  }
  const gains = { fougue: 0, robustesse: 0, flair: 0 };
  // 2B et 7B : chaque heure passée dans l'enclos compte (même partie fermée)
  const enclos = [e.enclos, e.loueJusqua > now ? e.enclosLoue : []];
  for (const rang of enclos) rang.forEach((u, i) => {
    const m = monture(p, u);
    if (!m) return;
    m.enclosA ??= now;
    const h = Math.floor((now - m.enclosA) / 3600);
    if (h <= 0) return;
    m.enclosA += h * 3600;
    for (const v of [rang[i - 1], rang[i + 1]]) {
      const o = v != null ? monture(p, v) : undefined;
      if (!o) continue;
      const t = TEMPERAMENTS[o.temp].trait;
      for (const k of t ? [t] : TRAITS) { const av = m[k]; monterTrait(m, k, MONTURE.voisinage * h / (t ? 1 : 3)); gains[k] += m[k] - av; }
    }
    if (e.objets.includes('arene')) gagnerXpMonture(m, MONTURE.areneXp * h, null, w);
  });
  if (gains.fougue + gains.robustesse + gains.flair > 0) noter(e, { t: now, k: 'traits', ...gains });
  e.vuA = now;
}

/** « Enclos : 4A » : ce que chaque place de la rangée gagne par heure avec cet ordre (les deux voisins comptent). */
export function gainsRangee(p: Player, ordre: number[]): Record<Trait, number>[] {
  return ordre.map((_, i) => {
    const g = { fougue: 0, robustesse: 0, flair: 0 };
    for (const v of [ordre[i - 1], ordre[i + 1]]) {
      const o = v != null ? monture(p, v) : undefined;
      if (!o) continue;
      const t = TEMPERAMENTS[o.temp].trait;
      if (t) g[t] += MONTURE.voisinage; else for (const k of TRAITS) g[k] += MONTURE.voisinage / 3;
    }
    return g;
  });
}

function enclosLibre(p: Player, now: number): number[] | null {
  const e = p.ecurie;
  if (e.enclos.length < MONTURE.enclos) return e.enclos;
  if (e.loueJusqua > now && e.enclosLoue.length < MONTURE.enclosLoue) return e.enclosLoue;
  return null;
}

/** Ranger une monture dans un enclos (ou l'en sortir : `ou` = null). */
export function placer(p: Player, w: World, uid: number, ou: 'havre' | 'amakna' | null): string | null {
  const e = p.ecurie, now = horloge(w), m = monture(p, uid);
  if (!m) return 'Monture introuvable.';
  e.enclos = e.enclos.filter(u => u !== uid); e.enclosLoue = e.enclosLoue.filter(u => u !== uid);
  if (!ou) return null;
  if (ou === 'amakna' && e.loueJusqua <= now) return "Loue d'abord l'enclos d'Amakna.";
  const l = ou === 'havre' ? e.enclos : e.enclosLoue;
  if (l.length >= (ou === 'havre' ? MONTURE.enclos : MONTURE.enclosLoue)) return 'Enclos plein.';
  l.push(uid); m.enclosA = now;
  if (e.active === uid) { descendre(p, w); e.active = 0; p.recompute(); }
  return null;
}

/** Équiper une monture (la monter ensuite avec sa touche). */
export function equiperMonture(p: Player, w: World, uid: number): boolean {
  const m = monture(p, uid);
  if (!m || m.expedition) return false;
  descendre(p, w);
  placer(p, w, uid, null);
  p.ecurie.active = uid; p.recompute();
  return true;
}

/** 1C : louer l'enclos d'Amakna une semaine (prolonge le bail en cours). */
export function louerEnclos(p: Player, w: World): string | null {
  if (p.kamas < MONTURE.loyer) return 'Pas assez de kamas.';
  p.kamas -= MONTURE.loyer;
  const now = horloge(w);
  p.ecurie.loueJusqua = Math.max(now, p.ecurie.loueJusqua) + MONTURE.semaine;
  return null;
}

/** 2D : expéditions dans une sous-zone déjà visitée (30 min à 8 h). Infatigable : 30 % plus court. */
export const DUREES_EXPEDITION = [1800, 7200, 28800];
export function envoyerExpedition(p: Player, w: World, uid: number, sub: string, duree: number): string | null {
  const m = monture(p, uid);
  if (!m) return 'Monture introuvable.';
  if (m.expedition || m.gestation) return 'Elle est occupée.';
  if (!DUREES_EXPEDITION.includes(duree)) return 'Durée inconnue.';
  if (p.ecurie.active === uid) { descendre(p, w); p.ecurie.active = 0; p.recompute(); }
  placer(p, w, uid, null);
  const d = duree * (a(m, CAPA.infatigable) ? 0.7 : 1);
  m.expedition = { sub, fin: horloge(w) + d, duree };
  return null;
}

function retourExpedition(p: Player, w: World, m: Monture, x: NonNullable<Monture['expedition']>): number {
  const sz = w.zone.open?.subareas[x.sub], I = w.opts.items;
  const heures = x.duree / 3600, niv = sz?.level ?? 1;
  const trop = niv > m.niveau + 20;   // région trop dure : elle revient blessée, avec moins
  gagnerXpMonture(m, Math.round(niv * 40 * heures * (trop ? 0.3 : 1)), 'flair', w, p.ecurie.active === m.uid ? p : undefined);
  const butin: Record<string, number> = {};
  const res = (sz?.monsters ?? []).flatMap(id => (I?.drops[id] ?? []).filter(d => !d.cond).map(d => d.item)).filter(id => I?.resources[id]);
  const n = Math.max(1, Math.round(heures * (3 + m.flair / 25) * (trop ? 0.3 : 1)));
  for (let i = 0; i < n && res.length; i++) { const id = res[Math.floor(w.rng.next() * res.length)]; butin[id] = (butin[id] ?? 0) + 1; }
  for (const [id, q] of Object.entries(butin)) p.resources[id] = (p.resources[id] ?? 0) + q;
  w.emit({ k: 'montureExpedition', joueur: p.id, nom: m.nom, butin, blessee: trop });
  return Object.values(butin).reduce((t, q) => t + q, 0);
}

/** Relecture d'une sauvegarde : écurie vide si absente ou abîmée, montures de races inconnues écartées. */
export function lireEcurie(s: unknown): Ecurie {
  const e = ecurieVide();
  if (!s || typeof s !== 'object') return e;
  const o = s as Partial<Ecurie>;
  e.montures = Array.isArray(o.montures) ? o.montures.filter(m => m && typeof m.uid === 'number' && RACES[m.race]) : [];
  const uids = new Set(e.montures.map(m => m.uid)), ok = (l: unknown) => Array.isArray(l) ? [...new Set(l.filter(u => uids.has(u)))] : [];
  e.active = uids.has(o.active as number) ? o.active as number : 0;
  e.enclos = ok(o.enclos).slice(0, MONTURE.enclos); e.enclosLoue = ok(o.enclosLoue).slice(0, MONTURE.enclosLoue);
  e.loueJusqua = typeof o.loueJusqua === 'number' ? o.loueJusqua : 0;
  e.objets = Array.isArray(o.objets) ? o.objets.filter(x => typeof x === 'string') : [];
  e.apparences = Array.isArray(o.apparences) ? o.apparences.filter(x => typeof x === 'string') : [];
  e.apparence = typeof o.apparence === 'string' && e.apparences.includes(o.apparence) ? o.apparence : '';
  e.generations = { dragodinde: o.generations?.dragodinde ?? 0, muldo: o.generations?.muldo ?? 0 };
  e.prochainUid = Math.max(o.prochainUid ?? 1, ...e.montures.map(m => m.uid + 1), 1);
  e.capture = typeof o.capture === 'string' && objetCapture(o.capture) ? o.capture : '';
  e.partXp = typeof o.partXp === 'number' ? Math.max(0, Math.min(MONTURE.partXpMax, Math.round(o.partXp))) : 0;
  e.captures = typeof o.captures === 'number' ? o.captures : e.montures.length;
  e.races = [...new Set([...(Array.isArray(o.races) ? o.races.filter(r => typeof r === 'string' && RACES[r]) : []), ...e.montures.map(m => m.race)])];
  e.naissances = typeof o.naissances === 'number' ? o.naissances : 0;
  e.remonte = o.remonte !== false;
  e.journal = Array.isArray(o.journal) ? o.journal.filter(l => l && typeof l.t === 'number' && typeof l.k === 'string').slice(-40) : [];
  e.vuA = typeof o.vuA === 'number' ? o.vuA : 0; e.depuis = e.vuA;   // 5A : l'absence commence à la dernière avancée sauvegardée
  e.nouvelles = typeof o.nouvelles === 'number' ? Math.max(0, Math.min(99, o.nouvelles)) : 0;
  e.aides = Array.isArray(o.aides) ? o.aides.filter(x => typeof x === 'string').slice(0, 50) : [];
  return e;
}

/** 7B : objets du Bricoleur posés dans l'enclos (noms officiels, effets à nous), fabriqués à son atelier. */
export const OBJETS_ENCLOS: Record<string, { nom: string; niveau: number; recette: [string, number][]; effet: string;
  /** « Enclos : 8A » : objet d'enclos officiel dessiné dans l'annexe (icône de Mangeoire, Abreuvoir et Baffeur en Bambou). */
  icone: number }> = {
  mangeoire: { nom: 'Mangeoire', niveau: 10, recette: [['303', 30], ['289', 40]], effet: 'La nourriture compte double.', icone: 93028 },
  abri: { nom: 'Abri', niveau: 30, recette: [['473', 30], ['400', 30]], effet: 'Gestation un quart plus courte.', icone: 93017 },
  arene: { nom: 'Arène de dressage', niveau: 50, recette: [['476', 40], ['533', 40]], effet: `+${MONTURE.areneXp} XP par heure à chaque monture de l'enclos.`, icone: 93056 },
};

/** Sous-zones où envoyer une monture en expédition (2D) : celles du monde ouvert jusqu'au niveau du perso. */
export function lieuxExpedition(w: World, p: Player): { sub: string; nom: string; niveau: number }[] {
  return Object.entries(w.zone.open?.subareas ?? {}).filter(([, s]) => s.level <= p.level && s.monsters.length && (!s.v07 || w.v07Ouvert) && (!s.v06 || p.v06) && (!s.essai || p.v04))
    .map(([sub, s]) => ({ sub, nom: s.name, niveau: s.level })).sort((a, b) => a.niveau - b.niveau);
}

/** 1C : le perso est-il dans Amakna (pour louer l'enclos) ? */
export function dansAmakna(w: World, p: Player): boolean {
  const s = w.worldGrid?.mapAt(p.x, p.y)?.sub, sz = s != null ? w.zone.open?.subareas[String(s)] : undefined;
  return !!sz && (sz.region ?? w.zone.name) === 'Amakna';
}

/** Commandes de la fenêtre d'élevage (passent par World.elevage : le joueur qui agit). */
export type CmdElevage =
  | { k: 'equiper'; uid: number } | { k: 'ranger'; uid: number; ou: 'havre' | 'amakna' | null }
  | { k: 'deplacer'; uid: number; de: -1 | 1 } | { k: 'nourrir'; uid: number; res: string; n: number }
  | { k: 'accoupler'; a: number; b: number } | { k: 'expedition'; uid: number; sub: string; duree: number }
  | { k: 'louer' } | { k: 'fabriquer'; id: string } | { k: 'renommer'; uid: number; nom: string } | { k: 'liberer'; uid: number }
  | { k: 'apparence'; id: string }
  | { k: 'partXp'; n: number } | { k: 'remonte'; oui: boolean } | { k: 'capture'; id: string } | { k: 'vu'; cle: string }
  /** « Enclos : 3A » : poser une monture à la place `i` d'un enclos (glisser-déposer) ; 9B : nourrir la rangée à la Mangeoire ; 6C : nouvelles lues. */
  | { k: 'placerA'; uid: number; ou: 'havre' | 'amakna'; i: number } | { k: 'mangeoire'; res: string; n: number } | { k: 'lu' };

export function commandeElevage(p: Player, w: World, c: CmdElevage): string | null {
  const e = p.ecurie;
  switch (c.k) {
    case 'equiper': return equiperMonture(p, w, c.uid) ? null : 'Elle est occupée.';
    case 'ranger': return placer(p, w, c.uid, c.ou);
    case 'deplacer': {   // 2B : changer de voisins
      for (const l of [e.enclos, e.enclosLoue]) {
        const i = l.indexOf(c.uid), j = i + c.de;
        if (i >= 0 && j >= 0 && j < l.length) { [l[i], l[j]] = [l[j], l[i]]; return null; }
      }
      return null;
    }
    case 'nourrir': { const n = nourrir(p, c.uid, c.res, c.n); if (n && e.active === c.uid) p.recompute(); return n ? null : 'Elle n\'en veut pas.'; }
    case 'accoupler': return accoupler(p, w, c.a, c.b);
    case 'expedition': {
      if (!lieuxExpedition(w, p).some(l => l.sub === c.sub)) return 'Région inconnue.';
      return envoyerExpedition(p, w, c.uid, c.sub, c.duree);
    }
    case 'louer': return dansAmakna(w, p) ? louerEnclos(p, w) : "L'enclos se loue dans Amakna.";
    case 'fabriquer': {
      const o = OBJETS_ENCLOS[c.id];
      if (!o || e.objets.includes(c.id)) return 'Déjà dans ton enclos.';
      if (w.atelierIci('bricoleur') === null) return 'Il faut être à un atelier de Bricoleur.';
      if (p.metierLevel('bricoleur') < o.niveau) return `Bricoleur niveau ${o.niveau} requis.`;
      if (o.recette.some(([x, q]) => (p.resources[x] ?? 0) < q)) return 'Ingrédients manquants.';
      for (const [x, q] of o.recette) { p.resources[x] -= q; if (p.resources[x] <= 0) delete p.resources[x]; }
      e.objets.push(c.id);
      p.gainMetierXp('bricoleur', 10 * o.recette.reduce((s, [, q]) => s + q, 0), w);
      return null;
    }
    case 'renommer': { const m = monture(p, c.uid); if (m) m.nom = c.nom.trim().slice(0, 24) || race(m).nom; return null; }
    case 'liberer': {
      const m = monture(p, c.uid);
      if (!m || m.gestation || m.expedition) return 'Pas maintenant.';
      if (e.active === m.uid) { descendre(p, w); e.active = 0; }
      e.montures = e.montures.filter(x => x !== m); placer(p, w, m.uid, null); e.enclos = e.enclos.filter(u => u !== m.uid);
      p.recompute();
      return null;
    }
    case 'partXp': e.partXp = Math.max(0, Math.min(MONTURE.partXpMax, Math.round(c.n))); return null;   // 9A-9B
    case 'remonte': e.remonte = !!c.oui; if (!c.oui) p.aPied = false; return null;   // 4B
    case 'capture': return equiperCapture(p, c.id) ? null : 'Rien à mettre ici.';   // 2A
    case 'vu': if (!e.aides.includes(c.cle) && e.aides.length < 50) e.aides.push(c.cle); return null;   // 7C
    case 'placerA': {   // 3A : glisser-déposer dans la rangée
      const liste = () => c.ou === 'havre' ? e.enclos : e.enclosLoue;
      if (!liste().includes(c.uid)) { const r = placer(p, w, c.uid, c.ou); if (r) return r; }
      const l = liste(), i = l.indexOf(c.uid);
      if (i < 0) return null;
      l.splice(i, 1); l.splice(Math.max(0, Math.min(l.length, Math.round(c.i))), 0, c.uid);
      return null;
    }
    case 'mangeoire': {   // 9B : toute la rangée du Havre-Sac mange d'un coup
      if (!e.objets.includes('mangeoire')) return 'Fabrique d\'abord une Mangeoire (Bricoleur).';
      let n = 0;
      for (const u of e.enclos) n += nourrir(p, u, c.res, c.n);
      return n ? null : 'Personne n\'en veut.';
    }
    case 'lu': e.nouvelles = 0; return null;   // 6C
    case 'apparence': {
      if (c.id && !e.apparences.includes(c.id)) return 'Apparence pas encore achetée.';
      e.apparence = c.id;
      if (p.monte) p.montee = c.id || monture(p)?.race || '';
      return null;
    }
  }
}
