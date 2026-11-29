import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_DATA, ITEMS, QUETES } from '../src/sim/data';
import { GridMap, WorldGrid, type MapData, type WorldData } from '../src/sim/gridmap';
import { NO_INPUT } from '../src/sim/input';
import { FILETS, FILET_UNIVERSEL, MONTURE, PIERRE_AME, RACES, chanceFilet, lireEcurie, monture, partMonture } from '../src/sim/montures';
import { World } from '../src/sim/world';

/** « Montures : 1A+1B+1C+1D+1E 2A+2B+2C 3A+3C 4A+4B 5B 6A+6B+6C 7A+7B+7C 8A+8B 9A+9B+9D 10A+10B 11A+11B 12A 13A 14A » (2026-11-29). */
const carte = JSON.parse(readFileSync(new URL('../public/assets/cartes/5_-27/carte.json', import.meta.url), 'utf8')) as MapData;
const arena = () => new World({ data: GAME_DATA, zone: 'champs-astrub', map: new GridMap(carte), seed: 7, classId: 'iop', items: ITEMS, horloge: () => 1_000_000, test: {} as never });
const nom = (n: string) => Object.entries(RACES).find(([, r]) => r.nom === n)![0];
const tuer = (w: World, type: string) => { const p = w.player, m = w.spawnMonster(type, p.x + 60, p.y); w.killMonster(m); return m; };

describe('« Montures : » utiliser les montures', () => {
  it('1A + 2A : sans Filet de capture, la bête sauvage tuée n\'est jamais capturée (bulle d\'aide une fois)', () => {
    const w = arena(), p = w.player;
    tuer(w, 'dragodinde_rousse_sauvage');
    expect(p.ecurie.montures).toHaveLength(0);
    expect(p.ecurie.aides).toContain('filet');
    expect(w.drainEvents().some(e => e.k === 'aideMonture')).toBe(true);
  });

  it('1B + 1E + 2C : le filet du sac passe dans l\'emplacement ; la toute première capture est sûre, le filet est utilisé', () => {
    const w = arena(), p = w.player;
    p.resources[FILET_UNIVERSEL] = 1;
    tuer(w, 'dragodinde_rousse_sauvage');
    expect(p.ecurie.capture).toBe(FILET_UNIVERSEL);
    expect(p.ecurie.montures).toHaveLength(1);
    expect(p.resources[FILET_UNIVERSEL] ?? 0).toBe(0);
    expect(p.ecurie.captures).toBe(1);
    expect(p.ecurie.races).toContain(nom('Dragodinde Rousse'));
  });

  it('1D : la chance dépend du filet (universel 20 %, renforcé 40 % de sa famille), plus pour la 1re génération, moins pour une rare', () => {
    const rousse = nom('Dragodinde Rousse'), indigo = nom('Dragodinde Indigo'), muldo = nom('Muldo Doré');
    expect(chanceFilet(FILET_UNIVERSEL, rousse)).toBeCloseTo(0.2 + MONTURE.bonusGen1);
    expect(chanceFilet('32522', rousse)).toBeCloseTo(0.4 + MONTURE.bonusGen1);
    expect(chanceFilet('32522', muldo)).toBe(0);   // le Filet à Dragodinde ne prend pas un Muldo
    expect(chanceFilet('32524', muldo)).toBeGreaterThan(0.4);
    expect(chanceFilet(FILET_UNIVERSEL, indigo)).toBeLessThan(0.2);
    for (const id of Object.keys(FILETS)) expect(ITEMS.resources[id], id).toBeDefined();   // objets officiels de Dofus 3
    // 1C : les renforcés se fabriquent chez le Bricoleur (recettes officielles)
    expect((ITEMS.recipes ?? []).some(r => r.result === '32522' && r.metier === 'bricoleur')).toBe(true);
  });

  it('1B : après la première, raté = le filet a cédé (un filet par essai)', () => {
    const w = arena(), p = w.player;
    p.ecurie.captures = 1;
    p.resources[FILET_UNIVERSEL] = 40;
    let rates = 0;
    for (let i = 0; i < 40; i++) { tuer(w, 'dragodinde_amande_sauvage'); rates += w.drainEvents().filter(e => e.k === 'filetCede').length; }
    expect(p.resources[FILET_UNIVERSEL] ?? 0).toBe(0);
    expect(rates).toBeGreaterThan(20);
    expect(p.ecurie.montures.length).toBe(40 - rates);
  });

  it('2A + 2C : la pierre d\'âme passe dans l\'emplacement devant un archimonstre ; l\'emplacement se relit à la sauvegarde', () => {
    const w = arena(), p = w.player;
    p.resources[PIERRE_AME] = 1;
    expect(w.elevage({ k: 'capture', id: PIERRE_AME })).toBeNull();
    expect(p.ecurie.capture).toBe(PIERRE_AME);
    expect(w.elevage({ k: 'capture', id: '303' })).not.toBeNull();   // une ressource ordinaire n'y va pas
    const e = lireEcurie(JSON.parse(JSON.stringify({ ...p.ecurie, partXp: 500 })));
    expect(e.capture).toBe(PIERRE_AME);
    expect(e.partXp).toBe(MONTURE.partXpMax);
  });

  it('9A + 9D : la part choisie de l\'XP du perso part à la monture (Sage la double), le reste au perso', () => {
    const w = arena(), p = w.player;
    p.resources[FILET_UNIVERSEL] = 1;
    tuer(w, 'muldo_dore_sauvage');
    const m = monture(p)!;
    expect(partMonture(p, 1000, w)).toBe(1000);   // 0 % par défaut : tout pour le perso
    w.elevage({ k: 'partXp', n: 25 });
    expect(partMonture(p, 1000, w)).toBe(750);
    expect(m.xp + (m.niveau > 1 ? 1 : 0)).toBeGreaterThan(0);
    const avant = m.xp; m.capa.push(4);   // Sage
    partMonture(p, 100, w);
    expect(m.xp - avant).toBe(50);
  });

  it('4B : hors combat depuis 3 s et en train de courir, il remonte tout seul (pas s\'il est descendu à la main)', () => {
    const w = arena(), p = w.player;
    p.resources[FILET_UNIVERSEL] = 1;
    tuer(w, 'dragodinde_rousse_sauvage');
    p.coupA = -99;
    w.step(1 / 60, { ...NO_INPUT, move: { x: 1, y: 0 } });
    expect(p.monte).toBe(true);
    w.step(1 / 60, { ...NO_INPUT, monture: true });   // descendu à la main
    expect(p.monte).toBe(false);
    for (let i = 0; i < 10; i++) w.step(1 / 60, { ...NO_INPUT, move: { x: 1, y: 0 } });
    expect(p.monte).toBe(false);
    w.elevage({ k: 'remonte', oui: false });
    expect(p.ecurie.remonte).toBe(false);
  });

  it('6C : Galop, plus vite pendant 2 s (et la Fougue), puis 10 s de recharge', () => {
    const w = arena(), p = w.player;
    p.resources[FILET_UNIVERSEL] = 1;
    tuer(w, 'dragodinde_rousse_sauvage');
    p.coupA = -99;
    w.step(1 / 60, { ...NO_INPUT, monture: true });
    const v = p.speed;
    w.step(1 / 60, { ...NO_INPUT, galop: true });
    expect(p.galopT).toBeGreaterThan(1.9);
    expect(p.speed).toBeGreaterThan(v);
    expect(p.galopCd).toBeGreaterThan(9);
    w.step(1 / 60, { ...NO_INPUT, galop: true });
    expect(p.galopCd).toBeLessThan(MONTURE.galopRecharge);   // pas relancé
  });

  it('5B : la première attaque depuis la selle est une Charge (bond vers la cible, dégâts) et on descend', () => {
    const w = arena(), p = w.player;
    p.resources[FILET_UNIVERSEL] = 1;
    tuer(w, 'dragodinde_rousse_sauvage');
    p.coupA = -99;
    w.step(1 / 60, { ...NO_INPUT, monture: true });
    const m = w.spawnMonster('bouftou', p.x + 200, p.y);
    m.state = 'idle' as never;
    const pv = m.hp, x0 = p.x;
    w.step(1 / 60, { ...NO_INPUT, target: m.id, aim: { x: m.x, y: m.y } });
    expect(p.monte).toBe(false);
    expect(p.charge).not.toBeNull();
    for (let i = 0; i < 20; i++) w.step(1 / 60, NO_INPUT);
    expect(p.charge).toBeNull();
    expect(p.x).toBeGreaterThan(x0 + 100);
    expect(m.hp).toBeLessThan(pv);
  });

  it('10A : monté, une course automatique vers un point ; le moindre geste l\'arrête', () => {
    const w = arena(), p = w.player;
    p.resources[FILET_UNIVERSEL] = 1;
    tuer(w, 'dragodinde_rousse_sauvage');
    p.coupA = -99;
    w.step(1 / 60, { ...NO_INPUT, course: { x: p.x + 300, y: p.y } });
    expect(p.monte).toBe(true);
    expect(p.course).not.toBeNull();
    w.step(1 / 60, { ...NO_INPUT, move: { x: 0, y: 1 } });
    expect(p.course).toBeNull();
  });

  it('12A : une sauvage rare (génération 3) se capture dans sa race rare', () => {
    const w = arena(), p = w.player;
    p.resources[FILET_UNIVERSEL] = 1;
    const m = w.spawnMonster('dragodinde_rousse_sauvage', p.x + 60, p.y);
    m.raceRare = nom('Dragodinde Indigo');
    w.killMonster(m);
    expect(monture(p)?.race).toBe(nom('Dragodinde Indigo'));
  });

  it('3A + 11B : quête de l\'Éleveur (premier filet, capturer, revenir) et succès officiels', () => {
    const q = QUETES.quetes.eleveur_premiere, e0 = (q.etapes as { donner?: unknown; objectifs: { t: string }[] }[])[0];
    expect(q.pnj).toBe('eleveur');
    expect(e0.donner).toBe(FILET_UNIVERSEL);
    expect(e0.objectifs[0].t).toBe('monture');
    const S = QUETES.succes;
    expect(S.montures_prelevement_dragodinde.dofusId).toBe(95);
    expect(S.montures_naissance_1000.recompense?.titre).toBe('Accoucheur survolté');
    const AS = JSON.parse(readFileSync(new URL('../public/assets/mondes/astrub/monde.json', import.meta.url), 'utf8')) as WorldData;
    const VIDE = { enCours: [], finies: [], etapesFinies: [], suivie: null, decouvertes: [], vaincus: [], objets: {} };
    const w = new World({ data: GAME_DATA, zone: 'astrub', map: new WorldGrid(AS), seed: 2, items: ITEMS, quetes: QUETES, reprise: VIDE, horloge: () => 1_000_000, test: {} as never }), p = w.player;
    w.quetes!.prendre('eleveur_premiere');
    p.resources[FILET_UNIVERSEL] = 1;
    tuer(w, 'dragodinde_rousse_sauvage');
    for (const e of w.drainEvents()) w.quetes?.observer(e);
    const c = w.quetes!.enCours.find(x => x.id === 'eleveur_premiere');
    expect(c).toBeDefined();
    expect(c!.etape > 0 || c!.compte[0] === 1).toBe(true);
  });
});
