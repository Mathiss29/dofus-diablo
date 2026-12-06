import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { WorldData } from '../src/sim/gridmap';
import { PartieOrdres } from '../src/sim/idle/partie';

const astrub = JSON.parse(readFileSync(new URL('../public/assets/mondes/astrub/monde.json', import.meta.url), 'utf8')) as WorldData;

describe('Idle : donjon en couloirs (retour Discord « Donjon champ » du 2026-12-02)', () => {
  it("le héros traverse la Grange jusqu'à l'arène au lieu de ressortir, et un passage compte pour un", () => {
    const nom = 'Grange du Tournesol Affamé';
    const pa = new PartieOrdres({ mondes: { astrub }, zone: 'astrub', classId: 'sacrieur', seed: 3 });
    const p = pa.p, wg = pa.w.worldGrid!;
    p.level = 60; p.kamas = 1e6;
    pa.e.idle = { sagesse: 0, prospection: 0, puissance: 0, vitalite: 0, dommages: 0, resistance: 0, soins: 0, rattrapage: 0, record: 0, variete: 0, regles: [] } as unknown as typeof pa.e.idle;
    const po = pa.w.entreeDonjon(nom)!, c = wg.freeByMap.get(po.ends[0].tag)!, q = wg.cellToWorld(c[Math.floor(c.length / 2)]);
    p.x = q.x; p.y = q.y;
    pa.e.file = [{ k: 'donjon', zone: 'astrub', nom, fois: 2 }];
    let arene = false;
    for (let t = 0; t < 700; t += 1 / 30) {
      p.invuln = 99; p.hp = p.maxHp;   // on ne regarde que le trajet
      pa.pas(1 / 30);
      arene ||= !!pa.w.arene;
      if (pa.e.journal.some(l => l.texte.includes('terminé (1 / 2)'))) break;
    }
    expect(arene).toBe(true);
    expect(pa.e.journal.some(l => l.texte.includes('abandonn') || l.texte.includes('Abandonné'))).toBe(false);
    expect(pa.e.cours?.faits).toBe(1);   // pas « 2 / 2 » d'un seul passage
  }, 300_000);
});
