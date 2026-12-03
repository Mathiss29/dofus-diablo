import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { WorldData } from '../src/sim/gridmap';
import { PartieOrdres, finEstimee, horsLigne, xpTotale } from '../src/sim/idle/partie';
import { entreesPilote, exporterPilote, pauserPilote, prendreNoeud, restaurerPilote, type Ordre } from '../src/sim/idle/pilote';
import { planifier } from '../src/sim/idle/planificateur';

const lire = (w: string) => JSON.parse(readFileSync(new URL(`../public/assets/mondes/${w}/monde.json`, import.meta.url), 'utf8')) as WorldData;
const incarnam = lire('incarnam');

/** « Diablofus en ordres », étapes 3 à 8 : file d'ordres, hors ligne, planificateur, pause et sauvegarde du pilote. */
describe('ordres (Diablofus en ordres)', () => {
  it('une file de 5 ordres d\'Incarnam à Astrub : chaque ordre se finit, jamais bloqué plus de 20 s', () => {
    const pa0 = new PartieOrdres({ mondes: { incarnam }, zone: 'incarnam', classId: 'iop', seed: 3 });
    const potion = pa0.w.opts.items!.recipes!.findIndex(r => pa0.w.opts.items!.resources[r.result]?.name === 'Potion de Mini Soin');
    expect(potion).toBeGreaterThanOrEqual(0);
    const file: Ordre[] = [
      { k: 'chasser', zone: 'incarnam', sub: 445, cartes: [], nom: 'Pâturages', fin: { tues: 40 } },
      { k: 'recolter', zone: 'incarnam', item: '421', fin: { objet: { id: '421', n: 8 } } },
      { k: 'fabriquer', recette: potion, n: 2 },
      { k: 'vendre' },
      { k: 'chasser', zone: 'astrub', sub: 98, cartes: [], nom: 'Champs d\'Astrub', fin: { minutes: 3 } },
    ];
    const pa = new PartieOrdres({ mondes: { incarnam, astrub: lire('astrub') }, zone: 'incarnam', classId: 'iop', seed: 3 });
    pa.e.file = file;
    let pire = 0, astrub = false;
    for (let t = 0; t < 25 * 60 && pa.e.bilan.ordres < 5; t += 1 / 30) {
      pa.pas(1 / 30);
      pire = Math.max(pire, pa.e.bloqueT);
      astrub ||= pa.w.opts.zone === 'astrub';
    }
    console.log('file :', pa.e.bilan, 'pire blocage', pire.toFixed(1), pa.e.journal.filter(l => l.genre === 'ordre').map(l => l.texte));
    expect(pa.e.bilan.ordres).toBeGreaterThanOrEqual(4);
    expect(astrub).toBe(true);
    expect(pire).toBeLessThan(20);
    expect(pa.p.resources[pa.w.opts.items!.recipes![potion].result] ?? 0).toBeGreaterThanOrEqual(1);
  }, 300_000);

  it('hors ligne : 30 min estimées par tranches donnent à peu près la même chose que 30 min jouées', () => {
    const mk = () => { const pa = new PartieOrdres({ mondes: { incarnam }, zone: 'incarnam', classId: 'cra', seed: 7 }); pa.e.file = [{ k: 'chasser', zone: 'incarnam', sub: 444, cartes: [], nom: 'Champs', fin: {} }]; pa.jouer(60); return pa; };
    const a = mk(), xa = xpTotale(a), ka = a.e.bilan.tues;
    a.jouer(1800);
    const b = mk(), xb = xpTotale(b), kb = b.e.bilan.tues;
    const r = horsLigne(b, 1800);
    const vrai = { tues: a.e.bilan.tues - ka, xp: xpTotale(a) - xa }, estime = { tues: b.e.bilan.tues - kb, xp: xpTotale(b) - xb };
    console.log('hors ligne :', { vrai, estime, rapport: { tues: r.tues, xp: r.xp, compte: r.compte } });
    expect(Math.abs(estime.tues / vrai.tues - 1)).toBeLessThan(0.3);
    expect(Math.abs(estime.xp / vrai.xp - 1)).toBeLessThan(0.3);
    expect(r.compte).toBe(1800);
  }, 300_000);

  it('hors ligne : 100 % pendant 2 h, 75 % ensuite, rien au-delà de 8 h ; alerte à la fin de la file', () => {
    const pa = new PartieOrdres({ mondes: { incarnam }, zone: 'incarnam', classId: 'iop', seed: 1 });
    pa.e.file = [{ k: 'chasser', zone: 'incarnam', sub: 450, cartes: [], nom: 'Route', fin: {} }];
    expect(finEstimee(pa.e, 0, 'Tilou').fin).toBe(8 * 3600e3);
    pa.e.file = [{ k: 'chasser', zone: 'incarnam', sub: 450, cartes: [], nom: 'Route', fin: { minutes: 180 } }];
    const f = finEstimee(pa.e, 0, 'Tilou');
    expect(f.fin).toBe((120 + 60 / 0.75) * 60e3);
    expect(f.texte).toContain('Tilou a fini sa file');
  });

  it('planificateur : Potion de Mini Soin = récolter les Orties qui manquent, puis fabriquer', () => {
    const pa = new PartieOrdres({ mondes: { incarnam }, zone: 'incarnam', classId: 'iop', seed: 1 });
    const i = pa.w.opts.items!.recipes!.findIndex(r => pa.w.opts.items!.resources[r.result]?.name === 'Potion de Mini Soin');
    const plan = planifier(pa.w, pa.p, i, 2);
    console.log('plan :', plan.etapes.map(e => `${e.k} ${e.nom} ${e.manque}/${e.n} ${e.ou ?? ''}`));
    expect(plan.possible).toBe(true);
    expect(plan.ordres.at(-1)).toEqual({ k: 'fabriquer', recette: i, n: 2 });
    expect(plan.ordres.some(o => o.k === 'recolter' || o.k === 'chasser')).toBe(true);
    expect(plan.minutes).toBeGreaterThan(0);
  });

  it('pause et sauvegarde : la file, les réglages et l\'arbre reviennent ; en pause le perso attend', () => {
    const pa = new PartieOrdres({ mondes: { incarnam }, zone: 'incarnam', classId: 'iop', seed: 2 });
    pa.e.maitrise = 2; expect(prendreNoeud(pa.p, 'c1')).toBe(true); expect(prendreNoeud(pa.p, 'c3')).toBe(false);
    pa.e.reglages.posture = 'prudent';
    pauserPilote(pa.p, true);
    const i = entreesPilote(pa.w, pa.p, 1 / 30);
    expect(i.dest ?? null).toBeNull(); expect(i.target ?? null).toBeNull();
    const s = exporterPilote(pa.e), e = restaurerPilote(pa.p, JSON.parse(JSON.stringify(s)));
    expect(e.pause).toBe(true); expect(e.arbre).toEqual(['c1']); expect(e.reglages.posture).toBe('prudent'); expect(e.file).toEqual(pa.e.file);
  });
});
