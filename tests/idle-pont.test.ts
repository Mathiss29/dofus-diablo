import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { WorldData } from '../src/sim/gridmap';
import { PartieOrdres } from '../src/sim/idle/partie';

const astrub = JSON.parse(readFileSync(new URL('../public/assets/mondes/astrub/monde.json', import.meta.url), 'utf8')) as WorldData;

/** Plus longue suite d'allers-retours entre deux mêmes cartes (A B A B…). */
function pireAllerRetour(cartes: string[]): number {
  let pire = 0, n = 0;
  for (let i = 2; i < cartes.length; i++) { n = cartes[i] === cartes[i - 2] ? n + 1 : 0; pire = Math.max(pire, n); }
  return pire;
}

describe('Idle : le héros ne fait plus d\'allers-retours sur un pont (retour Discord du 2026-12-02)', () => {
  it('en promenade vers une carte du terrain, il coupe par la carte voisine sans rebrousser chemin', () => {
    const pa = new PartieOrdres({ mondes: { astrub }, zone: 'astrub', classId: 'sacrieur', seed: 3 });
    const wg = pa.w.worldGrid!, p = pa.p;
    p.level = 60;
    pa.e.idle = { sagesse: 0, prospection: 0, puissance: 0, vitalite: 0, dommages: 0, resistance: 0, soins: 0, rattrapage: 0, record: 0, variete: 0, regles: [] } as unknown as typeof pa.e.idle;
    const c = wg.freeByMap.get('kwakwa_1')!, q = wg.cellToWorld(c[Math.floor(c.length / 2)]);
    p.x = q.x; p.y = q.y;
    pa.e.file = [{ k: 'chasser', zone: 'astrub', sub: 98, cartes: [], nom: "Champs d'Astrub", fin: {} }];
    const vues: string[] = [];
    let pire = 0;
    for (let t = 0; t < 120; t += 1 / 30) {
      pa.pas(1 / 30);
      for (const m of pa.w.monsters) m.dead = true;   // rien à combattre : on ne regarde que la marche
      const tag = wg.mapAt(p.x, p.y)?.tag ?? '?';
      if (vues[vues.length - 1] !== tag) vues.push(tag);
      pire = Math.max(pire, pa.e.bloqueT);
    }
    expect(pireAllerRetour(vues)).toBeLessThan(8);
    expect(pire).toBeLessThan(20);
  }, 120_000);
});
