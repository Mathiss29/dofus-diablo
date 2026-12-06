import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOUTIQUES, GAME_DATA, ITEMS, QUETES } from '../src/sim/data';
import { WorldGrid, type WorldData } from '../src/sim/gridmap';
import { NO_INPUT } from '../src/sim/input';
import { World } from '../src/sim/world';

const astrub = JSON.parse(readFileSync(new URL('../public/assets/mondes/astrub/monde.json', import.meta.url), 'utf8')) as WorldData;

describe('Quête « Descendre à Astrub » avec le Zaap déjà activé (bug Discord du 2026-12-05)', () => {
  it("l'objectif « Activer le Zaap d'Astrub » se valide si le Zaap est déjà connu", () => {
    const w = new World({ data: GAME_DATA, zone: 'astrub', map: new WorldGrid(astrub), seed: 3, items: ITEMS, quetes: QUETES, boutiques: BOUTIQUES,
      reprise: { enCours: [], finies: [], etapesFinies: [], suivie: null, decouvertes: [], vaincus: [], objets: {} }, aujourdhui: '2026-12-06' });
    const Q = w.quetes!;
    w.player.zaaps = [{ zone: 'astrub', name: "Zaap d'Astrub" }];
    Q.prendre('cmp_a1');
    // le perso est déjà dans la Cité d'Astrub : les deux objectifs de l'étape sont remplis
    for (let k = 0; k < 5; k++) w.step(1 / 60, NO_INPUT);
    expect(Q.enCours.find(x => x.id === 'cmp_a1')?.etape ?? 99).toBeGreaterThan(0);
  });
});
