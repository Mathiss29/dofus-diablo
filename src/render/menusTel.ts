// « Menus téléphone : » (maquette 3, 2026-11-30, toutes les recos) : les fenêtres du jeu au doigt.
// Fenêtres en plein écran, texte plus grand et réglable (22A+22B), retour Android qui ferme (1C), pause en solo (2B, côté scène),
// sac à 6 cases par ligne qu'on pince (4A+4C), fiche dans un volet (5A), menu de l'appui long (6A), sélection multiple (7A-7C),
// comparer côte à côte (8B), toucher un emplacement filtre le sac et glisser vers le perso équipe (9A+9B),
// + maintenu et +1/+10/Max (10A+10B), sorts glissés sur l'arc et trois arcs enregistrés (11A-11C), rangement du coffre (20C),
// prix au pavé et −1 % à l'Hôtel de Vente (18C).
// Ne change la partie que par les mêmes appels que les fenêtres (équiper, cadenas, défaire, ranger, points, barre).
import type { World } from '../sim/world';
import type { Item } from '../sim/items';
import { ITEMS } from '../sim/data';
import { RARITIES } from '../sim/items';
import { rangAbo } from '../sim/boutiqueOgrines';

export interface FenetresTel {
  world: World;
  /** Redessine la fenêtre et sauve (comme après un clic du PC). */
  change(): void;
  fiche(it: Item, porte: boolean): string;
  filtrerSac(kind: string): void;
  fermer(): void;
  dire(t: string): void;
}

export const CSS_TEL = `
html.tel .dw .win{left:0 !important;top:0 !important;transform:none !important;zoom:var(--tt,1.1);width:calc(100vw / var(--tt,1.1)) !important;height:calc(100vh / var(--tt,1.1)) !important;
  max-width:none !important;max-height:none !important;border-radius:0;box-sizing:border-box;padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
html.tel .dw .win>:not(.ttl){min-height:0;overflow:auto;-webkit-overflow-scrolling:touch}
html.tel .dw .ttl .x{width:44px !important;height:34px !important;top:2px !important;right:max(6px,env(safe-area-inset-right)) !important}
html.tel .dw .win button,html.tel .dw .win select{min-height:32px}
html.tel .dw .win .tab{min-width:40px;min-height:40px}
html.tel .dw .tip{display:none !important}
html.tel .dw .bk-corps{grid-template-columns:minmax(0,1fr) 38% !important;position:relative}
html.tel .dw .bk-perso{display:none}
html.tel .dw .win.tel-essai .bk-perso{display:grid;position:absolute;inset:0;z-index:6}
html.tel .dw .bk-perso .tel-ferme{display:none}
html.tel .dw .win.tel-essai .bk-perso .tel-ferme{display:inline-block;padding:10px 16px}
html.tel .dw .bk-grille{grid-template-columns:repeat(2,minmax(0,1fr)) !important}
html.tel .dw .tel-essayer{padding:10px 14px;margin-top:6px}
html.tel .dw label.row{min-height:46px}
html.tel .dw select{min-height:40px;font-size:15px}
html.tel .dw input[type=range]{min-height:30px}
html.tel .dw input[type=checkbox]{transform:scale(1.35);margin:6px}
.tel-bandeau{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:44;display:flex;gap:14px;align-items:center;background:#14130ff2;border:1px solid #e6b85c;border-radius:12px;padding:10px 12px 10px 16px;font:14px Lexend,sans-serif;color:#efe9d6;box-shadow:0 6px 18px #000a;max-width:92vw}
.tel-bandeau b{display:block}.tel-bandeau small{color:#b5ae98;font-size:12px}
.tel-bandeau button{all:unset;cursor:pointer;padding:10px 14px;border-radius:8px;background:#2a2820;border:1px solid #6b6650;font-weight:700;white-space:nowrap}
html.tel .invitation-groupe{top:max(10px,env(safe-area-inset-top)) !important;font-size:16px !important;padding:12px 14px !important}
html.tel .invitation-groupe button{padding:12px 22px !important;font-size:16px !important}
html.tel .dw .soc .btn.mini{padding:10px 14px;font-size:14px}
html.tel .dw .soc .mbr{padding:10px;grid-template-columns:44px 1fr auto}
html.tel .dw .zaap .zl{min-height:46px;align-items:center}
html.tel .dw .zaap .zl .tel-star{font-size:20px;padding:4px 8px 4px 0;color:#9b937c}
html.tel .dw .zaap .zl .tel-star.on{color:#f2d36b}
html.tel .dw .zaap input[data-rz]{font-size:16px;padding:10px 12px}
html.tel .dw .hdv-b{padding:12px 18px;font-size:15px;border-radius:8px}
html.tel .dw .hdv-ck{padding:6px 0}
html.tel .dw .win.hdv>.ttl{flex:none}html.tel .dw .hdv aside{width:210px}
html.tel .dw .hdv-l{padding:10px 8px}
html.tel .dw .elv .xp input[type=range]{height:34px;min-width:200px}
html.tel .dw .elv .xp .bt{padding:10px 14px;font-size:15px}
html.tel .dw .aq .pm img{width:34px;height:34px}html.tel .dw .aq input{width:56px;font-size:16px}
html.tel .dw .tel-x10{padding:8px 12px}
html.tel .dw .hist.tel-replie>div:not(:first-child){display:none}
html.tel .dw .tel-ent{cursor:pointer;padding:6px 0;display:inline-block}
html.tel .dw .fob.tel-cible{outline:3px solid #d3f46f;outline-offset:3px;border-radius:6px}
.tel-fantome{position:fixed;z-index:60;pointer-events:none;width:44px;height:44px;opacity:.9;filter:drop-shadow(0 4px 8px #000)}
html.tel .dlgv .dlg{left:max(12px,env(safe-area-inset-left)) !important;right:max(12px,env(safe-area-inset-right));top:auto !important;bottom:12px;width:auto;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:end;gap:14px;max-height:calc(100vh - 40px)}
html.tel .dlgv .bul{max-height:calc(100vh - 60px);overflow:auto;font-size:15px}
html.tel .dlgv .bul::after{display:none}
html.tel .dlgv .rep{max-height:calc(100vh - 40px);overflow:auto}
html.tel .dlgv .rep .r{padding:13px 12px;font-size:15px;min-height:30px}
html.tel .dlgv .rep .r small{display:none}
html.tel .dlgv .x{font-size:24px;padding:4px 8px;right:6px;top:4px}
html.tel .dw .qi{position:relative;min-height:44px}
html.tel .dw .qi .tel-star{margin-left:auto;font-size:22px;padding:6px 10px;color:#9b937c}
html.tel .dw .qi .tel-star.on{color:#f2d36b}
html.tel .dw .ob.tel-ob{padding:8px 6px;border-radius:6px;background:#ffffff0a;margin:4px 0}
html.tel .dw .ob.tel-ob>span:first-child::after{content:'  ➜ flèche';color:#d3f46f;font-size:.85em}
html.tel .cm .corps{position:relative}
html.tel .cm .vue{touch-action:none}
html.tel .cm .panneau{display:none;position:absolute;right:0;top:0;bottom:0;z-index:3;width:min(300px,45%);font-size:14px}
html.tel .cm.tiroir .panneau{display:block}
html.tel .cm .panneau .aide{display:none}
html.tel .cm .panneau label{padding:7px 0}
html.tel .cm .zb{right:14px;top:14px;gap:10px;flex-wrap:wrap-reverse;max-height:calc(100% - 28px)}
html.tel .cm .zb span{width:48px;height:48px;font-size:24px}
html.tel .cm .zb span.mot{width:48px;padding:0;font-size:13px}
html.tel .cm .bulle{pointer-events:auto;font-size:13px;max-width:340px;left:12px !important;top:auto !important;bottom:12px;max-height:70%;overflow:auto}
html.tel .cm .bulle .aller{display:flex;gap:8px;margin-top:10px}
html.tel .cm .bulle .aller span{flex:1;text-align:center;padding:10px;border-radius:8px;background:#2a2820;border:1px solid #6b6650;font-weight:600}
html.tel .cm .bulle .aller span[data-a=y]{background:linear-gradient(#d3f46f,#a2d332);color:#1d2a06;border:0}
html.tel .dw .win.inv .body{grid-template-columns:minmax(0,47%) minmax(0,1fr) !important;height:100%;overflow:hidden}
html.tel .dw .win.inv .left{zoom:.78}
html.tel .dw .win.inv .left,html.tel .dw .win.inv .right{min-height:0;overflow:auto}
html.tel .dw .win.inv .grid{grid-template-columns:repeat(var(--cols,6),minmax(0,1fr)) !important;grid-auto-rows:calc((100cqw - (var(--cols,6) - 1) * 6px) / var(--cols,6)) !important}
html.tel .dw .win.inv .list{display:flex !important;flex-direction:column;container-type:inline-size}
html.tel .dw .win.inv .list>*{flex:none}
html.tel .dw .win.inv .foot .hint,html.tel .dw .hint:has(+ .tel-fiche-btns),html.tel .tel-volet .hint{display:none !important}
html.tel .dw .win.inv .grid{overflow:visible !important;max-height:none !important;min-height:min-content !important}
html.tel .dw .win.inv .right{grid-template-rows:auto !important;align-content:start}
html.tel .dw .win.inv .grid .cell{width:auto !important;height:auto !important}
html.tel .dw .win.inv .grid .cell.coche{outline:3px solid #d3f46f;outline-offset:-3px}
html.tel .dw .win.inv .grid .cell.vu{outline:2px solid #ffd27a;outline-offset:-2px}
html.tel .dw .win.inv .grid .cell.up::after{content:'▲';position:absolute;right:2px;top:0;color:#7ee04b;font-size:12px;text-shadow:0 1px 2px #000}
html.tel .dw .tel-volet .tl{display:flex;justify-content:space-between;gap:8px}html.tel .dw .tel-volet .tl .jt{opacity:.6;font-size:.85em}
html.tel .dw .win.inv.tel-avec-volet .body{grid-template-columns:0 minmax(0,56%) !important}html.tel .dw .win.inv.tel-avec-volet .left{visibility:hidden}
html.tel .dw .tel-volet{position:absolute;right:0;top:38px;bottom:0;width:44%;background:#1a1915f5;border-left:1px solid #4a4840;overflow:auto;padding:10px;box-sizing:border-box;z-index:5;box-shadow:-8px 0 20px #0008}
html.tel .dw .tel-volet .bt,html.tel .dw .tel-sel .bt{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
html.tel .dw .tel-volet button,html.tel .dw .tel-sel button,html.tel .dw .tel-menu button,html.tel .dw .tel-cmp button{all:unset;box-sizing:border-box;flex:1;min-width:90px;text-align:center;padding:9px 10px;border-radius:8px;background:#2a2820;border:1px solid #6b6650;font-weight:600}
html.tel .dw .tel-volet button.v,html.tel .dw .tel-sel button.v,html.tel .dw .tel-cmp button.v{background:linear-gradient(#d3f46f,#a2d332);color:#1d2a06;border:0}
html.tel .dw .tel-volet .x{position:absolute;right:6px;top:4px;font-size:20px;padding:4px 8px}
html.tel .dw .tel-menu{position:fixed;z-index:50;background:#14130ff5;border:1px solid #6b6650;border-radius:12px;padding:6px;display:grid;gap:4px;min-width:170px;box-shadow:0 8px 24px #000c}
html.tel .dw .tel-menu button{text-align:left}
html.tel .dw .tel-sel{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 0;font-size:13px}
html.tel .dw .tel-sel button{flex:none;min-width:0}
html.tel .dw .tel-sel button.on{border-color:#d3f46f;color:#d3f46f}
html.tel .dw .tel-cmp{position:absolute;inset:38px 0 0 0;background:#14130ffa;z-index:6;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:minmax(0,1fr) auto;gap:8px;padding:10px;box-sizing:border-box}
html.tel .dw .tel-cmp>div{overflow:auto;background:#24231f;border:1px solid #4a4840;border-radius:8px;padding:8px}
html.tel .dw .tel-cmp h5{margin:0 0 4px;color:#cfc8b0;font-size:12px;text-transform:uppercase}
html.tel .dw .tel-cmp .bt{grid-column:1/-1;display:flex;gap:8px}
html.tel .dw .win.car .tel-plus{display:flex;gap:3px;margin-left:4px}
html.tel .dw .win.car .tel-plus button{all:unset;padding:2px 6px;border-radius:5px;background:#e8e2d2;color:#1b1a16;font:700 11px Lexend,sans-serif;min-height:0}
html.tel .dw .win.car .crow{grid-template-columns:1.1fr .45fr 1.4fr .7fr !important}
html.tel .dw .win.car .cdist button{width:32px !important;height:32px !important}
html.tel .dw .win.sorts .sb{height:auto !important;min-height:100%;grid-template-rows:auto auto auto !important;overflow:visible}
html.tel .dw .win.sorts .ls,html.tel .dw .win.sorts .fi{max-height:none !important;overflow:visible !important}
html.tel .dw .win.sorts .bb{position:sticky;bottom:0;z-index:2;background:#24231f;box-shadow:0 -6px 12px #0008}
html.tel .dw .win.sorts .tel-arcs{grid-column:1/-1;display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:4px 0}
html.tel .dw .win.sorts .tel-arcs button{all:unset;padding:6px 10px;border-radius:8px;background:#2a2820;border:1px solid #6b6650;font-weight:600;font-size:12px}
html.tel .dw .win.sorts .tel-arcs button.on{border-color:#d3f46f;color:#d3f46f}
html.tel .dw .tel-fantome{position:fixed;z-index:60;width:52px;height:52px;border-radius:10px;pointer-events:none;background-size:contain;background-repeat:no-repeat;background-position:center;transform:translate(-50%,-50%);opacity:.85;filter:drop-shadow(0 4px 8px #000)}
html.tel .dw [data-slot].drop,html.tel .dw .perso.drop{outline:3px solid #d3f46f}
html.tel .dw .tel-rangement{display:flex;gap:6px;flex-wrap:wrap;padding:6px 8px}
html.tel .dw .tel-rangement button{all:unset;padding:8px 10px;border-radius:8px;background:#2a2820;border:1px solid #6b6650;font-weight:600;font-size:12px}
html.tel .dlg .rep,html.tel .dlg .reps button{min-height:40px}
`;

const CLE_COLS = 'diablofus.tel.colonnes', CLE_ARCS = 'diablofus.tel.arcs';
const lire = <T>(k: string, d: T): T => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) as T : d; } catch { return d; } };
const ecrire = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* rien */ } };

export class MenusTel {
  private vu: number | null = null;
  private selection: Set<number> | null = null;
  private cols = Math.max(6, Math.min(10, lire(CLE_COLS, 6)));
  constructor(private f: FenetresTel) {}

  /** Appelé après chaque dessin d'une fenêtre. */
  apres(mode: string, w: HTMLElement) {
    this.champs(w);
    if (mode === 'inv') this.sac(w);
    else if (mode === 'car') this.caracs(w);
    else if (mode === 'sorts') this.sorts(w);
    else if (mode === 'coffre') this.coffre(w);
    else if (mode === 'hdv') this.hdv(w);
    else if (mode === 'quetes') this.quetes(w);
    else if (mode === 'forge') this.forge(w);
    else if (mode === 'zaap') this.zaap(w);
    else if (mode === 'boutique') this.boutique(w);
    this.plusDix(w);
  }

  // ---------- Zaap (« Menus suite » 6A+6B : grandes lignes, favoris et derniers en haut) ----------
  private lireListe(cle: string): string[] { try { const l = JSON.parse(localStorage.getItem(cle) ?? '[]'); return Array.isArray(l) ? l.filter(x => typeof x === 'string') : []; } catch { return []; } }
  private ecrireListe(cle: string, l: string[]) { try { localStorage.setItem(cle, JSON.stringify(l)); } catch { /* pas de stockage */ } }
  private zaap(w: HTMLElement) {
    const FAV = 'diablofus.tel.zaaps.favoris', DER = 'diablofus.tel.zaaps.derniers';
    const fav = this.lireListe(FAV), der = this.lireListe(DER), liste = w.querySelector<HTMLElement>('.zls'); if (!liste) return;
    const lignes = Array.from(liste.querySelectorAll<HTMLElement>('.zl[data-zaap]'));
    for (const l of lignes) {
      const k = l.dataset.q!;
      const st = document.createElement('span'); st.className = `tel-star${fav.includes(k) ? ' on' : ''}`; st.textContent = fav.includes(k) ? '★' : '☆';
      st.addEventListener('click', e => { e.stopPropagation(); const f = this.lireListe(FAV); this.ecrireListe(FAV, f.includes(k) ? f.filter(x => x !== k) : [...f, k]); this.f.change(); });
      l.querySelector('.t')?.prepend(st);
      l.addEventListener('click', () => this.ecrireListe(DER, [k, ...this.lireListe(DER).filter(x => x !== k)].slice(0, 3)), true);
    }
    const haut = [...fav, ...der.filter(k => !fav.includes(k))].map(k => lignes.find(l => l.dataset.q === k)).filter((l): l is HTMLElement => !!l);
    if (!haut.length) return;
    const g = document.createElement('div'); g.className = 'zg'; g.textContent = 'Favoris et derniers';
    const copies = haut.map(l => { const c = l.cloneNode(true) as HTMLElement; c.classList.add('tel-copie'); c.addEventListener('click', e => { if ((e.target as HTMLElement).closest('.tel-star')) return; l.click(); }); return c; });
    liste.prepend(g, ...copies);
  }

  // ---------- Boutique (10A cartes en deux colonnes, 10B « Essayer sur moi » : le perso en grand) ----------
  private essai = false;
  private boutique(w: HTMLElement) {
    const fiche = w.querySelector<HTMLElement>('.bk-fiche'), perso = w.querySelector<HTMLElement>('.bk-perso');
    w.classList.toggle('tel-essai', this.essai && !!perso);
    if (perso && !perso.querySelector('.tel-ferme')) {
      const x = document.createElement('span'); x.className = 'btn tel-ferme'; x.textContent = 'Retour aux articles';
      x.addEventListener('click', () => { this.essai = false; w.classList.remove('tel-essai'); });
      perso.appendChild(x);
    }
    if (fiche && perso && !fiche.querySelector('.tel-essayer')) {
      const b = document.createElement('span'); b.className = 'btn tel-essayer'; b.textContent = '⟲ Essayer sur moi';
      b.addEventListener('click', () => { this.essai = true; w.classList.add('tel-essai'); });
      fiche.appendChild(b);
    }
  }

  /** 21A : Fabriquer ×1, ×10, Max : un bouton +10 à côté du + de la quantité. */
  private plusDix(w: HTMLElement) {
    const plus = w.querySelector<HTMLElement>('[data-aq="1"]'), champ = w.querySelector<HTMLInputElement>('[data-aqv]');
    if (!plus || !champ || w.querySelector('.tel-x10')) return;
    const b = document.createElement('span'); b.className = 'btn tel-x10'; b.textContent = '+10';
    b.addEventListener('click', () => { champ.value = String(Math.floor(+champ.value || 1) + 10); champ.dispatchEvent(new Event('change', { bubbles: true })); });
    plus.insertAdjacentElement('afterend', b);
  }

  // ---------- Forgemagie (17A glisser la rune sur l'objet, 17C historique replié) ----------
  private histoOuvert = false;
  private forge(w: HTMLElement) {
    const h = w.querySelector<HTMLElement>('.hist'), ent = h?.previousElementSibling as HTMLElement | null;
    if (h && ent?.classList.contains('ent')) {
      h.classList.toggle('tel-replie', !this.histoOuvert);
      ent.textContent = `Historique ${this.histoOuvert ? '▴' : '▾'}`; ent.classList.add('tel-ent');
      ent.addEventListener('click', () => { this.histoOuvert = !this.histoOuvert; h.classList.toggle('tel-replie', !this.histoOuvert); ent.textContent = `Historique ${this.histoOuvert ? '▴' : '▾'}`; });
    }
    const cible = w.querySelector<HTMLElement>('.fob'); if (!cible) return;
    w.querySelectorAll<HTMLElement>('[data-frune]').forEach(r => {
      r.style.touchAction = 'none';
      r.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'touch' || r.classList.contains('off')) return;
        const x0 = e.clientX, y0 = e.clientY; let fant: HTMLElement | null = null;
        const bouge = (m: PointerEvent) => {
          if (!fant && Math.hypot(m.clientX - x0, m.clientY - y0) < 12) return;
          if (!fant) { fant = r.cloneNode(true) as HTMLElement; fant.className += ' tel-fantome'; document.body.appendChild(fant); }
          fant.style.left = `${m.clientX - 22}px`; fant.style.top = `${m.clientY - 22}px`;
          cible.classList.toggle('tel-cible', this.dans(cible, m));
        };
        const fin = (u: PointerEvent) => {
          removeEventListener('pointermove', bouge); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin);
          cible.classList.remove('tel-cible');
          if (!fant) return; fant.remove();
          if (u.type !== 'pointerup' || !this.dans(cible, u)) return;
          r.click();   // choisit la rune (ou la passe tout de suite en mode avancé)
          requestAnimationFrame(() => { const doc = r.ownerDocument; doc.querySelector<HTMLElement>('.dw [data-fusionner]:not(.off)')?.click(); });
        };
        addEventListener('pointermove', bouge); addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
      });
    });
  }
  private dans(el: HTMLElement, e: PointerEvent) { const b = el.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; }

  // ---------- Écrire (« Menus suite » 15A+15B) : le champ reste au-dessus du clavier, suggestions dès 2 lettres ----------
  private champs(w: HTMLElement) {
    w.querySelectorAll<HTMLInputElement>('input[type=text],input:not([type]),input[type=search]').forEach(i => {
      if (i.dataset.tel) return; i.dataset.tel = '1';
      i.enterKeyHint = 'search';
      i.addEventListener('focus', () => setTimeout(() => i.scrollIntoView({ block: 'center' }), 300));
      // 15B : suggestions tirées de ce que la fenêtre montre déjà (noms d'objets, de monstres, de lieux)
      const id = `tel-sug-${Math.random().toString(36).slice(2, 8)}`;
      const dl = document.createElement('datalist'); dl.id = id; i.setAttribute('list', id); i.insertAdjacentElement('afterend', dl);
      i.addEventListener('input', () => {
        const q = i.value.trim().toLowerCase();
        if (q.length < 2) { dl.innerHTML = ''; return; }
        const noms = new Set<string>();
        for (const e of Array.from(w.querySelectorAll<HTMLElement>('b, .hdv-n b, [data-nom], h4, .t b'))) {
          const t = (e.dataset.nom ?? e.textContent ?? '').trim();
          if (t.length > 2 && t.length < 50 && t.toLowerCase().includes(q)) noms.add(t);
          if (noms.size >= 8) break;
        }
        dl.innerHTML = [...noms].map(n => `<option value="${n.replace(/"/g, '&quot;')}">`).join('');
      });
    });
  }

  // ---------- Quêtes (14B ★ Suivie, 14C objectif = flèche) ----------
  private quetes(w: HTMLElement) {
    const Q = this.f.world.quetes; if (!Q) return;
    w.querySelectorAll<HTMLElement>('.qi[data-q]').forEach(e => {
      const id = e.dataset.q!; if (!Q.enCours.some(c => c.id === id)) return;
      e.querySelector('.pin')?.remove();
      const st = document.createElement('span'); st.className = `tel-star${Q.suivie === id ? ' on' : ''}`; st.textContent = Q.suivie === id ? '★' : '☆';
      st.addEventListener('click', ev => { ev.stopPropagation(); Q.suivie = id; this.f.change(); });
      e.appendChild(st);
    });
    const vue = w.querySelector<HTMLElement>('.qi.on')?.dataset.q;
    const b = w.querySelector<HTMLElement>('[data-suivre]');
    if (b) b.textContent = vue && Q.suivie === vue ? '★ Suivie' : '☆ Suivre';
    if (!vue || !Q.enCours.some(c => c.id === vue)) return;
    w.querySelectorAll<HTMLElement>('.et.cur .ob:not(.ok)').forEach(o => {
      o.classList.add('tel-ob');
      o.addEventListener('click', () => { Q.suivie = vue; this.f.fermer(); this.f.dire('La flèche te guide vers l\'objectif'); });
    });
  }

  // ---------- Sac ----------
  private sac(w: HTMLElement) {
    const world = this.f.world, p = world.player, grille = w.querySelector<HTMLElement>('.grid');
    if (!grille) return;
    grille.style.setProperty('--cols', String(this.cols));
    // 4C : pincer la grille change le nombre de cases par ligne (6 à 10), retenu
    const doigts = new Map<number, { x: number; y: number }>(); let d0 = 0, c0 = this.cols;
    grille.addEventListener('pointerdown', e => { doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (doigts.size === 2) { const [a, b] = [...doigts.values()]; d0 = Math.hypot(a.x - b.x, a.y - b.y); c0 = this.cols; } });
    grille.addEventListener('pointermove', e => {
      if (!doigts.has(e.pointerId)) return; doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (doigts.size !== 2 || !d0) return;
      const [a, b] = [...doigts.values()], n = Math.max(6, Math.min(10, Math.round(c0 / (Math.hypot(a.x - b.x, a.y - b.y) / d0))));
      if (n !== this.cols) { this.cols = n; grille.style.setProperty('--cols', String(n)); ecrire(CLE_COLS, n); }
    });
    const fin = (e: PointerEvent) => { doigts.delete(e.pointerId); if (doigts.size < 2) d0 = 0; };
    grille.addEventListener('pointerup', fin); grille.addEventListener('pointercancel', fin);
    grille.style.touchAction = 'pan-y';
    // 7A + 7C : barre de sélection au-dessus de la grille
    const barre = document.createElement('div'); barre.className = 'tel-sel';
    const sel = this.selection;
    barre.innerHTML = sel
      ? `<b>${sel.size} choisi${sel.size > 1 ? 's' : ''}</b><button data-t="communs">Tous les Communs</button><button data-t="sauf">Tout sauf 🔒</button><button data-t="rien">Aucun</button>
         ${rangAbo(p.abo) ? '<button data-t="defaire">Défaire</button>' : ''}${world.presCoffre ? '<button data-t="coffre">Au coffre</button>' : ''}<button data-t="cadenas">Cadenas</button><button class="v" data-t="fin">Terminé</button>`
      : '<button data-t="choisir">Sélectionner</button>';
    grille.parentElement!.insertBefore(barre, grille);
    barre.addEventListener('click', e => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-t]')?.dataset.t; if (!t) return;
      const uids = () => Array.from(grille.querySelectorAll<HTMLElement>('[data-uid]')).map(c => +c.dataset.uid!);
      const s = this.selection ?? new Set<number>();
      if (t === 'choisir') this.selection = new Set();
      else if (t === 'fin') this.selection = null;
      else if (t === 'rien') s.clear();
      else if (t === 'communs') for (const u of uids()) { if (p.bag.find(b => b.uid === u)?.rarity === 'commun') s.add(u); }
      else if (t === 'sauf') for (const u of uids()) { if (!p.bag.find(b => b.uid === u)?.cadenas) s.add(u); }
      else if (t === 'cadenas') { for (const u of s) world.cadenas(u); s.clear(); }
      else if (t === 'defaire') { let n = 0; for (const u of [...s]) if (world.briserObjet(u)) n++; this.f.dire(`${n} objet${n > 1 ? 's' : ''} défait${n > 1 ? 's' : ''}`); s.clear(); }
      else if (t === 'coffre') { let n = 0; for (const u of [...s]) if (this.auCoffre(u)) n++; this.f.dire(`${n} objet${n > 1 ? 's' : ''} au coffre`); s.clear(); }
      this.f.change();
    });
    const cases = Array.from(grille.querySelectorAll<HTMLElement>('[data-uid]'));
    for (const c of cases) {
      const uid = +c.dataset.uid!;
      if (sel?.has(uid)) c.classList.add('coche');
      if (uid === this.vu) c.classList.add('vu');
    }
    // 7B : en sélection, glisser coche toute une rangée ; sinon toucher = fiche (5A), appui long = menu (6A), glisser vers le perso = équiper (9B)
    let glisse: { uid: number; x0: number; y0: number; fantome: HTMLElement | null } | null = null, appui = 0;
    grille.addEventListener('pointerdown', e => {
      const c = (e.target as HTMLElement).closest<HTMLElement>('[data-uid]'); if (!c || doigts.size > 1) return;
      const uid = +c.dataset.uid!;
      if (this.selection) { const s = this.selection, on = !s.has(uid); if (on) s.add(uid); else s.delete(uid); c.classList.toggle('coche', on); glisse = { uid: on ? 1 : 0, x0: -1, y0: -1, fantome: null }; barre.querySelector('b')!.textContent = `${s.size} choisi${s.size > 1 ? 's' : ''}`; return; }
      glisse = { uid, x0: e.clientX, y0: e.clientY, fantome: null };
      clearTimeout(appui);
      appui = window.setTimeout(() => { if (glisse && !glisse.fantome) { const g = glisse; glisse = null; this.menu(uid, g.x0, g.y0, w); navigator.vibrate?.(15); } }, 480);
    });
    grille.addEventListener('pointermove', e => {
      if (!glisse) return;
      if (this.selection) {
        const c = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-uid]'); if (!c) return;
        const u = +c.dataset.uid!, s = this.selection; if (glisse.uid) s.add(u); else s.delete(u); c.classList.toggle('coche', !!glisse.uid);
        barre.querySelector('b')!.textContent = `${s.size} choisi${s.size > 1 ? 's' : ''}`;
        return;
      }
      if (!glisse.fantome && Math.hypot(e.clientX - glisse.x0, e.clientY - glisse.y0) > 18 && Math.abs(e.clientX - glisse.x0) > Math.abs(e.clientY - glisse.y0)) {
        clearTimeout(appui);
        const ic = w.querySelector<HTMLElement>(`[data-uid="${glisse.uid}"] .ic`);
        const fa = glisse.fantome = document.createElement('div'); fa.className = 'tel-fantome'; fa.style.backgroundImage = ic?.style.backgroundImage ?? ''; w.appendChild(fa);
        grille.setPointerCapture(e.pointerId);
      }
      if (glisse.fantome) {
        glisse.fantome.style.left = `${e.clientX}px`; glisse.fantome.style.top = `${e.clientY}px`;
        const perso = w.querySelector('.perso'), r = perso?.getBoundingClientRect();
        perso?.classList.toggle('drop', !!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
      } else if (Math.hypot(e.clientX - glisse.x0, e.clientY - glisse.y0) > 12) clearTimeout(appui);
    });
    const lacher = (e: PointerEvent, annule: boolean) => {
      clearTimeout(appui);
      const g = glisse; glisse = null; if (!g || this.selection) return;
      if (g.fantome) {
        g.fantome.remove();
        const perso = w.querySelector('.perso'); perso?.classList.remove('drop');
        const r = perso?.getBoundingClientRect();
        if (!annule && r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { if (!p.equip(g.uid)) this.f.dire('Impossible d\'équiper cet objet'); this.f.change(); }
        return;
      }
      if (!annule && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 12) { this.vu = g.uid; this.volet(w); for (const c of cases) c.classList.toggle('vu', +c.dataset.uid! === g.uid); }
    };
    grille.addEventListener('pointerup', e => lacher(e, false)); grille.addEventListener('pointercancel', e => lacher(e, true));
    // l'appui long du navigateur (menu contextuel) n'équipe plus tout de suite : notre menu le remplace
    grille.addEventListener('contextmenu', e => { e.preventDefault(); e.stopImmediatePropagation(); }, true);
    grille.addEventListener('dblclick', e => { e.stopImmediatePropagation(); }, true);
    // 9A : toucher un emplacement du perso filtre le sac sur lui
    w.querySelectorAll<HTMLElement>('.perso [data-slot]').forEach(e => {
      e.addEventListener('contextmenu', ev => { ev.preventDefault(); ev.stopImmediatePropagation(); }, true);
      e.addEventListener('click', () => this.f.filtrerSac(e.dataset.slot!.replace(/\d+$/, '')));
    });
    if (this.vu != null && p.bag.some(b => b.uid === this.vu)) this.volet(w);
  }
  private auCoffre(uid: number): boolean {
    const w = this.f.world, l = w.coffre.onglets;
    for (let i = 0; i < l.length; i++) if (w.deposer(uid, i)) return true;
    return false;
  }
  /** 5A : la fiche de l'objet touché dans un volet à droite, qui reste ouvert d'une case à l'autre. */
  private volet(w: HTMLElement) {
    const p = this.f.world.player, it = p.bag.find(b => b.uid === this.vu);
    w.querySelector('.tel-volet')?.remove();
    w.classList.toggle('tel-avec-volet', !!it);
    if (!it) return;
    const v = document.createElement('div'); v.className = 'tel-volet';
    const equipable = !!ITEMS.equipment[it.id], slot = p.slotFor(it), cur = slot ? p.equipment[slot] : undefined;
    v.innerHTML = `<span class="x" data-v="x">✕</span>${this.f.fiche(it, false)}<div class="bt">${equipable ? '<button class="v" data-v="eq">Équiper</button>' : ''}${cur ? '<button data-v="cmp">Comparer</button>' : ''}
      <button data-v="cad">${it.cadenas ? 'Ôter le cadenas' : 'Cadenas'}</button></div>`;
    v.addEventListener('click', e => {
      const a = (e.target as HTMLElement).closest<HTMLElement>('[data-v]')?.dataset.v; if (!a) return;
      if (a === 'x') { this.vu = null; v.remove(); w.classList.remove('tel-avec-volet'); return; }
      this.action(a, it.uid, w);
    });
    w.appendChild(v);
  }
  private action(a: string, uid: number, w: HTMLElement) {
    const world = this.f.world, p = world.player;
    if (a === 'eq') { if (!p.equip(uid)) this.f.dire('Impossible d\'équiper cet objet'); this.vu = null; }
    else if (a === 'cad') world.cadenas(uid);
    else if (a === 'def') { if (!world.briserObjet(uid)) this.f.dire('Impossible de défaire cet objet'); this.vu = null; }
    else if (a === 'cof') { if (!this.auCoffre(uid)) this.f.dire('Coffre trop loin ou plein'); this.vu = null; }
    else if (a === 'cmp') { this.comparer(uid, w); return; }
    else if (a === 'fiche') { this.vu = uid; }
    this.f.change();
  }
  /** 6A : menu de l'appui long, près du doigt. */
  private menu(uid: number, x: number, y: number, w: HTMLElement) {
    w.querySelector('.tel-menu')?.remove();
    const world = this.f.world, p = world.player, it = p.bag.find(b => b.uid === uid); if (!it) return;
    const d = ITEMS.equipment[it.id], slot = d ? p.slotFor(it) : null;
    const l: [string, string][] = [['fiche', 'Voir la fiche']];
    if (d) l.push(['eq', 'Équiper']);
    if (slot && p.equipment[slot]) l.push(['cmp', 'Comparer']);
    l.push(['cad', it.cadenas ? 'Ôter le cadenas' : 'Cadenas']);
    if (world.presCoffre) l.push(['cof', 'Ranger au coffre']);
    if (d && rangAbo(p.abo) && !it.cadenas) l.push(['def', 'Défaire (runes)']);
    const m = document.createElement('div'); m.className = 'tel-menu';
    m.innerHTML = l.map(([k, n]) => `<button data-m="${k}">${n}</button>`).join('');
    m.style.left = `${Math.min(innerWidth - 190, Math.max(6, x - 20))}px`; m.style.top = `${Math.min(innerHeight - 50 * l.length - 10, Math.max(6, y - 10))}px`;
    w.appendChild(m);
    const fermer = (e: Event) => { if (!m.contains(e.target as Node)) { m.remove(); document.removeEventListener('pointerdown', fermer, true); } };
    setTimeout(() => document.addEventListener('pointerdown', fermer, true));
    m.addEventListener('click', e => {
      const k = (e.target as HTMLElement).closest<HTMLElement>('[data-m]')?.dataset.m; if (!k) return;
      m.remove(); document.removeEventListener('pointerdown', fermer, true);
      this.action(k, uid, w);
    });
  }
  /** 8B : l'objet porté et le nouveau en deux colonnes, puis Équiper ou Garder. */
  private comparer(uid: number, w: HTMLElement) {
    const p = this.f.world.player, it = p.bag.find(b => b.uid === uid), slot = it && p.slotFor(it), cur = slot ? p.equipment[slot] : undefined;
    if (!it || !cur) return;
    w.querySelector('.tel-cmp')?.remove();
    const c = document.createElement('div'); c.className = 'tel-cmp';
    c.innerHTML = `<div><h5>Tu portes</h5>${this.f.fiche(cur, true)}</div><div><h5>Nouveau</h5>${this.f.fiche(it, false)}</div>
      <div class="bt"><button data-c="garder">Garder le mien</button><button class="v" data-c="eq">Équiper le nouveau</button></div>`;
    c.addEventListener('click', e => {
      const k = (e.target as HTMLElement).closest<HTMLElement>('[data-c]')?.dataset.c; if (!k) return;
      c.remove(); if (k === 'eq') this.action('eq', uid, w);
    });
    w.appendChild(c);
  }

  // ---------- Caractéristiques (10A + 10B) ----------
  private caracs(w: HTMLElement) {
    const p = this.f.world.player;
    w.querySelectorAll<HTMLElement>('[data-plus]').forEach(b => {
      const k = b.dataset.plus!;
      // + maintenu : des points de plus en plus vite
      let t = 0, n = 0;
      const pas = () => { if (p.points <= 0) return arret(); b.click(); n++; t = window.setTimeout(pas, Math.max(40, 260 - n * 30)); };
      const arret = () => { clearTimeout(t); t = 0; };
      b.addEventListener('pointerdown', () => { n = 0; t = window.setTimeout(pas, 380); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, arret);
      const cdist = b.parentElement; if (!cdist || cdist.querySelector('.tel-plus')) return;
      const x = document.createElement('span'); x.className = 'tel-plus';
      x.innerHTML = '<button data-n="10">+10</button><button data-n="max">Max</button>';
      x.addEventListener('click', e => {
        const q = (e.target as HTMLElement).closest<HTMLElement>('[data-n]')?.dataset.n; if (!q) return;
        e.stopPropagation();
        const st = k as Parameters<typeof p.spendPoint>[0];
        p.spendPoint(st, q === 'max' ? p.points : Math.min(10, p.points)); this.f.change();
      });
      cdist.appendChild(x);
    });
  }

  // ---------- Sorts (11A-11C) ----------
  private sorts(w: HTMLElement) {
    const p = this.f.world.player;
    // 11A : glisser un sort (au doigt, le glisser-déposer du navigateur ne marche pas) sur une case de la barre
    w.querySelectorAll<HTMLElement>('[data-drag]').forEach(e => {
      e.addEventListener('pointerdown', ev => {
        const id = e.dataset.drag!, x0 = ev.clientX, y0 = ev.clientY; let fa: HTMLElement | null = null;
        const bouge = (m: PointerEvent) => {
          if (!fa && Math.hypot(m.clientX - x0, m.clientY - y0) > 14) {
            fa = document.createElement('div'); fa.className = 'tel-fantome';
            const img = e.querySelector('img') as HTMLImageElement | null; fa.style.backgroundImage = img ? `url(${img.src})` : getComputedStyle(e).backgroundImage; w.appendChild(fa);
          }
          if (!fa) return;
          fa.style.left = `${m.clientX}px`; fa.style.top = `${m.clientY}px`;
          w.querySelectorAll('[data-slot]').forEach(s => s.classList.remove('drop'));
          (document.elementFromPoint(m.clientX, m.clientY) as HTMLElement | null)?.closest('[data-slot]')?.classList.add('drop');
        };
        const fin = (m: PointerEvent) => {
          window.removeEventListener('pointermove', bouge); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin);
          if (!fa) return;
          fa.remove();
          const s = (document.elementFromPoint(m.clientX, m.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-slot]');
          w.querySelectorAll('[data-slot]').forEach(x => x.classList.remove('drop'));
          if (s && p.assign(+s.dataset.slot!, id)) this.f.change();
        };
        window.addEventListener('pointermove', bouge); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
      });
    });
    // 11C : trois arcs enregistrés (Chasse, Donjon, Boss) : toucher = mettre, appui long = enregistrer la barre actuelle
    const bb = w.querySelector('.bb'); if (!bb) return;
    const cle = `${CLE_ARCS}.${p.cls.name}`, arcs = lire<(string | null)[][]>(cle, []);
    const d = document.createElement('div'); d.className = 'tel-arcs';
    const NOMS = ['Chasse', 'Donjon', 'Boss'], egal = (a?: (string | null)[]) => !!a && a.length === p.bar.length && a.every((x, i) => x === p.bar[i]);
    d.innerHTML = `<span>Arcs :</span>${NOMS.map((n, i) => `<button data-arc="${i}" class="${egal(arcs[i]) ? 'on' : ''}">${n}${arcs[i] ? '' : ' (vide)'}</button>`).join('')}<small style="color:#8e8a78">Toucher : mettre · appui long : enregistrer la barre</small>`;
    bb.parentElement!.insertBefore(d, bb);
    d.querySelectorAll<HTMLElement>('[data-arc]').forEach(b => {
      const i = +b.dataset.arc!; let t = 0, long = false;
      b.addEventListener('pointerdown', () => { long = false; t = window.setTimeout(() => { long = true; arcs[i] = [...p.bar]; ecrire(cle, arcs); this.f.dire(`Arc « ${NOMS[i]} » enregistré`); this.f.change(); }, 550); });
      b.addEventListener('pointerup', () => {
        clearTimeout(t); if (long) return;
        const a = arcs[i]; if (!a) { arcs[i] = [...p.bar]; ecrire(cle, arcs); this.f.dire(`Arc « ${NOMS[i]} » enregistré`); this.f.change(); return; }
        a.forEach((k, j) => { if (j < p.bar.length && p.bar[j] !== k) p.assign(j, k); });
        this.f.dire(`Arc « ${NOMS[i]} »`); this.f.change();
      });
      b.addEventListener('pointercancel', () => clearTimeout(t));
    });
  }

  // ---------- Coffre (20C) ----------
  private coffre(w: HTMLElement) {
    const world = this.f.world, p = world.player;
    if (!world.presCoffre || w.querySelector('.tel-rangement')) return;
    const d = document.createElement('div'); d.className = 'tel-rangement';
    d.innerHTML = '<button data-r="tout">Tout ranger sauf 🔒</button><button data-r="rares">Ranger les Rares et plus</button>';
    d.addEventListener('click', e => {
      const r = (e.target as HTMLElement).closest<HTMLElement>('[data-r]')?.dataset.r; if (!r) return;
      const l = p.bag.filter(it => !it.cadenas && ITEMS.equipment[it.id] && (r === 'tout' || RARITIES.indexOf(it.rarity) >= RARITIES.indexOf('rare')));
      let n = 0; for (const it of l) if (this.auCoffre(it.uid)) n++;
      this.f.dire(n ? `${n} objet${n > 1 ? 's' : ''} rangé${n > 1 ? 's' : ''}` : 'Rien à ranger (ou coffre plein)'); this.f.change();
    });
    w.querySelector('.ttl')?.insertAdjacentElement('afterend', d);
  }

  // ---------- Hôtel de Vente (18C) : pavé de chiffres et −1 % ----------
  private hdv(w: HTMLElement) {
    w.querySelectorAll<HTMLInputElement>('input[type=number],input[data-prix]').forEach(i => {
      i.inputMode = 'numeric';
      if (i.dataset.telMoins || !/prix/i.test(`${i.name} ${i.placeholder} ${i.getAttribute('aria-label') ?? ''} ${Object.keys(i.dataset).join(' ')}`)) return;
      i.dataset.telMoins = '1';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = '−1 %'; b.className = 'btn';
      b.addEventListener('click', () => { const v = +i.value; if (v > 1) { i.value = String(Math.max(1, Math.floor(v * 0.99))); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); } });
      i.insertAdjacentElement('afterend', b);
    });
  }
}
