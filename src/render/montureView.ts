import Phaser from 'phaser';
import { ISO } from '../sim/iso';
import type { Player } from '../sim/player';
import type { World } from '../sim/world';
import { PLANCHES, RACES, ZONES, type Famille } from '../sim/montures';
import DATA from '../data/montures.json';
import SELLES from '../data/montures_selles.json';
import { EntityView } from './entityView';
import { v } from './assetUrl';
import { auPixel } from './pixel';
import { teindre } from './teinteFamilier';

/** Montures de la 0.7 (17A, 17C) : la planche grise officielle de la famille (mont_639 Dragodinde, mont_3588 Muldo,
 *  tools/extraction/montures_export.py), teinte aux couleurs officielles de la race grâce à sa carte des zones,
 *  dessinée sous chaque joueur monté.
 *  Cavalier comme Dofus 3 (tools/extraction/cavalier_export.py) : le perso joue la pose assise officielle (squelette 2,
 *  AnimCavalier_1/_5) posée sur le nœud officiel `carried_2_0` de la monture, qui suit chaque image de son animation.
 *  La planche est coupée à ce nœud : `mont_639` passe sous le cavalier, `mont_639_dessus` devant (cou et tête de face, queue de dos). */

/** Échelle des planches de monture (SCALE de montures_export.py) et d'une unité du squelette à l'écran :
 *  la même que le perso (PersoVivant.ECHELLE 0,7 x échelle 0,82 des looks des classes), puis la taille officielle (TAILLE). */
const PLANCHE_ECHELLE = 2.8;
export const UNITE = 0.7 * 0.82;
export const ECHELLE_MONTURE = UNITE / PLANCHE_ECHELLE;
/** Taille officielle de la monture par rapport au perso : échelle du look de la monture (table mounts : « {639|…|120} »,
 *  Muldo « {3588|…|115} ») sur celle du perso (table breeds : Iop « {1|80||55} »). Le cavalier garde sa taille. */
const TAILLE: Record<Famille, number> = { dragodinde: 120 / 55, muldo: 115 / 55 };
const DESSUS = (DATA as { zonesDessus?: Partial<Record<Famille, string>> }).zonesDessus ?? {};
type Selles = Record<Famille, Record<string, [number, number][]>>;
const S = SELLES as unknown as Selles;

/** Image de la monture et place du cavalier (décalage à l'écran depuis le pied de la monture) à cet instant.
 *  Calcul partagé par MontureView (la monture) et EntityView (le cavalier) : les deux tombent sur la même image. */
export interface Pose { famille: Famille; anim: string; idx: number; flip: boolean; o: 1 | 5; dx: number; dy: number }
export function pose(race: string, anim: string, facing: number, t: number): Pose | null {
  const r = RACES[race];
  if (!r) return null;
  const fd = ISO.toScreen(Math.cos(facing), Math.sin(facing)), back = fd.y < -0.05, flip = back ? fd.x > 0 : fd.x < 0;
  const o = back ? 5 : 1, sel = S[r.famille] ?? {};
  const nom = anim === 'run' && sel[`AnimCourse_${o}`] ? `AnimCourse_${o}` : `AnimStatique_${o}`;
  const pts = sel[nom] ?? [[0, 45]], idx = Math.floor(t * 30) % pts.length, [ax, ay] = pts[idx];
  return { famille: r.famille, anim: nom, idx, flip, o, dx: (flip ? -ax : ax) * UNITE * TAILLE[r.famille], dy: -ay * UNITE * TAILLE[r.famille] };
}

/** Races dont la monture est prête à l'écran (ses deux moitiés et ses couleurs) : avant, le perso reste à pied (EntityView). */
export const PRETES = new Set<string>();

/** Ce que MontureView lit d'un cavalier : un joueur de la partie, ou un joueur en ligne du Bastion (14A). */
export interface Cavalier { id: number; x: number; y: number; facing: number; anim: string; montee: string; dead?: boolean }

interface Calque { sprite: Phaser.GameObjects.Sprite; cle: string }
interface Vue { dessous: Calque; dessus: Calque | null; ombre: Phaser.GameObjects.Image }

export class MontureView {
  private vues = new Map<number, Vue>();
  private demandees = new Set<string>();
  /** Début de l'attente des couleurs d'une race. */
  private attente = new Map<string, number>();

  constructor(private scene: Phaser.Scene, private charger: (atlas: string) => boolean) {}

  maj(w: World, _dt: number, visible: (p: Player) => boolean, autres: Cavalier[] = []) {
    const vus = new Set<number>();
    for (const p of [...w.players.filter(visible) as Cavalier[], ...autres]) {
      const race = p.montee, ps = race ? pose(race, p.anim, p.facing, EntityView.temps) : null;
      if (!ps || p.dead) continue;
      const planche = PLANCHES[ps.famille], pd = `${planche}_dessus`;
      // les deux moitiés et leurs couleurs d'abord : sinon une monture sans tête, ou grise, le temps du chargement
      const okD = !DESSUS[ps.famille] || this.charger(pd);
      if (!this.charger(planche) || !okD) continue;
      const cle = this.texture(planche, ZONES[ps.famille], race), cleD = DESSUS[ps.famille] ? this.texture(pd, DESSUS[ps.famille], race) : null;
      const teinte = (k: string, z?: string) => !z || k.endsWith(`_r${race}`);
      if (!teinte(cle, ZONES[ps.famille]) || (cleD && !teinte(cleD, DESSUS[ps.famille]))) {
        const t0 = this.attente.get(race) ?? this.attente.set(race, EntityView.temps).get(race)!;
        if (EntityView.temps - t0 < 3) continue;   // couleurs introuvables (hors ligne) : la planche grise après 3 s
      }
      PRETES.add(race);
      let vu = this.vues.get(p.id);
      if (!vu) { vu = { dessous: this.calque(cle), dessus: null, ombre: this.scene.add.image(0, 0, EntityView.ombre(this.scene)).setAlpha(0.28) }; this.vues.set(p.id, vu); }
      if (vu.dessous.cle !== cle) { vu.dessous.sprite.destroy(); vu.dessous = this.calque(cle); }
      if (cleD && vu.dessus?.cle !== cleD) { vu.dessus?.sprite.destroy(); vu.dessus = this.calque(cleD); }
      vus.add(p.id);
      const s = ISO.toScreen(p.x, p.y), e = ECHELLE_MONTURE * TAILLE[ps.famille], sx = ps.flip ? -e : e, image = `${ps.anim}_${ps.idx}`;
      const px = auPixel(this.scene.cameras.main, s.x, s.y);   // pile sur un pixel de l'écran, comme le perso (pixel.ts)
      // sous le cavalier (dessiné à s.y), puis ce qui passe devant lui
      for (const [c, d] of [[vu.dessous, s.y - 0.5], [cleD ? vu.dessus : null, s.y + 0.5]] as [Calque | null, number][]) {
        if (!c) continue;
        if (c.sprite.texture.has(image)) c.sprite.setFrame(image);
        c.sprite.setVisible(true).setPosition(px.x, px.y).setDepth(d).setScale(sx, e);
        if (EntityView.ambiance !== 0xffffff) c.sprite.setTint(EntityView.ambiance); else c.sprite.clearTint();
      }
      if (!cleD) vu.dessus?.sprite.setVisible(false);
      vu.ombre.setVisible(true).setPosition(s.x, s.y).setDisplaySize(40 * TAILLE[ps.famille], 18 * TAILLE[ps.famille]).setDepth(s.y - 2);
    }
    for (const [id, vu] of this.vues) if (!vus.has(id)) { vu.dessous.sprite.setVisible(false); vu.dessus?.sprite.setVisible(false); vu.ombre.setVisible(false); }
  }

  private calque(cle: string): Calque {
    const tex = this.scene.textures.get(cle), names = tex.getFrameNames();
    const meta = (tex.customData as { meta?: { cell: number[]; origin: number[] } }).meta ?? { cell: [1, 1], origin: [0.5, 0.9] };
    const sprite = this.scene.add.sprite(0, 0, cle, names[0]).setOrigin(meta.origin[0] / meta.cell[0], meta.origin[1] / meta.cell[1]);
    return { sprite, cle };
  }

  /** Copie de la planche grise teinte aux couleurs de la race (une par race), sinon la planche grise en attendant la carte. */
  private texture(planche: string, zones: string | undefined, race: string): string {
    const cle = `${planche}_r${race}`, tx = this.scene.textures;
    if (!zones) return planche;
    if (tx.exists(cle)) return cle;
    const zk = `${planche}_zones`;
    if (!tx.exists(zk)) {
      if (!this.demandees.has(zk)) {
        this.demandees.add(zk);
        // image chargée à part : ne dépend pas du chargeur de la scène (qui peut être occupé longtemps en monde ouvert)
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => { if (!tx.exists(zk)) tx.addImage(zk, img); };
        img.onerror = () => this.demandees.delete(zk);
        img.src = v(`assets/sprites/${zones}`);
      }
      return planche;
    }
    const base = tx.get(planche);
    if (base.source.length !== 1) return planche;
    const img = base.getSourceImage() as HTMLImageElement, zim = tx.get(zk).getSourceImage() as HTMLImageElement;
    if (img.width !== zim.width || img.height !== zim.height) return planche;
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const x = cv.getContext('2d', { willReadFrequently: true })!;
    try {
      x.drawImage(zim, 0, 0); const carte = x.getImageData(0, 0, cv.width, cv.height).data;
      x.clearRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0);
      const px = x.getImageData(0, 0, cv.width, cv.height);
      teindre(px.data, carte, RACES[race].teinte); x.putImageData(px, 0, 0);
    } catch { return planche; }
    const t = tx.addCanvas(cle, cv)!;
    for (const n of base.getFrameNames()) {
      const f = base.get(n), g = t.add(n, 0, f.cutX, f.cutY, f.cutWidth, f.cutHeight);
      if (g && f.trimmed) g.setTrim(f.realWidth, f.realHeight, f.x, f.y, f.width, f.height);
    }
    t.customData = base.customData;
    return cle;
  }

  destroy() { for (const vu of this.vues.values()) { vu.dessous.sprite.destroy(); vu.dessus?.sprite.destroy(); vu.ombre.destroy(); } this.vues.clear(); }
}
