import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_DATA, ITEMS } from '../src/sim/data';
import { WorldGrid, type WorldData } from '../src/sim/gridmap';
import { World } from '../src/sim/world';
import { rollItem } from '../src/sim/items';
import { ajouterOrdre, demarrerPilote, entreesPilote, nomOrdre, repondre, SAC_OPTIONS } from '../src/sim/idle/pilote';
import { estimer } from '../src/sim/idle/estimations';
import { ajouterCompagnon } from '../src/sim/idle/partie';
import { dureeFile, ordresPrereglage, prereglageDuMoment, suivreNiveau } from '../src/sim/idle/prereglages';

const incarnam = JSON.parse(readFileSync(new URL('../public/assets/mondes/incarnam/monde.json', import.meta.url), 'utf8')) as WorldData;
const monde = (seed = 3) => {
  const w = new World({ data: GAME_DATA, zone: 'incarnam', map: new WorldGrid(incarnam), seed, classId: 'iop', items: ITEMS });
  w.player.learnSpells(null);
  return w;
};
const jouer = (w: World, s: number) => { const p = w.player, dt = 1 / 30; for (let t = 0; t < s; t += dt) { w.step(dt, entreesPilote(w, p, dt)); w.drainEvents(); } };
/** Remplit le sac d'objets : moitié Commun, moitié Rare et mieux. */
function remplir(w: World, n: number) {
  const p = w.player, ids = Object.keys(ITEMS.equipment).filter(k => !ITEMS.equipment[k].familier && ITEMS.equipment[k].level <= 20);
  for (let i = 0; i < n; i++) { const id = ids[i % ids.length]; p.bag.push(rollItem(id, ITEMS.equipment[id], i % 2 ? 'rare' : 'commun', w.rng, 800000 + i)); }
}

describe('Ordres sur téléphone (sim)', () => {
  it('« Déposer au coffre puis vendre » range le Rare et plus, vend le reste', () => {
    const w = monde(), p = w.player;
    demarrerPilote(w, p);
    p.pilote!.file = [];
    remplir(w, 10);
    ajouterOrdre(w, p, { k: 'coffre', min: 'rare', vendre: true }, true);
    expect(nomOrdre(w, p.pilote!.file[0])).toBe('Déposer au coffre puis vendre');
    jouer(w, 120);
    const ranges = w.coffre.onglets.flat();
    expect(ranges.length).toBeGreaterThanOrEqual(4);
    expect(ranges.every(it => it.rarity !== 'commun')).toBe(true);
    expect(p.pilote!.journal.some(l => l.texte.startsWith('Coffre :'))).toBe(true);
    expect(p.pilote!.journal.some(l => l.texte.startsWith('Bastion :'))).toBe(true);
  }, 60_000);

  it('coffre ajouté derrière une chasse sans fin : il passe devant, la chasse reprend après', () => {
    const w = monde(), p = w.player;
    demarrerPilote(w, p);
    const e = p.pilote!;
    e.file = [{ k: 'chasser', zone: 'incarnam', sub: null, cartes: [], nom: 'ici', fin: {} }];
    remplir(w, 6);
    ajouterOrdre(w, p, { k: 'coffre', min: 'commun', vendre: false });
    expect(e.file.map(o => o.k)).toEqual(['coffre', 'chasser']);
    jouer(w, 120);
    expect(w.coffre.onglets.flat().length).toBeGreaterThan(0);
    expect(e.file.map(o => o.k)).toEqual(['chasser']);
  }, 60_000);

  it('Idle : quand le chef range au coffre, le sac du compagnon est rangé aussi', () => {
    const w = monde(), p = w.player;
    demarrerPilote(w, p);
    p.pilote!.file = [];
    const q = ajouterCompagnon(w, { classId: 'cra', etat: null, pilote: null })!;
    const id = Object.keys(ITEMS.equipment).find(k => !ITEMS.equipment[k].familier && ITEMS.equipment[k].level <= 20)!;
    for (let i = 0; i < 3; i++) q.bag.push(rollItem(id, ITEMS.equipment[id], 'rare', w.rng, 900000 + i));
    q.equipment = {};
    const avant = q.bag.length;
    ajouterOrdre(w, p, { k: 'coffre', min: 'commun', vendre: false }, true);
    for (let t = 0, dt = 1 / 30; t < 120; t += dt) { w.step(dt, entreesPilote(w, p, dt)); w.drainEvents(); }
    expect(q.bag.length).toBeLessThan(avant);
  }, 60_000);

  it('coffre plein : ce qui ne rentre pas est vendu, et le journal le dit', () => {
    const w = monde(), p = w.player;
    demarrerPilote(w, p);
    p.pilote!.file = [];
    const it0 = p.bag[0];
    for (const o of w.coffre.onglets) while (o.length < 60) o.push({ ...(it0 ?? rollItem('44', ITEMS.equipment['44'], 'rare', w.rng, 1)), uid: 1 });
    remplir(w, 6);
    ajouterOrdre(w, p, { k: 'coffre', min: 'rare', vendre: false }, true);
    jouer(w, 120);
    expect(p.pilote!.journal.some(l => /coffre plein/.test(l.texte))).toBe(true);
    expect(p.pilote!.journal.some(l => l.texte.startsWith('Bastion :'))).toBe(true);
  }, 60_000);

  it('sac plein, règle « Coffre puis vendre » : l\'ordre passe en tête tout seul, même file pleine', () => {
    const w = monde(), p = w.player;
    demarrerPilote(w, p);
    const e = p.pilote!;
    e.reglages.sac = 'coffre';
    while (e.file.length < 5) e.file.push({ k: 'vendre' });
    e.file = e.file.map(() => ({ k: 'chasser', zone: 'incarnam', sub: null, cartes: [], nom: 'ici', fin: {} }));
    remplir(w, p.tailleSac);
    jouer(w, 1);
    expect(e.file[0].k).toBe('coffre');
    expect(e.file.length).toBe(6);
  }, 60_000);

  it('sac plein, règle « Me demander » : quatre choix, « Défaire » vide le sac sur place', () => {
    const w = monde(), p = w.player;
    demarrerPilote(w, p);
    p.pilote!.reglages.sac = 'demander';
    remplir(w, p.tailleSac);
    jouer(w, 1);
    expect(p.pilote!.decision?.options).toEqual(SAC_OPTIONS);
    w.commeJoueur(p, () => repondre(w, p, 2));
    expect(p.bag.length).toBeLessThan(p.tailleSac);
  }, 60_000);

  it('estimations : après quelques minutes de chasse, le niveau suivant et le sac plein sont prévus', () => {
    const w = monde(5), p = w.player;
    demarrerPilote(w, p);
    jouer(w, 240);
    const est = estimer(p.pilote!, p);
    console.log('estimations', est);
    expect(est.xpMin).toBeGreaterThan(0);
    expect(est.niveau).not.toBeNull();
  }, 60_000);

  it('préréglages : Ma nuit range au coffre, le moment de la journée choisit le bon', () => {
    const w = monde(), p = w.player;
    demarrerPilote(w, p);
    const nuit = ordresPrereglage(w, p, 'nuit');
    expect(nuit.map(o => o.k)).toEqual(['chasser', 'coffre', 'chasser']);
    expect(dureeFile(nuit)).toBe(482);
    expect(prereglageDuMoment(23)).toBe('nuit');
    expect(prereglageDuMoment(12)).toBe('midi');
    expect(prereglageDuMoment(17)).toBe('donjon');
    p.level = 30;
    const suivie = suivreNiveau(w, p, nuit);
    expect(suivie[0].k === 'chasser' && suivie[0].sub).not.toBe(nuit[0].k === 'chasser' ? nuit[0].sub : null);
  });
});
