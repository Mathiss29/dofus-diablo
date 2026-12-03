import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_DATA, ITEMS, QUETES, RECOLTES, BOUTIQUES } from '../src/sim/data';
import { WorldGrid, type WorldData } from '../src/sim/gridmap';
import { World } from '../src/sim/world';
import { ajouterOrdre, demarrerPilote, entreesPilote } from '../src/sim/idle/pilote';

const incarnam = JSON.parse(readFileSync(new URL('../public/assets/mondes/incarnam/monde.json', import.meta.url), 'utf8')) as WorldData;

/** « Idle menus : » 5A : le pilote joue une quête de Diablofus mise dans la file. */
describe('ordre « Quête » du pilote', () => {
  it('une quête d\'Incarnam (bouftous) avance seule', () => {
    const w = new World({ data: GAME_DATA, zone: 'incarnam', map: new WorldGrid(incarnam), seed: 3, classId: 'iop', items: ITEMS, quetes: QUETES, boutiques: BOUTIQUES,
      recoltes: RECOLTES, aujourdhui: '2026-12-01', tuto: false });
    const p = w.player;
    p.learnSpells(null);
    for (let i = 0; i < 8; i++) p.gainXp(p.xpNeeded, w);
    const Q = p.quetes!;
    Q.prendre('bouftous');
    expect(Q.enCours.some(c => c.id === 'bouftous')).toBe(true);
    demarrerPilote(w, p);
    p.pilote!.file = [];
    ajouterOrdre(w, p, { k: 'quete', id: 'bouftous', nom: 'Bouftous' });
    const dt = 1 / 60;
    let fin = false, i = 0;
    for (; i < 15 * 60 * 60 && !fin; i++) {
      w.step(dt, entreesPilote(w, p, dt)); w.drainEvents();
      fin = Q.finies.has('bouftous') || !p.pilote!.file.some(o => o.k === 'quete');
    }
    const c = Q.enCours.find(x => x.id === 'bouftous');
    console.log('quête bouftous :', { minutes: (i / 3600).toFixed(1), tues: p.pilote!.bilan.tues, file: p.pilote!.file.map(o => o.k), finie: Q.finies.has('bouftous'), etape: c?.etape, compte: c?.compte, journal: p.pilote!.journal.slice(-6).map(l => l.texte) });
    expect(Q.finies.has('bouftous')).toBe(true);   // tués, puis rendue au Capitaine
    for (let k = 0; k < 120; k++) { w.step(dt, entreesPilote(w, p, dt)); w.drainEvents(); }
    expect(p.pilote!.file.some(o => o.k === 'quete')).toBe(false);
    expect(p.pilote!.journal.some(l => l.texte.startsWith('Fini : Quête'))).toBe(true);
  }, 300_000);
});
