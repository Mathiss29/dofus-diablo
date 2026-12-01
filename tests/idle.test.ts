import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { WorldData } from '../src/sim/gridmap';
import { PartieOrdres, horsLigne } from '../src/sim/ordresPartie';
import {
  avanceeDe, bonusHeros, bonusVariete, contratsDuJour, defisDeLaSemaine, eclatsRenaissance, encaisser, lireIdle, monterRang, noterAvancee,
  nouvelIdle, partirExpedition, places, reaffecter, renaitre, renouveler, rentrerExpedition, semaineDe, verifierSucces, compter, expeditionFinie,
} from '../src/sim/idle';
import type { EtatJoueur } from '../src/sim/sauvegarde';

const lire = (w: string) => JSON.parse(readFileSync(new URL(`../public/assets/mondes/${w}/monde.json`, import.meta.url), 'utf8')) as WorldData;
const incarnam = lire('incarnam');

describe('Diablofus Idle : compte, contrats, renaissance', () => {
  it('contrats du jour et défis de la semaine : mêmes pour une même date, renouvelés le lendemain', () => {
    const e = nouvelIdle();
    expect(contratsDuJour(e, '2026-12-01')).toEqual(contratsDuJour(e, '2026-12-01'));
    expect(contratsDuJour(e, '2026-12-01').length).toBe(3);
    expect(semaineDe('2026-12-03')).toBe('2026-11-30');
    expect(defisDeLaSemaine('2026-11-30').length).toBe(3);
    renouveler(e, '2026-12-01');
    const c = e.contrats.liste[0];
    noterAvancee(e, { tues: 10_000, donjons: 10, niveaux: 10, kamas: 1e6, ordres: 20, elites: 50 }, true);
    expect(e.contrats.liste.every(x => x.fait === x.n)).toBe(true);
    const r = encaisser(e, c.id);
    expect(r?.eclats).toBe(c.eclats);
    expect(encaisser(e, c.id)).toBeNull();
    expect(e.compteurs.contrats).toBe(1);
    renouveler(e, '2026-12-02');
    expect(e.contrats.liste.every(x => x.fait === 0)).toBe(true);
  });

  it('avancées : chaque bilan n\'est compté qu\'une fois', () => {
    const e = nouvelIdle(), b = { tues: 10, donjons: 1, niveaux: 0, kamas: 50, ordres: 0, elites: 0 };
    expect(avanceeDe(e, 0, b).tues).toBe(0);
    expect(avanceeDe(e, 0, { ...b, tues: 25 }).tues).toBe(15);
    expect(avanceeDe(e, 0, { ...b, tues: 3 }).tues).toBe(3);   // bilan remis à zéro
    expect(avanceeDe(e, 0, { ...b, tues: 3, kamas: 10 }).kamas).toBe(0);   // une dépense ne compte pas
  });

  it('places : 2 au départ, la 3e après 3 donjons en groupe, la 4e après renaissance + boss du monde + 50 contrats', () => {
    const e = nouvelIdle();
    expect(places(e)).toBe(2);
    compter(e, 'donjonsGroupe', 3);
    expect(places(e)).toBe(3);
    compter(e, 'renaissances', 1); compter(e, 'bossMonde', 1);
    expect(places(e)).toBe(3);
    compter(e, 'contrats', 50);
    expect(places(e)).toBe(4);
    const s = verifierSucces(e);
    expect(s.some(x => x.id === 'renaissance-1')).toBe(true);
    expect(e.apparats.length).toBeGreaterThan(0);
  });

  it('renaissance : Éclats selon le niveau, record gardé, équipement au coffre, Recherche réaffectable', () => {
    const e = nouvelIdle();
    expect(eclatsRenaissance(e, 49, 0)).toBe(0);
    expect(eclatsRenaissance(e, 50, 0)).toBe(10);
    expect(eclatsRenaissance(e, 200, 0)).toBeGreaterThan(eclatsRenaissance(e, 100, 0) * 5);
    const etat = { level: 80, xp: 10, points: 395, base: { force: 100 }, bag: [{ uid: 1, id: 'a', rarity: 'rare' }], equipment: { arme: { uid: 2, id: 'b', rarity: 'epique' } } } as unknown as EtatJoueur;
    const coffre = { onglets: [[]] };
    const r = renaitre(e, 1, etat, coffre as never, null, 100);
    expect(r.etat.level).toBe(1);
    expect(r.ranges).toBe(2);
    expect(coffre.onglets[0].length).toBe(2);
    expect(e.heros[1].record).toBe(80);
    expect(e.eclats).toBe(r.eclats);
    const b = bonusHeros(e, 1, 'iop', ['degats']);
    expect(b.rattrapage).toBe(100);
    expect(b.record).toBe(80);
    expect(monterRang(e, 'r1')).toBe(true);
    expect(monterRang(e, 'r2')).toBe(e.eclats >= 10);
    const avant = e.eclats;
    reaffecter(e);
    expect(e.recherche).toEqual({});
    expect(e.eclats).toBeGreaterThan(avant);
    expect(lireIdle(JSON.parse(JSON.stringify(e)))).toEqual(e);
  });

  it('groupe varié et expéditions', () => {
    const e = nouvelIdle();
    expect(bonusVariete(e, ['degats', 'degats'])).toBe(0);
    expect(bonusVariete(e, ['rempart', 'degats', 'soin', 'soutien'])).toBeCloseTo(0.15);
    expect(partirExpedition(e, [0, 1], 'Château Ensablé', 2, 30, 1000)).toBe(true);
    expect(expeditionFinie(e, 1000 + 3600e3)).toBe(false);
    expect(expeditionFinie(e, 1000 + 2 * 3600e3)).toBe(true);
    const r = rentrerExpedition(e);
    expect(r?.donjons).toBe(6);
    expect(e.compteurs.expeditions).toBe(1);
  });
});

describe('Diablofus Idle : le groupe joue ensemble', () => {
  it('un chef et 3 compagnons chassent ensemble, gagnent de l\'XP, et le hors ligne reste rapide', () => {
    const groupe = (seed: number) => new PartieOrdres({ mondes: { incarnam }, zone: 'incarnam', classId: 'sacrieur', seed,
      pilote: { file: [{ k: 'chasser', zone: 'incarnam', sub: 444, cartes: [], nom: 'Champs', fin: {} }] } as never,
      compagnons: ['cra', 'eniripsa', 'iop'].map(classId => ({ classId, etat: null, pilote: null })) });
    const pa = groupe(5);
    expect(pa.w.players.length).toBe(4);
    const xp0 = pa.w.players.map(q => q.xp + q.level * 1e6);
    // le plus long moment (en images) où un compagnon est resté loin du chef : le chef peut changer de carte d'un coup,
    // les compagnons le rejoignent au pas suivant
    let loin = 0, suite = 0;
    for (let t = 0; t < 180; t += 1 / 30) {
      pa.pas(1 / 30);
      const c = pa.w.players[0];
      suite = pa.w.players.slice(1).some(q => Math.hypot(q.x - c.x, q.y - c.y) > 1500) ? suite + 1 : 0;
      loin = Math.max(loin, suite);
    }
    const gagne = pa.w.players.map((q, i) => q.xp + q.level * 1e6 - xp0[i]);
    console.log('groupe 3 min :', { tues: pa.e.bilan.tues, gagne, loin: Math.round(loin) });
    expect(gagne.every(x => x > 0)).toBe(true);
    expect(loin).toBeLessThan(30);   // moins d'une seconde
    const b = groupe(6);
    const t0 = performance.now();
    const r = horsLigne(b, 3600);
    const ms = performance.now() - t0;
    console.log('hors ligne 1 h à 4 héros :', Math.round(ms), 'ms', { xp: r.xp, compagnons: r.compagnons });
    expect(r.compagnons?.length).toBe(3);
    expect(r.compagnons!.every(c => c.xp > 0)).toBe(true);
  }, 300_000);
});
