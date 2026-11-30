import Phaser from 'phaser';
import { ISO } from '../sim/iso';
import { MONTURE, OBJETS_ENCLOS, horloge, mure, type Monture } from '../sim/montures';
import type { World } from '../sim/world';
import type { WorldGrid } from '../sim/gridmap';
import type { Cavalier } from './montureView';
import { ICON_SHEET, iconFrame } from './icons';
import { EntityView } from './entityView';

/** « Enclos : 2A + 2C + 2D + 8A » : l'annexe d'enclos du Havre-Sac (vraie salle d'enclos de Dofus 3). Les montures rangées dans
 *  l'enclos du Havre-Sac s'y promènent sur les cases d'enclos officielles (dessinées par MontureView, comme une monture montée) ;
 *  survol = nom, niveau et état ; clic = la fenêtre d'élevage sur elle. Les objets du Bricoleur fabriqués sont posés dans le parc.
 *  Promenade d'affichage seulement : rien de la partie ne change ici. */
interface Bete { uid: number; x: number; y: number; vers: { x: number; y: number } | null; pause: number; facing: number }

export class EnclosVue {
  private betes = new Map<number, Bete>();
  private parc: { x: number; y: number }[] = [];
  private objets = new Map<string, { img: Phaser.GameObjects.Image; ombre: Phaser.GameObjects.Image; x: number; y: number }>();
  private bulle: Phaser.GameObjects.Text;
  /** Monture ou objet sous la souris (survol). */
  private survol: { uid?: number; objet?: string } | null = null;
  static readonly VITESSE = 150;

  constructor(scene: Phaser.Scene, private world: World) {
    const h = world.zone.open?.havreSac, wg = world.worldGrid as WorldGrid, tag = wg.world.maps[0].tag;
    const pris = new Set(Object.values(h?.objets ?? {}));
    // les objets ferment leur case et ses voisines : les montures en font le tour
    const proche = (c: number) => [...pris].some(o => { const a = wg.cellToWorld(wg.cellOf(tag, o)), b = wg.cellToWorld(wg.cellOf(tag, c)); return Math.hypot(a.x - b.x, a.y - b.y) < 95; });
    this.parc = (h?.parc ?? []).filter(c => !proche(c)).map(c => wg.cellToWorld(wg.cellOf(tag, c)));
    for (const [id, c] of Object.entries(h?.objets ?? {})) {
      const o = OBJETS_ENCLOS[id], f = o ? iconFrame(o.icone) : -1;
      if (!o || f < 0) continue;
      const q = wg.cellToWorld(wg.cellOf(tag, c)), s = ISO.toScreen(q.x, q.y);
      const ombre = scene.add.image(s.x, s.y, EntityView.ombre(scene)).setDisplaySize(70, 26).setAlpha(0.3).setDepth(s.y - 2).setVisible(false);
      const img = scene.add.image(s.x, s.y + 8, ICON_SHEET.key, f).setOrigin(0.5, 1).setScale(1.5).setDepth(s.y).setVisible(false);
      this.objets.set(id, { img, ombre, x: q.x, y: q.y });
    }
    this.bulle = scene.add.text(0, 0, '', { fontFamily: 'Lexend, Nunito, sans-serif', fontSize: '13px', color: '#f2ead6', backgroundColor: '#14130fe6',
      padding: { x: 8, y: 5 }, align: 'center', lineSpacing: 2 }).setOrigin(0.5, 1).setDepth(1e7).setVisible(false);
  }

  /** Montures de l'enclos du Havre-Sac du joueur de cet écran. */
  private montures(): Monture[] {
    const e = this.world.player.ecurie;
    return e.enclos.map(u => e.montures.find(m => m.uid === u)).filter((m): m is Monture => !!m && !m.expedition);
  }

  /** Avance la promenade et rend les montures à dessiner (MontureView). */
  maj(dt: number, ptr: { x: number; y: number } | null): Cavalier[] {
    const e = this.world.player.ecurie, l = this.montures(), out: Cavalier[] = [];
    for (const [id, o] of this.objets) { const on = e.objets.includes(id); o.img.setVisible(on).setTint(EntityView.ambiance); o.ombre.setVisible(on); }
    if (!this.parc.length) return out;
    const vus = new Set<number>();
    for (const m of l) {
      vus.add(m.uid);
      let b = this.betes.get(m.uid);
      if (!b) { const q = this.parc[Math.floor(Math.random() * this.parc.length)]; b = { uid: m.uid, x: q.x, y: q.y, vers: null, pause: Math.random() * 3, facing: Math.random() * 6.28 }; this.betes.set(m.uid, b); }
      if (b.vers) {
        const dx = b.vers.x - b.x, dy = b.vers.y - b.y, d = Math.hypot(dx, dy), pas = EnclosVue.VITESSE * dt;
        if (d <= pas) { b.x = b.vers.x; b.y = b.vers.y; b.vers = null; b.pause = 2 + Math.random() * 5; }
        else { b.x += dx / d * pas; b.y += dy / d * pas; b.facing = Math.atan2(dy, dx); }
      } else if ((b.pause -= dt) <= 0) {
        // la case suivante : pas trop loin, pour qu'elles flânent au lieu de traverser le parc d'une traite
        const pres = this.parc.filter(q => { const d = Math.hypot(q.x - b!.x, q.y - b!.y); return d > 60 && d < 420; });
        b.vers = (pres.length ? pres : this.parc)[Math.floor(Math.random() * (pres.length || this.parc.length))];
      }
      out.push({ id: -1e6 - m.uid, x: b.x, y: b.y, facing: b.facing, anim: b.vers ? 'run' : 'idle', montee: e.apparence || m.race });
    }
    for (const u of [...this.betes.keys()]) if (!vus.has(u)) this.betes.delete(u);
    this.majBulle(ptr);
    return out;
  }

  /** Ce qui est sous ce point (coordonnées du monde) : une monture de l'enclos, ou un objet posé. */
  sous(x: number, y: number): { uid?: number; objet?: string } | null {
    const s = ISO.toScreen(x, y);
    let best: { uid?: number; objet?: string } | null = null, bd = 70;
    for (const b of this.betes.values()) {
      const q = ISO.toScreen(b.x, b.y), d = Math.hypot(q.x - s.x, q.y - 40 - s.y);   // le corps est au-dessus des pieds
      if (d < bd) { bd = d; best = { uid: b.uid }; }
    }
    for (const [id, o] of this.objets) {
      if (!o.img.visible) continue;
      const q = ISO.toScreen(o.x, o.y), d = Math.hypot(q.x - s.x, q.y - 40 - s.y);
      if (d < bd) { bd = d; best = { objet: id }; }
    }
    return best;
  }

  /** 2D : nom, niveau et état au survol. */
  private majBulle(ptr: { x: number; y: number } | null) {
    const su = this.survol = ptr ? this.sous(ptr.x, ptr.y) : null;
    if (!su) { this.bulle.setVisible(false); return; }
    const e = this.world.player.ecurie, now = horloge(this.world);
    let x = 0, y = 0, txt = '';
    if (su.uid) {
      const m = e.montures.find(q => q.uid === su.uid), b = this.betes.get(su.uid);
      if (!m || !b) { this.bulle.setVisible(false); return; }
      const etat = m.gestation ? `Attend des petits (${duree(m.gestation.fin - now)})`
        : !mure(m, now) ? 'Petit' : m.portees >= MONTURE.sterile ? 'Stérile' : 'Adulte';
      txt = `${m.nom} ${m.male ? '♂' : '♀'} · niv. ${m.niveau}\n${etat}\nClic : sa fiche`;
      ({ x, y } = ISO.toScreen(b.x, b.y)); y -= 120;
    } else if (su.objet) {
      const o = OBJETS_ENCLOS[su.objet], p = this.objets.get(su.objet)!;
      txt = `${o.nom}\n${o.effet}${su.objet === 'mangeoire' ? '\nClic : nourrir toute la rangée' : ''}`;
      ({ x, y } = ISO.toScreen(p.x, p.y)); y -= 100;
    }
    this.bulle.setText(txt).setPosition(Math.round(x), Math.round(y)).setVisible(true);
  }

  get survolActif(): boolean { return !!this.survol; }

  destroy() {
    this.bulle.destroy();
    for (const o of this.objets.values()) { o.img.destroy(); o.ombre.destroy(); }
    this.objets.clear(); this.betes.clear();
  }
}

const duree = (s: number) => s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}` : `${Math.max(1, Math.ceil(s / 60))} min`;
