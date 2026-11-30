// « Jeu au doigt : » (maquette 2 du téléphone, 2026-11-30, toutes les recos) : commandes tactiles par-dessus le jeu.
// Joystick flottant sur toute la moitié gauche (1A+1C), toucher le sol / doigt maintenu (2A+2B), gros bouton Attaque maintenu
// et verrou au toucher (3A+3B), arc de 4 sorts + balayage pour 5-6 (4A), visée glissée avec ✕ et retour au bouton (5A-5C),
// anneau de recharge (6A), Bond au balayage + bouton (7A+7C), anneau de vie sous les pieds (9A), flèches au bord (10A+10B),
// potion + potion auto + roue (11A-11C), vie basse (12A), « mieux que le tien » (13A), Attaque qui devient « Parler » (15A),
// colonne de menus (16B), Personnaliser + dispositions (17A+17B), onglet Téléphone (18A), Honor déplié (19A+19B),
// trois bulles au premier lancement (20A), pause, reprise et question en quittant (21A-21C).
// Le module ne touche pas la partie : il appelle la scène (JeuTactile), qui transforme tout en entrées comme pour la manette.
import type { World } from '../sim/world';
import type { Player } from '../sim/player';
import { ISO, type Vec } from '../sim/iso';
import { ITEMS } from '../sim/data';
import { STAT_NAMES, type Stat } from '../sim/items';
import { v } from './assetUrl';

/** Vrai sur un écran tactile sans souris (téléphone, tablette). Forcé par localStorage `diablofus.tactile` ('oui' / 'non') ou #doigt. */
export function tactileActif(): boolean {
  if (typeof window === 'undefined') return false;
  try { const f = localStorage.getItem('diablofus.tactile'); if (f === 'oui' || f === 'non') return f === 'oui'; } catch { /* rien */ }
  if (/doigt/.test(location.hash)) return true;
  return ecranAuDoigt();
}
/** Écran tenu au doigt. Un téléphone Android qui accepte un stylet (Honor Magic V5…) annonce aussi un pointeur « fin » :
 *  tout Android tactile passe donc au doigt (forçable par `diablofus.tactile` = 'non'). */
export function ecranAuDoigt(): boolean {
  if (typeof window === 'undefined') return false;
  if (/Android/i.test(navigator.userAgent) && navigator.maxTouchPoints > 0) return true;
  return matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
}

export type Disposition = 'droitier' | 'gaucher' | 'petites' | 'deplie';
export interface ReglagesTactile { taille?: number; opacite?: number; potionAuto?: number; vibrer?: boolean; bondBouton?: boolean; attaqueAuto?: boolean; disposition?: Disposition }
/** Ce que la scène fournit : l'état à lire et les gestes à transformer en entrées. */
export interface JeuTactile {
  world: World;
  canvas: HTMLCanvasElement;
  /** Point du monde (x, y) → point de l'écran en pixels CSS. */
  versEcran(x: number, y: number): { x: number; y: number };
  reglages(): ReglagesTactile;
  joy(d: Vec): void;
  /** Toucher bref : vrai si un monstre a été verrouillé (sinon le toucher devient un clic). */
  verrou(): boolean;
  attaque(on: boolean): void;
  /** Ce que le bouton Attaque fait ici hors combat (Parler, Voyager…), ou null. */
  interaction(): { verbe: string; faire(): void } | null;
  sort(caseBarre: number, phase: 'debut' | 'fin' | 'annule'): void;
  /** « Menus suite » 4A+5A : la fiche d'un sort (HTML), montrée à l'appui long sans le lancer. */
  ficheSort?(caseBarre: number): string;
  /** 14B : titre, conseil et bouton de la carte de défaite. */
  defaite?(): { titre: string; texte: string; bouton: string };
  visee(d: Vec | null): void;
  bond(): void;
  potion(): void;
  roue(phase: 'ouvrir' | 'viser' | 'fermer', d?: Vec): void;
  menu(id: string): void;
  /** Toucher « Équiper » de la bulle : ramasser cet objet au sol puis le porter. */
  equiper(uid: number): void;
  enCombat(): boolean;
  /** Une fenêtre, la carte ou un dialogue est ouvert : les commandes s'effacent. */
  ui(): boolean;
  cibleVerrouillee(): number | null;
  pause(oui: boolean): void;
  enGroupe(): boolean;
  quitter(choix: 'seul' | 'garder'): void;
  /** Perso vaincu : la touche Entrée du PC (revenir au point de retour, recommencer le donjon). */
  recommencer(): void;
}

const CSS = `
#tactile{position:fixed;inset:0;z-index:6;pointer-events:none;font-family:Lexend,system-ui,sans-serif;color:#f4efe0;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;--k:1;--o:.85}
#tactile .zone{position:absolute;inset:0;pointer-events:auto;touch-action:none}
#tactile.ui .zone,#tactile.ui .ctl{display:none}
#tactile .ctl{position:absolute;pointer-events:auto;touch-action:none;opacity:var(--o)}
#tactile .b{position:absolute;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 35%,#3a372d,#16150f);border:2px solid #6b6650;box-shadow:0 3px 10px #000a,inset 0 1px 0 #fff2;overflow:hidden;transform:translate(-50%,-50%)}
#tactile .b img{width:78%;height:78%;object-fit:contain;pointer-events:none}
#tactile .b.on{border-color:#d3f46f;box-shadow:0 0 0 3px #d3f46f55,0 3px 10px #000a}
#tactile .b.vide{opacity:.35}
#tactile .b .cd{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#000b calc(var(--p)*1%),transparent 0);display:grid;place-items:center;font:700 calc(15px*var(--k)) Lexend,sans-serif;text-shadow:0 1px 2px #000}
#tactile .b .ch{position:absolute;left:4%;bottom:4%;min-width:16px;height:16px;border-radius:8px;background:#14202e;border:1.5px solid #5aa8ff;font:700 10px/13px Lexend,sans-serif;text-align:center}
#tactile .att{background:radial-gradient(circle at 50% 35%,#4c5a24,#1d240c);border-color:#8fb935}
#tactile .att.ctx{background:radial-gradient(circle at 50% 35%,#5a4a1c,#241c08);border-color:#e6b85c}
#tactile .att span{font:400 calc(14px*var(--k)) Rowdies,Lexend,sans-serif;color:#ffe9b0;text-align:center;line-height:1.05;padding:0 6px}
#tactile .bond{font:600 calc(12px*var(--k)) Lexend,sans-serif;color:#cfe2ff;border-color:#4a6c9a}
#tactile .pages{position:absolute;display:flex;gap:7px;transform:translate(-50%,-50%);padding:8px}
#tactile .pages i{width:8px;height:8px;border-radius:50%;background:#fff5}
#tactile .pages i.on{background:#d3f46f}
#tactile .pot{overflow:visible}
#tactile .pot .cd{border-radius:50%}
#tactile .pot b{position:absolute;right:6%;bottom:2%;font:700 13px Lexend,sans-serif;text-shadow:0 1px 2px #000}
#tactile .pot em{position:absolute;left:50%;top:-16px;transform:translateX(-50%);font:600 10px Lexend,sans-serif;font-style:normal;color:#ffb4a8;white-space:nowrap;text-shadow:0 1px 2px #000}
#tactile .joy{position:absolute;width:calc(120px*var(--k));height:calc(120px*var(--k));border-radius:50%;border:2px solid #fff4;background:#0005;transform:translate(-50%,-50%);pointer-events:none}
#tactile .joy i{position:absolute;left:50%;top:50%;width:44%;height:44%;border-radius:50%;background:#e8e2d4cc;transform:translate(calc(-50% + var(--dx,0px)),calc(-50% + var(--dy,0px)))}
#tactile .annul{position:absolute;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);width:58px;height:58px;border-radius:50%;background:#2a0f0fe6;border:2px solid #c0392b;display:none;place-items:center;font:700 26px Lexend;color:#ffb4a8;pointer-events:none}
#tactile.vise .annul{display:grid}
#tactile .annul.sur{background:#c0392b;color:#fff}
#tactile .col{position:absolute;right:max(4px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:4px;pointer-events:auto;transition:transform .25s;max-height:calc(100vh - 16px);overflow-y:auto;scrollbar-width:none}
#tactile .col span{width:calc(38px*var(--k));height:calc(38px*var(--k));border-radius:9px;background:#1b1a16e6;border:1px solid #47463f;display:grid;place-items:center;flex:none}
#tactile .col span img{width:70%;height:70%;object-fit:contain}
#tactile .col span em{display:none;font:600 12px Lexend,sans-serif;font-style:normal;white-space:nowrap}
#tactile .col.noms span{width:auto;grid-template-columns:calc(26px*var(--k)) auto;gap:6px;padding:0 10px 0 6px;justify-content:start}
#tactile .col.noms span img{width:100%;height:auto}
#tactile .col.noms span em{display:block}
#tactile .col.ferme{transform:translate(calc(100% - 14px),-50%)}
#tactile .col .lang{position:absolute;left:-16px;top:50%;width:16px;height:52px;margin-top:-26px;border-radius:8px 0 0 8px;background:#1b1a16e6;border:1px solid #47463f;border-right:0;display:grid;place-items:center;font-size:12px;color:#cfc8b0}
#tactile.ui .col{display:none}
#tactile .fl{position:absolute;transform:translate(-50%,-50%);font:600 11px Lexend,sans-serif;white-space:nowrap;padding:3px 7px;border-radius:10px;background:#0b0910d9;border:1px solid var(--c);color:var(--c);pointer-events:none}
#tactile .fl s{display:inline-block;text-decoration:none;transform:rotate(var(--a))}
#tactile .rouge{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 60px 18px #c0392b;opacity:0;transition:opacity .3s}
#tactile .rouge.on{opacity:1;animation:tac-bat 1s infinite}
@keyframes tac-bat{50%{opacity:.55}}
#tactile .fsort{position:absolute;max-width:min(360px,52vw);max-height:80vh;overflow:auto;background:#14130ff2;border:1px solid #e6b85c;border-radius:10px;padding:10px 12px;pointer-events:none;font:13px/1.4 Lexend,sans-serif;color:#e9e3cf;box-shadow:0 6px 18px #000a;z-index:5}
#tactile .fsort small{display:block;margin-top:6px;color:#9b937c;font-size:11px}
html .tout-g{position:fixed;inset:0;z-index:46;background:#0d0c0af2;pointer-events:auto;display:flex;flex-direction:column;padding:max(12px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) 12px max(16px,env(safe-area-inset-left));font:14px Lexend,sans-serif;color:#efe9d6}
html .tout-g .tt{font:700 18px Lexend,sans-serif;display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
html .tout-g .x{font-size:26px;padding:4px 10px}
html .tout-g .gr{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px;align-content:start}
html .tout-g .gr span{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;border-radius:10px;background:#1c1b16;border:1px solid #3d3a2b;text-align:center}
html .tout-g .gr span.ep{border-color:#d3f46f;box-shadow:inset 0 0 0 1px #d3f46f}
html .tout-g .gr img{width:44px;height:44px;object-fit:contain}
html .tout-g .gr em{font-style:normal;font-size:12.5px}
html .tout-g small{color:#9b937c;margin-top:8px}
#tactile .col .tout b{display:grid;place-items:center;width:100%;height:100%;font-size:26px;color:#e8dfc3}
#tactile .carte.recapT{left:50%;top:50%;transform:translate(-50%,-50%);min-width:min(380px,70vw);text-align:center;padding:18px 22px}
#tactile .carte.recapT b{font:700 24px Lexend,sans-serif;color:#f2d36b;display:block}
#tactile .carte.recapT p{margin:8px 0;font-size:15px}
#tactile .carte.recapT button{font-size:18px;padding:12px 30px}
#tactile .carte.defaite{left:50%;top:50%;transform:translate(-50%,-50%);max-width:min(460px,80vw);padding:16px 18px}
#tactile .carte.defaite b{font:700 22px Lexend,sans-serif;color:#ff8a7a;display:block}
#tactile .carte.defaite p{margin:8px 0 12px;font-size:14px;line-height:1.45;color:#e2dccb}
#tactile .carte.defaite button{font-size:17px;padding:12px 26px}
#tactile .mieux{position:absolute;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:min(92vw,520px);background:#14130ff0;border:1px solid #e6b85c;border-radius:12px;padding:6px 8px;pointer-events:auto;box-shadow:0 6px 18px #000a}
#tactile .mieux img{width:38px;height:38px;object-fit:contain}
#tactile .mieux span{font-size:12px;line-height:1.3;flex:1}
#tactile .mieux span i{display:block;font-style:normal;color:#b9e54b}
#tactile .mieux em{font-style:normal;font-weight:700;background:linear-gradient(#d3f46f,#a2d332);color:#1d2a06;border-radius:8px;padding:8px 10px}
#tactile .mieux s{text-decoration:none;color:#8e8a78;padding:6px}
#tactile .carte{position:absolute;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(92vw,420px);background:#14130ff2;border:1px solid #6b6650;border-radius:14px;padding:14px 16px;pointer-events:auto;box-shadow:0 8px 24px #000c;font-size:14px;line-height:1.45}
#tactile .carte h4{margin:0 0 4px;font:400 17px Rowdies,Lexend,sans-serif;color:#ffd27a}
#tactile .carte .bt{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
#tactile .carte button{all:unset;flex:1;text-align:center;border-radius:9px;padding:10px;font-weight:600;background:#2a2820;border:1px solid #6b6650}
#tactile .carte button.v{background:linear-gradient(#d3f46f,#a2d332);color:#1d2a06;border:0}
#tactile .carte label{display:flex;gap:6px;align-items:center;margin-top:8px;color:#cfc8b0;font-size:13px}
#tactile .pause{position:absolute;inset:0;background:#000a;display:grid;place-items:center;pointer-events:auto;font:400 22px Rowdies,Lexend,sans-serif;text-align:center}
#tactile .pause small{display:block;font:400 14px Lexend,sans-serif;color:#cfc8b0;margin-top:6px}
#tactile.edit .zone{background:#0007}
#tactile.edit .ctl{outline:2px dashed #d3f46f88;outline-offset:3px}
#tactile.edit .ctl.sel{outline-color:#d3f46f}
#tactile .barre-edit{position:absolute;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:94vw;background:#14130ff2;border:1px solid #6b6650;border-radius:12px;padding:6px 8px;pointer-events:auto;font-size:12px}
#tactile .barre-edit button{all:unset;border-radius:8px;padding:6px 9px;background:#2a2820;border:1px solid #6b6650}
#tactile .barre-edit button.on,#tactile .barre-edit button.v{background:#2b3a14;border-color:#8fb935;color:#d3f46f}
#tactile .barre-edit input{width:90px}
html.tel-cote #game{width:56% !important}
html.tel-cote #tactile .zone{right:44%}
html.tel-cote #tactile .col{right:calc(44% + 4px)}
#tactile .col span[data-menu=cote] img{filter:hue-rotate(60deg)}
html.tel-cote .dw{left:56%;zoom:.5}
`;

/** Une commande : position du centre en fraction de l'écran (x depuis la gauche, y depuis le haut) et taille relative. */
interface Place { x: number; y: number; t: number }
type Places = Record<string, Place>;
/** Dispositions toutes faites (17B), pensées pour un téléphone en paysage. L'arc de sorts est calculé autour d'Attaque. */
function dispositionDe(d: Disposition): Places {
  const base: Places = { att: { x: 0.84, y: 0.78, t: 1 }, pot: { x: 0.37, y: 0.87, t: 1 }, bond: { x: 0.66, y: 0.6, t: 1 } };
  if (d === 'petites') { base.att = { x: 0.86, y: 0.82, t: 0.85 }; base.bond = { x: 0.72, y: 0.62, t: 0.85 }; base.pot = { x: 0.33, y: 0.88, t: 0.85 }; }
  if (d === 'deplie') { base.att = { x: 0.84, y: 0.84, t: 1.25 }; base.bond = { x: 0.68, y: 0.72, t: 1.2 }; base.pot = { x: 0.34, y: 0.9, t: 1.2 }; }
  if (d === 'gaucher') for (const k of Object.keys(base)) base[k] = { ...base[k], x: 1 - base[k].x };
  return base;
}

const CLE = 'diablofus.tactile.places', CLE_INTRO = 'diablofus.tactile.intro', CLE_QUITTER = 'diablofus.tactile.quitter';
const lire = <T>(k: string, d: T): T => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) as T : d; } catch { return d; } };
const ecrire = (k: string, val: unknown) => { try { localStorage.setItem(k, JSON.stringify(val)); } catch { /* rien */ } };
const MENUS: [string, string, string][] = [['car', 'character', 'Perso'], ['inv', 'inventory', 'Sac'], ['cote', 'inventory', 'Sac à côté'], ['sorts', 'spells', 'Sorts'], ['quetes', 'quest', 'Quêtes'],
  ['carte', 'map', 'Carte'], ['social', 'social', 'Social'], ['menu', 'options', 'Menu'], ['quitter', 'home', 'Quitter']];
/** « Menus suite » 12A : toutes les fenêtres (icônes officielles de la colonne du PC), ouvertes par leur nom. */
const TOUTES: [string, string][] = [['inventory', 'Inventaire'], ['characteristic', 'Caractéristiques'], ['job', 'Métiers'], ['spells', 'Sorts'], ['quest', 'Quêtes'],
  ['map', 'Carte du monde'], ['bestiary', 'Bestiaire'], ['mount', 'Montures'], ['success', 'Succès'], ['breach', 'Failles'], ['home', 'Havre-Sac'], ['social', 'Social'],
  ['ladder', 'Classement'], ['guide', 'Guide'], ['shop', 'Boutique'], ['hdv', 'Hôtel de Vente'], ['options', 'Réglages'], ['campagne', 'Carnet des Fêlures']];
const CLE_EPINGLES = 'diablofus.tactile.epingles';
const VERBES: Record<string, string> = { pnj: 'Parler', drop: 'Ramasser', zaap: 'Voyager', portail: 'Entrer', poste: 'Utiliser', recolte: 'Récolter' };
export const verbeInteraction = (k: string) => VERBES[k] ?? 'Utiliser';

/** 13A : un objet au sol vaut-il mieux que ce que l'on porte ? Le texte de la bulle, ou null. */
export function mieuxQueLeTien(w: World, uid: number): { nom: string; texte: string; icone: number } | null {
  const d = w.drops.find(x => x.uid === uid), it = d?.item, p = w.player, def = it ? ITEMS.equipment[it.id] : undefined;
  if (!it || !def || it.rarity === 'commun') return null;
  const slot = p.slotFor(it), cur = slot ? p.equipment[slot] : undefined;
  if (!slot) return null;
  if (!cur) return { nom: def.name, texte: 'Emplacement vide : à porter !', icone: def.icon };
  const cles = new Set([...Object.keys(it.stats), ...Object.keys(cur.stats)]) as Set<Stat>;
  const ecarts = [...cles].map(k => [k, Math.round((it.stats[k] ?? 0) - (cur.stats[k] ?? 0))] as const).filter(([, x]) => x);
  const somme = ecarts.reduce((s, [, x]) => s + x, 0);
  if (somme <= 0) return null;
  ecarts.sort((a, b) => b[1] - a[1]);
  return { nom: def.name, texte: ecarts.slice(0, 2).map(([k, x]) => `${x > 0 ? '▲' : '▼'} ${STAT_NAMES[k] ?? k} ${x > 0 ? '+' : ''}${x}`).join(' · '), icone: def.icon };
}

export class Tactile {
  private el: HTMLDivElement;
  private st: HTMLStyleElement;
  private zone: HTMLDivElement;
  private joyEl: HTMLDivElement;
  private att: HTMLDivElement;
  private sorts: HTMLDivElement[] = [];
  private pagesEl: HTMLDivElement;
  private bondEl: HTMLDivElement;
  private potEl: HTMLDivElement;
  private annul: HTMLDivElement;
  private col: HTMLDivElement;
  private rouge: HTMLDivElement;
  private fleches = new Map<string, HTMLDivElement>();
  private page = 0;
  private places: Places;
  /** Doigts posés sur la zone de jeu. */
  private doigts = new Map<number, { x0: number; y0: number; x: number; y: number; t0: number; mode: 'attente' | 'joy' | 'suivre' | 'balaye' | 'pince' | 'bord'; gauche: boolean }>();
  private pince: { d0: number; pas: number } | null = null;
  private vise: { id: number; i: number; cx: number; cy: number; sorti: boolean; annule: boolean; fiche: boolean } | null = null;
  private attTenu: number | null = null;
  private attCtx: { verbe: string; faire(): void } | null = null;
  private potTenu: { id: number; t: number; roue: boolean; cx: number; cy: number } | null = null;
  private vieBasse = false;
  private mieuxVu = new Set<number>();
  private mieuxEl: HTMLDivElement | null = null;
  private colFermeeT = 0;
  private edition: { sel: string | null } | null = null;
  private enPause = false;
  private overEl: HTMLDivElement | null = null;

  constructor(private jeu: JeuTactile) {
    this.places = { ...dispositionDe(jeu.reglages().disposition ?? (this.deplie() ? 'deplie' : 'droitier')), ...lire<Places>(CLE, {}) };
    this.st = document.createElement('style'); this.st.textContent = CSS; document.head.appendChild(this.st);
    const el = this.el = document.createElement('div'); el.id = 'tactile';
    el.innerHTML = `<div class="zone"></div><div class="rouge"></div><div class="joy" hidden><i></i></div><div class="annul">✕</div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('tel');
    this.zone = el.querySelector('.zone')!; this.joyEl = el.querySelector('.joy')!; this.annul = el.querySelector('.annul')!; this.rouge = el.querySelector('.rouge')!;
    const bouton = (cls: string, html = '') => { const b = document.createElement('div'); b.className = `ctl b ${cls}`; b.innerHTML = html; el.appendChild(b); return b; };
    this.att = bouton('att', '<img alt="">'); this.att.dataset.place = 'att';
    for (let i = 0; i < 4; i++) { const b = bouton('sort', '<img alt=""><i class="cd" style="--p:0"></i><i class="ch" hidden></i>'); b.dataset.i = String(i); this.sorts.push(b); }
    this.pagesEl = document.createElement('div'); this.pagesEl.className = 'ctl pages'; el.appendChild(this.pagesEl);
    this.bondEl = bouton('bond', 'Bond<i class="cd" style="--p:0"></i>'); this.bondEl.dataset.place = 'bond';
    this.potEl = bouton('pot', `<img src="${v('assets/ui/icon_pv.png')}" alt=""><i class="cd" style="--p:0"></i><b>0</b><em hidden></em>`); this.potEl.dataset.place = 'pot';
    this.col = document.createElement('div'); this.col.className = 'col';
    this.remplirColonne();
    el.appendChild(this.col);
    this.brancher();
    this.placer();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('diablofus:tactile', this.onEvenement as EventListener);
    document.addEventListener('visibilitychange', this.onCache);
    if (!lire(CLE_INTRO, false)) setTimeout(() => this.intro(0), 1500);
  }

  detruire() {
    document.querySelector('.tout-g')?.remove(); this.ficheEl?.remove();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('diablofus:tactile', this.onEvenement as EventListener);
    document.removeEventListener('visibilitychange', this.onCache);
    this.el.remove(); this.st.remove();
    document.documentElement.classList.remove('tel-cote', 'tel');
  }

  /** Largeur du jeu : en mode « sac à côté » (19B), le sac prend la droite de l'écran. */
  private larg() { return document.documentElement.classList.contains('tel-cote') ? innerWidth * 0.56 : innerWidth; }
  private deplie() { const w = innerWidth, h = innerHeight; return Math.min(w, h) >= 560 && Math.max(w, h) / Math.min(w, h) < 1.6; }
  private onResize = () => this.placer();
  private onEvenement = (e: CustomEvent<string>) => {
    if (e.detail === 'personnaliser') this.editer();
    else if (e.detail === 'disposition') { this.places = dispositionDe(this.jeu.reglages().disposition ?? 'droitier'); ecrire(CLE, {}); this.placer(); }
  };
  /** 21A : une autre appli ou un appel met la partie en pause (sauf en groupe : les autres continuent). */
  private onCache = () => {
    if (document.hidden) { this.annulerTout(); return; }
    if (this.jeu.enGroupe() || this.enPause) return;
    this.enPause = true; this.jeu.pause(true);
    const d = document.createElement('div'); d.className = 'pause'; d.innerHTML = '<div>Partie en pause<small>Touche l\'écran pour reprendre</small></div>';
    d.addEventListener('pointerdown', ev => { ev.preventDefault(); d.remove(); this.enPause = false; this.jeu.pause(false); });
    this.el.appendChild(d);
  };

  private taille() { return Math.min(this.larg(), innerHeight, 460) * (this.jeu.reglages().taille ?? 1); }   // 460 : l'Honor déplié (~720 px de haut) ne fait pas des boutons géants qui se chevauchent
  /** Pose chaque commande selon sa place ; l'arc de sorts (4A) entoure Attaque, côté intérieur de l'écran. */
  private placer() {
    const W = this.larg(), H = innerHeight, k = this.taille(), r = this.jeu.reglages();
    this.col.querySelector<HTMLElement>('[data-menu=cote]')!.hidden = !this.deplie();
    this.el.style.setProperty('--k', String(Math.max(0.7, Math.min(1.6, k / 400))));
    this.el.style.setProperty('--o', String(r.opacite ?? 0.85));
    const pose = (e: HTMLElement, p: Place, d: number) => { e.style.left = `${p.x * W}px`; e.style.top = `${p.y * H}px`; e.style.width = e.style.height = `${d * p.t}px`; };
    const a = this.places.att, dA = k * 0.2 * a.t, dS = k * 0.135 * a.t, R = dA / 2 + dS / 2 + k * 0.05;
    pose(this.att, a, k * 0.2);
    const gauche = a.x < 0.5, ax = a.x * W, ay = a.y * H;
    this.sorts.forEach((b, i) => {
      const ang = (180 - i * 30) * Math.PI / 180, dx = Math.cos(ang) * R * (gauche ? -1 : 1), dy = -Math.sin(ang) * R;
      b.style.left = `${ax + dx}px`; b.style.top = `${ay + dy}px`; b.style.width = b.style.height = `${dS}px`;
    });
    this.pagesEl.style.left = `${ax + (gauche ? 1 : -1) * R * 0.55}px`; this.pagesEl.style.top = `${ay + dA * 0.62}px`;
    pose(this.bondEl, this.places.bond, k * 0.12);
    this.bondEl.hidden = r.bondBouton === false;
    pose(this.potEl, this.places.pot, k * 0.13);
    this.col.style.right = ''; this.col.style.left = '';
    if (gauche) { this.col.style.left = 'max(4px,env(safe-area-inset-left))'; this.col.style.right = 'auto'; }
  }

  /** Cases de la barre montrées par l'arc : page 1 = sorts 1-4, page 2 = sorts 5, 6 et la case « Clic D », page 3 = invocations. */
  private pages(p: Player): number[][] {
    const l = [[0, 1, 2, 3], [4, 5, 6]];
    if (p.bar[8] != null) l.push([8, 9, 10, 11]);
    return l;
  }

  private brancher() {
    const z = this.zone;
    z.addEventListener('pointerdown', e => this.zoneBas(e));
    z.addEventListener('pointermove', e => this.zoneBouge(e));
    z.addEventListener('pointerup', e => this.zoneHaut(e, false));
    z.addEventListener('pointercancel', e => this.zoneHaut(e, true));
    z.addEventListener('contextmenu', e => e.preventDefault());
    // Attaque (3A) : maintenu = frappe ; hors combat, le bouton fait ce qu'il dit (15A) ; balayé de côté = page suivante de l'arc
    const att = this.att;
    att.addEventListener('pointerdown', e => {
      e.preventDefault(); if (this.edition) return this.choisirEdition(e, 'att');
      att.setPointerCapture(e.pointerId); this.attTenu = e.pointerId; att.dataset.x0 = String(e.clientX); att.classList.add('on');
      if (this.attCtx) { this.attCtx.faire(); this.vibrer(15); return; }
      this.jeu.attaque(true);
    });
    att.addEventListener('pointermove', e => {
      if (this.attTenu !== e.pointerId) return;
      const dx = e.clientX - +(att.dataset.x0 ?? e.clientX);
      if (Math.abs(dx) > 50) { att.dataset.x0 = String(e.clientX); this.tournerPage(dx < 0 ? 1 : -1); }
    });
    const attFin = (e: PointerEvent) => { if (this.attTenu !== e.pointerId) return; this.attTenu = null; att.classList.remove('on'); this.jeu.attaque(false); };
    att.addEventListener('pointerup', attFin); att.addEventListener('pointercancel', attFin);
    // Sorts (4A, 5A-5C) : toucher = lancer sur la cible ; glisser = la zone suit le pouce ; ✕ en haut ou retour au bouton = annuler
    this.sorts.forEach((b, i) => {
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); if (this.edition) return this.choisirEdition(e, 'att');
        const c = this.caseDe(i); if (c == null || this.vise) return;
        b.setPointerCapture(e.pointerId);
        const r = b.getBoundingClientRect();
        const v = this.vise = { id: e.pointerId, i: c, cx: r.left + r.width / 2, cy: r.top + r.height / 2, sorti: false, annule: false, fiche: false };
        b.classList.add('on'); this.jeu.sort(c, 'debut');
        // 4A : doigt posé sans bouger = la fiche du sort ; on relâche, elle se ferme et le sort n'est pas lancé
        setTimeout(() => { if (this.vise === v && !v.sorti) this.montrerFicheSort(v, b); }, 520);
      });
      b.addEventListener('pointermove', e => this.viseBouge(e));
      b.addEventListener('pointerup', e => this.viseFin(e, b, false));
      b.addEventListener('pointercancel', e => this.viseFin(e, b, true));
    });
    this.pagesEl.addEventListener('pointerdown', e => { e.preventDefault(); this.tournerPage(1); });
    // Bond (7C)
    this.bondEl.addEventListener('pointerdown', e => { e.preventDefault(); if (this.edition) return this.choisirEdition(e, 'bond'); this.jeu.bond(); this.vibrer(12); });
    // Potion (11A) : toucher = boire ; maintenu = roue des consommables (11C), le doigt choisit
    const pot = this.potEl;
    pot.addEventListener('pointerdown', e => {
      e.preventDefault(); if (this.edition) return this.choisirEdition(e, 'pot');
      pot.setPointerCapture(e.pointerId);
      const r = pot.getBoundingClientRect();
      this.potTenu = { id: e.pointerId, t: performance.now(), roue: false, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    });
    pot.addEventListener('pointermove', e => {
      const t = this.potTenu; if (!t || t.id !== e.pointerId || !t.roue) return;
      this.jeu.roue('viser', { x: (e.clientX - t.cx) / 60, y: (e.clientY - t.cy) / 60 });
    });
    const potFin = (e: PointerEvent, annule: boolean) => {
      const t = this.potTenu; if (!t || t.id !== e.pointerId) return; this.potTenu = null;
      if (t.roue) this.jeu.roue(annule ? 'viser' : 'fermer', { x: 0, y: 0 });
      else if (!annule) this.jeu.potion();
    };
    pot.addEventListener('pointerup', e => potFin(e, false)); pot.addEventListener('pointercancel', e => potFin(e, true));
    // Colonne de menus (16B) : repliée en languette pendant les combats, la languette la rouvre
    this.col.addEventListener('pointerdown', e => {
      e.preventDefault();
      const m = (e.target as HTMLElement).closest<HTMLElement>('[data-menu]')?.dataset.menu;
      this.col.classList.remove('noms');
      if ((e.target as HTMLElement).closest('.lang') || this.col.classList.contains('ferme')) { this.col.classList.toggle('ferme'); this.colFermeeT = performance.now(); return; }
      if (m === 'quitter') this.demanderQuitter();
      else if (m === 'cote') { document.documentElement.classList.toggle('tel-cote'); this.jeu.menu(m); this.placer(); }
      else if (m === 'tout') this.grilleMenus();
      else if (m) this.jeu.menu(m);
    });
  }
  private caseDe(i: number): number | null {
    const p = this.jeu.world.player, l = this.pages(p)[this.page] ?? [];
    const c = l[i]; return c != null && p.bar[c] ? c : null;
  }
  private tournerPage(d: number) {
    const n = this.pages(this.jeu.world.player).length;
    this.page = (this.page + d + n) % n; this.vibrer(8); this.majSorts(true);
  }

  // ---------- zone de jeu : joystick à gauche, toucher, doigt maintenu, balayage = Bond, pincer = zoom ----------
  private zoneBas(e: PointerEvent) {
    e.preventDefault();
    if (this.edition) { this.edition.sel = null; this.majEdition(); return; }
    this.zone.setPointerCapture(e.pointerId);
    const gauche = this.places.att.x < 0.5 ? e.clientX > this.larg() / 2 : e.clientX < this.larg() / 2;
    // 1B : un balayage depuis le bord (côté de la colonne) sort la colonne avec le nom des menus
    const bord = this.places.att.x < 0.5 ? e.clientX < 22 : e.clientX > this.larg() - 22;
    this.doigts.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), mode: bord ? 'bord' : 'attente', gauche });
    if (this.doigts.size === 2 && [...this.doigts.values()].every(d => d.mode === 'attente')) {
      const [a, b] = [...this.doigts.values()];
      for (const d of this.doigts.values()) d.mode = 'pince';
      this.pince = { d0: Math.hypot(a.x - b.x, a.y - b.y), pas: 0 };
    }
  }
  private zoneBouge(e: PointerEvent) {
    const d = this.doigts.get(e.pointerId); if (!d) return;
    d.x = e.clientX; d.y = e.clientY;
    const dx = d.x - d.x0, dy = d.y - d.y0, dist = Math.hypot(dx, dy), dt = performance.now() - d.t0;
    if (d.mode === 'pince' && this.pince) {
      const [a, b] = [...this.doigts.values()], r = Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, this.pince.d0), pas = Math.round(Math.log(r) / Math.log(1.15));
      if (pas !== this.pince.pas) { this.molette((this.pince.pas - pas) * 100, (a.x + b.x) / 2, (a.y + b.y) / 2); this.pince.pas = pas; }
      return;
    }
    if (d.mode === 'bord') {
      if (Math.abs(dx) > 30) { d.mode = 'balaye'; this.col.classList.remove('ferme'); this.col.classList.add('noms'); this.colFermeeT = performance.now(); this.vibrer(10); }
      return;
    }
    if (d.mode === 'attente' && dist > 14) {
      // 7A : balayage rapide vers le haut du côté des sorts = Bond ; à gauche, le joystick naît sous le pouce (1A+1C)
      if (!d.gauche && dy < -40 && Math.abs(dy) > Math.abs(dx) * 1.3 && dt < 320) { d.mode = 'balaye'; this.jeu.bond(); this.vibrer(12); return; }
      if (d.gauche && ![...this.doigts.values()].some(o => o.mode === 'joy')) { d.mode = 'joy'; this.joyEl.hidden = false; this.joyEl.style.left = `${d.x0}px`; this.joyEl.style.top = `${d.y0}px`; }
      else { d.mode = 'suivre'; this.souris('mousemove', d.x0, d.y0); this.souris('mousedown', d.x0, d.y0); }
    }
    if (d.mode === 'joy') {
      const R = 60 * (+getComputedStyle(this.el).getPropertyValue('--k') || 1), n = Math.min(1, dist / R), a = Math.atan2(dy, dx);
      this.joyEl.style.setProperty('--dx', `${Math.cos(a) * n * R * 0.6}px`); this.joyEl.style.setProperty('--dy', `${Math.sin(a) * n * R * 0.6}px`);
      this.jeu.joy(n < 0.15 ? { x: 0, y: 0 } : { x: Math.cos(a) * n, y: Math.sin(a) * n });
    } else if (d.mode === 'suivre') this.souris('mousemove', d.x, d.y);
  }
  private zoneHaut(e: PointerEvent, annule: boolean) {
    const d = this.doigts.get(e.pointerId); if (!d) return;
    this.doigts.delete(e.pointerId);
    if (d.mode === 'pince') { if (this.doigts.size === 0) this.pince = null; return; }
    if (d.mode === 'joy') { this.joyEl.hidden = true; this.jeu.joy({ x: 0, y: 0 }); return; }
    if (d.mode === 'suivre') { this.souris('mouseup', d.x, d.y); return; }
    if (d.mode === 'attente' && !annule) {
      // 2A + 3B : toucher bref = verrouiller le monstre touché, sinon le clic du jeu (aller, parler, ramasser, interface)
      this.souris('mousemove', d.x, d.y);
      if (this.jeu.verrou()) { this.vibrer(10); return; }
      this.souris('mousedown', d.x, d.y); this.souris('mouseup', d.x, d.y);
    }
  }
  /** 2B : le doigt resté posé sans bouger devient « il suit le doigt ». Appelé à chaque image. */
  private suivreTenu() {
    const t = performance.now();
    for (const d of this.doigts.values()) if (d.mode === 'attente' && t - d.t0 > (d.gauche ? 650 : 260)) {   // côté joystick : le pouce a le temps de partir
      if (this.doigts.size > 1 && !d.gauche) continue;
      this.souris('mousemove', d.x, d.y);
      if (this.jeu.verrou()) { d.mode = 'balaye'; this.vibrer(10); continue; }
      d.mode = 'suivre'; this.souris('mousedown', d.x, d.y);
    }
  }
  /** Clic de souris imité sur le canevas : le jeu y réagit comme au clic gauche (sol, PNJ, porte, butin, interface du jeu). */
  private souris(type: 'mousedown' | 'mouseup' | 'mousemove', x: number, y: number) {
    const ev = new MouseEvent(type, { clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons: type === 'mouseup' ? 0 : 1, bubbles: true, cancelable: true, view: window });
    this.jeu.canvas.dispatchEvent(ev);
    if (type === 'mouseup') window.dispatchEvent(new PointerEvent('pointerup', { button: 0, clientX: x, clientY: y }));
  }
  private molette(dy: number, x: number, y: number) {
    this.jeu.canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  }

  private viseBouge(e: PointerEvent) {
    const s = this.vise; if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.cx, dy = e.clientY - s.cy, dist = Math.hypot(dx, dy), k = +getComputedStyle(this.el).getPropertyValue('--k') || 1;
    if (dist > 28 * k) s.sorti = true;
    const ra = this.annul.getBoundingClientRect(), surX = e.clientX >= ra.left - 12 && e.clientX <= ra.right + 12 && e.clientY >= ra.top - 12 && e.clientY <= ra.bottom + 12;
    this.annul.classList.toggle('sur', surX);
    this.el.classList.toggle('vise', s.sorti);
    this.jeu.visee(s.sorti ? { x: dx / (130 * k), y: dy / (130 * k) } : null);
  }
  private viseFin(e: PointerEvent, b: HTMLElement, annule: boolean) {
    const s = this.vise; if (!s || s.id !== e.pointerId) return;
    this.vise = null; b.classList.remove('on');
    if (s.fiche) { this.ficheEl?.remove(); this.ficheEl = null; this.el.classList.remove('vise'); this.jeu.sort(s.i, 'annule'); this.jeu.visee(null); return; }
    const dist = Math.hypot(e.clientX - s.cx, e.clientY - s.cy), k = +getComputedStyle(this.el).getPropertyValue('--k') || 1;
    const surX = this.annul.classList.contains('sur'), retour = s.sorti && dist < 24 * k;   // 5B + 5C
    this.el.classList.remove('vise'); this.annul.classList.remove('sur');
    this.jeu.sort(s.i, annule || surX || retour ? 'annule' : 'fin');
    this.jeu.visee(null);
    if (!annule && !surX && !retour) this.vibrer(10);
  }
  /** La colonne des menus : ceux de base, les fenêtres épinglées (12B), puis « ⋯ » (12A). */
  private remplirColonne() {
    const ep = lire<string[]>(CLE_EPINGLES, []).filter(n => TOUTES.some(t => t[1] === n));
    const base = MENUS.filter(m => m[0] !== 'quitter'), fin = MENUS.filter(m => m[0] === 'quitter');
    const item = (id: string, ic: string, nom: string) => `<span data-menu="${id}" title="${nom}"><img src="${v(`assets/ui/menu/${ic}.png`)}" alt="${nom}"><em>${nom}</em></span>`;
    this.col.innerHTML = `<i class="lang">‹</i>${base.map(([id, ic, nom]) => item(id, ic, nom)).join('')}${ep.map(n => item(`n:${n}`, TOUTES.find(t => t[1] === n)![0], n)).join('')}`
      + `<span data-menu="tout" title="Toutes les fenêtres" class="tout"><b>⋯</b><em>Tout</em></span>${fin.map(([id, ic, nom]) => item(id, ic, nom)).join('')}`;
    const cote = this.col.querySelector<HTMLElement>('[data-menu=cote]'); if (cote) cote.hidden = !this.deplie();
  }
  /** 12A + 12B : grille de toutes les fenêtres ; appui long = l'épingler dans la colonne (ou l'en retirer). */
  private grilleMenus() {
    document.querySelector('.tout-g')?.remove();
    const ep = lire<string[]>(CLE_EPINGLES, []);
    const g = document.createElement('div'); g.className = 'tout-g';
    g.innerHTML = `<div class="tt">Toutes les fenêtres<span class="x">✕</span></div><div class="gr">${TOUTES.map(([ic, nom]) => `<span data-n="${nom}" class="${ep.includes(nom) ? 'ep' : ''}"><img src="${v(`assets/ui/menu/${ic}.png`)}" alt=""><em>${nom}</em></span>`).join('')}</div>
      <small>Appui long sur une icône : l'épingler dans la colonne (ou l'en retirer).</small>`;
    let tenu = 0, long = false, pose = false;
    g.addEventListener('pointerdown', e => {
      e.stopPropagation(); long = false; pose = true;
      const c = (e.target as HTMLElement).closest<HTMLElement>('[data-n]'); if (!c) return;
      tenu = window.setTimeout(() => {
        long = true; const n = c.dataset.n!, l = lire<string[]>(CLE_EPINGLES, []);
        ecrire(CLE_EPINGLES, l.includes(n) ? l.filter(x => x !== n) : [...l, n].slice(-4));
        c.classList.toggle('ep'); this.vibrer(12); this.remplirColonne();
      }, 480);
    });
    g.addEventListener('pointerup', e => {
      clearTimeout(tenu); e.stopPropagation();
      if (!pose) return; pose = false;   // le doigt qui a ouvert la grille se lève dessus : rien
      if ((e.target as HTMLElement).closest('.x') || e.target === g) { g.remove(); return; }
      const c = (e.target as HTMLElement).closest<HTMLElement>('[data-n]');
      if (c && !long) { g.remove(); this.jeu.menu(`n:${c.dataset.n}`); }
    });
    g.addEventListener('pointercancel', () => clearTimeout(tenu));
    document.body.appendChild(g);
  }
  /** « Menus suite » 14A : récap de fin de donjon en grand, au doigt. */
  recap(titre: string, lignes: string[]) {
    this.el.querySelector('.recapT')?.remove();
    const c = document.createElement('div'); c.className = 'carte recapT';
    c.innerHTML = `<b>${titre}</b>${lignes.map(l => `<p>${l}</p>`).join('')}<div class="bt"><button class="v">Continuer</button></div>`;
    c.querySelector('button')!.addEventListener('click', () => c.remove());
    this.el.appendChild(c);
  }
  private ficheEl: HTMLElement | null = null;
  private montrerFicheSort(v: { i: number; fiche: boolean }, b: HTMLElement) {
    const html = this.jeu.ficheSort?.(v.i); if (!html) return;
    v.fiche = true; this.jeu.visee(null); this.vibrer(8);
    this.ficheEl?.remove();
    const f = this.ficheEl = document.createElement('div'); f.className = 'fsort'; f.innerHTML = `${html}<small>Relâche : la fiche se ferme. Le sort n'est pas lancé.</small>`;
    this.el.appendChild(f);
    const r = b.getBoundingClientRect(), W = innerWidth;
    f.style.right = `${Math.max(8, W - r.left + 12)}px`; f.style.bottom = `${Math.max(8, innerHeight - r.bottom)}px`;
  }
  private annulerTout() {
    for (const [id, d] of this.doigts) { if (d.mode === 'suivre') this.souris('mouseup', d.x, d.y); this.doigts.delete(id); }
    this.joyEl.hidden = true; this.jeu.joy({ x: 0, y: 0 });
    if (this.vise) { this.jeu.sort(this.vise.i, 'annule'); this.jeu.visee(null); this.vise = null; this.el.classList.remove('vise'); }
    if (this.attTenu != null) { this.attTenu = null; this.jeu.attaque(false); this.att.classList.remove('on'); }
  }
  private vibrer(ms: number) { if (this.jeu.reglages().vibrer !== false) try { navigator.vibrate?.(ms); } catch { /* rien */ } }

  // ---------- chaque image ----------
  private clesSorts = '';
  private cleReglages = '';
  maj() {
    const html = document.documentElement;
    if (html.classList.contains('tel-cote') && !this.jeu.ui()) { html.classList.remove('tel-cote'); this.jeu.menu('cote'); this.placer(); }   // sac fermé : le jeu reprend tout l'écran
    const w = this.jeu.world, p = w.player, ui = this.jeu.ui() && !html.classList.contains('tel-cote');
    this.el.classList.toggle('ui', ui);
    // vaincu : « Entrée pour recommencer » n'existe pas au doigt, un bouton le remplace
    const over = this.jeu.world.over;
    if (!!over !== !!this.overEl) {
      if (over) {
        const b = this.overEl = document.createElement('div'); b.className = 'carte'; b.style.textAlign = 'center';
        const d = this.jeu.defaite?.();
        b.classList.add('defaite');
        b.innerHTML = d ? `<b>${d.titre}</b><p>${d.texte}</p><div class="bt"><button class="v">${d.bouton}</button></div>` : '<div class="bt"><button class="v">Recommencer</button></div>';
        b.querySelector('button')!.addEventListener('click', () => this.jeu.recommencer());
        this.el.appendChild(b);
      } else { this.overEl?.remove(); this.overEl = null; }
    }
    if (ui) { if (this.doigts.size || this.vise || this.attTenu != null) this.annulerTout(); this.cacherFleches(); return; }
    if (this.edition) return;
    const r0 = this.jeu.reglages(), cleR = `${r0.taille}|${r0.opacite}|${r0.bondBouton}`;
    if (cleR !== this.cleReglages) { this.cleReglages = cleR; this.placer(); }
    this.suivreTenu();
    // Attaque : icône de l'arme, ou ce que le bouton fait ici (15A)
    const ctx = this.jeu.enCombat() ? null : this.jeu.interaction();
    if ((ctx?.verbe ?? '') !== (this.attCtx?.verbe ?? '')) {
      this.att.classList.toggle('ctx', !!ctx);
      this.att.innerHTML = ctx ? `<span>${ctx.verbe}</span>` : '<img alt="">';
      this.clesSorts = '';
    }
    this.attCtx = ctx;
    this.majSorts(false);
    // Potion : nombre, recharge, potion auto (11B)
    const r = this.jeu.reglages(), seuil = r.potionAuto ?? 0.35;
    this.potEl.classList.toggle('vide', p.potions <= 0);
    this.potEl.querySelector('b')!.textContent = String(p.potions);
    const em = this.potEl.querySelector('em')!; em.hidden = !(seuil > 0); if (seuil > 0) em.textContent = `auto ${Math.round(seuil * 100)} %`;
    (this.potEl.querySelector('.cd') as HTMLElement).style.setProperty('--p', String(Math.round(Math.min(1, p.potionCd / Math.max(0.01, p.cls.potion.cooldown)) * 100)));
    if (seuil > 0 && !p.dead && p.hp / p.maxHp < seuil && p.potions > 0 && p.potionCd <= 0) this.jeu.potion();
    const pt = this.potTenu;
    if (pt && !pt.roue && performance.now() - pt.t > 350) { pt.roue = true; this.jeu.roue('ouvrir'); this.vibrer(15); }
    // Vie basse (12A) : bords rouges et une vibration en passant sous 25 %
    const bas = !p.dead && p.hp / p.maxHp < 0.25;
    if (bas && !this.vieBasse) this.vibrer(120);
    this.vieBasse = bas; this.rouge.classList.toggle('on', bas);
    // Colonne de menus : se replie en combat (16B), revient après 4 s de calme
    const combat = this.jeu.enCombat(), t = performance.now();
    if (this.col.classList.contains('noms') && t - this.colFermeeT > 4000) this.col.classList.remove('noms');
    if (combat && !this.col.classList.contains('ferme') && t - this.colFermeeT > 5000) this.col.classList.add('ferme');
    else if (!combat && this.col.classList.contains('ferme') && t - this.colFermeeT > 4000) this.col.classList.remove('ferme');
    this.majFleches();
    this.majMieux();
  }
  private majSorts(force: boolean) {
    const p = this.jeu.world.player, pages = this.pages(p);
    if (this.page >= pages.length) this.page = 0;
    const l = pages[this.page], cle = `${this.page}|${l.map(c => p.bar[c] ?? '').join(',')}|${p.weaponDef?.icon ?? ''}`;
    if (force || cle !== this.clesSorts) {
      this.clesSorts = cle;
      this.sorts.forEach((b, i) => {
        const c = l[i], id = c != null ? p.bar[c] : null, def = id ? p.spell(id) : undefined;
        b.hidden = !def;
        if (def) b.querySelector('img')!.src = v(`assets/ui/sorts/sort_${def.icon}.png`);
      });
      this.pagesEl.innerHTML = pages.length > 1 ? pages.map((_, j) => `<i class="${j === this.page ? 'on' : ''}"></i>`).join('') : '';
      const img = this.att.querySelector('img'), wd = p.weaponDef, cls = p.cls;
      if (img) img.src = v(wd ? `assets/ui/sorts/arme_${wd.icon}.png` : cls.basic ? `assets/ui/sorts/sort_${cls.spells[cls.basic].icon}.png` : 'assets/ui/sorts/arme_0.png');
    }
    // 6A : anneau qui se vide, secondes au milieu, charges en petit
    const recharge = (id: string) => {
      const ch = p.charges(id), vide = ch.max > 0 && ch.n === 0, cdT = p.cd[id] ?? 0, cdMax = p.cdMax[id] || p.recharge(id);
      const cd = cdT > 0 ? cdT : vide ? ch.prochaine : 0, frac = cdT > 0 ? (cdMax ? Math.min(1, cdT / cdMax) : 0) : vide ? ch.prochaine / p.retourCharge : 0;
      return { cd, frac, ch };
    };
    this.sorts.forEach((b, i) => {
      const c = l[i], id = c != null ? p.bar[c] : null; if (!id) return;
      const { cd, frac, ch } = recharge(id), o = b.querySelector<HTMLElement>('.cd')!, n = b.querySelector<HTMLElement>('.ch')!;
      o.style.setProperty('--p', String(Math.round(frac * 100))); o.textContent = cd > 0 ? (cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1)) : '';
      const montre = ch.max > 0 && (ch.max === 2 || ch.n < ch.max); n.hidden = !montre; if (montre) n.textContent = String(ch.n);
      b.classList.toggle('vide', !p.hasResource(id));
    });
    const mv = p.bar[7];
    if (mv) { const { cd, frac } = recharge(mv), o = this.bondEl.querySelector<HTMLElement>('.cd')!; o.style.setProperty('--p', String(Math.round(frac * 100))); o.textContent = cd > 0 ? String(Math.ceil(cd)) : ''; }
  }
  /** 10A + 10B : flèches au bord de l'écran vers les élites et boss (rouge), le beau butin au sol (orange) et les alliés (bleu). */
  private majFleches() {
    const w = this.jeu.world, p = w.player, W = this.larg(), H = innerHeight, vus = new Set<string>();
    const pose = (cle: string, x: number, y: number, texte: string, coul: string) => {
      const s = this.jeu.versEcran(x, y);
      if (s.x > 30 && s.x < W - 30 && s.y > 30 && s.y < H - 30) return;
      const cx = W / 2, cy = H / 2, dx = s.x - cx, dy = s.y - cy, k = Math.min((W / 2 - 60) / Math.abs(dx || 1e-6), (H / 2 - 34) / Math.abs(dy || 1e-6));
      let e = this.fleches.get(cle);
      if (!e) { e = document.createElement('div'); e.className = 'fl'; this.el.appendChild(e); this.fleches.set(cle, e); }
      vus.add(cle);
      e.style.left = `${cx + dx * k}px`; e.style.top = `${cy + dy * k}px`; e.style.setProperty('--c', coul); e.style.setProperty('--a', `${Math.atan2(dy, dx)}rad`);
      const m = Math.round(Math.hypot(x - p.x, y - p.y) / 48), t = `<s>➜</s> <b>${texte}</b> · ${m} m`;
      if (e.innerHTML !== t) e.innerHTML = t;
    };
    let n = 0;
    for (const m of w.monsters) {
      if (m.dead || !(m.def.boss || m.def.elite) || n >= 3) continue;
      if (Math.hypot(m.x - p.x, m.y - p.y) > 48 * 45) continue;
      n++; pose(`m${m.id}`, m.x, m.y, m.def.boss ? 'Boss' : 'Élite', '#ff6b5e');
    }
    for (const d of w.drops) {
      if (!d.item || d.t < 0 || !w.shown(d) || !['epique', 'legendaire', 'mythique', 'unique', 'dofus'].includes(d.item.rarity)) continue;
      if (Math.hypot(d.x - p.x, d.y - p.y) > 48 * 40) continue;
      pose(`d${d.uid}`, d.x, d.y, 'Butin', '#ffa94d');
    }
    for (const q of w.players) if (q !== p && !q.dead) pose(`j${q.id}`, q.x, q.y, q.nom ?? 'Allié', '#6fb6ff');
    for (const [k, e] of this.fleches) if (!vus.has(k)) { e.remove(); this.fleches.delete(k); }
  }
  private cacherFleches() { for (const e of this.fleches.values()) e.remove(); this.fleches.clear(); }
  /** 13A : bulle en haut quand un objet tombé vaut mieux que le tien ; Équiper en un toucher, ✕ pour ignorer. */
  private majMieux() {
    const w = this.jeu.world;
    if (this.mieuxEl && !w.drops.some(d => d.uid === +this.mieuxEl!.dataset.uid!)) { this.mieuxEl.remove(); this.mieuxEl = null; }
    if (this.mieuxEl) return;
    for (const d of w.drops) {
      if (this.mieuxVu.has(d.uid) || !d.item || d.t < 0 || !w.shown(d)) continue;
      this.mieuxVu.add(d.uid);
      const m = mieuxQueLeTien(w, d.uid); if (!m) continue;
      const e = this.mieuxEl = document.createElement('div'); e.className = 'mieux'; e.dataset.uid = String(d.uid);
      e.innerHTML = `<img src="${v(`assets/ui/objets/${m.icone}.webp`)}" alt="" onerror="this.style.visibility='hidden'"><span><b>${m.nom}</b> mieux que ce que tu portes<i>${m.texte}</i></span><em>Équiper</em><s>✕</s>`;
      e.querySelector('em')!.addEventListener('pointerdown', ev => { ev.preventDefault(); this.jeu.equiper(d.uid); e.remove(); this.mieuxEl = null; });
      e.querySelector('s')!.addEventListener('pointerdown', ev => { ev.preventDefault(); e.remove(); this.mieuxEl = null; });
      this.el.appendChild(e);
      setTimeout(() => { if (this.mieuxEl === e) { e.remove(); this.mieuxEl = null; } }, 9000);
      this.vibrer(25);
      break;
    }
  }

  // ---------- Personnaliser (17A) : glisser chaque bouton, pincer ou curseur pour la taille, transparence ----------
  editer() {
    if (this.edition) return;
    this.edition = { sel: null }; this.annulerTout(); this.el.classList.add('edit');
    const barre = document.createElement('div'); barre.className = 'barre-edit';
    this.el.appendChild(barre);
    this.majEdition();
    const glisse = (b: HTMLElement, cle: string) => {
      const bas = (e: PointerEvent) => {
        if (!this.edition) return;
        e.stopPropagation(); this.edition.sel = cle; this.majEdition();
        const x0 = e.clientX, y0 = e.clientY, p0 = { ...this.places[cle] };
        const bouge = (m: PointerEvent) => { this.places[cle] = { ...p0, x: Math.max(0.04, Math.min(0.96, p0.x + (m.clientX - x0) / this.larg())), y: Math.max(0.06, Math.min(0.96, p0.y + (m.clientY - y0) / innerHeight)) }; this.placer(); };
        const fin = () => { window.removeEventListener('pointermove', bouge); window.removeEventListener('pointerup', fin); };
        window.addEventListener('pointermove', bouge); window.addEventListener('pointerup', fin);
      };
      b.addEventListener('pointerdown', bas, true);
      this.finEdition.push(() => b.removeEventListener('pointerdown', bas, true));
    };
    glisse(this.att, 'att'); this.sorts.forEach(b => glisse(b, 'att')); glisse(this.bondEl, 'bond'); glisse(this.potEl, 'pot');
  }
  private finEdition: (() => void)[] = [];
  private choisirEdition(e: PointerEvent, cle: string) { e.stopPropagation(); if (this.edition) { this.edition.sel = cle; this.majEdition(); } }
  private majEdition() {
    const ed = this.edition, barre = this.el.querySelector<HTMLDivElement>('.barre-edit'); if (!ed || !barre) return;
    const sel = ed.sel ? this.places[ed.sel] : null, noms: Record<string, string> = { att: 'Attaque et sorts', bond: 'Bond', pot: 'Potion' };
    barre.innerHTML = `${(['droitier', 'gaucher', 'petites', 'deplie'] as Disposition[]).map(d => `<button data-d="${d}">${{ droitier: 'Droitier', gaucher: 'Gaucher', petites: 'Petites mains', deplie: 'Honor déplié' }[d]}</button>`).join('')}
      ${sel ? `<span>${noms[ed.sel!]} : taille</span><input type="range" min="60" max="160" value="${Math.round(sel.t * 100)}" data-t>` : '<span>Touche un bouton pour le régler, glisse-le pour le déplacer</span>'}
      <button class="v" data-fin>Terminé</button>`;
    barre.querySelectorAll<HTMLElement>('[data-d]').forEach(b => b.addEventListener('click', () => { this.places = dispositionDe(b.dataset.d as Disposition); this.placer(); }));
    barre.querySelector<HTMLInputElement>('[data-t]')?.addEventListener('input', ev => { if (ed.sel) { this.places[ed.sel] = { ...this.places[ed.sel], t: +(ev.target as HTMLInputElement).value / 100 }; this.placer(); } });
    barre.querySelector('[data-fin]')!.addEventListener('click', () => {
      ecrire(CLE, this.places); this.edition = null; this.el.classList.remove('edit'); barre.remove();
      for (const f of this.finEdition) f(); this.finEdition = [];
    });
    this.el.querySelectorAll('.ctl').forEach(c => c.classList.toggle('sel', !!ed.sel && ((c as HTMLElement).dataset.place === ed.sel || (ed.sel === 'att' && c.classList.contains('sort')))));
  }

  // ---------- 20A : trois bulles au premier lancement ----------
  private intro(i: number) {
    const BULLES: [string, string][] = [
      ['Se déplacer', 'Pose le pouce n\'importe où à gauche et glisse : le joystick naît sous ton doigt. Touche le sol pour y aller.'],
      ['Attaquer et viser', 'Garde le gros bouton pour frapper. Glisse depuis un sort pour viser, relâche sur ✕ pour annuler. Touche un monstre pour le verrouiller.'],
      ['Le Bond', 'Balaye vers le haut à droite (ou le bouton Bond) pour bondir dans la direction du joystick.'],
    ];
    this.el.querySelector('.carte')?.remove();
    if (i >= BULLES.length) { ecrire(CLE_INTRO, true); return; }
    const c = document.createElement('div'); c.className = 'carte';
    c.innerHTML = `<h4>${BULLES[i][0]} <small style="font:400 12px Lexend;color:#8e8a78">${i + 1} / 3</small></h4>${BULLES[i][1]}<div class="bt"><button data-p>Passer</button><button class="v" data-s>${i < 2 ? 'Suivant' : 'Jouer'}</button></div>`;
    c.querySelector('[data-p]')!.addEventListener('click', () => this.intro(99));
    c.querySelector('[data-s]')!.addEventListener('click', () => this.intro(i + 1));
    this.el.appendChild(c);
  }

  // ---------- 21C : en quittant, continuer seul (ordres) ou garder la partie ; retenu ----------
  private demanderQuitter() {
    const r = lire<'seul' | 'garder' | null>(CLE_QUITTER, null);
    if (r) { this.jeu.quitter(r); return; }
    this.el.querySelector('.carte')?.remove();
    const c = document.createElement('div'); c.className = 'carte';
    c.innerHTML = `<h4>Tu quittes la partie</h4>Ton héros peut continuer seul pendant ton absence : il chasse et ramasse pour toi, tu retrouves tout au retour.
      <div class="bt"><button data-q="garder">Garder la partie</button><button class="v" data-q="seul">Continuer seul</button></div>
      <label><input type="checkbox" data-ret> Retenir pour les fois suivantes</label><div class="bt"><button data-q="rester">Rester</button></div>`;
    c.querySelectorAll<HTMLElement>('[data-q]').forEach(b => b.addEventListener('click', () => {
      const q = b.dataset.q as 'garder' | 'seul' | 'rester'; c.remove();
      if (q === 'rester') return;
      if (c.querySelector<HTMLInputElement>('[data-ret]')!.checked) ecrire(CLE_QUITTER, q);
      this.jeu.quitter(q);
    }));
    this.el.appendChild(c);
  }
}

/** 9A : anneau de vie sous les pieds (rouge = vie, bleu autour = bouclier), dessiné par la scène dans le monde. */
export function anneauVie(g: { lineStyle(w: number, c: number, a: number): unknown; beginPath(): unknown; moveTo(x: number, y: number): unknown; lineTo(x: number, y: number): unknown; strokePath(): unknown }, p: Player) {
  if (p.dead) return;
  const s = ISO.toScreen(p.x, p.y), rx = 30, ry = 15;
  const arc = (frac: number, r: number, c: number, a: number, wd: number) => {
    if (frac <= 0) return;
    g.lineStyle(wd, c, a); g.beginPath();
    const n = Math.max(2, Math.ceil(48 * frac));
    for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + (i / n) * frac * Math.PI * 2, x = s.x + Math.cos(t) * rx * r, y = s.y + Math.sin(t) * ry * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.strokePath();
  };
  arc(1, 1, 0x000000, 0.35, 5);
  const f = Math.max(0, Math.min(1, p.hp / p.maxHp));
  arc(f, 1, f < 0.25 ? 0xff3b30 : 0xd9443a, 0.9, 3.5);
  if (p.shield > 0) arc(Math.min(1, p.shield / p.maxHp), 1.25, 0x6fb6ff, 0.9, 2.5);
}
