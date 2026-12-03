import type { World } from '../../sim/world';
import type { SimEvent } from '../../sim/events';
import { GAME_DATA, ITEMS } from '../../sim/data';
import { RARITY_COLORS, RARITY_NAMES } from '../../sim/items';
import { cleClasse, nomOrdre, pauserPilote } from '../../sim/idle/pilote';
import { encaisser, roleDe, ROLES, verifierSucces, type Role } from '../../sim/idle/etat';
import { lireEtatIdle, sauverEtatIdle } from './etat';
import { jourIdle } from './scene';
import { TETES, type Onglet } from './accueil';
import { cadreDe, CSS_CADRE, placerPoints, portrait, type FenIdle } from './menus';
import { REGLES_IDOLES, scoreIdoles } from '../../sim/idoles';
import { v } from '../assetUrl';

/** Diablofus Idle : l'interface en jeu (« Idle interface : 1A 2A+2B 3A+3B 4A 5A+5B 6A 7B 8A 9A 10A 11A »).
 *  L'interface de Diablofus est cachée (1A) ; à la place : le groupe (2A, clic = la caméra le suit 2B), l'ordre avec ses gains
 *  par heure et la suite de la file (3A+3B), les gains de la séance (4A), les menus d'Idle et « Héros » (5A+5B), le fil des
 *  moments marquants (6A), le mode écran (8A), les contrats du jour en direct (9A). Pas de jeu à la main (7B). */

export type FenetreHeros = 'car' | 'sorts' | 'inv' | 'job' | 'elevage' | 'bestiaire' | 'almanax' | 'hdv' | 'dofus' | 'tresor' | 'idoles' | 'garde' | 'coffre';
/** Une entrée de la colonne des menus (« Idle menus : » 1A) : un onglet de l'accueil, une fenêtre du héros, une fenêtre d'Idle, la carte. */
type Entree = { m: Onglet } | { f: FenetreHeros } | { i: FenIdle } | { carte: true } | { url: string };
export interface OptionsIdleHud {
  /** Emplacement du perso de chaque joueur (players[i]). */
  slots: number[];
  noms: string[];
  sexes: ('m' | 'f')[];
  suivre: (i: number) => void;
  menu: (onglet: Onglet) => void;
  fenetre: (f: FenetreHeros) => void;
  idle: (f: FenIdle) => void;
  carte: () => void;
  ordres: () => void;
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const nf = (n: number) => Math.round(n).toLocaleString('fr-FR');
/** 1A : quatre familles, icônes officielles de Dofus 3 (public/assets/ui/menu). 13A : Dofus, Trésor, Idoles, Apparence en plus du héros. */
const FAMILLES: [string, [string, string, Entree, string?][]][] = [
  // « Idle en jeu : » 3B : Groupe, Objectifs, Renaissance et Journal sont des fenêtres en jeu (plus d'accueil)
  ['Groupe', [['character', 'Groupe et rôles', { m: 'groupe' }], ['quetes/questObjective.png', 'Objectifs : places de héros', { m: 'objectifs' }], ['success', 'Succès', { i: 'succes' }], ['breach', 'Renaissance', { m: 'renaissance' }],
    ['quetes/questPrincipale.png', 'Journal d’Idle', { m: 'journal' }]]],
  ['Héros suivi', [['inventory', 'Sac', { f: 'inv' }, 'I'], ['./coffre_tresor.webp', 'Coffre partagé', { f: 'coffre' }], ['characteristic', 'Caractéristiques', { f: 'car' }, 'C'], ['spells', 'Sorts', { f: 'sorts' }, 'S'],
    ['job', 'Métiers', { f: 'job' }, 'J'], ['mount', 'Montures', { f: 'elevage' }], ['bestiary', 'Bestiaire', { f: 'bestiaire' }, 'B'],
    ['campagne', 'Dofus et trophées', { f: 'dofus' }], ['objets/178109.webp', 'Idoles : difficulté du groupe', { f: 'idoles' }]]],
  ['Monde', [['quest', 'Quêtes', { i: 'quetes' }, 'L'], ['map', 'Carte', { carte: true }, 'M'], ['calendar', 'Almanax', { f: 'almanax' }], ['hdv', 'Hôtel de Vente', { f: 'hdv' }]]],
  ['Compte', [['shop', 'Boutique', { i: 'boutique' }], ['social', 'Social', { i: 'social' }], ['ladder', 'Classement', { i: 'classement' }],
    ['guide', 'Guide', { i: 'guide' }], ['options', 'Réglages', { i: 'reglages' }, 'O'], ['home', 'Jouer à Diablofus', { url: './' }]]],
];

const CSS = `
#ih{position:fixed;inset:0;z-index:29;pointer-events:none;font:500 12.5px/1.35 Lexend,Nunito,system-ui,sans-serif;color:#e8e2d4}
#ih *{box-sizing:border-box}
#ih .pan{pointer-events:auto;background:#14161ee8;border-radius:10px;box-shadow:0 0 0 1px #c9a35a55,0 6px 18px #000a}
#ih button{font:400 12px Rowdies,Lexend,sans-serif;color:#12141b;background:#c9a35a;border:0;border-radius:6px;padding:5px 10px;cursor:pointer}
#ih button.g{background:#2a2c34;color:#e8e2d4;box-shadow:inset 0 0 0 1px #c9a35a66}
#ih button:disabled{opacity:.45;cursor:default}
#ih .t{font:600 10px Lexend,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#a7a28a}
#ih .grp{position:absolute;left:12px;top:10px;width:min(270px,40vw);display:grid;gap:6px}
#ih .hero{display:grid;grid-template-columns:44px minmax(0,1fr);gap:8px;align-items:center;padding:6px 9px;cursor:pointer;text-align:left}
#ih .hero.chef{box-shadow:0 0 0 1px #e6b85c,0 6px 18px #000a}
#ih .hero.suivi{background:#1d2130ee}
#ih .hero img{width:44px;height:44px;border-radius:50%;background:#232733;box-shadow:inset 0 0 0 1px #4a5166}
#ih .hero.mort img{filter:grayscale(1) brightness(.6)}
#ih .hero .idle-po img{width:34px;height:34px}#ih.ecran .hero .idle-po img{width:24px;height:24px}
#ih .hero .l{display:flex;justify-content:space-between;gap:6px;align-items:baseline;min-width:0}
#ih .hero b{font:400 13px Rowdies,Lexend,sans-serif;color:#f4ead0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ih .hero i{font-style:normal;color:#a7a28a;font-size:11px}
#ih .role{flex:none;font:700 9px Lexend,sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:1px 6px;border-radius:4px;background:#2b3040;color:#8fc3ff}
#ih .jg{height:6px;border-radius:3px;background:#2b2b2e;overflow:hidden;margin-top:3px}#ih .jg u{display:block;height:100%}
#ih .pv u{background:linear-gradient(90deg,#d9473a,#f0735f)}#ih .xp u{background:#b9e54b}
#ih .rap{position:absolute;left:50%;top:96px;transform:translateX(-50%);width:min(620px,60vw);padding:9px 34px 9px 14px;display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;pointer-events:auto;background:#1d2414f0;border-color:#5d7a2c;font-size:13px}
#ih .rap b{color:#d3f46f}#ih .rap .fort{color:#ffc14d;font-weight:700}
#ih .rap .x{position:absolute;right:6px;top:5px;background:none;border:0;color:#c9a35a;cursor:pointer;font-size:14px}
#ih .ord{position:absolute;left:50%;top:10px;transform:translateX(-50%);width:min(560px,46vw);padding:7px 12px 8px;display:grid;gap:4px}
#ih .ord .z{font:400 12px Rowdies,Lexend,sans-serif;color:#c9a35a;text-align:center}
#ih .ord .l1{display:flex;align-items:center;gap:8px}
#ih .ord .l1 b{flex:1;min-width:0;font:400 15px Rowdies,Lexend,sans-serif;color:#f4ead0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ih .ord .etat{color:#c9a35a;white-space:nowrap;font-size:12px}
#ih .ord .kp{display:flex;flex-wrap:wrap;gap:4px 14px;color:#a7a28a;font-size:12px}#ih .ord .kp em{font-style:normal;color:#b9e54b;font-weight:700}
#ih .ord .suite{display:flex;flex-wrap:wrap;gap:5px;font-size:11px;color:#a7a28a;align-items:center}
#ih .ord .suite span{background:#232733;border-radius:5px;padding:1px 7px;color:#d8cfb4}
#ih .gains{position:absolute;right:12px;top:10px;width:180px;padding:8px 11px;display:grid;gap:2px}
#ih .gains div{display:flex;justify-content:space-between}#ih .gains em{font-style:normal;color:#b9e54b;font-weight:700}
#ih .menu{position:absolute;right:12px;top:118px;display:grid;gap:6px;width:180px}
#ih .menu .fam{padding:5px 7px 7px;display:grid;gap:4px}
#ih .menu .ics{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
#ih .menu .ic{position:relative;height:36px;padding:0;background:#232733;display:grid;place-items:center;box-shadow:inset 0 0 0 1px #3a3f50}
#ih .menu .ic:hover{background:#2f3444;box-shadow:inset 0 0 0 1px #c9a35a}
#ih .menu .ic img{width:28px;height:28px;object-fit:contain}
#ih .menu .ic kbd{position:absolute;right:2px;bottom:0;font:600 9px ui-monospace,monospace;color:#c9a35a}
#ih .fil{position:absolute;left:12px;bottom:12px;width:min(380px,40vw);padding:8px 11px;display:grid;gap:2px;font-size:12px;color:#cfc8b0}
#ih .fil span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ih .fil small{color:#7d796a;margin-right:6px;font-variant-numeric:tabular-nums}
#ih .bas{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);padding:6px 10px;display:flex;gap:8px}
#ih .ctr{position:absolute;right:12px;bottom:12px;width:min(310px,32vw);padding:8px 11px;display:grid;gap:6px;font-size:12px}
#ih .ctr .c{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;align-items:center}
#ih .ctr .c span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ih .ctr .c .jg{grid-column:1/-1;margin:0}#ih .ctr .c .jg u{background:#e6b85c}#ih .ctr .c.fini .jg u{background:#b9e54b}
#ih .ctr .c button{padding:2px 8px;font-size:11px}#ih .ctr .ok{color:#b9e54b}
#ih .ctr .note{color:#b9e54b;font-size:11.5px}
/* mode écran (8A) : une fine barre en haut, le reste caché */
#ih.ecran .ord,#ih.ecran .gains,#ih.ecran .menu,#ih.ecran .fil,#ih.ecran .ctr{display:none}
#ih.ecran .grp{display:flex;width:auto;gap:6px}#ih.ecran .hero{grid-template-columns:30px 90px;padding:4px 7px}#ih.ecran .hero img{width:30px;height:30px}
#ih.ecran .hero .l .role,#ih.ecran .hero i{display:none}
#ih.ecran .bas{bottom:auto;top:10px;left:auto;right:12px;transform:none}
#ih .bas .mini{display:none}#ih.ecran .bas .mini{display:inline;align-self:center;font-size:12px;color:#a7a28a;padding-right:4px}#ih.ecran .bas .mini em{font-style:normal;color:#b9e54b}
/* la carte du monde (M) prend tout l'écran : l'interface d'Idle s'efface le temps qu'elle est ouverte */
body:has(.dw.cm) #ih,body:has(.dw.cm) #imf,body:has(.dw.cm) #ordres-fen{display:none!important}
/* Idle : la barre de « Diablofus en ordres » est remplacée par le panneau de l'ordre ; la fenêtre des ordres au milieu */
#ordres-panneau{display:none!important}
#ordres-fen{right:auto!important;left:12px;top:290px!important;bottom:130px!important}
#ordres-decision{top:138px!important}
/* téléphone (11A) : le même, en plus serré */
@media (max-width:760px){
  #ih{font-size:11.5px}
  #ih .grp{left:6px;top:6px;right:6px;width:auto;display:flex;gap:4px}
  #ih .hero{flex:1;min-width:0;grid-template-columns:28px minmax(0,1fr);gap:5px;padding:4px 6px}#ih .hero img{width:28px;height:28px}
  #ih .hero .role,#ih .hero i{display:none}#ih .hero b{font-size:11.5px}
  #ih .gains,#ih .fil{display:none}
  #ih .ord{top:auto;bottom:calc(52px + env(safe-area-inset-bottom));width:calc(100vw - 12px)}
  #ih .ord .z{display:none}
  #ih .menu{top:auto;right:6px;left:6px;bottom:calc(6px + env(safe-area-inset-bottom));width:auto;display:flex;gap:4px;overflow-x:auto}
  #ih .menu .fam{flex:none;padding:4px}#ih .menu .fam .t{display:none}#ih .menu .ics{display:flex}#ih .menu .ic{width:34px;height:34px}#ih .menu .ic kbd{display:none}
  #ih .ctr{top:58px;bottom:auto;right:6px;width:min(250px,60vw)}
  #ih .bas{display:none}
  #ordres-fen{left:6px;top:56px!important;bottom:120px!important;width:calc(100vw - 12px)!important}
}
`;

interface Ligne { t: number; texte: string }

export class IdleHud {
  private root: HTMLDivElement;
  private style: HTMLStyleElement;
  private h: Record<'grp' | 'ord' | 'gains' | 'menu' | 'fil' | 'ctr' | 'bas', HTMLDivElement>;
  private cache: Record<string, string> = {};
  private suivi = 0;
  private ecran = false;
  private note = '';
  private noteT = 0;
  /** Séance (4A) : départ et ce qui a été gagné depuis l'ouverture de la page. */
  private debut = performance.now();
  private gains = { xp: 0, kamas: 0, objets: 0, tues: 0 };
  private avant: { level: number; xp: number; kamas: number; tues: number; journal: number }[] = [];
  private fil: Ligne[] = [];

  constructor(private world: World, private o: OptionsIdleHud) {
    this.style = document.createElement('style'); this.style.textContent = CSS + CSS_CADRE; document.head.appendChild(this.style);
    const r = this.root = document.createElement('div'); r.id = 'ih';
    const pan = (c: string) => { const d = document.createElement('div'); d.className = `pan ${c}`; r.appendChild(d); return d; };
    this.h = { grp: document.createElement('div'), ord: pan('ord'), gains: pan('gains'), menu: document.createElement('div'), fil: pan('fil'), ctr: pan('ctr'), bas: pan('bas') };
    this.h.grp.className = 'grp'; this.h.menu.className = 'menu'; r.prepend(this.h.grp); r.appendChild(this.h.menu);
    document.body.appendChild(r);
    r.addEventListener('click', e => this.clic(e));
    this.avant = world.players.map(p => ({ level: p.level, xp: p.xp, kamas: p.kamas, tues: p.pilote?.bilan.tues ?? 0, journal: p.pilote?.journal.length ?? 0 }));
    this.dessinerMenu();
    this.maj();
    this.rapport();
  }

  /** « Idle en jeu : » 2A : le rapport d'absence en bandeau à l'arrivée, avec son moment fort ; la croix le range. */
  private rapport() {
    const r = lireEtatIdle().rapport;
    if (!r) return;
    const m = Math.round(r.duree / 60), d = m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`;
    const b = document.createElement('div'); b.className = 'pan rap';
    b.innerHTML = `<b>Pendant ton absence · ${d}</b><span class="fort">✦ ${esc(r.moment)}</span>${r.lignes.map(l => `<span>${esc(l)}</span>`).join('')}<button type="button" class="x" title="Fermer">✕</button>`;
    b.querySelector('button')!.addEventListener('click', ev => { ev.stopPropagation(); const e = lireEtatIdle(); e.rapport = null; sauverEtatIdle(e, true); b.remove(); });
    this.root.appendChild(b);
  }

  detruire() { this.root.remove(); this.style.remove(); }
  get suiviIndex() { return this.suivi; }

  /** Message de la partie (succès de groupe, toasts) : passe dans le fil. */
  dire(texte: string) { this.ajouter(texte); }

  /** Événements de la partie (6A) : élites et boss vaincus, butins Rare et plus. */
  evenement(e: SimEvent) {
    if (e.k === 'kill') {
      const m = GAME_DATA.monsters[e.monster];
      if (m?.boss || m?.elite) this.ajouter(`${m.boss ? 'Boss' : 'Élite'} vaincu : <em>${esc(m.name)}</em>`);
    } else if (e.k === 'loot') {
      this.gains.objets++;
      if (e.item.rarity !== 'commun') this.ajouter(`Butin : <em style="color:${RARITY_COLORS[e.item.rarity]}">${esc(ITEMS.equipment[e.item.id]?.name ?? e.item.id)}</em> (${RARITY_NAMES[e.item.rarity]})`);
    }
  }

  private ajouter(html: string) {
    if (!lireEtatIdle().reglages.alertes && !/^Succès/.test(html)) return;   // 17B : le fil peut se taire
    this.fil.push({ t: Date.now(), texte: html });
    if (this.fil.length > 30) this.fil.splice(0, this.fil.length - 30);
  }

  /** Deux fois par seconde : relevés de la séance, puis chaque panneau n'est réécrit que si son texte change. */
  maj() {
    const w = this.world;
    w.players.forEach((p, i) => {
      const a = this.avant[i] ?? (this.avant[i] = { level: p.level, xp: p.xp, kamas: p.kamas, tues: 0, journal: 0 });
      // XP : même niveau = différence ; niveau(x) gagné(s) = la fin de chaque niveau passé, puis l'XP du nouveau
      let dxp = 0;
      if (p.level === a.level) dxp = p.xp - a.xp;
      else if (p.level > a.level) { dxp = p.cls.xpBase * a.level - a.xp + p.xp; for (let n = a.level + 1; n < p.level; n++) dxp += p.cls.xpBase * n; }
      if (dxp > 0) this.gains.xp += dxp;
      if (p.kamas > a.kamas) this.gains.kamas += p.kamas - a.kamas;
      const e = p.pilote;
      if (e) {
        if (i === 0 && e.bilan.tues > a.tues) this.gains.tues += e.bilan.tues - a.tues;
        const nom = this.o.noms[i] ?? '';
        if (e.journal.length < a.journal) a.journal = 0;   // journal raccourci (il ne garde que les dernières lignes)
        for (const l of e.journal.slice(a.journal)) {
          if (l.genre === 'niveau' || l.genre === 'mort' || (l.genre === 'butin' && i === 0) || (l.genre === 'info' && /Zaap/.test(l.texte)))
            this.ajouter(`${esc(nom)} : ${esc(l.texte)}`);
        }
        a.journal = e.journal.length; a.tues = e.bilan.tues;
      }
      a.level = p.level; a.xp = p.xp; a.kamas = p.kamas;
    });
    if (this.suivi >= w.players.length) this.suivi = 0;
    // 14B : l'offrande de l'Almanax dans le sac du chef fait avancer son contrat ; 9B : points placés selon le rôle
    const ei = lireEtatIdle(), chef = w.players[0];
    for (const c of ei.contrats.liste) if (c.objet && !c.pris) c.fait = Math.min(c.n, chef.resources[c.objet] ?? 0);
    placerPoints(w, this.o.slots);
    this.poser('grp', this.groupe());
    this.poser('ord', this.ordre());
    this.poser('gains', this.seance());
    this.poser('fil', `<span class="t">Ce qui se passe</span>${this.fil.slice(-5).reverse().map(l => `<span><small>${new Date(l.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small>${l.texte}</span>`).join('') || '<span>Le groupe part à l\'aventure…</span>'}`);
    this.poser('ctr', this.contrats());
    this.poser('bas', `<span class="mini">XP <em>+${nf(this.gains.xp)}</em> · Kamas <em>+${nf(this.gains.kamas)}</em></span><button type="button" class="g" data-ecran="1">${this.ecran ? '▣ Tout afficher' : '▢ Mode écran'}</button>`);
  }

  private poser(k: keyof IdleHud['h'], html: string) { if (this.cache[k] !== html) { this.cache[k] = html; this.h[k].innerHTML = html; } }

  private groupe() {
    const w = this.world, e = lireEtatIdle(), cadre = cadreDe(e);
    return w.players.map((p, i) => {
      const cls = cleClasse(p), slot = this.o.slots[i], n = TETES[cls];
      const role: Role | null = w.players.length > 1 && slot != null ? roleDe(e, slot, cls) : null;
      const tete = v(`assets/accueil/${n ? `h_${n}${this.o.sexes[i] === 'f' ? 1 : 0}` : `c_${cls}`}.png`);
      return `<div class="pan hero ${i === 0 ? 'chef' : ''} ${i === this.suivi ? 'suivi' : ''} ${p.dead ? 'mort' : ''}" data-suivre="${i}" title="La caméra suit ce héros">
        ${portrait(`<img src="${tete}" alt="">`, cadre)}<div><div class="l"><b>${esc(this.o.noms[i] ?? '')}${i === 0 ? ' ★' : ''}</b>${role ? `<span class="role">${ROLES[role].nom}</span>` : ''}</div>
        <i>${esc(GAME_DATA.classes[cls]?.name ?? cls)} · niv. ${p.level}</i>
        <div class="jg pv"><u style="width:${Math.max(0, Math.min(100, p.hp / p.maxHp * 100)).toFixed(0)}%"></u></div>
        <div class="jg xp"><u style="width:${Math.max(0, Math.min(100, p.xp / p.xpNeeded * 100)).toFixed(0)}%"></u></div></div></div>`;
    }).join('');
  }

  private ordre() {
    const w = this.world, p = w.players[0], e = p.pilote, o = e?.file[0];
    const etat = !e ? 'Sans ordre' : e.pause ? 'En pause' : p.dead ? 'À terre…' : e.decision ? 'Attend ta décision' : e.cible != null ? 'Combat' : e.cours?.phase === 'voyage' ? 'En route' : 'En chemin';
    const h = (performance.now() - this.debut) / 3600e3, parH = (n: number) => h * 60 < 1 ? '…' : nf(n / h);
    const lieu = w.area?.name ?? w.zone.name;
    const suite = e?.file.slice(1, 4) ?? [];
    return `<span class="z">${esc(lieu)}</span>
      <div class="l1"><b>${o ? esc(nomOrdre(w, o)) : 'Aucun ordre : il chasse là où il est'}</b><span class="etat">${etat}</span>
        <button type="button" class="g" data-ordres="1">Ordres</button><button type="button" data-pause="1">${e?.pause ? 'Reprendre' : 'Pause'}</button></div>
      <div class="kp"><span><em>${parH(this.gains.xp)}</em> XP/h</span><span><em>${parH(this.gains.kamas)}</em> kamas/h</span><span><em>${parH(this.gains.tues)}</em> monstres/h</span><span>${e?.bilan.morts ?? 0} chute${(e?.bilan.morts ?? 0) > 1 ? 's' : ''}</span></div>
      ${suite.length ? `<div class="suite">Ensuite : ${suite.map(x => `<span>${esc(nomOrdre(w, x))}</span>`).join('')}</div>` : ''}`;
  }

  private seance() {
    const m = Math.floor((performance.now() - this.debut) / 60e3);
    return `<span class="t">Cette séance · ${m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`}</span>
      <div>XP <em>+${nf(this.gains.xp)}</em></div><div>Kamas <em>+${nf(this.gains.kamas)}</em></div><div>Objets <em>+${nf(this.gains.objets)}</em></div><div>Monstres <em>${nf(this.gains.tues)}</em></div>`;
  }

  private contrats() {
    const e = lireEtatIdle();
    if (this.note && performance.now() > this.noteT) this.note = '';
    const jour = e.contrats.jour === jourIdle() ? e.contrats.liste : [];
    return `<span class="t">Contrats du jour</span>${jour.map(c => {
      const fini = c.fait >= c.n;
      return `<div class="c ${fini ? 'fini' : ''}"><span>${esc(c.texte)}</span>${c.pris ? '<span class="ok">✓</span>' : fini ? `<button type="button" data-encaisser="${esc(c.id)}">Encaisser</button>` : `<span>${nf(c.fait)}/${nf(c.n)}</span>`}
        <div class="jg"><u style="width:${Math.min(100, c.fait / c.n * 100).toFixed(0)}%"></u></div></div>`;
    }).join('') || '<span>Les contrats arrivent…</span>'}${this.note ? `<span class="note">${esc(this.note)}</span>` : ''}`;
  }

  private dessinerMenu() {
    this.h.menu.innerHTML = FAMILLES.map(([fam, l]) => `<div class="pan fam"><span class="t">${fam}</span><div class="ics">${l.map(([ic, n, , t], j) =>
      `<button type="button" class="ic" data-ent="${FAMILLES.findIndex(f => f[0] === fam)}:${j}" title="${esc(n)}${t ? ` (${t})` : ''}"><img src="${v(ic.includes('/') ? `assets/ui/${ic}` : `assets/ui/menu/${ic}.png`)}" alt="${esc(n)}">${t ? `<kbd>${t}</kbd>` : ''}</button>`).join('')}</div></div>`).join('');
  }

  private clic(ev: Event) {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('button, [data-suivre]'); if (!b) return;
    const d = b.dataset, p = this.world.players[0];
    if (d.suivre != null) this.suivre(+d.suivre);
    else if (d.pause && p.pilote) pauserPilote(p, !p.pilote.pause);
    else if (d.ordres) this.o.ordres();
    else if (d.ent) {
      const [a, j] = d.ent.split(':').map(Number), en = FAMILLES[a]?.[1][j]?.[2]; if (!en) return;
      if ('m' in en) this.o.menu(en.m); else if ('f' in en) this.o.fenetre(en.f); else if ('i' in en) this.o.idle(en.i); else if ('url' in en) location.href = en.url; else this.o.carte();
    }
    else if (d.ecran) this.basculerEcran();
    else if (d.encaisser) this.encaisser(d.encaisser);
    this.maj();
  }
  /** Le héros i est suivi : caméra et fenêtres (2A + 2B). */
  suivre(i: number) { this.suivi = i; this.o.suivre(i); this.maj(); }
  basculerEcran(oui = !this.ecran) { this.ecran = oui; this.root.classList.toggle('ecran', oui); }
  /** Encaisser un contrat ou un défi : kamas au chef ; l'Almanax prend l'offrande de son sac (14B) ; les idoles du chef
   *  donnent plus d'Éclats (14A). */
  encaisser(id: string) {
    const p = this.world.players[0], e = lireEtatIdle();
    const c = e.contrats.liste.find(x => x.id === id);
    if (c?.objet && (p.resources[c.objet] ?? 0) < c.n) { this.note = "L'offrande n'est plus dans le sac du chef"; this.noteT = performance.now() + 6000; return; }
    const r = encaisser(e, id, 1 + scoreIdoles(this.world.idolesActives) * REGLES_IDOLES.pctParPoint / 100);
    if (!r) return;
    if (r.objet) { p.resources[r.objet] -= r.n; if (p.resources[r.objet] <= 0) delete p.resources[r.objet]; }
    if (r.kamas) p.kamas += r.kamas;   // en jeu, au chef (sa fiche est sauvée par la scène)
    this.note = `+${r.eclats} Éclats temporels${r.kamas ? `, +${nf(r.kamas)} kamas` : ''}`; this.noteT = performance.now() + 6000;
    for (const s of verifierSucces(e)) this.ajouter(`Succès de groupe : <em>${esc(s.nom)}</em>`);
    sauverEtatIdle(e, true);
    this.maj();
  }
}
