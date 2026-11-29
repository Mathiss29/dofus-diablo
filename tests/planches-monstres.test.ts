import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import MONSTRES from '../src/data/monsters.json';
import LOURDS from '../src/data/fichiers-lourds.json';
import { LOOKS } from '../src/render/looks';

// 29 nov. 2026 : les 66 planches des monstres de la 0.7 (Pandala, Otomaï, Koalaks, Cania, Frigost) avaient leur ligne dans
// looks.ts mais ni JSON ni image : les monstres jouaient, frappaient, mais restaient invisibles. Ce détecteur bloque la PR.
const MONS = MONSTRES as unknown as Record<string, { look?: string }>;
const E = LOURDS as Record<string, string>;

describe('Planches des monstres', () => {
  it('chaque monstre a une planche (JSON dans public/assets/sprites, images sur le stockage distant)', () => {
    const atlas = new Set<string>(), sansLook: string[] = [];
    for (const [k, d] of Object.entries(MONS)) {
      const L = LOOKS[d.look ?? k];
      if (L) atlas.add(L.atlas); else sansLook.push(k);
    }
    expect(sansLook).toEqual([]);
    const manque: string[] = [];
    for (const a of atlas) {
      const js = `public/assets/sprites/${a}.json`;
      if (!existsSync(js)) { manque.push(`${a}.json`); continue; }
      const j = JSON.parse(readFileSync(js, 'utf8')) as { meta?: { image?: string }; textures?: { image: string }[] };
      for (const im of j.textures?.map(t => t.image) ?? [j.meta?.image ?? '']) {
        if (!E[`sprites/${im}`]) manque.push(im);
      }
    }
    expect(manque).toEqual([]);
  });
});
