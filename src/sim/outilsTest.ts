import { arreterPilote, demarrerPilote } from './pilote';
import type { PlacementCarte } from './placement';
import { degatsMonstre } from './danger';
import { EQUIP_SLOTS, RARITIES, RARITY_NAMES, rollItem, type EquipSlot, type Rarity, type Slot } from './items';
import type { Element } from './defs';
import type { World } from './world';
import { DOFUS, EMPLACEMENTS_DOFUS, PORTABLE, TROPHEES } from './dofus';
import { LEGENDARY, legendaryPower, type LegendaryFx, type LegendaryId } from './items';
import { POUVOIR_PAR_ID } from './pouvoirs';
import { PC_PAR_ID } from './pouvoirsClasse';
import { ARENE } from './arene';
import { COULEURS_BLOP, allerEtage07 } from './arene07';
import { FILETS, MONTURE, RACES, SAUVAGES, TEMPERAMENTS, donnerMonture, horloge, majElevage, monture, raceRare, type Temperament } from './montures';
import { SIEGE, type CoffreSiege } from './siege07';
import { GOBRECHAUN, defGobrechaun } from './gobrechaun';

/** Partie de test (maquette « Test : 1B 2B 3A 4A+4B 5A+5D 6A+6B+6C 7A+7D 8A 9A 10A ») : réglages qui changent les règles
 *  pour le perso de test. Absents (World.test = null) dans une vraie partie. */
export interface ReglagesTest {
  /** 8A : les coups reçus s'affichent mais ne retirent pas de PV. */
  invincible: boolean;
  /** 8A : recharges, PA et PM toujours pleins. */
  recharges: boolean;
  /** 5D : course ×3 et passer à travers les murs. */
  course: boolean;
  murs: boolean;
  /** Outil test 4C : archimonstres 100 fois plus fréquents dans les groupes. */
  archis: boolean;
  /** Outil test 7B : invocations sans limite. */
  invocations: boolean;
  /** Panneau 0.7 9A : les récoltes repoussent tout de suite. */
  repousse: boolean;
  /** Panneau 0.7 8A : la partie de test se joue comme un joueur public (0.7 cachée), au prochain chargement de zone. */
  public07: boolean;
  /** Panneau 0.7 5B : dala forcée partout (+20 % dans cet élément), sinon null. */
  dala?: Element | null;
  /** Panneau 0.7 5A : couleur du Blop Multicolore Royal forcée (n° de COULEURS_BLOP), sinon null. */
  blop?: number | null;
}
export const REGLAGES_TEST: ReglagesTest = { invincible: false, recharges: false, course: false, murs: false, archis: false, invocations: false, repousse: false, public07: false, dala: null, blop: null };

/** Réglages oui / non (barre rapide, cases du panneau). */
export type CleReglage = { [K in keyof ReglagesTest]-?: ReglagesTest[K] extends boolean ? K : never }[keyof ReglagesTest];

/** Panneau 0.7 1B : ce qu'on règle sur une monture (tout est facultatif). */
export interface RegleMonture { niveau?: number; fougue?: number; robustesse?: number; flair?: number; temp?: Temperament; male?: boolean }

/** Ce qu'on fait d'une quête depuis le panneau (Outil test 3A-3E). */
export type GesteQuete = 'prendre' | 'etape' | 'finir' | 'zero' | 'aller';

/** Rang d'un monstre posé (7A). */
export type RangTest = 'normal' | 'elite' | 'boss';

/** Ordres du panneau de test (F1), passés à la simulation par les entrées du joueur (PlayerInput.test). */
export type CommandeTest =
  /** 4A : niveau 1 à 200 ; auto = les points vont dans la caractéristique de l'élément principal de la classe. */
  | { k: 'niveau'; n: number; auto: boolean }
  /** 5A : va sur une carte du monde (tag de monde.json). */
  | { k: 'aller'; tag: string; nom: string; case?: number; vague?: number;
      /** Panneau 0.7 : la carte du milieu de cette sous-zone (tag ignoré). */
      sub?: number }
  /** 6A / 6C : un objet officiel (équipement de la rareté voulue) ou une ressource, n fois. */
  | { k: 'objet'; id: string; rarete: Rarity; n: number }
  /** 6B : tenue complète du niveau du perso, de cette rareté. */
  | { k: 'tenue'; rarete: Rarity }
  | { k: 'kamas'; n: number }
  /** 7A / 7D : monstres posés autour d'un point ; mannequin = increvable et immobile (compteur de DPS). */
  | { k: 'monstre'; type: string; n: number; rang: RangTest; x: number; y: number; mannequin: boolean; frappe?: number;
      /** Panneau test 6C : résistances du mannequin (sinon celles du monstre). */
      res?: Partial<Record<Element, number>> }
  /** Retire tous les monstres posés par le panneau. */
  | { k: 'retirer' }
  | { k: 'reglage'; cle: CleReglage; on: boolean }
  /** Éditeur de placement (maquette « Monstres » 2A) : la carte reprend ce placement (null : celui d'origine). */
  | { k: 'placement'; tag: string; pl: PlacementCarte | null }
  /** Outil test 2A-2D : un Dofus (« codes » : tous ceux dont le passif est codé), remplir les 6 cases, tout retirer. */
  | { k: 'dofus'; id: string; porter: boolean }
  | { k: 'dofusRemplir' }
  | { k: 'dofusVider' }
  /** Outil test 3A-3E. */
  | { k: 'quete'; id: string; geste: GesteQuete; etape?: number }
  /** Outil test 5A-5B : jour de l'Almanax (AAAA-MM-JJ), offrande du jour dans le sac. */
  | { k: 'jour'; date: string }
  | { k: 'offrande' }
  /** Outil test 7C : renvoie toutes les invocations. */
  | { k: 'renvoyer' }
  /** Multi (étape 0) : un allié de test de cette classe, au niveau du perso, conduit par la simulation (allie.ts). */
  | { k: 'allie'; classe: string }
  | { k: 'alliesRetirer' }
  /** « Diablofus en ordres » (étape 1) : le pilote joue le perso (« Chasser ici »), ou rend la main. */
  | { k: 'pilote' }
  /** Panneau test 3A : PV pleins, recharges, PA et PM pleins. */
  | { k: 'soigner' }
  /** Panneau test 3A : tous les monstres autour du perso tombent (XP et butin comme d'habitude), sauf les mannequins. */
  | { k: 'tuer' }
  /** Panneau test 9C : les groupes vaincus reviennent tout de suite. */
  | { k: 'repeupler' }
  /** Panneau test 7A : un objet Légendaire de l'emplacement du pouvoir, avec ce pouvoir-là (officiel, de classe ou maison). */
  | { k: 'pouvoir'; id: string }
  /** Panneau test 7C. */
  | { k: 'viderSac' }
  /** 0.5 « monde vivant » : petit événement lancé à côté du joueur (8A défense, 8B coffre gardé). */
  | { k: 'evenement'; sorte: 'defense' | 'coffre' }
  /** Panneau 0.7 1A : une monture de cette race (adulte, prête à s'accoupler), avec ses réglages. */
  | { k: 'monture'; race: string; regle: RegleMonture }
  /** Panneau 0.7 1B / 1C : régler une monture de l'écurie, ajouter ou retirer une capacité. */
  | { k: 'regleMonture'; uid: number; regle: RegleMonture }
  | { k: 'capaMonture'; uid: number; capa: number; on: boolean }
  /** Panneau 0.7 2A : maturité, gestation et expéditions finies (uid : une monture ; sinon toutes). 2B : l'horloge de l'élevage avance de s secondes. */
  | { k: 'elevageFinir'; uid?: number }
  /** « Montures : » 10 filets de chaque sorte ; une bête sauvage (rare : génération 3, liseré doré) à côté du perso. */
  | { k: 'filets' } | { k: 'sauvage'; rare: boolean }
  | { k: 'elevageAvancer'; s: number }
  /** Panneau 0.7 4A : siège des Zoths lancé tout de suite ; fin immédiate avec le coffre voulu. */
  | { k: 'siege' }
  | { k: 'siegeFin'; coffre: CoffreSiege }
  /** Panneau 0.7 4B : le Gobrechaun à côté du perso. */
  | { k: 'gobrechaun' }
  /** Panneau 0.7 4C : invasion (d'Otomaï : venue) dans la sous-zone du perso ; jauge remplie à cette part (0 à 1). */
  | { k: 'invasion'; venue?: 'otomai' | 'frigost' }
  | { k: 'invasionJauge'; part: number }
  /** Panneau 0.7 4D : ce boss du monde, tout de suite à son rendez-vous. */
  | { k: 'bossMonde'; cle: string }
  /** Panneau 0.7 5A / 5B : couleur du Blop, dala forcée (null : comme d'habitude). */
  | { k: 'blop'; n: number | null }
  | { k: 'dala'; el: Element | null }
  /** Panneau 0.7 6A-6C : campagne (aller au chapitre, finir le chapitre en cours, tout remettre à zéro). */
  | { k: 'campagne'; geste: 'aller' | 'finir' | 'zero'; id?: string }
  /** Panneau 0.7 7A : sort (0) ou variante (1) d'une paire, même sous son niveau. */
  | { k: 'variante'; paire: number; v: 0 | 1 }
  /** Panneau 0.7 9B : ressources des récoltes et des monstres de la 0.7, n de chaque. */
  | { k: 'lot07'; n: number };

/** Rayon de « Tuer la carte » (px du monde) : à peu près l'écran autour du perso. */
export const RAYON_TUER = 1100;

/** Emplacement et effet d'un pouvoir légendaire choisi dans le panneau (7A) : officiel (src/data/pouvoirs.json), de classe (pc-…), maison. */
export function pouvoirChoisi(id: string, niveauObjet: number, sortsRecharge: string[]): { slot: Slot | null; fx: LegendaryFx } | null {
  const o = POUVOIR_PAR_ID[id];
  if (o) return { slot: o.slot, fx: { id, value: 0 } };
  const c = PC_PAR_ID[id];
  if (c) return { slot: c.slot, fx: { id, value: c.jet[1] } };   // le meilleur jet, pour bien voir l'effet
  if (!(id in LEGENDARY)) return null;
  const L = LEGENDARY[id as LegendaryId];
  if (id === 'relance') return sortsRecharge.length ? { slot: null, fx: { id, value: Math.max(0.5, Math.round(L.max * legendaryPower(niveauObjet) * 2) / 2), sort: sortsRecharge[0] } } : null;
  return { slot: null, fx: { id, value: Math.round(L.max * legendaryPower(niveauObjet)) } };
}

const xy = (q: { x: number; y: number }): [number, number] => [q.x, q.y];

/** Arme préférée de la classe pour la tenue toute faite (6B) : l'arme de Dofus de chaque classe. */
const ARME_CLASSE: Record<string, string> = { iop: 'Épée', cra: 'Arc' };
const STAT_ELEMENT: Partial<Record<Element, 'force' | 'intelligence' | 'chance' | 'agilite'>> = { terre: 'force', feu: 'intelligence', eau: 'chance', air: 'agilite' };

/** Caractéristique principale d'une classe : l'élément le plus présent dans ses sorts (le premier rencontré en cas d'égalité). */
export function caracPrincipale(spells: Record<string, { element?: Element }>): 'force' | 'intelligence' | 'chance' | 'agilite' {
  const n = new Map<string, number>();
  for (const s of Object.values(spells)) { const k = s.element && STAT_ELEMENT[s.element]; if (k) n.set(k, (n.get(k) ?? 0) + 1); }
  let best: 'force' | 'intelligence' | 'chance' | 'agilite' = 'force', bn = 0;
  for (const [k, v] of n) if (v > bn) { best = k as typeof best; bn = v; }
  return best;
}

/** Applique un ordre du panneau. Toute l'aléatoire passe par world.rng. */
export function appliquerTest(w: World, c: CommandeTest) {
  const p = w.player, I = w.opts.items, dire = (texte: string) => w.emit({ k: 'test', texte });
  switch (c.k) {
    case 'niveau': {
      p.fixerNiveau(c.n, c.auto ? caracPrincipale(p.cls.spells) : null);
      dire(`Niveau ${p.level}${c.auto ? '' : ` : ${p.points} points à placer (C)`}`);
      break;
    }
    case 'aller': {
      // Panneau test 9A : arène d'un donjon à la vague voulue (au-delà de la dernière : le boss), comme une clé déjà avancée
      const dj = c.vague ? w.zone.open?.donjons?.find(x => x.arene?.tag === c.tag) : null;
      if (dj) p.cleDonjon = { nom: dj.nom, vague: c.vague!, reste: ARENE.cle };
      if (w.allerArene(c.tag)) { if (dj?.etages?.length && w.arene && c.vague! > 1) allerEtage07(w.arene, c.vague!); break; }   // Panneau 0.7 3B : Koulosse à l'étage voulu
      const wg = w.worldGrid, tag = c.sub != null && wg ? carteCentre(wg, c.sub) ?? c.tag : c.tag, libres = wg?.freeByMap.get(tag);
      if (!wg || !libres?.length) { dire('Carte introuvable dans cette zone'); break; }
      const q = c.case != null ? wg.nearestFree(...xy(wg.cellToWorld(wg.cellOf(tag, c.case))), libres) : wg.cellToWorld(libres[Math.floor(libres.length / 2)]);
      p.stopMove(); p.x = q.x; p.y = q.y; p.kx = p.ky = 0;
      w.emit({ k: 'portal', nom: c.nom });
      break;
    }
    case 'objet': {
      const d = I?.equipment[c.id];
      if (d) {
        for (let i = 0; i < c.n; i++) p.bag.push(rollItem(c.id, d, c.rarete, w.rng, w.newUid(), p.ctxPouvoirs));
        dire(`${d.name} (${RARITY_NAMES[c.rarete]}) dans le sac`);
      } else if (I?.resources[c.id]) {
        p.resources[c.id] = (p.resources[c.id] ?? 0) + c.n;
        w.emit({ k: 'lootResource', id: c.id, n: c.n });
      }
      break;
    }
    case 'tenue': {
      if (!I) break;
      const pris = new Set<string>();
      for (const slot of EQUIP_SLOTS) {
        const genre: Slot = slot.startsWith('anneau') ? 'anneau' : slot as Exclude<EquipSlot, 'anneau1' | 'anneau2'>;
        let pool = Object.entries(I.equipment).filter(([id, d]) => d.slot === genre && !d.horsJeu && d.level <= p.level && !pris.has(id));
        if (genre === 'arme') { const a = pool.filter(([, d]) => d.weapon?.type === ARME_CLASSE[w.opts.classId ?? 'iop']); if (a.length) pool = a; }
        if (!pool.length) continue;
        const max = Math.max(...pool.map(([, d]) => d.level)), [id, d] = w.rng.pick(pool.filter(([, d]) => d.level === max));
        pris.add(id);
        p.equipment[slot] = rollItem(id, d, c.rarete, w.rng, w.newUid(), p.ctxPouvoirs);
      }
      p.recompute(); p.hp = p.maxHp;
      dire(`Tenue ${RARITY_NAMES[c.rarete]} du niveau ${Math.min(p.level, 25)} équipée`);
      break;
    }
    case 'kamas': p.kamas += c.n; w.emit({ k: 'lootKamas', n: c.n }); break;
    case 'monstre': {
      const base = w.opts.data.monsters[c.type];
      if (!base) break;
      const xp = base.xp ?? Math.round(base.hp / 5);
      const def = c.mannequin ? { ...base, hp: base.hp * 20, name: `${base.name} (mannequin)`, ...(c.res ? { res: c.res } : {}) }
        : c.rang === 'elite' && !base.elite && !base.boss ? { ...base, elite: true, hp: Math.round(base.hp * 3), xp: xp * 3 }
        : c.rang === 'boss' && !base.boss ? { ...base, boss: true, hp: Math.round(base.hp * 10), xp: xp * 10 } : base;
      if (def !== base && !c.mannequin) def.dmg = degatsMonstre(def);   // maquette « Danger » 1A : le rang choisi change aussi ses dégâts
      const n = Math.max(1, Math.min(20, c.n)), a0 = w.rng.range(0, Math.PI * 2);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * Math.PI * 2, r = i === 0 ? 0 : w.rng.range(60, 120);
        const q = w.map.nearestFree(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
        const m = w.spawnMonster(c.type, q.x, q.y, def);
        m.poseTest = true; m.mannequin = c.mannequin; m.frappe = c.mannequin ? c.frappe ?? 0 : 0;
        if (!c.mannequin && w.zone.open) m.state = 'spawn';
      }
      break;
    }
    case 'retirer': {
      const n = w.monsters.filter(m => m.poseTest && !m.dead).length;
      w.monsters = w.monsters.filter(m => !m.poseTest);
      dire(n ? `${n} monstre${n > 1 ? 's' : ''} retiré${n > 1 ? 's' : ''}` : 'Aucun monstre posé');
      break;
    }
    case 'reglage': if (w.test) w.test[c.cle] = c.on; break;
    case 'placement': w.reposerCarte(c.tag, c.pl); break;
    case 'dofus': {
      const ids = c.id === 'codes' ? Object.keys(DOFUS).filter(id => DOFUS[id].jeu) : [c.id];
      for (const id of ids) {
        if (TROPHEES[id]) { if (!p.trophees.includes(id)) p.trophees.push(id); if (c.porter) p.porterDofus(id); continue; }   // trophée (0.4)
        if (!DOFUS[id]) continue; if (!p.dofus.includes(id)) p.dofus.push(id); if (c.porter) p.porterDofus(id);
      }
      p.recompute();
      dire(ids.length === 1 ? `${PORTABLE(ids[0])?.nom ?? 'Dofus'} ${c.porter ? 'porté' : 'obtenu'}` : `${ids.length} Dofus ${c.porter ? 'portés' : 'obtenus'}`);
      break;
    }
    case 'dofusRemplir': {
      const libres = p.dofus.filter(id => !p.dofusPortes.includes(id)).sort((a, b) => DOFUS[b].niveau - DOFUS[a].niveau);
      for (let i = 0; i < EMPLACEMENTS_DOFUS && libres.length; i++) if (!p.dofusPortes[i]) p.dofusPortes[i] = libres.shift()!;
      p.recompute(); dire('Emplacements des Dofus remplis');
      break;
    }
    case 'evenement': if (!w.vivant?.lancerEvenement(p, c.sorte)) dire('Pas d\'événement possible ici (monde d\'Astrub, dehors)'); break;
    case 'dofusVider': p.dofus = []; p.dofusPortes = Array(EMPLACEMENTS_DOFUS).fill(null); p.recompute(); dire('Plus aucun Dofus'); break;
    case 'quete': {
      const Q = w.quetes;
      if (!Q || !Q.existe(c.id)) { dire('Pas de quêtes dans cette zone'); break; }
      const nom = Q.def(c.id).nom;
      if (c.geste === 'prendre') { Q.finies.delete(c.id); Q.prendre(c.id); Q.suivie = c.id; dire(`Quête prise : ${nom}`); }
      else if (c.geste === 'etape') { Q.sauterEtape(c.id, c.etape ?? 0); dire(`${nom} : étape ${(c.etape ?? 0) + 1}`); }
      else if (c.geste === 'finir') { Q.finies.delete(c.id); if (!Q.enCours.some(x => x.id === c.id)) Q.prendre(c.id); Q.terminer(c.id); }
      else if (c.geste === 'zero') { Q.remettre(c.id); dire(`${nom} : remise à zéro`); }
      else {
        const t = Q.butDe(c.id);
        if (!t) { dire('Le but de cette étape n\'est pas dans cette zone'); break; }
        const q = w.map.nearestFree(t.x, t.y);
        p.stopMove(); p.x = q.x; p.y = q.y; p.kx = p.ky = 0;
        w.emit({ k: 'portal', nom: t.nom });
      }
      break;
    }
    case 'jour': w.opts.aujourdhui = c.date; { const j = w.almanaxDuJour; dire(j ? `Almanax du ${c.date} : ${j.bonus}` : `Pas d'Almanax le ${c.date}`); } break;
    case 'offrande': {
      const j = w.almanaxDuJour;
      if (!j) { dire('Pas d\'Almanax ce jour-là'); break; }
      p.resources[j.offrande] = (p.resources[j.offrande] ?? 0) + j.n;
      w.emit({ k: 'lootResource', id: j.offrande, n: j.n });
      break;
    }
    case 'allie': {
      if (!w.opts.data.classes[c.classe]) break;
      if (w.players.length >= 4) { dire('4 joueurs au plus dans un groupe'); break; }
      const q = w.ajouterJoueur(c.classe);
      q.level = p.level; q.recompute(); q.hp = q.maxHp; q.learnSpells(null);
      dire(`Allié ${w.opts.data.classes[c.classe].name} niv. ${q.level} ajouté`);
      break;
    }
    case 'alliesRetirer': {
      const n = w.players.length - 1;
      for (const q of w.players.slice(1)) w.retirerJoueur(q);
      dire(n ? `${n} allié${n > 1 ? 's' : ''} retiré${n > 1 ? 's' : ''}` : 'Aucun allié');
      break;
    }
    case 'pilote': {
      if (p.pilote) { const b = p.pilote.bilan; arreterPilote(p); dire(`Pilote arrêté : ${b.tues} monstres, ${b.morts} mort${b.morts > 1 ? 's' : ''}`); break; }
      demarrerPilote(w, p);
      dire(p.pilote!.ordre.cartes.length ? `Pilote : chasse sur ${p.pilote!.ordre.cartes.length} cartes autour d'ici` : 'Pilote : chasse ici');
      break;
    }
    case 'soigner': {
      if (p.dead) break;
      p.hp = p.maxHp; w.rechargerTout();
      dire('PV, recharges, PA et PM pleins');
      break;
    }
    case 'tuer': {
      const l = w.monsters.filter(m => !m.dead && !m.mannequin && Math.hypot(m.x - p.x, m.y - p.y) <= RAYON_TUER);
      for (const m of l) { m.intouchable = false; m.hp = 0; w.killMonster(m); }
      dire(l.length ? `${l.length} monstre${l.length > 1 ? 's' : ''} vaincu${l.length > 1 ? 's' : ''}` : 'Aucun monstre autour');
      break;
    }
    case 'repeupler': { const n = w.repeupler(); dire(n ? `${n} groupe${n > 1 ? 's' : ''} revenu${n > 1 ? 's' : ''}` : 'Aucun groupe à faire revenir'); break; }
    case 'viderSac': { const n = p.bag.length; p.bag = []; dire(`Sac vidé (${n} objet${n > 1 ? 's' : ''})`); break; }
    case 'pouvoir': {
      if (!I) break;
      const ch = pouvoirChoisi(c.id, p.level, p.sortsRecharge);
      if (!ch) { dire('Pouvoir inconnu'); break; }
      // l'objet du plus haut niveau (jusqu'au niveau du perso) de cet emplacement ; pouvoir maison : n'importe quel emplacement à pouvoir
      const pool = Object.entries(I.equipment).filter(([, d]) => !d.horsJeu && !d.familier && d.slot !== 'familier' && (ch.slot ? d.slot === ch.slot : true) && d.level <= Math.max(p.level, 1));
      const tous = pool.length ? pool : Object.entries(I.equipment).filter(([, d]) => !d.horsJeu && d.slot !== 'familier' && (ch.slot ? d.slot === ch.slot : true));
      if (!tous.length) { dire('Aucun objet pour cet emplacement'); break; }
      const max = Math.max(...tous.map(([, d]) => d.level)), [id, d] = w.rng.pick(tous.filter(([, d]) => d.level === max));
      const it = rollItem(id, d, 'legendaire', w.rng, w.newUid(), p.ctxPouvoirs);
      it.legendary = c.id === 'relance' || !(c.id in LEGENDARY) ? ch.fx : pouvoirChoisi(c.id, d.level, p.sortsRecharge)!.fx; delete it.legendary2;
      p.bag.push(it);
      dire(`${d.name} (Légendaire) dans le sac, avec ce pouvoir`);
      break;
    }
    case 'monture': {
      if (!p.v07) { dire('Montures : 0.7 cachée'); break; }
      const m = donnerMonture(p, w, c.race);
      if (!m) { dire(RACES[c.race] ? 'Écurie pleine' : 'Race inconnue'); break; }
      m.nee = horloge(w) - MONTURE.maturite;   // adulte tout de suite
      reglerMonture(m, c.regle);
      dire(`${m.nom} ${m.male ? '♂' : '♀'} niv. ${m.niveau} dans l'écurie`);
      break;
    }
    case 'filets': for (const id of Object.keys(FILETS)) p.resources[id] = (p.resources[id] ?? 0) + 10; dire('10 filets de chaque'); break;
    case 'sauvage': {
      const t = Object.keys(SAUVAGES).find(k => w.opts.data.monsters[k]);
      if (!t) { dire('Pas de bête sauvage dans les données'); break; }
      const m = w.spawnMonster(t, p.x + 120, p.y + 60);
      if (c.rare) m.raceRare = raceRare(w, t) ?? '';
      dire(`${m.raceRare ? `${RACES[m.raceRare].nom} sauvage (rare)` : m.def.name} à côté de toi`);
      break;
    }
    case 'regleMonture': { const m = monture(p, c.uid); if (m) { reglerMonture(m, c.regle); p.recompute(); dire(`${m.nom} réglée`); } break; }
    case 'capaMonture': {
      const m = monture(p, c.uid);
      if (!m) break;
      m.capa = m.capa.filter(x => x !== c.capa);
      if (c.on) m.capa.push(c.capa);
      p.recompute(); dire(`${m.nom} : capacité ${c.on ? 'ajoutée' : 'retirée'}`);
      break;
    }
    case 'elevageFinir': {
      const now = horloge(w);
      for (const m of p.ecurie.montures) {
        if (c.uid != null && m.uid !== c.uid) continue;
        m.nee = Math.min(m.nee, now - MONTURE.maturite);
        if (m.gestation) m.gestation.fin = Math.min(m.gestation.fin, now);
        if (m.expedition) m.expedition.fin = Math.min(m.expedition.fin, now);
      }
      majElevage(p, w);
      dire(c.uid != null ? 'Monture prête' : 'Élevage : tout est fini');
      break;
    }
    case 'elevageAvancer': {
      const e = p.ecurie, d = Math.max(0, c.s);   // tout ce qui est daté recule d'autant : comme si le temps avait passé
      for (const m of e.montures) {
        m.nee -= d;
        if (m.gestation) m.gestation.fin -= d;
        if (m.expedition) m.expedition.fin -= d;
        if (m.enclosA != null) m.enclosA -= d;
      }
      if (e.loueJusqua) e.loueJusqua -= d;
      majElevage(p, w);
      dire(`Élevage : +${d >= 86400 ? `${Math.round(d / 86400)} j` : `${Math.round(d / 3600)} h`}`);
      break;
    }
    case 'siege': {
      const S = w.siege;
      if (!S) { dire('Pas de siège dans cette zone'); break; }
      if (S.enCours) { dire('Le siège est déjà en cours'); break; }
      for (const q of w.players) q.siege07.dernier = null;
      if (!S.surPlace(p)) { const q = w.map.nearestFree(S.coeur.x + 120, S.coeur.y); p.stopMove(); p.x = q.x; p.y = q.y; p.kx = p.ky = 0; }
      S.lancer();
      break;
    }
    case 'siegeFin': {
      const S = w.siege;
      if (!S?.enCours) { dire('Aucun siège en cours'); break; }
      S.pierre = c.coffre === 'or' ? SIEGE.pierre : c.coffre === 'argent' ? SIEGE.seuils.argent + 5 : Math.max(1, SIEGE.seuils.argent - 15);
      S.chrono = SIEGE.duree;
      break;
    }
    case 'gobrechaun': {
      const d = w.opts.data.monsters[GOBRECHAUN.monstre];
      if (!d) break;
      w.monsters.filter(m => m.gobrechaun && !m.dead).forEach(m => { m.dead = true; m.t = 0; });
      const a = w.rng.range(0, Math.PI * 2), q = w.map.nearestFree(p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 260);
      const m = w.spawnMonster(GOBRECHAUN.monstre, q.x, q.y, defGobrechaun(d));
      m.gobrechaun = true; m.poseTest = true;
      dire('Le Gobrechaun est là');
      break;
    }
    case 'invasion': { const r = w.vivant?.forcerInvasion(p, c.venue); dire(r ?? 'Invasion impossible ici (monde d\'Astrub, dehors)'); break; }
    case 'invasionJauge': { const inv = w.vivant?.invasion; if (inv) inv.jauge = Math.round(inv.max * Math.max(0, Math.min(1, c.part))); else dire('Aucune invasion'); break; }
    case 'bossMonde': { const r = w.vivant?.forcerBoss(c.cle); dire(r ?? 'Boss du monde impossible ici'); break; }
    case 'blop': {
      if (w.test) w.test.blop = c.n;
      const a = w.arene, b = a?.boss;
      if (a && a.d.couleurs && b && !b.dead && c.n != null) { a.couleur = c.n; b.seulElement = COULEURS_BLOP[c.n].el; }
      dire(c.n == null ? 'Blop : couleurs comme d\'habitude' : `Blop : toujours ${COULEURS_BLOP[c.n].nom} (${COULEURS_BLOP[c.n].el})`);
      break;
    }
    case 'dala': if (w.test) w.test.dala = c.el; dire(c.el ? `Dala forcée partout : +20 % ${c.el}` : 'Dalas comme d\'habitude'); break;
    case 'campagne': { const Q = w.quetes; dire(Q ? Q.campagneTest(c.geste, c.id) : 'Pas de quêtes dans cette zone'); break; }
    case 'variante': {
      const pr = p.pairs[c.paire];
      if (!pr) break;
      if (!p.sortsEssai.includes(pr[c.v].id)) p.sortsEssai.push(pr[c.v].id);
      if (p.setVariant(c.paire, c.v)) { p.learnSpells(w); dire(`${pr[c.v].name} choisi`); }
      break;
    }
    case 'lot07': {
      const wg = w.worldGrid, open = w.zone.open;
      if (!wg || !open || !I) { dire('Lot de la 0.7 : depuis le monde d\'Astrub'); break; }
      const ailleurs = new Set(w.recoltes.filter(r => !wg.mapByTag(r.tag)?.v07).map(r => r.item));
      const ids = new Set(w.recoltes.filter(r => wg.mapByTag(r.tag)?.v07 && !ailleurs.has(r.item)).map(r => r.item));
      for (const sz of Object.values(open.subareas)) if (sz.v07) for (const m of sz.monsters) for (const d of I.drops?.[m] ?? []) if (!d.cond && I.resources[d.item]) ids.add(d.item);
      for (const id of ids) p.resources[id] = (p.resources[id] ?? 0) + c.n;
      dire(`${ids.size} ressources de la 0.7 ×${c.n} dans le sac`);
      break;
    }
    case 'renvoyer': {
      const n = w.betes.filter(b => b.owner === p && !b.dead).length;
      w.betes = w.betes.filter(b => b.owner !== p);
      dire(n ? `${n} invocation${n > 1 ? 's' : ''} renvoyée${n > 1 ? 's' : ''}` : 'Aucune invocation');
      break;
    }
  }
}

/** Carte du milieu d'une sous-zone (dehors de préférence, assez de cases libres), comme l'onglet « Aller à ». */
export function carteCentre(wg: NonNullable<World['worldGrid']>, sub: number): string | null {
  const maps = wg.world.maps.filter(m => m.sub === sub && (wg.freeByMap.get(m.tag)?.length ?? 0) > 20);
  const dehors = maps.filter(m => !m.inside), l = dehors.length ? dehors : maps;
  if (!l.length) return null;
  const cx = l.reduce((a, m) => a + m.x, 0) / l.length, cy = l.reduce((a, m) => a + m.y, 0) / l.length;
  return l.reduce((a, b) => Math.hypot(b.x - cx, b.y - cy) < Math.hypot(a.x - cx, a.y - cy) ? b : a).tag;
}

/** Panneau 0.7 1B : applique les réglages à une monture (traits bornés à 0-100, niveau à 1-100). */
function reglerMonture(m: NonNullable<ReturnType<typeof monture>>, r: RegleMonture) {
  if (r.niveau != null) { m.niveau = Math.max(1, Math.min(MONTURE.niveauMax, Math.round(r.niveau))); m.xp = 0; }
  for (const t of ['fougue', 'robustesse', 'flair'] as const) if (r[t] != null) m[t] = Math.max(0, Math.min(100, r[t]!));
  if (r.temp && TEMPERAMENTS[r.temp]) m.temp = r.temp;
  if (r.male != null) m.male = r.male;
}

/** Raretés proposées par le panneau (les Dofus viendront à part). */
export const RARETES_TEST: readonly Rarity[] = RARITIES;
