import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOUTIQUES, GAME_DATA, ITEMS, QUETES } from '../src/sim/data';
import { CASE } from '../src/sim/monster';
import { WorldGrid, type WorldData } from '../src/sim/gridmap';
import { World } from '../src/sim/world';

const astrub = JSON.parse(readFileSync(new URL('../public/assets/mondes/astrub/monde.json', import.meta.url), 'utf8')) as WorldData;

describe('Une seule poussée par sort de monstre (bug Discord d\'Akwadala, 2026-12-06)', () => {
  it("l'Attirance du concombre du Kokom (17 lignes d'attirance) ne tire pas plus loin que la plus forte", () => {
    const w = new World({ data: GAME_DATA, zone: 'astrub', map: new WorldGrid(astrub), seed: 3, items: ITEMS, quetes: QUETES, boutiques: BOUTIQUES,
      reprise: { enCours: [], finies: [], etapesFinies: [], suivie: null, decouvertes: [], vaincus: [], objets: {} }, aujourdhui: '2026-12-06' });
    const p = w.player, S = GAME_DATA.monsters.kokom.spells!.find(s => s.name === 'Attirance du concombre')!;
    expect(S.effects.filter(e => e.k === 'attire').length).toBeGreaterThan(10);
    const m = w.spawnMonster('kokom', p.x + 20 * CASE, p.y);
    p.kx = p.ky = 0; p.invuln = 0;
    w.monsterSpellHits(m, S, p);
    // le recul freine en 0,0008^t : distance parcourue = vitesse / 7,13, au plus 8 cases et jamais au-delà du Kokom
    expect(Math.hypot(p.kx, p.ky) / 7.13).toBeLessThanOrEqual(8 * CASE + 1);
  });
});
