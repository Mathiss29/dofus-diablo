import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_DATA } from '../src/sim/data';
import { WorldGrid, type WorldData } from '../src/sim/gridmap';
import { World } from '../src/sim/world';
import { demarrerPilote, entreesPilote } from '../src/sim/idle/pilote';

const incarnam = JSON.parse(readFileSync(new URL('../public/assets/mondes/incarnam/monde.json', import.meta.url), 'utf8')) as WorldData;

/** « Diablofus en ordres », étape 1 : le pilote chasse seul à Incarnam, sans rester bloqué. */
function chasser(classId: string, minutes: number, seed: number) {
  const w = new World({ data: GAME_DATA, zone: 'incarnam', map: new WorldGrid(incarnam), seed, classId });
  const p = w.player;
  p.learnSpells(null);
  demarrerPilote(w, p);
  const dt = 1 / 60;
  let pireBlocage = 0, xp0 = p.level * 1e9 + p.xp;
  for (let i = 0; i < minutes * 60 * 60; i++) {
    w.step(dt, entreesPilote(w, p, dt));
    w.drainEvents();
    pireBlocage = Math.max(pireBlocage, p.pilote!.bloqueT);
  }
  return { w, p, bilan: p.pilote!.bilan, pireBlocage, progres: p.level * 1e9 + p.xp - xp0 };
}

describe('pilote (Diablofus en ordres)', () => {
  it('chasse 30 min à Incarnam : des monstres tués, de l\'XP, jamais bloqué plus de 20 s', () => {
    const r = chasser('iop', 30, 1);
    console.log('Iop 30 min :', { niveau: r.p.level, ...r.bilan, pireBlocage: r.pireBlocage });
    expect(r.bilan.tues).toBeGreaterThan(50);
    expect(r.progres).toBeGreaterThan(0);
    expect(r.pireBlocage).toBeLessThan(20);
  }, 120_000);

  it('un Crâ (à distance) chasse aussi', () => {
    const r = chasser('cra', 5, 2);
    console.log('Crâ 5 min :', { niveau: r.p.level, ...r.bilan, pireBlocage: r.pireBlocage });
    expect(r.bilan.tues).toBeGreaterThan(5);
    expect(r.pireBlocage).toBeLessThan(20);
  }, 60_000);
});
