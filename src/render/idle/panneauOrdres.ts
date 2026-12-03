import type { World } from '../../sim/world';
import {
  ARBRE, BRANCHES, CHASSE_V1, DONJONS_V1, PILOTE, ajouterOrdre, bonus, cleClasse, monterOrdre, nomOrdre, oublierArbre, ordreChasserIci,
  pauserPilote, peutPrendre, pointsLibres, prendreNoeud, repondre, retirerOrdre, tailleFile, texteClasse,
  regleSac, type EtatPilote, type Fin, type Ordre, type Posture, type RegleSac, type RegleSort,
} from '../../sim/idle/pilote';
import { planifier, recettesVisables, type Plan } from '../../sim/idle/planificateur';
import { coachSimple, type RapportHorsLigne } from '../../sim/idle/partie';

/** « Diablofus en ordres » (étapes 3 à 8) : le bandeau de l'ordre en cours, la fenêtre des ordres (file, combat, arbre,
 *  fabrication, journal), la bulle des décisions en direct (8 s), le rapport de retour et l'accueil de Ganymède.
 *  Elle lit l'état du pilote ; ses boutons changent les ordres du perso (comme le panneau de test change la partie). */
const STYLE = `
#ordres-panneau { position: fixed; top: 44px; left: 50%; transform: translateX(-50%); z-index: 30; display: flex; align-items: center; gap: 12px;
  padding: 8px 14px; border-radius: 10px; background: #14161ee6; box-shadow: 0 0 0 1px #c9a35a55, 0 6px 18px #000a; font: 500 13px Lexend, Nunito, system-ui, sans-serif; color: #e8e2d4; max-width: 92vw; }
#ordres-panneau b { font: 400 14px Rowdies, Lexend, sans-serif; color: #f4ead0; letter-spacing: .02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 380px; }
#ordres-panneau .etat { color: #c9a35a; white-space: nowrap; }
#ordres-panneau .bilan { color: #a7a28a; font-size: 12px; white-space: nowrap; }
.ordres-ui button { font: 400 12px Rowdies, Lexend, sans-serif; color: #12141b; background: #c9a35a; border: 0; border-radius: 6px; padding: 5px 10px; cursor: pointer; }
.ordres-ui button.g { background: #2a2c34; color: #e8e2d4; box-shadow: inset 0 0 0 1px #c9a35a66; }
.ordres-ui button:disabled { opacity: .45; cursor: default; }
.ordres-ui select, .ordres-ui input[type=number], .ordres-ui input[type=search] { font: 500 12px Lexend, sans-serif; color: #e8e2d4; background: #0f1117; border: 1px solid #c9a35a55; border-radius: 6px; padding: 4px 6px; }
.ordres-ui input[type=number] { width: 64px; }
#ordres-fen { position: fixed; top: 92px; right: 14px; bottom: 110px; width: min(400px, 92vw); z-index: 31; display: flex; flex-direction: column; border-radius: 12px;
  background: #151820f2; box-shadow: 0 0 0 1px #c9a35a66, 0 10px 30px #000c; font: 500 13px/1.45 Lexend, Nunito, system-ui, sans-serif; color: #e8e2d4; }
#ordres-fen[hidden] { display: none; }
#ordres-fen .onglets { display: flex; gap: 2px; padding: 8px 8px 0; border-bottom: 1px solid #c9a35a33; }
#ordres-fen .onglets button { flex: 1; background: transparent; color: #a7a28a; border-radius: 6px 6px 0 0; padding: 6px 2px; }
#ordres-fen .onglets button.on { background: #c9a35a22; color: #f4ead0; }
#ordres-fen .corps { flex: 1; overflow: auto; padding: 10px 12px 14px; }
#ordres-fen h4 { margin: 12px 0 6px; font: 400 14px Rowdies, Lexend, sans-serif; color: #f4ead0; }
#ordres-fen h4:first-child { margin-top: 2px; }
#ordres-fen .ligne { display: flex; align-items: center; gap: 6px; padding: 5px 6px; border-radius: 6px; background: #ffffff08; margin-bottom: 4px; }
#ordres-fen .ligne.tete { box-shadow: inset 3px 0 #c9a35a; background: #c9a35a14; }
#ordres-fen .ligne span.t { flex: 1; min-width: 0; }
#ordres-fen .ligne button { padding: 2px 7px; }
#ordres-fen .mini { color: #a7a28a; font-size: 12px; }
#ordres-fen .champ { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 6px 0; }
#ordres-fen label.choix { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 6px; background: #ffffff0a; cursor: pointer; }
#ordres-fen label.choix.on { background: #c9a35a33; color: #f4ead0; }
#ordres-fen label.choix input { display: none; }
#ordres-fen .branches { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
#ordres-fen .branche h5 { margin: 4px 0; font: 400 13px Rowdies, Lexend, sans-serif; }
#ordres-fen .noeud { display: block; width: 100%; text-align: left; margin: 0 0 4px; padding: 5px 7px; font: 500 11.5px/1.3 Lexend, sans-serif; color: #cfc9b8; background: #ffffff08; border-radius: 6px; box-shadow: none; }
#ordres-fen .noeud b { display: block; font: 400 12px Rowdies, Lexend, sans-serif; color: #e8e2d4; }
#ordres-fen .noeud.pris { background: var(--c); color: #12141b; }
#ordres-fen .noeud.pris b { color: #12141b; }
#ordres-fen .noeud.dispo { box-shadow: inset 0 0 0 1px var(--c); }
#ordres-fen .journal div { padding: 2px 0; border-bottom: 1px solid #ffffff0a; }
#ordres-fen .journal .mort { color: #ff9a7a; } #ordres-fen .journal .niveau { color: #f4d27a; } #ordres-fen .journal .ordre { color: #9fc6ee; } #ordres-fen .journal .butin { color: #b6e3a5; }
#ordres-fen .conseil { padding: 8px 10px; border-radius: 8px; background: #6fa8dc1f; box-shadow: inset 3px 0 #6fa8dc; margin: 6px 0; }
#ordres-fen .etape { display: grid; grid-template-columns: 18px 1fr auto; gap: 6px; padding: 4px 0; border-bottom: 1px solid #ffffff0a; }
#ordres-decision { position: fixed; left: 50%; bottom: 150px; transform: translateX(-50%); z-index: 40; min-width: 320px; max-width: 90vw; padding: 12px 16px 10px; border-radius: 12px;
  background: #171a22f5; box-shadow: 0 0 0 1px #e8743b99, 0 10px 30px #000c; font: 500 14px/1.45 Lexend, Nunito, system-ui, sans-serif; color: #e8e2d4; }
#ordres-decision[hidden] { display: none; }
#ordres-decision .opts { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
#ordres-decision .barre { height: 4px; margin-top: 10px; border-radius: 2px; background: #ffffff14; overflow: hidden; }
#ordres-decision .barre i { display: block; height: 100%; background: #e8743b; }
#ordres-ganymede, #ordres-rapport { position: fixed; inset: 0; z-index: 45; display: grid; place-items: center; background: #0b0c10b3; }
#ordres-ganymede .carte, #ordres-rapport .carte { max-width: min(560px, 90vw); max-height: 86vh; overflow: auto; padding: 22px 26px; border-radius: 14px; background: #171a22; box-shadow: 0 0 0 1px #c9a35a66, 0 12px 40px #000c;
  font: 500 15px/1.55 Lexend, Nunito, system-ui, sans-serif; color: #e8e2d4; }
#ordres-ganymede h3, #ordres-rapport h3 { margin: 0 0 4px; font: 400 22px Rowdies, Lexend, sans-serif; color: #f4ead0; }
#ordres-ganymede small, #ordres-rapport small { display: block; margin-bottom: 14px; color: #c9a35a; font: 700 11px Nunito, sans-serif; letter-spacing: .2em; text-transform: uppercase; }
#ordres-ganymede p { margin: 0 0 12px; }
#ordres-ganymede .bas, #ordres-rapport .bas { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
#ordres-ganymede .pts { color: #6f6b5c; letter-spacing: .3em; }
#ordres-ganymede button, #ordres-rapport button { font-size: 14px; padding: 8px 16px; border-radius: 8px; }
#ordres-rapport .chiffres { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
#ordres-rapport .chiffres div { padding: 8px; border-radius: 8px; background: #ffffff0a; text-align: center; }
#ordres-rapport .chiffres b { display: block; font: 400 18px Rowdies, Lexend, sans-serif; color: #f4ead0; }
#ordres-attente { position: fixed; inset: 0; z-index: 46; display: grid; place-items: center; background: #0b0c10d9; font: 500 15px Lexend, sans-serif; color: #e8e2d4; }
#ordres-attente .barre { width: 320px; height: 6px; margin-top: 12px; border-radius: 3px; background: #ffffff14; overflow: hidden; }
#ordres-attente .barre i { display: block; height: 100%; background: #c9a35a; transition: width .2s; }`;

/** Ce que Ganymède dit au premier lancement (textes à nous). */
export const GANYMEDE = [
  'Te voilà, héros. Ici, ce n\'est pas ta main qui tient l\'arme : c\'est ta parole qui guide ton personnage.',
  'Donne-lui des ordres et il s\'en charge seul : chasser, faire un donjon, récolter, fabriquer, aller vendre. Il en garde toute une file et passe au suivant quand l\'un est fini.',
  'Règle sa façon de combattre, dépense ses points de Maîtrise dans son arbre, et laisse-le partir pendant ton absence : à ton retour, il te racontera tout.',
];
export const CLE_INTRO = 'diablofus.ordres.intro';
type Onglet = 'file' | 'combat' | 'arbre' | 'fabriquer' | 'journal';
const ONGLETS: [Onglet, string][] = [['file', 'File'], ['combat', 'Combat'], ['arbre', 'Arbre'], ['fabriquer', 'Fabriquer'], ['journal', 'Journal']];
export const POSTURES: [Posture, string, string][] = [
  ['prudent', 'Prudent', 'Boit plus tôt, garde des PA, évite les groupes trop forts.'],
  ['equilibre', 'Équilibre', 'Le réglage de base.'],
  ['agressif', 'Agressif', 'Va chercher les groupes et les élites, boit plus tard.'],
];
export const REGLES: [RegleSort, string][] = [['toujours', 'Toujours'], ['groupe', 'Sur un groupe'], ['elite', 'Élites et boss'], ['pvBas', 'PV bas (soin)'], ['jamais', 'Jamais']];
export const REFLEXES: [keyof EtatPilote['reglages']['reflexes'], string][] = [
  ['pvBas', 'Boire une potion quand les PV baissent'], ['archi', 'Archimonstre en vue : demander'], ['defaites', 'Deux défaites : demander'],
];
/** « Ordres téléphone : » 21A : ce qu'il fait quand le sac est plein. */
export const REGLES_SAC: [RegleSac, string, string][] = [
  ['coffre', 'Coffre puis vendre', 'Range le Rare et mieux au coffre partagé, vend le reste au Bastion, puis revient.'],
  ['vendre', 'Vendre', 'Va au Bastion : défait chez Kerubim et vend aux marchands, puis revient.'],
  ['defaire', 'Défaire ici', 'Défait sur place le Commun et le Rare, sans quitter la zone.'],
  ['demander', 'Me demander', 'Te pose la question ; sans réponse, il prend le premier choix.'],
];
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const duree = (min: number) => { if (min < 1) return 'moins d\'1 min'; const m = Math.round(min); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };

export interface OptionsPanneau {
  /** Rapport du hors ligne à montrer à l'arrivée (une fois). */
  rapport?: RapportHorsLigne | null;
  /** Vrai Coach (8C) : rejoue le donjon avec 3 réglages dans le fil à part, rend les essais. */
  coach?: (donjon: string) => Promise<{ reglage: string; reussi: boolean; vagues: number; morts: number }[]>;
  /** Sauver tout de suite (après un changement important). */
  sauver?: () => void;
}

export class PanneauOrdres {
  private el: HTMLDivElement;
  private fen: HTMLDivElement;
  private bulle: HTMLDivElement;
  private style: HTMLStyleElement;
  private intro: HTMLDivElement | null = null;
  private rapportEl: HTMLDivElement | null = null;
  private texte = '';
  private onglet: Onglet = 'file';
  private dyn = '';
  private bulleTexte = '';
  /** Formulaire « Nouvel ordre ». */
  private sorte: Ordre['k'] = 'chasser';
  private recherche = '';
  private plan: Plan | null = null;
  private coachTexte = '';

  constructor(private world: World, private opts: OptionsPanneau = {}) {
    this.style = document.createElement('style'); this.style.textContent = STYLE; document.head.appendChild(this.style);
    this.el = document.createElement('div'); this.el.id = 'ordres-panneau'; this.el.className = 'ordres-ui';
    this.fen = document.createElement('div'); this.fen.id = 'ordres-fen'; this.fen.className = 'ordres-ui'; this.fen.hidden = true;
    this.bulle = document.createElement('div'); this.bulle.id = 'ordres-decision'; this.bulle.className = 'ordres-ui'; this.bulle.hidden = true;
    document.body.append(this.el, this.fen, this.bulle);
    this.el.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return;
      const p = this.p;
      if (b.dataset.o === 'fen') this.ouvrir(this.fen.hidden);
      else if (b.dataset.o === 'pause' && p.pilote) pauserPilote(p, !p.pilote.pause);
      this.maj();
    });
    this.bulle.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return;
      repondre(this.world, this.p, Number(b.dataset.i)); this.maj();
    });
    this.fen.addEventListener('click', e => this.clic(e));
    this.fen.addEventListener('change', e => this.change(e));
    this.fen.addEventListener('input', e => {
      const t = e.target as HTMLInputElement;
      if (t.dataset.f === 'recherche') { this.recherche = t.value; this.dessinerForm(); }
    });
    this.dessinerFen();
    this.maj();
    if (!vu()) this.montrerGanymede();
    else if (opts.rapport) this.montrerRapport(opts.rapport);
  }

  private get p() { return this.world.players[0]; }
  private get e() { return this.p.pilote; }

  private ouvrir(oui: boolean) { this.fen.hidden = !oui; if (oui) this.dessinerFen(); }
  /** Ouvre ou ferme la fenêtre des ordres (bouton « Ordres » de Diablofus Idle). */
  basculer() { this.ouvrir(this.fen.hidden); }

  /** Appelé par la scène deux fois par seconde : ne réécrit la page que si le texte change. */
  maj() {
    const p = this.p, e = this.e, b = e?.bilan, o = e?.file[0];
    const etat = !e ? 'Sans ordre' : e.pause ? 'En pause' : p.dead ? 'À terre, se relève…' : e.decision ? 'Attend ta décision' : e.cible != null ? 'Combat' : e.cours?.phase === 'voyage' ? 'En route' : 'En chemin';
    const t = `<b>${o ? esc(nomOrdre(this.world, o)) : 'Aucun ordre'}</b><span class="etat">${etat}</span>`
      + (b ? `<span class="bilan">${b.tues} monstre${b.tues > 1 ? 's' : ''} · ${b.morts} mort${b.morts > 1 ? 's' : ''} · niv. ${p.level}${e && pointsLibres(e) > 0 ? ` · ${pointsLibres(e)} pt${pointsLibres(e) > 1 ? 's' : ''} de Maîtrise` : ''}</span>` : '')
      + `<button type="button" data-o="fen">Ordres</button>`
      + `<button type="button" class="g" data-o="pause">${e?.pause ? 'Reprendre' : 'Pause'}</button>`;
    if (t !== this.texte) { this.texte = t; this.el.innerHTML = t; }
    // décision en direct (8 s, plus avec l'arbre)
    const d = e?.decision;
    const bt = d ? `<div>${esc(d.texte)}</div><div class="opts">${d.options.map((x, i) => `<button type="button" class="${i === d.defaut ? '' : 'g'}" data-i="${i}">${esc(x)}</button>`).join('')}</div>
      <div class="barre"><i style="width:${Math.max(0, Math.min(100, d.reste / d.total * 100)).toFixed(0)}%"></i></div>` : '';
    if (bt !== this.bulleTexte) { this.bulleTexte = bt; this.bulle.innerHTML = bt; this.bulle.hidden = !d; }
    if (!this.fen.hidden) this.majDyn();
  }

  // --- Fenêtre ------------------------------------------------------------------------------------------------------
  private dessinerFen() {
    this.fen.innerHTML = `<div class="onglets">${ONGLETS.map(([k, n]) => `<button type="button" data-onglet="${k}" class="${k === this.onglet ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="corps"><div class="dyn"></div><div class="form"></div></div>`;
    this.dyn = '';
    this.majDyn(); this.dessinerForm();
  }

  /** Partie qui bouge avec la partie (file, points, journal), redessinée seulement si elle change. */
  private majDyn() {
    const zone = this.fen.querySelector('.dyn'); if (!zone) return;
    const e = this.e, w = this.world;
    let h = '';
    if (!e) h = '<p class="mini">Le pilote est coupé.</p>';
    else if (this.onglet === 'file') {
      h = `<h4>File d'ordres <span class="mini">${e.file.length} / ${tailleFile(e)}</span></h4>`;
      h += e.file.length ? e.file.map((o, i) => `<div class="ligne ${i ? '' : 'tete'}"><span class="t">${i ? '' : '▶ '}${esc(nomOrdre(w, o))}${i === 0 && e.cours ? ` <span class="mini">· ${avance(e, o)}</span>` : ''}</span>
        ${i ? `<button type="button" class="g" data-monter="${i}" title="Monter">↑</button>` : ''}<button type="button" class="g" data-retirer="${i}" title="Retirer">✕</button></div>`).join('')
        : '<p class="mini">File vide : il chasse là où il est.</p>';
    } else if (this.onglet === 'arbre') {
      h = `<h4>Arbre du pilote <span class="mini">${pointsLibres(e)} point${pointsLibres(e) > 1 ? 's' : ''} libre${pointsLibres(e) > 1 ? 's' : ''} · ${e.maitrise} gagnés</span></h4>
        <p class="mini">Un point de Maîtrise par niveau gagné ici, et un toutes les 2 h de jeu.</p><div class="branches">`;
      for (const [b, def] of Object.entries(BRANCHES)) {
        h += `<div class="branche" style="--c:${def.couleur}"><h5 style="color:${def.couleur}">${def.nom}</h5>`;
        for (const n of ARBRE.filter(x => x.b === b)) {
          const pris = e.arbre.includes(n.id), dispo = peutPrendre(e, n.id);
          h += `<button type="button" class="noeud ${pris ? 'pris' : dispo ? 'dispo' : ''}" data-noeud="${n.id}" ${pris || !dispo ? 'disabled' : ''}><b>${esc(n.nom)}</b>${esc(n.texte)}</button>`;
        }
        h += '</div>';
      }
      h += `</div><div class="champ"><button type="button" class="g" data-o="oublier" ${e.arbre.length ? '' : 'disabled'}>Rendre tous les points</button></div>`;
    } else if (this.onglet === 'journal') {
      h = `<h4>Journal</h4><div class="journal">${[...e.journal].reverse().slice(0, 60).map(l => `<div class="${l.genre}"><span class="mini">${horloge(l.t)}</span> ${esc(l.texte)}</div>`).join('') || '<p class="mini">Rien pour l\'instant.</p>'}</div>`;
    } else if (this.onglet === 'combat') {
      const c = coachSimple({ e, p: this.p });
      h = c.length ? `<h4>Coach</h4>${c.map(x => `<div class="conseil">${esc(x)}</div>`).join('')}` : '';
    }
    if (h !== this.dyn) { this.dyn = h; zone.innerHTML = h; }
  }

  /** Partie formulaire (ne bouge que quand le joueur la touche). */
  private dessinerForm() {
    const zone = this.fen.querySelector('.form'); if (!zone) return;
    const e = this.e, w = this.world, p = this.p;
    if (!e) { zone.innerHTML = ''; return; }
    let h = '';
    if (this.onglet === 'file') {
      const pleine = e.file.length >= tailleFile(e);
      h = `<h4>Nouvel ordre</h4><div class="champ">${(['chasser', 'donjon', 'recolter', 'vendre', 'coffre'] as const).map(k => `<label class="choix ${k === this.sorte ? 'on' : ''}"><input type="radio" name="sorte" value="${k}" ${k === this.sorte ? 'checked' : ''}>${{ chasser: 'Chasser', donjon: 'Donjon', recolter: 'Récolter', vendre: 'Vendre', coffre: 'Coffre' }[k]}</label>`).join('')}</div>`;
      if (this.sorte === 'chasser') {
        h += `<div class="champ"><select data-f="sub"><option value="ici">Ici (cette carte et ses voisines)</option>${Object.entries(CHASSE_V1).map(([z, subs]) =>
          `<optgroup label="${esc(w.opts.data.zones[z]?.name ?? z)}">${subs.map(s => { const d = w.opts.data.zones[z]?.open?.subareas[String(s)]; return d ? `<option value="${z}:${s}">${esc(d.name)} (niv. ${d.level})</option>` : ''; }).join('')}</optgroup>`).join('')}</select></div>`;
        h += finHtml();
      } else if (this.sorte === 'donjon') {
        h += `<div class="champ"><select data-f="donjon">${Object.entries(DONJONS_V1).map(([z, l]) => `<optgroup label="${esc(w.opts.data.zones[z]?.name ?? z)}">${l.map(n => `<option value="${z}:${esc(n)}">${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select>
          <span>fois</span><input type="number" data-f="fois" min="1" max="20" value="1"></div><p class="mini">Il achète la clé au vendeur s'il n'en a pas.</p>`;
      } else if (this.sorte === 'recolter') {
        const R = w.opts.recoltes, items = new Map<string, string>();
        for (const z of Object.keys(CHASSE_V1)) for (const l of (R as unknown as Record<string, [string, number, string][]>)?.[z] ?? []) {
          const d = R?.ressources[l[2]]; if (d && !items.has(`${z}:${l[2]}`)) items.set(`${z}:${l[2]}`, `${d.nom}${d.metier ? ` (${R!.metiers[d.metier]?.nom ?? d.metier} ${d.niveau})` : ''} · ${w.opts.data.zones[z]?.name ?? z}`);
        }
        h += `<div class="champ"><select data-f="item">${[...items.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></div>${finHtml(true)}`;
      } else if (this.sorte === 'coffre') h += '<p class="mini">Il range au coffre partagé l\'équipement Rare et mieux (jamais ce qu\'il porte ni mieux que le porté), puis vend le reste au Bastion. Coffre plein : ce qui ne rentre pas est vendu.</p>';
      else h += '<p class="mini">Il va au Bastion : défait chez Kerubim l\'équipement en trop (jusqu\'à Épique, sauf mieux que le porté) et vend aux marchands les ressources brutes qui ne servent pas à sa file (jamais ce qu\'il a fabriqué).</p>';
      h += `<div class="champ"><button type="button" data-o="ajouter" ${pleine ? 'disabled' : ''}>Ajouter à la file</button><button type="button" class="g" data-o="maintenant" ${pleine ? 'disabled' : ''}>Tout de suite</button>${pleine ? '<span class="mini">File pleine</span>' : ''}</div>
        <label class="ligne" style="cursor:pointer;margin-top:10px"><input type="checkbox" data-f="alerte" ${e.reglages.alerte !== false ? 'checked' : ''}><span class="t">Me prévenir sur Discord (message privé) quand la file est finie ou après 8 h d'absence</span></label>
        <p class="mini">${connecte() ? 'Connecté avec Discord : ta partie est aussi gardée sur ton compte.' : 'Connecte-toi avec Discord à l\'accueil pour garder ta partie sur ton compte et recevoir le message.'}</p>`;
    } else if (this.onglet === 'combat') {
      const R = e.reglages, cls = cleClasse(p);
      h = `<h4>Façon de combattre</h4><p class="mini">${esc(texteClasse(cls))}</p><div class="champ">${POSTURES.map(([k, n, t]) => `<label class="choix ${R.posture === k ? 'on' : ''}" title="${t}"><input type="radio" name="posture" value="${k}" ${R.posture === k ? 'checked' : ''}>${n}</label>`).join('')}</div>
        <div class="champ"><span>Potion sous</span><input type="number" data-f="potion" min="10" max="90" step="5" value="${Math.round(R.potion * 100)}"><span>% de PV${bonus(e, 'potion') ? ` (+${Math.round(bonus(e, 'potion') * 100)} % avec l'arbre)` : ''}</span></div>
        ${R.distance ? `<div class="champ"><span>Garde ses distances :</span><input type="number" data-f="distance" min="0" max="400" step="20" value="${R.distance}"><span class="mini">(0 = au contact)</span></div>` : ''}
        <h4>Sorts</h4>`;
      for (const id of p.bar) {
        if (!id || id === p.autoAttack || id === 'arme') continue;
        const sp = p.spell(id); if (!sp || sp.move) continue;
        h += `<div class="ligne"><span class="t">${esc(sp.name)}</span><select data-sort="${id}">${REGLES.map(([k, n]) => `<option value="${k}" ${(R.sorts[id] ?? 'toujours') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
      }
      h += `<h4>Sac plein</h4><div class="champ">${REGLES_SAC.map(([k, n, t]) => `<label class="choix ${regleSac(e) === k ? 'on' : ''}" title="${esc(t)}"><input type="radio" name="sac" value="${k}" ${regleSac(e) === k ? 'checked' : ''}>${n}</label>`).join('')}</div>`;
      h += `<h4>Réflexes</h4>${REFLEXES.map(([k, n]) => `<label class="ligne" style="cursor:pointer"><input type="checkbox" data-reflexe="${k}" ${R.reflexes[k] ? 'checked' : ''}><span class="t">${n}</span></label>`).join('')}
        <p class="mini">Sans réponse en ${PILOTE.decision + bonus(e, 'decision')} s, il prend le choix surligné.</p>
        <h4>Vrai Coach (donjons)</h4><p class="mini">Il rejoue le donjon depuis l'entrée, avec le même perso, sous trois réglages, et te dit lequel passe.</p>
        <div class="champ"><select data-f="coach">${Object.values(DONJONS_V1).flat().map(n => `<option>${esc(n)}</option>`).join('')}</select><button type="button" data-o="coach" ${this.opts.coach ? '' : 'disabled'}>Essayer</button></div><div class="coach">${this.coachTexte}</div>`;
    } else if (this.onglet === 'fabriquer') {
      const l = recettesVisables(w, p), r = this.recherche.trim().toLowerCase();
      const vus = l.filter(x => !r || x.nom.toLowerCase().includes(r) || x.metier.toLowerCase().includes(r)).slice(0, 40);
      h = `<h4>Objectif de fabrication</h4><p class="mini">Choisis un objet : il te dit ce qui manque, où le trouver et combien de temps ça prend, puis met les ordres dans la file.</p>
        <div class="champ"><input type="search" data-f="recherche" placeholder="Chercher (nom ou métier)" value="${esc(this.recherche)}" style="flex:1"></div>
        <div class="champ"><select data-f="recette" style="flex:1">${vus.map(x => `<option value="${x.i}" ${this.plan?.recette === x.i ? 'selected' : ''}>${esc(x.nom)} · ${esc(x.metier)} ${x.level}</option>`).join('')}</select><input type="number" data-f="nfab" min="1" max="50" value="${this.plan?.fois ?? 1}"><button type="button" class="g" data-o="planifier">Voir</button></div>`;
      const pl = this.plan;
      if (pl) {
        const ic = { avoir: '✓', recolter: '🌿', chasser: '⚔', fabriquer: '🔨', introuvable: '✕' } as const;
        h += `<h4>${esc(pl.nom)} × ${pl.fois} <span class="mini">environ ${duree(pl.minutes)}</span></h4>`
          + pl.etapes.map(s => `<div class="etape"><span>${ic[s.k]}</span><span>${esc(s.nom)} <span class="mini">${s.k === 'avoir' ? `${s.n} dans le sac` : s.k === 'fabriquer' ? `× ${s.n} · ${esc(s.ou ?? '')}` : `il en manque ${s.manque} sur ${s.n}${s.ou ? ` · ${esc(s.ou)}` : ''}`}</span></span><span class="mini">${s.minutes && s.k !== 'fabriquer' ? duree(s.minutes) : ''}</span></div>`).join('')
          + `<div class="champ"><button type="button" data-o="planfile" ${pl.possible && pl.ordres.length <= tailleFile(e) - e.file.length ? '' : 'disabled'}>Mettre ${pl.ordres.length} ordre${pl.ordres.length > 1 ? 's' : ''} dans la file</button>
            ${!pl.possible ? '<span class="mini">Pas faisable pour l\'instant (voir les ✕).</span>' : pl.ordres.length > tailleFile(e) - e.file.length ? '<span class="mini">Pas assez de place dans la file.</span>' : ''}</div>`;
      }
    }
    zone.innerHTML = h;
  }

  private clic(ev: MouseEvent) {
    const b = (ev.target as HTMLElement).closest('button'); if (!b) return;
    const p = this.p, e = this.e, w = this.world;
    if (b.dataset.onglet) { this.onglet = b.dataset.onglet as Onglet; this.dessinerFen(); return; }
    if (!e) return;
    if (b.dataset.monter) monterOrdre(p, Number(b.dataset.monter));
    else if (b.dataset.retirer) retirerOrdre(p, Number(b.dataset.retirer));
    else if (b.dataset.noeud) prendreNoeud(p, b.dataset.noeud);
    else if (b.dataset.o === 'oublier') oublierArbre(p);
    else if (b.dataset.o === 'ajouter' || b.dataset.o === 'maintenant') {
      const o = this.lireOrdre(); if (!o) return;
      if (e.pause) pauserPilote(p, false);
      ajouterOrdre(w, p, o, b.dataset.o === 'maintenant');
      this.dessinerForm();
    } else if (b.dataset.o === 'planifier') {
      const i = Number((this.fen.querySelector('[data-f=recette]') as HTMLSelectElement | null)?.value);
      const n = Math.max(1, Math.min(50, Number((this.fen.querySelector('[data-f=nfab]') as HTMLInputElement | null)?.value) || 1));
      if (Number.isFinite(i)) this.plan = planifier(w, p, i, n);
      this.dessinerForm(); return;
    } else if (b.dataset.o === 'planfile' && this.plan) {
      for (const o of this.plan.ordres) ajouterOrdre(w, p, o);
      if (e.pause) pauserPilote(p, false);
      this.plan = null; this.onglet = 'file'; this.dessinerFen();
    } else if (b.dataset.o === 'coach' && this.opts.coach) {
      const n = (this.fen.querySelector('[data-f=coach]') as HTMLSelectElement | null)?.value ?? '';
      this.coachTexte = '<p class="mini">Le Coach rejoue le donjon trois fois…</p>'; this.dessinerForm();
      this.opts.coach(n).then(l => {
        const bon = l.find(x => x.reussi);
        this.coachTexte = l.map(x => `<div class="ligne"><span class="t">${esc(x.reglage)}</span><span class="mini">${x.reussi ? 'passe ✓' : `tombe (vague ${x.vagues})`}</span></div>`).join('')
          + `<div class="conseil">${bon ? `Avec « ${esc(bon.reglage)} », il passe ${esc(n)}. Règle-le comme ça avant de l'y envoyer.` : `Aucun réglage ne passe ${esc(n)} pour l'instant : gagne quelques niveaux, puis réessaie.`}</div>`;
        if (this.onglet === 'combat') this.dessinerForm();
      }).catch(() => { this.coachTexte = '<p class="mini">Le Coach n\'a pas pu rejouer le donjon.</p>'; if (this.onglet === 'combat') this.dessinerForm(); });
      return;
    } else return;
    this.opts.sauver?.();
    this.dyn = ''; this.majDyn(); this.maj();
    if (b.dataset.noeud || b.dataset.o === 'oublier') this.dessinerForm();
  }

  private change(ev: Event) {
    const t = ev.target as HTMLInputElement, e = this.e; if (!e) return;
    const R = e.reglages;
    if (t.name === 'sorte') { this.sorte = t.value as Ordre['k']; this.dessinerForm(); return; }
    if (t.name === 'posture') { R.posture = t.value as Posture; this.dessinerForm(); }
    else if (t.name === 'sac') { R.sac = t.value as RegleSac; e.sacVu = false; this.dessinerForm(); }
    else if (t.dataset.f === 'potion') R.potion = Math.max(0.1, Math.min(0.9, Number(t.value) / 100 || R.potion));
    else if (t.dataset.f === 'distance') R.distance = Math.max(0, Math.min(400, Number(t.value) || 0));
    else if (t.dataset.sort) R.sorts[t.dataset.sort] = t.value as RegleSort;
    else if (t.dataset.reflexe) R.reflexes[t.dataset.reflexe as keyof typeof R.reflexes] = t.checked;
    else if (t.dataset.f === 'alerte') R.alerte = t.checked;
    else return;
    this.opts.sauver?.();
  }

  /** Lit le formulaire « Nouvel ordre ». */
  private lireOrdre(): Ordre | null {
    const w = this.world, p = this.p, val = (f: string) => (this.fen.querySelector(`[data-f=${f}]`) as HTMLInputElement | HTMLSelectElement | null)?.value ?? '';
    const fin = (): Fin => {
      const f: Fin = {}, k = Number(val('fin')), n = Math.max(0, Math.round(Number(val('finn')) || 0));
      if (!n) return f;
      if (val('fin') === 'tues') f.tues = n; else if (val('fin') === 'minutes') f.minutes = n; else if (val('fin') === 'niveau') f.niveau = n; else if (k) f.minutes = n;
      return f;
    };
    if (this.sorte === 'chasser') {
      const v = val('sub');
      if (v === 'ici') { const o = ordreChasserIci(w, p); if (o.k === 'chasser') o.fin = fin(); return o; }
      const [zone, s] = v.split(':'), d = w.opts.data.zones[zone]?.open?.subareas[s];
      return d ? { k: 'chasser', zone, sub: Number(s), cartes: [], nom: d.name, fin: fin() } : null;
    }
    if (this.sorte === 'donjon') {
      const v = val('donjon'), i = v.indexOf(':');
      return i > 0 ? { k: 'donjon', zone: v.slice(0, i), nom: v.slice(i + 1), fois: Math.max(1, Math.min(20, Math.round(Number(val('fois')) || 1))) } : null;
    }
    if (this.sorte === 'recolter') {
      const [zone, item] = val('item').split(':');
      return zone && item ? { k: 'recolter', zone, item, fin: fin() } : null;
    }
    if (this.sorte === 'vendre') return { k: 'vendre' };
    if (this.sorte === 'coffre') return { k: 'coffre', min: 'rare', vendre: true };
    return null;
  }

  // --- Rapport de retour et Ganymède -------------------------------------------------------------------------------
  montrerRapport(r: RapportHorsLigne) {
    const w = this.world, d = this.rapportEl = document.createElement('div'); d.id = 'ordres-rapport'; d.className = 'ordres-ui';
    const res = Object.entries(r.ressources).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([id, n]) => `${n} × ${esc(w.opts.items?.resources[id]?.name ?? id)}`).join(', ');
    const pct = r.duree > 0 ? Math.round(r.compte / r.duree * 100) : 100;
    d.innerHTML = `<div class="carte"><h3>Pendant ton absence</h3><small>${duree(r.duree / 60)} · ${pct} % compté${r.duree > 8 * 3600 ? ' (8 h au plus)' : ''}</small>
      <div class="chiffres"><div><b>${r.tues}</b>monstres</div><div><b>+${r.xp.toLocaleString('fr-FR')}</b>XP${r.niveaux ? ` · +${r.niveaux} niv.` : ''}</div><div><b>${r.kamas >= 0 ? '+' : ''}${r.kamas.toLocaleString('fr-FR')}</b>kamas</div>
      <div><b>${r.morts}</b>défaite${r.morts > 1 ? 's' : ''}</div><div><b>${r.objets.length}</b>objet${r.objets.length > 1 ? 's' : ''}</div><div><b>${r.ordres}</b>ordre${r.ordres > 1 ? 's' : ''} fini${r.ordres > 1 ? 's' : ''}</div></div>
      ${res ? `<p class="mini" style="color:#cfc9b8">${res}</p>` : ''}
      ${r.coach.map(c => `<div class="conseil" style="padding:8px 10px;border-radius:8px;background:#6fa8dc1f;box-shadow:inset 3px 0 #6fa8dc;margin:6px 0">${esc(c)}</div>`).join('')}
      <div class="bas"><span class="mini" style="color:#a7a28a">100 % pendant 2 h, puis 75 % jusqu'à 8 h.</span><button type="button">Reprendre</button></div></div>`;
    d.addEventListener('click', ev => { if ((ev.target as HTMLElement).closest('button')) { d.remove(); this.rapportEl = null; } });
    document.body.appendChild(d);
  }

  private montrerGanymede() {
    let i = 0;
    const d = this.intro = document.createElement('div'); d.id = 'ordres-ganymede'; d.className = 'ordres-ui';
    const dessiner = () => {
      d.innerHTML = `<div class="carte"><h3>Ganymède</h3><small>Diablofus Idle</small><p>${GANYMEDE[i]}</p>
        <div class="bas"><span class="pts">${GANYMEDE.map((_, k) => (k === i ? '●' : '○')).join(' ')}</span>
        <button type="button">${i < GANYMEDE.length - 1 ? 'Suite' : 'À toi de donner les ordres'}</button></div></div>`;
    };
    d.addEventListener('click', e => {
      if (!(e.target as HTMLElement).closest('button')) return;
      if (++i < GANYMEDE.length) dessiner();
      else { try { localStorage.setItem(CLE_INTRO, '1'); } catch { /* rien */ } d.remove(); this.intro = null; this.ouvrir(true); if (this.opts.rapport) this.montrerRapport(this.opts.rapport); }
    });
    dessiner(); document.body.appendChild(d);
  }

  detruire() { this.el.remove(); this.fen.remove(); this.bulle.remove(); this.style.remove(); this.intro?.remove(); this.rapportEl?.remove(); }
}

/** Écran d'attente pendant le calcul du hors ligne (le calcul tourne dans un fil à part). */
export function attenteHorsLigne(secondes: number): { avance: (x: number) => void; fin: () => void } {
  const d = document.createElement('div'); d.id = 'ordres-attente'; d.className = 'ordres-ui';
  d.innerHTML = `<div style="text-align:center">Ton héros te raconte ses ${duree(secondes / 60)} d'absence…<div class="barre"><i style="width:0%"></i></div></div>`;
  if (!document.getElementById('ordres-style-attente')) { const s = document.createElement('style'); s.id = 'ordres-style-attente'; s.textContent = STYLE; document.head.appendChild(s); }
  document.body.appendChild(d);
  const i = d.querySelector('i')!;
  return { avance: x => { i.style.width = `${Math.round(x * 100)}%`; }, fin: () => d.remove() };
}

function finHtml(objet = false) {
  return `<div class="champ"><span>Jusqu'à</span><select data-f="fin"><option value="">ce que tu le changes</option><option value="tues">N monstres vaincus</option><option value="minutes">N minutes</option><option value="niveau">le niveau N</option></select>
    <input type="number" data-f="finn" min="1" max="999" value="${objet ? 30 : 100}"></div>`;
}
export function avance(e: EtatPilote, o: Ordre): string {
  const c = e.cours!;
  if (o.k === 'donjon') return `${c.faits} / ${o.fois}`;
  if (o.k === 'fabriquer') return `${c.faits} / ${o.n}`;
  if (o.k === 'chasser' || o.k === 'recolter') {
    const f = o.fin, l: string[] = [];
    if (f.tues) l.push(`${c.tues} / ${f.tues}`);
    if (f.minutes) l.push(`${Math.floor(c.duree / 60)} / ${f.minutes} min`);
    if (!l.length) l.push(o.k === 'chasser' ? `${c.tues} vaincus` : `${c.faits} récoltés`);
    return l.join(' · ');
  }
  return c.phase === 'voyage' ? 'en route' : '';
}
export const horloge = (t: number) => { const s = Math.floor(t); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`; };
export const connecte = () => { try { return !!localStorage.getItem('diablofus.jeton'); } catch { return false; } };
export function vu(): boolean { try { return localStorage.getItem(CLE_INTRO) === '1'; } catch { return false; } }
