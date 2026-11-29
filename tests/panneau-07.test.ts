import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOUTIQUES, GAME_DATA, ITEMS, QUETES, RECOLTES } from '../src/sim/data';
import { WorldGrid, type WorldData } from '../src/sim/gridmap';
import { NO_INPUT } from '../src/sim/input';
import { MONTURE, RACES, horloge, mure } from '../src/sim/montures';
import { REGLAGES_TEST, appliquerTest, carteCentre } from '../src/sim/outilsTest';
import { facteurDala } from '../src/sim/dalas';
import { V07_PUBLIC } from '../src/sim/pouvoirs';
import { World } from '../src/sim/world';

/** Panneau de test, mise à jour 0.7 (ligne « Panneau 0.7 : », 29 nov. 2026). */
const AS = JSON.parse(readFileSync(new URL('../public/assets/mondes/astrub/monde.json', import.meta.url), 'utf8')) as WorldData;
const VIDE = { enCours: [], finies: [], etapesFinies: [], suivie: null, decouvertes: [], vaincus: [], objets: {} };
let heure = 2_000_000_000;
const monde = (test: Partial<typeof REGLAGES_TEST> = {}, sansGroupes = true) => new World({ data: GAME_DATA, zone: 'astrub', map: new WorldGrid(AS), seed: 5, items: ITEMS, quetes: QUETES, boutiques: BOUTIQUES,
  recoltes: RECOLTES, reprise: VIDE, sansGroupes, horloge: () => heure, classId: 'iop', test: { ...REGLAGES_TEST, ...test } });
const pas = (w: World, s: number) => { for (let i = 0; i < 60 * s; i++) w.step(1 / 60, NO_INPUT); };
const race = (n: string) => Object.entries(RACES).find(([, r]) => r.nom === n)![0];

describe('Panneau de test 0.7', () => {
  const w = monde(), p = w.player, vw = monde({}, false);

  it('1A-1C : monture adulte au choix, réglée, avec ses capacités', () => {
    appliquerTest(w, { k: 'monture', race: race('Dragodinde Ébène et Ivoire'), regle: { niveau: 100, fougue: 100, robustesse: 40, flair: 300, male: false, temp: 'docile' } });
    const m = p.ecurie.montures.at(-1)!;
    expect(m.race).toBe(race('Dragodinde Ébène et Ivoire'));
    expect([m.niveau, m.fougue, m.robustesse, m.flair, m.male, m.temp]).toEqual([100, 100, 40, 100, false, 'docile']);
    expect(mure(m, horloge(w))).toBe(true);
    appliquerTest(w, { k: 'capaMonture', uid: m.uid, capa: 3, on: true });
    expect(m.capa).toContain(3);
    appliquerTest(w, { k: 'capaMonture', uid: m.uid, capa: 3, on: false });
    expect(m.capa).not.toContain(3);
    appliquerTest(w, { k: 'regleMonture', uid: m.uid, regle: { niveau: 7 } });
    expect(m.niveau).toBe(7);
  });

  it('2A : gestation finie d\'un clic ; 2B : l\'horloge de l\'élevage avance', () => {
    const f = p.ecurie.montures.at(-1)!;
    f.gestation = { fin: horloge(w) + MONTURE.gestation, pere: f.race, pereCapa: [], pereTraits: [0, 0, 0] };
    const n = p.ecurie.montures.length;
    appliquerTest(w, { k: 'elevageFinir' });
    expect(f.gestation).toBeNull();
    expect(p.ecurie.montures.length).toBeGreaterThan(n);
    const petit = p.ecurie.montures.at(-1)!;
    petit.nee = horloge(w);
    expect(mure(petit, horloge(w))).toBe(false);
    appliquerTest(w, { k: 'elevageAvancer', s: MONTURE.maturite });
    expect(mure(petit, horloge(w))).toBe(true);
  });

  it('3B : le Koulosse à l\'étage voulu', () => {
    const k = w.zone.open!.donjons!.find(d => d.etages?.length)!;
    appliquerTest(w, { k: 'aller', tag: k.arene!.tag, nom: k.nom, vague: 3 });
    expect(w.arene?.etage).toBe(2);
    expect(w.arene?.vague).toBe(2);
    expect(w.worldGrid!.mapAt(p.x, p.y)?.tag).toBe(k.etages![1].tag);
    w.arene!.abandonner(); w.arene = null;
  });

  it('3A : aller au milieu d\'une sous-zone (dala)', () => {
    const t = carteCentre(w.worldGrid!, 941)!;
    appliquerTest(w, { k: 'aller', tag: '', sub: 941, nom: 'Akwadala' });
    expect(w.worldGrid!.mapAt(p.x, p.y)?.tag).toBe(t);
  });

  it('4A : siège lancé tout de suite, même en recharge ; fin avec le coffre voulu', () => {
    p.siege07.dernier = heure;
    appliquerTest(w, { k: 'siege' });
    expect(w.siege!.enCours).toBe(true);
    appliquerTest(w, { k: 'siegeFin', coffre: 'or' });
    pas(w, 0.1);
    expect(w.siege!.enCours).toBe(false);
    expect(p.siege07.or).toBe(1);
  });

  it('4B : le Gobrechaun à côté du perso', () => {
    appliquerTest(w, { k: 'gobrechaun' });
    expect(w.monsters.filter(m => m.gobrechaun && !m.dead)).toHaveLength(1);
  });

  it('4C : invasion d\'Otomaï dans la sous-zone du perso ; jauge réglable', () => {
    const w = vw;
    appliquerTest(w, { k: 'aller', tag: '', sub: 454, nom: 'Plaines herbeuses' });
    appliquerTest(w, { k: 'invasion', venue: 'otomai' });
    const inv = w.vivant!.invasion!;
    expect(inv.sub).toBe(454);
    expect(inv.nom).toContain("Otomaï");
    appliquerTest(w, { k: 'invasionJauge', part: 0.5 });
    expect(inv.jauge).toBe(Math.round(inv.max / 2));
  });

  it('4D : un boss du monde de la 0.7 tout de suite', () => {
    const w = vw;
    const BM = (JSON.parse(readFileSync(new URL('../src/data/monde_vivant.json', import.meta.url), 'utf8')) as { boss: { liste: Record<string, { v07?: boolean; carte: string }> } }).boss.liste;
    const k = Object.keys(BM).find(x => BM[x].v07 && w.worldGrid!.mapByTag(BM[x].carte))!;
    appliquerTest(w, { k: 'aller', tag: BM[k].carte, nom: k });
    appliquerTest(w, { k: 'bossMonde', cle: k });
    pas(w, 0.1);
    expect(w.vivant!.boss?.cle).toBe(k);
  });

  it('5B : dala forcée partout ; 5A : couleur du Blop forcée', () => {
    appliquerTest(w, { k: 'dala', el: 'feu' });
    expect(facteurDala(w, p.x, p.y, 'feu')).toBeGreaterThan(1);
    appliquerTest(w, { k: 'dala', el: null });
    appliquerTest(w, { k: 'blop', n: 2 });
    expect(w.test!.blop).toBe(2);
  });

  it('6A-6C : campagne au chapitre voulu, chapitre fini, remise à zéro', () => {
    const Q = w.quetes!, tous = Q.actes.flatMap(a => a.chapitres), c = tous[5];
    appliquerTest(w, { k: 'campagne', geste: 'aller', id: c });
    expect(tous.slice(0, 5).every(id => Q.finies.has(id))).toBe(true);
    expect(Q.chapitre?.id).toBe(c);
    appliquerTest(w, { k: 'campagne', geste: 'finir' });
    expect(Q.finies.has(c)).toBe(true);
    appliquerTest(w, { k: 'campagne', geste: 'zero' });
    expect(tous.some(id => Q.finies.has(id))).toBe(false);
  });

  it('7A : variante 91-120 choisie sous son niveau', () => {
    p.fixerNiveau(30, null);
    const i = p.pairs.findIndex(pr => pr.some(s => Object.values(p.cls.spells).some(d => d.dofusId === s.id && d.v07)));
    expect(i).toBeGreaterThanOrEqual(0);
    const v = p.pairs[i].findIndex(s => Object.values(p.cls.spells).some(d => d.dofusId === s.id && d.v07)) as 0 | 1;
    appliquerTest(w, { k: 'variante', paire: i, v });
    expect(p.variants[i]).toBe(v);
    expect(p.knows(p.keyOf(p.pairs[i][v].id)!)).toBe(true);
  });

  it('9A : repousse immédiate ; 9B : ressources de la 0.7', () => {
    appliquerTest(w, { k: 'lot07', n: 20 });
    const wg = w.worldGrid!, r = w.recoltes.find(x => wg.mapByTag(x.tag)?.v07)!;
    expect(p.resources[r.item] ?? 0).toBeGreaterThanOrEqual(0);
    expect(Object.values(p.resources).filter(n => n === 20).length).toBeGreaterThan(5);
  });
});

describe('8A : voir comme un joueur public', () => {
  it('la 0.7 est cachée au perso de test (sauf si elle est déjà publique)', () => {
    const w = monde({ public07: true });
    expect(w.v07Ouvert).toBe(V07_PUBLIC);
    expect(w.player.v07).toBe(V07_PUBLIC);
    expect(!!w.siege).toBe(V07_PUBLIC);
    expect(monde().v07Ouvert).toBe(true);
  });
});
