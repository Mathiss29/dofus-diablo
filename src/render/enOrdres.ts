import type { World } from '../sim/world';
import { arreterPilote, demarrerPilote, ordreChasserIci } from '../sim/pilote';

/** « Diablofus en ordres » (étape 2) : le petit panneau de l'ordre en cours, et l'accueil de Ganymède au premier lancement.
 *  Il lit l'état du pilote ; les deux boutons changent l'ordre du perso (comme le panneau de test change la partie). */
const STYLE = `
#ordres-panneau { position: fixed; top: 44px; left: 50%; transform: translateX(-50%); z-index: 30; display: flex; align-items: center; gap: 12px;
  padding: 8px 14px; border-radius: 10px; background: #14161ee6; box-shadow: 0 0 0 1px #c9a35a55, 0 6px 18px #000a; font: 500 13px Lexend, Nunito, system-ui, sans-serif; color: #e8e2d4; }
#ordres-panneau b { font: 400 14px Rowdies, Lexend, sans-serif; color: #f4ead0; letter-spacing: .02em; }
#ordres-panneau .etat { color: #c9a35a; }
#ordres-panneau .bilan { color: #a7a28a; font-size: 12px; }
#ordres-panneau button { font: 400 12px Rowdies, Lexend, sans-serif; color: #12141b; background: #c9a35a; border: 0; border-radius: 6px; padding: 5px 10px; cursor: pointer; }
#ordres-panneau button.g { background: #2a2c34; color: #e8e2d4; box-shadow: inset 0 0 0 1px #c9a35a66; }
#ordres-ganymede { position: fixed; inset: 0; z-index: 45; display: grid; place-items: center; background: #0b0c10b3; }
#ordres-ganymede .carte { max-width: min(560px, 90vw); padding: 22px 26px; border-radius: 14px; background: #171a22; box-shadow: 0 0 0 1px #c9a35a66, 0 12px 40px #000c;
  font: 500 15px/1.55 Lexend, Nunito, system-ui, sans-serif; color: #e8e2d4; }
#ordres-ganymede h3 { margin: 0 0 4px; font: 400 22px Rowdies, Lexend, sans-serif; color: #f4ead0; }
#ordres-ganymede small { display: block; margin-bottom: 14px; color: #c9a35a; font: 700 11px Nunito, sans-serif; letter-spacing: .2em; text-transform: uppercase; }
#ordres-ganymede p { margin: 0 0 12px; }
#ordres-ganymede .bas { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
#ordres-ganymede .pts { color: #6f6b5c; letter-spacing: .3em; }
#ordres-ganymede button { font: 400 14px Rowdies, Lexend, sans-serif; color: #12141b; background: #c9a35a; border: 0; border-radius: 8px; padding: 8px 16px; cursor: pointer; }`;

/** Ce que Ganymède dit au premier lancement (textes à nous). */
export const GANYMEDE = [
  'Te voilà, héros. Ici, ce n\'est pas ta main qui tient l\'arme : c\'est ta parole qui guide ton personnage.',
  'Donne-lui un ordre et il s\'en charge seul. Pour commencer, il chasse les monstres autour de lui, boit ses potions et se relève s\'il tombe.',
  'Bientôt, tu pourras lui confier une file d\'ordres, régler sa façon de combattre et le laisser partir pendant ton absence. Pour l\'instant, regarde-le faire ses premiers pas dans Incarnam.',
];
const CLE_INTRO = 'diablofus.ordres.intro';

export class PanneauOrdres {
  private el: HTMLDivElement;
  private style: HTMLStyleElement;
  private intro: HTMLDivElement | null = null;
  private texte = '';

  constructor(private world: World) {
    this.style = document.createElement('style'); this.style.textContent = STYLE; document.head.appendChild(this.style);
    this.el = document.createElement('div'); this.el.id = 'ordres-panneau';
    document.body.appendChild(this.el);
    this.el.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return;
      const p = this.world.players[0];
      if (b.dataset.o === 'ici') demarrerPilote(this.world, p, ordreChasserIci(this.world, p));
      else if (b.dataset.o === 'pause') { if (p.pilote) arreterPilote(p); else demarrerPilote(this.world, p); }
      this.maj();
    });
    this.maj();
    if (!vu()) this.montrerGanymede();
  }

  /** Appelé par la scène deux fois par seconde : ne réécrit la page que si le texte change. */
  maj() {
    const p = this.world.players[0], e = p.pilote, b = e?.bilan;
    const etat = !e ? 'En pause' : p.dead ? 'À terre, se relève…' : e.cible != null ? 'Combat' : 'Cherche des monstres';
    const t = `<b>Ordre : Chasser ici</b><span class="etat">${etat}</span>`
      + (b ? `<span class="bilan">${b.tues} monstre${b.tues > 1 ? 's' : ''} · ${b.morts} mort${b.morts > 1 ? 's' : ''} · niv. ${p.level}</span>` : '')
      + '<button type="button" data-o="ici" title="Chasser sur cette carte et ses voisines">Chasser ici</button>'
      + `<button type="button" class="g" data-o="pause">${e ? 'Pause' : 'Reprendre'}</button>`;
    if (t !== this.texte) { this.texte = t; this.el.innerHTML = t; }
  }

  private montrerGanymede() {
    let i = 0;
    const d = this.intro = document.createElement('div'); d.id = 'ordres-ganymede';
    const dessiner = () => {
      d.innerHTML = `<div class="carte"><h3>Ganymède</h3><small>Diablofus en ordres</small><p>${GANYMEDE[i]}</p>
        <div class="bas"><span class="pts">${GANYMEDE.map((_, k) => (k === i ? '●' : '○')).join(' ')}</span>
        <button type="button">${i < GANYMEDE.length - 1 ? 'Suite' : 'À toi de donner les ordres'}</button></div></div>`;
    };
    d.addEventListener('click', e => {
      if (!(e.target as HTMLElement).closest('button')) return;
      if (++i < GANYMEDE.length) dessiner();
      else { try { localStorage.setItem(CLE_INTRO, '1'); } catch { /* rien */ } d.remove(); this.intro = null; }
    });
    dessiner(); document.body.appendChild(d);
  }

  detruire() { this.el.remove(); this.style.remove(); this.intro?.remove(); }
}

function vu(): boolean { try { return localStorage.getItem(CLE_INTRO) === '1'; } catch { return false; } }
