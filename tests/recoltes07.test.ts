import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import RECOLTES from '../src/data/recoltes.json';
import { ITEMS } from '../src/sim/data';

// Nouvelles récoltes des régions de la 0.7 (Pandala, Otomaï, Cania) : dessins reliés aux relevés officiels (recoltes_gfx.py)
const NOUVELLES: Record<string, string> = { 7013: 'bucheron', 7014: 'bucheron', 7059: 'alchimiste', 7018: 'paysan', 16454: 'paysan', 7032: 'mineur', 7033: 'mineur', 16387: 'alchimiste', 11109: 'paysan', 11102: 'alchimiste' };

describe('0.7 : nouvelles récoltes (Bambou, Pandouille, Riz, Maïs, Silicate, Belladone…)', () => {
  const R = RECOLTES as unknown as { astrub: [string, number, string, number][]; ressources: Record<string, { metier: string }> };
  it('chaque nouvelle ressource a son métier, des emplacements et une entrée dans le sac', () => {
    for (const [id, metier] of Object.entries(NOUVELLES)) {
      expect(R.ressources[id]?.metier, id).toBe(metier);
      expect(R.astrub.filter(e => e[2] === id).length, id).toBeGreaterThan(0);
      expect(ITEMS.resources[id], id).toBeTruthy();
    }
  });
  it('chaque dessin posé a sa planche', () => {
    for (const g of new Set(R.astrub.map(e => e[3]))) expect(existsSync(new URL(`../public/assets/sprites/recoltes/${g}.json`, import.meta.url)), String(g)).toBe(true);
    expect(readFileSync(new URL('../tools/contenu/recoltes_gfx.py', import.meta.url), 'utf8')).toMatch(/685: 7013/);
  });
});

describe('0.7 : Bandit des plaines et Lieutenant des bandits (Cirque de Cania)', () => {
  it('monstres officiels à look de personnage, avec leurs sorts animés et leur place dans le Cirque', async () => {
    const M = (await import('../src/data/monsters.json')).default as unknown as Record<string, { dofusId: number; level: number; spells: { anim: number }[] }>;
    const Z = (await import('../src/data/zones.json')).default as unknown as { astrub: { open: { subareas: Record<string, { monsters: string[] }> } } };
    const looks = readFileSync(new URL('../src/render/looks.ts', import.meta.url), 'utf8');
    for (const [k, id] of [['bandit_des_plaines', 1119], ['lieutenant_des_bandits', 1121]] as const) {
      expect(M[k]).toMatchObject({ dofusId: id, level: 115 });
      expect(Z.astrub.open.subareas['523'].monsters).toContain(k);
      expect(looks).toContain(`${k}: { atlas: '${k}'`);
      const j = JSON.parse(readFileSync(new URL(`../public/assets/sprites/${k}.json`, import.meta.url), 'utf8')) as { textures: { frames: { filename: string }[] }[] };
      const noms = new Set(j.textures.flatMap(t => t.frames.map(f => f.filename.replace(/_\d+$/, ''))));
      for (const a of ['AnimStatique_1', 'AnimCourse_1', 'AnimHit_1', 'AnimMort_1', ...M[k].spells.map(s => `AnimAttaque${s.anim}_1`)]) expect(noms, `${k} ${a}`).toContain(a);
    }
  });
});
