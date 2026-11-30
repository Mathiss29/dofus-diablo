import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_DATA, ITEMS } from '../src/sim/data';
import { GridMap, WorldGrid, type MapData, type WorldData } from '../src/sim/gridmap';
import { NO_INPUT } from '../src/sim/input';
import { MONTURE, RACES, gainsRangee, horloge, lireEcurie, type Monture } from '../src/sim/montures';
import { World } from '../src/sim/world';
import { zoneAvecTheme, type ThemesHavreSac } from '../src/sim/havresac';
import THEMES from '../src/data/havresac_themes.json';
import { resumeAbsence } from '../src/render/resumeEnclos';

/** « Enclos : 1A … 9B » (2026-11-30) : annexe d'enclos du Havre-Sac, rangée lisible, résumé au retour, alertes, arbre. */
const carte = JSON.parse(readFileSync(new URL('../public/assets/cartes/5_-27/carte.json', import.meta.url), 'utf8')) as MapData;
let heure = 2_000_000;
const arena = () => new World({ data: GAME_DATA, zone: 'champs-astrub', map: new GridMap(carte), seed: 3, classId: 'iop', items: ITEMS, horloge: () => heure, test: {} as never });
const nom = (n: string) => Object.entries(RACES).find(([, r]) => r.nom === n)![0];
let uid = 500;
const bete = (w: World, temp: Monture['temp'], male = true, race = 'Dragodinde Rousse'): Monture => {
  const m: Monture = { uid: uid++, race: nom(race), nom: `B${uid}`, male, niveau: 1, xp: 0, fougue: 0, robustesse: 0, flair: 0, temp, capa: [], portees: 0, nee: horloge(w) - 3 * 86400, adulte: true };
  w.player.ecurie.montures.push(m); return m;
};
const monde = (zone: string) => {
  const z = GAME_DATA.zones[zone], d = JSON.parse(readFileSync(new URL(`../public/assets/mondes/${z.open!.world}/monde.json`, import.meta.url), 'utf8')) as WorldData;
  return new World({ data: GAME_DATA, zone, map: new WorldGrid(d), seed: 1, classId: 'iop', items: ITEMS, horloge: () => heure, test: {} as never });
};

describe('« Enclos : » l\'enclos qu\'on voit vivre', () => {
  it('1A : une vraie salle d\'enclos de Dofus 3 (144 cases d\'enclos), une porte dans chaque thème du Havre-Sac, et le retour', () => {
    const o = GAME_DATA.zones.enclos.open!;
    expect(o.havreSac?.annexe).toBe(true);
    expect(o.havreSac?.parc?.length).toBe(144);
    const T = THEMES as unknown as ThemesHavreSac;
    for (const t of T.themes.filter(x => !x.absent && x.monde)) expect(t.enclos, t.nom).toBeTypeOf('number');
    // le thème posé déplace la porte, et l'annexe garde son propre monde
    const k = T.themes.find(t => t.nom === 'Kerubim')!;
    expect(zoneAvecTheme(GAME_DATA.zones.havresac, k).open!.portes!.find(p => p.zone === 'enclos')!.a[1]).toBe(k.enclos);
    expect(zoneAvecTheme(GAME_DATA.zones.enclos, k).open!.world).toBe('enclos');
    // dans le Havre-Sac : la porte mène à l'annexe en gardant le point de retour ; H ressort de l'annexe
    const h = monde('havresac'), po = h.portes.find(p => p.vers?.zone === 'enclos')!;
    expect(po).toBeTruthy();
    h.retour = { zone: 'astrub', x: 1, y: 2, point: null } as never;
    let ev = [] as ReturnType<World['drainEvents']>;
    for (let i = 0; i < 400 && !ev.some(e => e.k === 'changeZone'); i++) { h.step(1 / 30, { ...NO_INPUT, dest: { x: po.ends[0].x, y: po.ends[0].y } }); ev = [...ev, ...h.drainEvents()]; }
    const cz = ev.find(e => e.k === 'changeZone') as Extract<typeof ev[number], { k: 'changeZone' }>;
    expect(cz?.zone).toBe('enclos');
    expect(cz.retour?.zone).toBe('astrub');
    const a = monde('enclos');
    expect(a.dansHavreSac).toBe(true);
    expect(a.zaapRefuge()).toBeNull();   // pas d'arche dans l'annexe
    expect(a.portes.find(p => p.vers?.zone === 'havresac')).toBeTruthy();
    // retour de l'annexe : devant la porte de l'enclos du Havre-Sac
    const h2 = monde('havresac'); h2.arriver(['0_0', -1]);
    const p2 = h2.portes.find(p => p.vers?.zone === 'enclos')!.ends[0];
    expect(Math.hypot(h2.player.x - p2.x, h2.player.y - p2.y)).toBeLessThan(200);
  });

  it('3A + 4A : poser une monture à une place de la rangée ; gain par heure de chaque place', () => {
    const w = arena(), p = w.player;
    const [a, b, c] = [bete(w, 'fougueuse'), bete(w, 'docile'), bete(w, 'joueuse')];
    for (const m of [a, b]) expect(w.elevage({ k: 'ranger', uid: m.uid, ou: 'havre' })).toBeNull();
    expect(w.elevage({ k: 'placerA', uid: c.uid, ou: 'havre', i: 0 })).toBeNull();   // depuis l'étable, en tête
    expect(p.ecurie.enclos).toEqual([c.uid, a.uid, b.uid]);
    expect(w.elevage({ k: 'placerA', uid: b.uid, ou: 'havre', i: 0 })).toBeNull();   // réordonner
    expect(p.ecurie.enclos).toEqual([b.uid, c.uid, a.uid]);
    const g = gainsRangee(p, p.ecurie.enclos);
    expect(g[0].flair).toBeCloseTo(MONTURE.voisinage / 3);   // voisine Joueuse : un peu de chaque
    expect(g[1].robustesse).toBeCloseTo(MONTURE.voisinage);   // Docile à gauche
    expect(g[1].fougue).toBeCloseTo(MONTURE.voisinage);       // Fougueuse à droite
    // ce que la rangée annonce est ce qu'elle donne vraiment
    heure += 2 * 3600; w.step(1, NO_INPUT);
    expect(c.fougue).toBeCloseTo(2 * MONTURE.voisinage); expect(c.robustesse).toBeCloseTo(2 * MONTURE.voisinage);
  });

  it('5A : journal de l\'enclos et résumé « Pendant ton absence » ; 6B : un petit sans place attend à l\'étable', () => {
    const w = arena(), p = w.player, e = p.ecurie;
    const f = bete(w, 'docile', false), m = bete(w, 'fougueuse', true, 'Dragodinde Amande');
    for (const x of [f, m]) w.elevage({ k: 'ranger', uid: x.uid, ou: 'havre' });
    for (let i = 0; i < MONTURE.enclos - 2; i++) w.elevage({ k: 'ranger', uid: bete(w, 'curieuse').uid, ou: 'havre' });   // enclos plein
    expect(w.elevage({ k: 'accoupler', a: f.uid, b: m.uid })).toBeNull();
    w.step(1, NO_INPUT); w.drainEvents();
    const depuis = horloge(w);
    heure += 5 * 3600;
    w.step(1, NO_INPUT);
    const ev = w.drainEvents();
    expect(ev.some(x => x.k === 'enclosPlein')).toBe(true);
    expect(e.journal.some(x => x.k === 'naissance')).toBe(true);
    expect(e.journal.some(x => x.k === 'traits')).toBe(true);
    expect(e.nouvelles).toBeGreaterThan(0);
    const r = resumeAbsence(e, depuis, horloge(w))!;
    expect(r.titre).toMatch(/Pendant ton absence · 5 h/);
    expect(r.lignes.join(' ')).toMatch(/petit/);
    expect(r.lignes.join(' ')).toMatch(/Enclos plein/);
    expect(r.tchat).toMatch(/naissance/);
    // 7B : les petits connaissent leurs parents et grands-parents
    const petit = e.montures.find(x => x.parents)!;
    expect(petit.parentsNoms).toEqual([f.nom, m.nom]);
    expect(petit.grands).toHaveLength(2);
    // sauvegarde : le journal et le début de l'absence sont relus
    const relue = lireEcurie(JSON.parse(JSON.stringify(e)));
    expect(relue.journal.length).toBe(e.journal.length);
    expect(relue.depuis).toBe(e.vuA);
    expect(w.elevage({ k: 'lu' })).toBeNull();
    expect(e.nouvelles).toBe(0);
  });

  it('9B : la Mangeoire nourrit toute la rangée d\'un coup', () => {
    const w = arena(), p = w.player, e = p.ecurie;
    const l = [bete(w, 'docile'), bete(w, 'docile')];
    for (const x of l) w.elevage({ k: 'ranger', uid: x.uid, ou: 'havre' });
    const ble = Object.keys(ITEMS.resources).find(id => ITEMS.resources[id].name === 'Blé')!;
    p.resources[ble] = 40;
    expect(w.elevage({ k: 'mangeoire', res: ble, n: 10 })).toMatch(/Mangeoire/);
    e.objets.push('mangeoire');
    expect(w.elevage({ k: 'mangeoire', res: ble, n: 10 })).toBeNull();
    expect(p.resources[ble]).toBe(20);
    for (const x of l) expect(x.fougue).toBeGreaterThan(0);
  });
});
