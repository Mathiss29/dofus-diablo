import { describe, expect, it } from 'vitest';
import VOYAGE from '../src/data/voyage.json';
import { ACTIONS } from '../src/render/touches';
import { astucesVisibles, texteAstuce } from '../src/render/chargement';

/** Astuces des écrans de chargement : touches écrites d'après les réglages ({id} = action de render/touches.ts),
 *  astuces de la 0.7 seulement quand la 0.7 se voit, et assez courtes pour tenir sous la barre. */
const ids = new Set(ACTIONS.map(a => a.id));
const toutes = [...VOYAGE.astuces, ...VOYAGE.astuces07];

describe('astuces de chargement', () => {
  it('chaque {touche} est une action connue', () => {
    for (const a of toutes) for (const [, id] of a.matchAll(/\{(\w+)\}/g)) expect(ids.has(id), `${id} dans « ${a} »`).toBe(true);
  });
  it('courtes, sans doublon, sans vocabulaire du tour par tour', () => {
    expect(new Set(toutes).size).toBe(toutes.length);
    for (const a of toutes) {
      expect(texteAstuce(a).length, a).toBeLessThanOrEqual(120);
      expect(a, a).not.toMatch(/\btours?\b|\bPA\b/);
    }
  });
  it('la 0.7 reste cachée tant qu’elle ne se voit pas', () => {
    expect(astucesVisibles(false)).toEqual(VOYAGE.astuces);
    expect(astucesVisibles(true)).toHaveLength(toutes.length);
    expect(texteAstuce('{havresac} : Havre-Sac')).toBe('H : Havre-Sac');
  });
});
