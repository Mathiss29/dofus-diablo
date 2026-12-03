import { COFFRE } from '../../sim/coffre';
import type { World } from '../../sim/world';
import type { Player } from '../../sim/player';
import type { SkillId } from '../../sim/defs';
import { GAME_DATA } from '../../sim/data';
import {
  CHASSE_V1, OBJECTIFS_PILOTE, ajouterOrdre, cleClasse, equiperLeMieux, type RegleSort,
} from '../../sim/idle/pilote';
import {
  BOUTIQUE_IDLE, CAMPAGNE_IDLE, SUCCES_IDLE, acheterPlaceFile, caracDuRole, chapitreEnCours, chapitreRempli, expeditionEclair, finirChapitre,
  lireParchemin, parcheminActif, prixPlaceFile, roleDe, ROLES, type Compteur, type EtatIdle,
} from '../../sim/idle/etat';
import { BOUTIQUE_OGRINES } from '../../sim/boutiqueOgrines';
import type { Stat } from '../../sim/items';
import { lireEtatIdle, sauverEtatIdle } from './etat';
import { jourIdle } from './scene';
import { API, Compte } from '../compte';
import { REGLES } from './panneauOrdres';
import type { Mode, Windows } from '../windows';
import { v } from '../assetUrl';

/** Diablofus Idle, les menus (ligne « Idle menus : 1A 2A+2C 3A+3B+3C 4A+4B+4C+4D 5A 6A+6B 7A 8A+8B+8C 9A+9B+9C 10A+10B 11A+11B+11C
 *  12A+12B 13A 14A+14B 15A 16A+16B+16C 17A+17B 18A+18B », Mathis 2026-12-01).
 *  - Les fenêtres de Diablofus montrent le héros que suit la caméra (2A) : elles voient un monde « par lui » (vuePour), avec un
 *    sélecteur de héros en haut (2C), et des boutons d'Idle : sac (8A-8C), caracs par rôle (9B), règles des sorts (9C),
 *    « Chasser ce monstre » au Bestiaire (11B).
 *  - Les fenêtres propres à Idle : Quêtes (5A, 6A+6B), Boutique (3A-3C, 4A-4D, 12B), Succès (15A), Social et Classement
 *    (16A+16C), Guide et Réglages (17A+17B). */

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const nf = (n: number) => Math.round(n).toLocaleString('fr-FR');

/** Le monde vu par un autre héros : `player` est lui, et chaque méthode appelée joue « comme lui » (World.commeJoueur). */
export function vuePour(w: World, q: Player): World {
  if (q === w.players[0]) return w;
  return new Proxy(w, {
    get(t, k, r) {
      if (k === 'player') return q;
      const v = Reflect.get(t, k, r);   // les accesseurs (quetes…) lisent aussi « player » par la vue
      return typeof v === 'function' ? (...a: unknown[]) => t.commeJoueur(q, () => (v as (...x: unknown[]) => unknown).apply(t, a)) : v;
    },
    set(t, k, v) { return Reflect.set(t, k, v, t); },
  });
}

/** Cadres de portrait (4D), dessinés par Mathis. Clé = article Ogrines sans le « c » ; valeur = taille du trou par rapport à l'image. */
export const CADRES: Record<string, number> = {
  cuivre: 0.678, argent: 0.723, or: 0.628, eclats: 0.604, bouftou: 0.615,
  wabbit: 0.49, foret: 0.65, givre: 0.649, braise: 0.591, renaissance: 0.622,
};
/** Portrait entouré du cadre `k` (rien si aucun cadre). */
export function portrait(img: string, k: string): string {
  const t = CADRES[k];
  return t ? `<span class="idle-po" style="--cad:url('${v(`assets/ui/cadres/${k}.webp`)}');--k:${(1.06 / t).toFixed(3)}">${img}</span>` : img;
}
export const cadreDe = (e: EtatIdle) => e.boutique.cadre in CADRES ? e.boutique.cadre : '';
/** CSS commun aux portraits encadrés. */
export const CSS_CADRE = `.idle-po{position:relative;display:block;line-height:0;align-self:center;justify-self:center;height:max-content}.idle-po>*{display:block}.idle-po::after{content:'';position:absolute;inset:calc(50% - var(--k) * 50%);background:var(--cad) center/contain no-repeat;pointer-events:none}`;

/** Fenêtres de héros (où le sélecteur 2C apparaît). */
const FEN_HEROS = new Set<Mode>(['inv', 'car', 'sorts', 'job', 'elevage', 'bestiaire', 'succes', 'dofus', 'tresor', 'idoles', 'garde', 'art', 'forge', 'coffre']);

export type FenIdle = 'quetes' | 'boutique' | 'succes' | 'social' | 'classement' | 'guide' | 'reglages';
export interface OptionsMenus {
  windows: Windows;
  noms: string[];
  slots: number[];
  suivi: () => number;
  suivre: (i: number) => void;
  /** Kamas, sac : la fiche du chef est sauvée par la scène. */
  sauver: () => void;
  dire: (t: string) => void;
  encaisser: (id: string) => void;
}

const CSS = `
#imf{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:31;width:min(640px,94vw);max-height:min(620px,86vh);display:flex;flex-direction:column;
  background:#14161ef4;border-radius:12px;box-shadow:0 0 0 1px #c9a35a77,0 14px 40px #000c;font:500 13px/1.4 Lexend,Nunito,system-ui,sans-serif;color:#e8e2d4}
#imf[hidden]{display:none}
#imf *{box-sizing:border-box}
#imf .hd{display:flex;align-items:center;gap:10px;padding:10px 14px 8px;border-bottom:1px solid #2c2f3a}
#imf .hd img{width:28px;height:28px;object-fit:contain}
#imf .hd b{flex:1;font:400 17px Rowdies,Lexend,sans-serif;color:#f4ead0}
#imf .hd .x{cursor:pointer;color:#a7a28a;font-size:20px;padding:0 4px}
#imf .ongs{display:flex;gap:4px;padding:8px 14px 0;flex-wrap:wrap}
#imf .ongs span{cursor:pointer;padding:5px 11px;border-radius:7px 7px 0 0;background:#1f222c;color:#a7a28a;font-size:12.5px}
#imf .ongs span.on{background:#2a2e3b;color:#f4ead0;box-shadow:inset 0 -2px 0 #c9a35a}
#imf .co{overflow:auto;padding:12px 14px 14px;display:grid;gap:8px;align-content:start}
#imf .li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 10px;align-items:center;padding:8px 10px;border-radius:8px;background:#1c1f29}
#imf .li b{font:400 13.5px Rowdies,Lexend,sans-serif;color:#f4ead0}
#imf .li small,#imf .mini{color:#a7a28a;font-size:11.5px}
#imf .li .jg{grid-column:1/-1;height:6px;border-radius:3px;background:#2b2b2e;overflow:hidden}#imf .li .jg u{display:block;height:100%;background:#e6b85c}
#imf .li.fini .jg u{background:#b9e54b}#imf .li.fait{opacity:.6}
#imf .ok{color:#b9e54b}#imf .non{color:#e8836f}
#imf button{font:400 12px Rowdies,Lexend,sans-serif;color:#12141b;background:#c9a35a;border:0;border-radius:6px;padding:5px 10px;cursor:pointer;white-space:nowrap}
#imf button.g{background:#2a2c34;color:#e8e2d4;box-shadow:inset 0 0 0 1px #c9a35a66}
#imf button:disabled{opacity:.45;cursor:default}
#imf .solde{display:flex;gap:14px;flex-wrap:wrap;padding:6px 10px;border-radius:8px;background:#232733;font-size:12.5px}#imf .solde em{font-style:normal;color:#e6b85c;font-weight:700}
#imf .cadres{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
#imf .cad{display:grid;justify-items:center;gap:6px;padding:10px 6px;border-radius:8px;background:#1c1f29;text-align:center;font-size:12px}
#imf .cad .idle-po{margin:16px 0 14px}#imf .cad i{display:block;width:46px;height:46px;border-radius:50%;background:#2b3040}
#imf .cad.on{box-shadow:inset 0 0 0 1px #b9e54b}
#imf .msg{color:#b9e54b;min-height:1.2em}
#imf h4{margin:6px 0 0;font:400 13px Rowdies,Lexend,sans-serif;color:#c9a35a}
#imf p{margin:0}
#imf label.r{display:flex;gap:8px;align-items:center;cursor:pointer;padding:6px 10px;border-radius:8px;background:#1c1f29}
/* dans les fenêtres de Diablofus */
.win .idle-heros{display:flex;gap:4px;flex-wrap:wrap;padding:6px 10px;align-items:center;font:500 12px Lexend,sans-serif;color:#d8cfb4;background:#14161ecc}
.win .idle-heros span{cursor:pointer;padding:3px 10px;border-radius:12px;background:#232733;color:#e8e2d4}
.win .idle-heros span.on{background:#c9a35a;color:#12141b}
.win .idle-barre{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:6px 10px;margin:4px 8px;border-radius:8px;background:#1c1f29e8;font:500 12px Lexend,sans-serif;color:#e8e2d4}
.win .idle-barre button{font:400 12px Rowdies,Lexend,sans-serif;color:#12141b;background:#c9a35a;border:0;border-radius:6px;padding:4px 9px;cursor:pointer}
.win .idle-barre button.g{background:#2a2c34;color:#e8e2d4;box-shadow:inset 0 0 0 1px #c9a35a66}
.win .idle-barre label{display:flex;gap:5px;align-items:center;cursor:pointer}
.win .idle-barre select{font:500 12px Lexend,sans-serif;background:#232733;color:#e8e2d4;border:1px solid #4a5166;border-radius:5px}
.win .idle-barre .t{flex:1;min-width:100px}
.win .idle-regles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr) auto);gap:4px 10px;padding:8px 10px;margin:4px 8px;border-radius:8px;background:#1c1f29e8;font:500 12px Lexend,sans-serif;color:#e8e2d4;align-items:center}
.win .idle-regles b{grid-column:1/-1;font:400 13px Rowdies,Lexend,sans-serif;color:#c9a35a}
`;

export class IdleMenus {
  private root: HTMLDivElement;
  private style: HTMLStyleElement;
  private fen: FenIdle | null = null;
  private onglet: Record<FenIdle, string> = { quetes: 'diablofus', boutique: 'idle', succes: 'groupe', social: 'amis', classement: 'groupes', guide: 'debut', reglages: 'idle' };
  private msg = '';
  private html = '';
  private distant: { cle: string; t: number; html: string } | null = null;

  constructor(private world: World, private o: OptionsMenus) {
    this.style = document.createElement('style'); this.style.textContent = CSS + CSS_CADRE; document.head.appendChild(this.style);
    this.root = document.createElement('div'); this.root.id = 'imf'; this.root.hidden = true; document.body.appendChild(this.root);
    this.root.addEventListener('click', e => this.clic(e));
    this.root.addEventListener('change', e => this.changer(e));
    this.root.addEventListener('pointerdown', e => e.stopPropagation());
    o.windows.apresIdle = (mode, el) => this.apres(mode, el);
  }
  detruire() { this.root.remove(); this.style.remove(); if (this.o.windows.apresIdle) this.o.windows.apresIdle = null; }
  get ouverte() { return this.fen; }

  /** Le héros suivi a changé : les fenêtres de Diablofus le montrent. */
  suivre(i: number) {
    const q = this.world.players[i] ?? this.world.players[0];
    this.o.windows.voirPar(vuePour(this.world, q));
    if (this.fen) this.dessiner();
  }
  basculer(f: FenIdle) { if (this.fen === f) this.fermer(); else { this.fen = f; this.msg = ''; this.o.windows.close(false); this.root.hidden = false; this.dessiner(); } }
  fermer() { this.fen = null; this.root.hidden = true; }
  /** Deux fois par seconde : la fenêtre ouverte se met à jour (progression, solde), sans toucher un champ en cours. */
  maj() {
    const a = document.activeElement;
    if (this.fen && !(a && this.root.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'SELECT'))) this.dessiner();
  }

  private get heros(): Player { return this.world.players[this.o.suivi()] ?? this.world.players[0]; }
  private get chef(): Player { return this.world.players[0]; }

  // --- fenêtres de Diablofus (2C, 8-11) --------------------------------------------------------------------------------
  private apres(mode: Mode, el: HTMLElement) {
    this.apresBarres(mode, el);
    // la fenêtre est une grille (titre, corps) : une ligne de plus par barre ajoutée
    const n = el.querySelectorAll(':scope > .idle-heros, :scope > .idle-barre, :scope > .idle-regles').length;
    if (n) el.style.gridTemplateRows = `46px ${'auto '.repeat(n)}minmax(0,1fr)`;
  }
  private apresBarres(mode: Mode, el: HTMLElement) {
    const w = this.world, i = this.o.suivi(), q = this.heros;
    const ttl = el.querySelector('.ttl');
    if (FEN_HEROS.has(mode) && w.players.length > 1 && ttl) {
      const b = document.createElement('div'); b.className = 'idle-heros';
      b.innerHTML = `Héros : ${w.players.map((p, k) => `<span class="${k === i ? 'on' : ''}" data-h="${k}">${esc(this.o.noms[k] ?? '')} · ${esc(GAME_DATA.classes[cleClasse(p)]?.name ?? '')} ${p.level}</span>`).join('')}`;
      b.addEventListener('click', ev => { const h = (ev.target as HTMLElement).closest<HTMLElement>('[data-h]'); if (h) this.o.suivre(+h.dataset.h!); });
      ttl.after(b);
    }
    const barre = (html: string) => { const d = document.createElement('div'); d.className = 'idle-barre'; d.innerHTML = html; (el.querySelector('.idle-heros') ?? ttl)?.after(d); return d; };
    if (mode === 'inv') {
      const e = q.pilote, auto = e?.reglages.equiperAuto !== false;
      const d = barre(`<span class="t">Idle :</span><button type="button" data-a="mieux">Équiper le meilleur</button>
        <label title="Le héros met seul ce qui vaut mieux (les légendaires : il te demande)"><input type="checkbox" data-a="auto" ${auto ? 'checked' : ''}>Équiper seul</label>
        <button type="button" data-a="voir">Ouvrir le coffre</button>
        <button type="button" class="g" data-a="coffre" title="Tout de suite : le groupe range au coffre partagé l'équipement du sac (sauf le cadenassé et ce qui vaut mieux que le porté), puis reprend son ordre">Déposer au coffre</button>`);
      d.addEventListener('click', ev => {
        const a = (ev.target as HTMLElement).dataset.a;
        if (a === 'mieux') { const n = equiperLeMieux(w, q); this.o.dire(n ? `${n} objet${n > 1 ? 's' : ''} équipé${n > 1 ? 's' : ''}` : 'Rien de mieux dans le sac'); this.o.sauver(); this.o.windows.refresh(); }
        else if (a === 'coffre') this.o.dire(ajouterOrdre(w, this.chef, { k: 'coffre', min: 'commun', vendre: false }, true) ? 'Le groupe part ranger au coffre' : 'La file est pleine');
        else if (a === 'voir') this.o.windows.show('coffre');
      });
      d.addEventListener('change', ev => { const t = ev.target as HTMLInputElement; if (t.dataset.a === 'auto' && e) { e.reglages.equiperAuto = t.checked; this.o.sauver(); } });
    } else if (mode === 'coffre') {
      const d = barre(`<span class="t">Idle :</span><button type="button" data-a="tout">Ranger tout l'équipement du sac</button><button type="button" data-a="sac">Voir le sac</button>
        <span class="hint">Le cadenassé, les familiers et ce qui vaut mieux que le porté restent dans le sac.</span>`);
      d.addEventListener('click', ev => {
        const a = (ev.target as HTMLElement).dataset.a;
        if (a === 'sac') { this.o.windows.show('inv'); return; }
        if (a !== 'tout') return;
        const I = w.opts.items, o = Math.min(this.o.windows.coffreOnglet, w.coffre.onglets.length - 1);
        const l = w.commeJoueur(q, () => q.bag.filter(it => I?.equipment[it.id] && !it.cadenas && !I.equipment[it.id]?.familier && !w.meilleurQuePorte(it)));
        let n = 0;
        for (const it of l) {
          const t = w.coffre.onglets[o]?.length < COFFRE.places ? o : w.coffre.onglets.findIndex(x => x.length < COFFRE.places);
          if (t < 0 || !w.commeJoueur(q, () => w.deposer(it.uid, t))) break;
          n++;
        }
        this.o.dire(n ? `${n} objet${n > 1 ? 's' : ''} rangé${n > 1 ? 's' : ''} au coffre` : l.length ? 'Le coffre est plein' : 'Rien à ranger');
        this.o.windows.refresh();
      });
    } else if (mode === 'car') {
      const e = lireEtatIdle(), role = roleDe(e, this.o.slots[i] ?? 0, cleClasse(q)), k = caracDuRole(role, elementsDe(q));
      const d = barre(`<label class="t" title="À chaque niveau, les points vont dans la caractéristique du rôle"><input type="checkbox" data-a="auto" ${e.reglages.caracsAuto ? 'checked' : ''}>Points placés seuls : ${esc(ROLES[role].nom)} → ${esc(NOMS_CARACS[k])}</label>`);
      d.addEventListener('change', ev => { const t = ev.target as HTMLInputElement; if (t.dataset.a === 'auto') { e.reglages.caracsAuto = t.checked; sauverEtatIdle(e); placerPoints(w, this.o.slots); this.o.windows.refresh(); } });
    } else if (mode === 'sorts') {
      const e = q.pilote; if (!e) return;
      const l = q.bar.filter((id): id is SkillId => !!id && id !== q.autoAttack && id !== 'arme').map(id => [id, q.spell(id)] as const).filter(([, sp]) => sp && !sp.move);
      if (!l.length) return;
      const d = document.createElement('div'); d.className = 'idle-regles';
      d.innerHTML = `<b>Quand le pilote lance chaque sort</b>${l.map(([id, sp]) => `<span>${esc(sp!.name)}</span><select data-sort="${id}">${REGLES.map(([k, n]) => `<option value="${k}" ${(e.reglages.sorts[id] ?? 'toujours') === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`).join('')}`;
      d.addEventListener('change', ev => { const t = ev.target as HTMLSelectElement; if (t.dataset.sort) { e.reglages.sorts[t.dataset.sort] = t.value as RegleSort; this.o.sauver(); } });
      (el.querySelector('.idle-heros') ?? ttl)?.after(d);
    } else if (mode === 'bestiaire') {
      const m = this.o.windows.monstreVu, ou = m ? ouChasser(m) : null;
      if (!m || !ou) return;
      const t = el.querySelector('.bd .tete > div') ?? el.querySelector('.bd');
      const b = document.createElement('div'); b.className = 'idle-barre';
      b.innerHTML = `<span class="t">${esc(ou.nom)} (niv. ${ou.niveau})</span><button type="button">Chasser ce monstre</button>`;
      b.querySelector('button')!.addEventListener('click', () => {
        const ok = ajouterOrdre(w, this.chef, { k: 'chasser', zone: ou.zone, sub: ou.sub, cartes: [], nom: ou.nom, fin: { tues: 100 } });
        this.o.dire(ok ? `Ordre ajouté : chasser à ${ou.nom}` : 'La file est pleine');
      });
      t?.appendChild(b);
    }
  }

  // --- fenêtres d'Idle -------------------------------------------------------------------------------------------------
  private dessiner() {
    const f = this.fen; if (!f) return;
    const T: Record<FenIdle, [string, string, [string, string][]]> = {
      quetes: ['Quêtes', 'quest', [['diablofus', 'Diablofus'], ['campagne', "Campagne d'Idle"], ['repetables', 'Répétables']]],
      boutique: ['Boutique', 'shop', [['idle', 'Idle'], ['cadres', 'Cadres'], ['marche', 'Marché'], ['apparats', 'Apparats et codes']]],
      succes: ['Succès', 'success', [['groupe', 'Le groupe'], ['heros', 'Le héros suivi']]],
      social: ['Social', 'social', [['amis', 'Amis et leurs groupes'], ['tchat', 'Tchat']]],
      classement: ['Classement', 'ladder', [['groupes', "Groupes d'Idle"]]],
      guide: ['Guide', 'guide', [['debut', 'Pour commencer'], ['ordres', 'Ordres et file'], ['groupe', 'Groupe et rôles'], ['eclats', 'Éclats et renaissance']]],
      reglages: ['Réglages', 'options', [['idle', 'Idle'], ['diablofus', 'Diablofus']]],
    };
    const [titre, ic, ongs] = T[f], on = this.onglet[f];
    const corps = f === 'quetes' ? this.quetes(on) : f === 'boutique' ? this.boutique(on) : f === 'succes' ? this.succes(on) : f === 'social' ? this.social(on)
      : f === 'classement' ? this.classement() : f === 'guide' ? this.guide(on) : this.reglages(on);
    const html = `<div class="hd"><img src="assets/ui/menu/${ic}.png" alt=""><b>${titre}</b><span class="x" data-x="1" title="Fermer">✕</span></div>
      ${ongs.length > 1 ? `<div class="ongs">${ongs.map(([k, n]) => `<span class="${k === on ? 'on' : ''}" data-o="${k}">${n}</span>`).join('')}</div>` : ''}
      <div class="co">${corps}${this.msg ? `<div class="msg">${esc(this.msg)}</div>` : ''}</div>`;
    if (this.html !== html) { this.html = html; const co = this.root.querySelector('.co'), y = co?.scrollTop ?? 0; this.root.innerHTML = html; const c2 = this.root.querySelector('.co'); if (c2) c2.scrollTop = y; }
  }

  /** 5A + 6A + 6B : quêtes de Diablofus à mettre dans la file, campagne d'Idle, contrats et défis. */
  private quetes(on: string): string {
    const e = lireEtatIdle(), p = this.chef;
    if (on === 'campagne') {
      const cur = chapitreEnCours(e);
      return `<p class="mini">Des chapitres courts pour le groupe. Chaque chapitre fini donne des Éclats temporels et des kamas au chef.</p>${CAMPAGNE_IDLE.map((c, i) => {
        const fait = e.campagne.includes(c.id), ici = c === cur, rempli = ici && chapitreRempli(e, c);
        const pr = c.c.map(x => `${nf(Math.min(x.n, e.compteurs[x.k as Compteur] ?? 0))} / ${nf(x.n)}`).join(' · ');
        const k = Math.min(1, ...c.c.map(x => (e.compteurs[x.k as Compteur] ?? 0) / x.n));
        return `<div class="li ${fait ? 'fait' : rempli ? 'fini' : ''}"><span><b>${i + 1}. ${esc(c.nom)}</b><br><small>${esc(c.texte)} · ⧗ ${c.eclats} · ${nf(c.kamas)} kamas</small></span>
          ${fait ? '<span class="ok">✓</span>' : rempli ? '<button type="button" data-chap="1">Encaisser</button>' : ici ? `<small>${pr}</small>` : '<small>À venir</small>'}
          ${ici && !fait ? `<div class="jg"><u style="width:${(k * 100).toFixed(0)}%"></u></div>` : ''}</div>`;
      }).join('')}`;
    }
    if (on === 'repetables') {
      const jour = e.contrats.jour === jourIdle() ? e.contrats.liste : [];
      const ligne = (c: typeof jour[number]) => `<div class="li ${c.fait >= c.n ? 'fini' : ''} ${c.pris ? 'fait' : ''}"><span><b>${esc(c.texte)}</b><br><small>⧗ ${c.eclats}${c.kamas ? ` · ${nf(c.kamas)} kamas` : ''}${c.k === 'almanax' ? " · l'offrande est prise dans le sac du chef" : ''}</small></span>
        ${c.pris ? '<span class="ok">✓</span>' : c.fait >= c.n ? `<button type="button" data-enc="${esc(c.id)}">Encaisser</button>` : `<small>${nf(c.fait)} / ${nf(c.n)}</small>`}
        <div class="jg"><u style="width:${Math.min(100, c.fait / c.n * 100).toFixed(0)}%"></u></div></div>`;
      return `<h4>Contrats du jour (chasses et Almanax)</h4>${jour.map(ligne).join('') || '<p class="mini">Les contrats arrivent…</p>'}
        <h4>Défis de la semaine</h4>${e.defis.liste.map(ligne).join('') || '<p class="mini">Rien cette semaine.</p>'}`;
    }
    const Q = p.quetes;
    if (!Q) return '<p class="mini">Les quêtes de Diablofus s\'ouvrent dans le monde ouvert.</p>';
    const l = Q.enCours.map(c => {
      const d = Q.def(c.id), et = Q.etapeDe(c), dansFile = p.pilote?.file.some(x => x.k === 'quete' && x.id === c.id);
      const reste = c.aRendre || !et ? [] : et.objectifs.filter((x, i) => c.compte[i] < Q.total(x));
      const seul = reste.every(x => OBJECTIFS_PILOTE.has(x.t)), texte = c.aRendre ? 'À rendre' : reste.map(x => x.texte).join(' · ') || et?.objectifs[0]?.texte || '';
      return `<div class="li"><span><b>${esc(d.nom)}</b><br><small>${esc(texte)}${seul ? '' : ' · <span class="non">une étape à jouer soi-même</span>'}</small></span>
        ${dansFile ? '<small class="ok">Dans la file</small>' : `<button type="button" data-q="${esc(c.id)}" ${seul ? '' : 'disabled'}>Mettre dans la file</button>`}</div>`;
    });
    return `<p class="mini">Les quêtes prises par ${esc(this.o.noms[0] ?? 'le chef')} dans Diablofus. Le pilote les joue : il va au bon endroit, parle aux PNJ et chasse ce qu'il faut.</p>
      ${l.join('') || '<p class="mini">Aucune quête en cours. Elles se prennent auprès des PNJ de Diablofus.</p>'}`;
  }

  /** 3A-3C, 4A-4D, 12B : Idle (Éclats et Ogrines), cadres, Marché (kamas), apparats et codes (boutique Ogrines de Diablofus). */
  private boutique(on: string): string {
    const e = lireEtatIdle(), B = Compte.boutique, co = Compte.etat === 'connecte', maintenant = Date.now();
    const solde = `<div class="solde"><span>Éclats <em>${nf(e.eclats)}</em></span><span>Ogrines <em>${co ? nf(Compte.ogrines) : '—'}</em></span><span>Kamas (héros suivi) <em>${nf(this.heros.kamas)}</em></span></div>`;
    if (on === 'cadres') {
      const A = BOUTIQUE_OGRINES.articles;
      return `${solde}<p class="mini">Un cadre autour des portraits du groupe. Payé en Ogrines du compte (codes cadeaux et événements, jamais d'argent réel).</p>
        <div class="cadres">${Object.keys(CADRES).map((k) => {
          const id = `c${k}`, a = A[id], a2 = !!B?.achats.includes(id);
          return `<div class="cad ${e.boutique.cadre === k ? 'on' : ''}">${portrait('<i></i>', k)}<b>${esc(a?.nom ?? k)}</b>
            ${a2 ? (e.boutique.cadre === k ? '<button type="button" class="g" data-cadre="">Retirer</button>' : `<button type="button" data-cadre="${k}">Mettre</button>`)
              : `<button type="button" data-art="${id}" ${co ? '' : 'disabled'}>${a?.prix ?? '?'} Ogrines</button>`}</div>`;
        }).join('')}</div>${co ? '' : '<p class="mini">Connecte-toi avec Discord (accueil, bouton du compte) pour acheter.</p>'}`;
    }
    if (on === 'marche') {
      return `${solde}<p class="mini">Le Marché du Bastion, sans y aller : les kamas du héros suivi. Les clés de donjon, le pilote les achète tout seul.</p>${BOUTIQUE_IDLE.marche.map(m =>
        `<div class="li"><span><b>${esc(m.nom)}</b><br><small>${esc(m.texte)}</small></span><button type="button" data-marche="${m.id}" ${this.heros.kamas >= m.kamas ? '' : 'disabled'}>${nf(m.kamas)} kamas</button></div>`).join('')}`;
    }
    if (on === 'apparats') {
      return `${solde}<p class="mini">Apparats, abonnements, services et codes cadeaux : la boutique Ogrines de Diablofus, sur le même compte. Ce que tu y prends sert aussi dans Diablofus.</p>
        <div class="li"><span><b>Boutique Ogrines</b><br><small>Apparats, montures, Havre-Sac, abonnements, codes cadeaux</small></span><button type="button" data-fen="boutique">Ouvrir</button></div>`;
    }
    const pf = prixPlaceFile(e), ex = e.expedition, parch = parcheminActif(e, maintenant), nb = B?.services?.parchemin ?? 0, art = BOUTIQUE_OGRINES.articles.vparchemin;
    return `${solde}
      <div class="li"><span><b>Une place de plus dans la file</b><br><small>${e.boutique.file} / ${BOUTIQUE_IDLE.file.length} achetée${e.boutique.file > 1 ? 's' : ''}. Pour tous les héros.</small></span>
        ${pf == null ? '<span class="ok">✓ Toutes prises</span>' : `<button type="button" data-a="file" ${e.eclats >= pf ? '' : 'disabled'}>⧗ ${pf}</button>`}</div>
      <div class="li"><span><b>Expédition éclair</b><br><small>${ex ? "L'expédition en cours rentre tout de suite." : "Pas d'expédition en cours (Accueil, onglet Groupe)."}</small></span>
        <button type="button" data-a="eclair" ${ex && e.eclats >= BOUTIQUE_IDLE.eclair ? '' : 'disabled'}>⧗ ${BOUTIQUE_IDLE.eclair}</button></div>
      <div class="li"><span><b>Parchemin d'XP de groupe</b><br><small>+${BOUTIQUE_IDLE.parchemin.xp} % d'XP pour tout le groupe pendant 1 h.${parch ? ` <span class="ok">Actif encore ${Math.ceil((e.boutique.parchemin - maintenant) / 60e3)} min.</span>` : ''}${nb ? ` Tu en as ${nb}.` : ''}</small></span>
        <span>${nb ? '<button type="button" data-a="parchemin">Utiliser</button> ' : ''}<button type="button" class="${nb ? 'g' : ''}" data-art="vparchemin" ${co ? '' : 'disabled'}>${art?.prix ?? 150} Ogrines</button></span></div>
      ${co ? '' : '<p class="mini">Les Ogrines demandent ton compte Discord (accueil, bouton du compte).</p>'}`;
  }

  /** 15A : succès du groupe (Idle) et du héros suivi (Diablofus). */
  private succes(on: string): string {
    if (on === 'heros') return `<p class="mini">Les succès de Diablofus du héros suivi, dans leur fenêtre.</p><div class="li"><span><b>Succès de ${esc(this.o.noms[this.o.suivi()] ?? 'ce héros')}</b></span><button type="button" data-fen="succes">Ouvrir</button></div>`;
    const e = lireEtatIdle();
    return `<p class="mini">${e.succes.length} / ${SUCCES_IDLE.length} succès de groupe.</p>${SUCCES_IDLE.map(s => {
      const fait = e.succes.includes(s.id), n = Math.min(s.n, e.compteurs[s.k as Compteur] ?? 0);
      return `<div class="li ${fait ? 'fait' : ''}"><span><b>${fait ? '✓ ' : ''}${esc(s.nom)}</b><br><small>${esc(s.texte)} · ⧗ ${s.eclats}</small></span><small>${nf(n)} / ${nf(s.n)}</small>
        ${fait ? '' : `<div class="jg"><u style="width:${(n / s.n * 100).toFixed(0)}%"></u></div>`}</div>`;
    }).join('')}`;
  }

  /** 16A + 16B : amis et leurs groupes d'Idle ; le tchat Général reste celui de Diablofus (replié au départ). */
  private social(on: string): string {
    if (on === 'tchat') return `<p class="mini">Le tchat Général de Diablofus est partagé avec Idle. Il est replié au départ : touche Entrée pour l'ouvrir.</p>
      <div class="li"><span><b>Amis, demandes et ignorés</b><br><small>La fenêtre Social de Diablofus</small></span><button type="button" data-fen="social">Ouvrir</button></div>`;
    if (Compte.etat !== 'connecte') return '<p class="mini">Les amis passent par ton compte Discord : connecte-toi depuis l\'accueil.</p>';
    return this.charger('/ordres/amis', d => {
      const l = (d as { amis?: { nom: string; groupe: { nom: string; classe: string; niveau: number }[] }[] }).amis ?? [];
      return l.length ? l.map(a => `<div class="li"><span><b>${esc(a.nom)}</b><br><small>${a.groupe.length ? a.groupe.map(h => `${esc(h.nom)} (${esc(GAME_DATA.classes[h.classe]?.name ?? h.classe)} ${h.niveau})`).join(' · ') : 'Pas encore de groupe dans Idle'}</small></span></div>`).join('')
        : '<p class="mini">Pas encore d\'amis. Ajoute-les depuis la fenêtre Social de Diablofus (onglet Tchat ici).</p>';
    });
  }

  /** 16C : classement des groupes d'Idle (niveaux du groupe, renaissances, contrats). */
  private classement(): string {
    if (Compte.etat !== 'connecte') return '<p class="mini">Le classement compare les comptes : connecte-toi avec Discord depuis l\'accueil.</p>';
    return this.charger('/ordres/classement', d => {
      const l = (d as { groupes?: { nom: string; niveaux: number; renaissances: number; contrats: number; moi?: boolean }[] }).groupes ?? [];
      return `<p class="mini">Niveaux de tout le groupe, puis renaissances et contrats encaissés.</p>${l.map((g, i) => `<div class="li" ${g.moi ? 'style="box-shadow:inset 0 0 0 1px #c9a35a"' : ''}><span><b>${i + 1}. ${esc(g.nom)}</b><br><small>${g.renaissances} renaissance${g.renaissances > 1 ? 's' : ''} · ${nf(g.contrats)} contrats</small></span><b>${nf(g.niveaux)} niv.</b></div>`).join('') || '<p class="mini">Personne encore.</p>'}`;
    });
  }

  /** Données du serveur (amis, classement), relues au plus toutes les 60 s. */
  private charger(chemin: string, rendu: (d: unknown) => string): string {
    const d = this.distant;
    if (d && d.cle === chemin && Date.now() - d.t < 60e3) return d.html;
    this.distant = { cle: chemin, t: Date.now(), html: '<p class="mini">Chargement…</p>' };
    fetch(`${API}${chemin}`, { headers: { authorization: `Bearer ${Compte.jeton}` } }).then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(j => { this.distant = { cle: chemin, t: Date.now(), html: rendu(j) }; this.dessiner(); },
        () => { this.distant = { cle: chemin, t: Date.now(), html: '<p class="mini">Le serveur ne répond pas. Réessaie dans une minute.</p>' }; this.dessiner(); });
    return this.distant.html;
  }

  /** 17A : le guide d'Idle. */
  private guide(on: string): string {
    const G: Record<string, string[]> = {
      debut: ['Ton groupe joue seul : tu lui donnes des ordres, il chasse, fait les donjons et ramasse le butin, même quand tu fermes la page.',
        'En haut à gauche, les héros : un clic et la caméra suit ce héros. Ses fenêtres (Sac, Caracs, Sorts…) montrent alors les siennes.',
        'Au milieu, l\'ordre en cours et ce qu\'il rapporte par heure. « Ordres » ouvre la file.'],
      ordres: ['La file garde plusieurs ordres : chasser, donjon, récolter, fabriquer, vendre, déposer au coffre, et les quêtes de Diablofus.',
        'Carte (M) : un clic sur une sous-zone y envoie le groupe. Bestiaire : « Chasser ce monstre ».',
        'File vide : le groupe chasse là où il est. La boutique d\'Idle vend des places de file en plus.'],
      groupe: ['Jusqu\'à 4 héros. Chacun a un rôle : rempart, dégâts, soin ou soutien. Un groupe varié gagne plus d\'XP.',
        'Les points de caractéristique vont seuls dans celle du rôle (à couper dans Caracs ou dans les Réglages).',
        'Les idoles du chef rendent les monstres plus durs : plus de butin, d\'XP et d\'Éclats aux contrats.'],
      eclats: ['Les Éclats temporels viennent des contrats, défis, succès, chapitres de la campagne et renaissances.',
        'Ils paient la Recherche (Accueil), les places de file et l\'expédition éclair.',
        'La renaissance remet un héros au niveau 1 contre des Éclats ; il regagne vite ses niveaux jusqu\'à son record.'],
    };
    return (G[on] ?? G.debut).map(t => `<p>${esc(t)}</p>`).join('');
  }

  /** 17B : réglages d'Idle, et ceux de Diablofus. */
  private reglages(on: string): string {
    if (on === 'diablofus') return `<p class="mini">Son, affichage, touches : les réglages de Diablofus valent aussi pour Idle.</p><div class="li"><span><b>Réglages de Diablofus</b></span><button type="button" data-fen="opt">Ouvrir</button></div>`;
    const r = lireEtatIdle().reglages;
    const c = (k: keyof typeof r, n: string, t: string) => `<label class="r"><input type="checkbox" data-r="${k}" ${r[k] ? 'checked' : ''}><span><b>${n}</b><br><small class="mini">${t}</small></span></label>`;
    return c('caracsAuto', 'Points de caractéristique placés seuls', 'Selon le rôle de chaque héros (Vitalité pour le rempart, Intelligence pour le soin, l\'élément des sorts pour les autres).')
      + c('ecranDepart', 'Mode écran au lancement', 'Le jeu démarre avec la seule barre du groupe, pour le laisser tourner.')
      + c('alertes', 'Moments marquants dans le fil', 'Niveaux, butins rares, élites et boss vaincus en bas à gauche.');
  }

  // --- clics ------------------------------------------------------------------------------------------------------------
  private clic(ev: Event) {
    const t = (ev.target as HTMLElement).closest<HTMLElement>('[data-x],[data-o],button'); if (!t) return;
    const d = t.dataset, w = this.world, e = lireEtatIdle();
    if (d.x) { this.fermer(); return; }
    if (d.o && this.fen) { this.onglet[this.fen] = d.o; this.msg = ''; this.dessiner(); return; }
    if (d.fen) { this.fermer(); this.o.windows.show(d.fen as Mode); return; }
    if (d.q) {
      const Q = this.chef.quetes, nom = Q?.def(d.q).nom ?? d.q;
      this.msg = ajouterOrdre(w, this.chef, { k: 'quete', id: d.q, nom }) ? `Ordre ajouté : ${nom}` : 'La file est pleine.';
    } else if (d.chap) {
      const c = finirChapitre(e);
      if (c) { this.chef.kamas += c.kamas; sauverEtatIdle(e, true); this.o.sauver(); this.msg = `${c.nom} : +${c.eclats} Éclats, +${nf(c.kamas)} kamas`; }
    } else if (d.enc) { this.o.encaisser(d.enc); }
    else if (d.a === 'file') { if (acheterPlaceFile(e)) { sauverEtatIdle(e, true); this.majFile(); this.msg = 'Une place de plus dans la file.'; } }
    else if (d.a === 'eclair') { if (expeditionEclair(e, Date.now())) { sauverEtatIdle(e, true); this.msg = "L'expédition rentre : passe à l'accueil pour la récompense."; } }
    else if (d.a === 'parchemin') {
      t.setAttribute('disabled', '');
      Compte.boutiqueAppel('service', { service: 'parchemin' }).then(r => {
        if ('erreur' in r) this.msg = r.erreur;
        else { const e2 = lireEtatIdle(); lireParchemin(e2, Date.now()); sauverEtatIdle(e2, true); this.majFile(); this.msg = `Parchemin lu : +${BOUTIQUE_IDLE.parchemin.xp} % d'XP pendant 1 h.`; }
        this.dessiner();
      });
      return;
    } else if (d.art) {
      const a = BOUTIQUE_OGRINES.articles[d.art]; if (!a) return;
      t.setAttribute('disabled', '');
      Compte.boutiqueAppel('acheter', { article: d.art, prix: a.prix }).then(r => { this.msg = 'erreur' in r ? r.erreur : `${a.nom ?? 'Article'} acheté.`; this.dessiner(); });
      return;
    } else if (d.cadre != null) { e.boutique.cadre = d.cadre; sauverEtatIdle(e, true); this.msg = d.cadre ? 'Cadre mis.' : 'Cadre retiré.'; }
    else if (d.marche) {
      const m = BOUTIQUE_IDLE.marche.find(x => x.id === d.marche), q = this.heros;
      if (m && q.kamas >= m.kamas) { q.kamas -= m.kamas; q.potions += m.potions; this.o.sauver(); this.msg = `${m.nom} pour ${this.o.noms[this.o.suivi()] ?? 'le héros'}.`; }
    }
    this.dessiner();
  }
  private changer(ev: Event) {
    const t = ev.target as HTMLInputElement;
    if (t.dataset.r) {
      const e = lireEtatIdle(); e.reglages[t.dataset.r as keyof EtatIdle['reglages']] = t.checked; sauverEtatIdle(e, true);
      if (t.dataset.r === 'caracsAuto') placerPoints(this.world, this.o.slots);
    }
  }
  /** Les places de file et le parchemin passent par les bonus de chaque héros. */
  private majFile() { this.onMajBonus?.(); }
  onMajBonus: (() => void) | null = null;
}

const NOMS_CARACS: Record<string, string> = { vitalite: 'Vitalité', force: 'Force', intelligence: 'Intelligence', chance: 'Chance', agilite: 'Agilité' };
/** Éléments des sorts de la barre d'un héros (ses dégâts). */
function elementsDe(p: Player): string[] {
  const out: string[] = [];
  for (const id of p.bar) { const sp = id && id !== 'arme' ? p.spell(id) : undefined; if (sp?.element) out.push(sp.element); }
  return out;
}
/** 9B : chaque héros place ses points dans la caractéristique de son rôle (si le réglage est mis). */
export function placerPoints(w: World, slots: number[]) {
  const e = lireEtatIdle(); if (!e.reglages.caracsAuto) return;
  w.players.forEach((q, i) => {
    if (q.points <= 0 || slots[i] == null) return;
    const k = caracDuRole(roleDe(e, slots[i], cleClasse(q)), elementsDe(q)) as Stat;
    q.spendPoint(k, q.points);
  });
}
/** 11B : la sous-zone de chasse la plus basse où vit ce monstre. */
function ouChasser(m: string): { zone: string; sub: number; nom: string; niveau: number } | null {
  let best: { zone: string; sub: number; nom: string; niveau: number } | null = null;
  for (const [zone, subs] of Object.entries(CHASSE_V1)) for (const sub of subs) {
    const s = GAME_DATA.zones[zone]?.open?.subareas[String(sub)];
    if (s && (s.monsters.includes(m) || s.elite === m) && (!best || s.level < best.niveau)) best = { zone, sub, nom: s.name, niveau: s.level };
  }
  return best;
}
