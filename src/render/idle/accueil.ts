import { GAME_DATA } from '../../sim/data';
import { nomOrdre } from '../../sim/idle/pilote';
import APPARATS from '../../data/apparat.json';
import JOURNAL from '../../data/journal-idle.json';
import {
  EXPEDITIONS, GROUPE, OBJECTIFS, RECHERCHE, REGLES, RENAISSANCE, ROLES, SUCCES_IDLE, bonusVariete, eclatsRenaissance, encaisser, ensemble, expeditionFinie,
  gagnerNiveaux, monterRang, niveauDepart, objectifRempli, partirExpedition, peutMonter, places, prixRang, reaffecter, regleOuverte, renaissanceConseillee,
  renaitre, renouveler, rentrerExpedition, roleDe, verifierSucces, type Compteur, type EtatIdle, type Role,
} from '../../sim/idle/etat';
import { DONJONS_V1 } from '../../sim/idle/pilote';
import { lireCoffre, lirePersos, nbEmplacements, sauverCoffre, sauverPersoSeul, type Perso } from '../persos';
import { lireEtatIdle, recupererEtatIdle, sauverEtatIdle } from './etat';
import { jourIdle, noterRapport } from './scene';
import { horsLigneFiche, ORDRES_SCENE } from './horsLigne';
import { Compte } from '../compte';
import { v } from '../assetUrl';
import { Son } from '../son';
import { CSS_CADRE, cadreDe, portrait } from './menus';
import { heureParis } from '../heure';
import { BOSS_MONDE, VIVANT, candidatsInvasion, heureTexte, invasionDe, rendezVous } from '../../sim/mondeVivant';

/** Diablofus Idle : l'accueil du jeu (4A + 4B), avec ses onglets du bas. Accueil (rapport d'absence et son moment fort, héros,
 *  ordre en cours, contrats du jour, défis, expédition, gros bouton « Donner un ordre »), Groupe (places, rôles, règles, chef,
 *  détacher, expéditions), Objectifs (places à gagner, succès de groupe), Renaissance (menu manuel, Éclats temporels, Recherche)
 *  et Journal. Il ne touche pas à la partie : il lit et écrit les fiches des héros et l'état du compte. */
export type Onglet = 'accueil' | 'groupe' | 'objectifs' | 'renaissance' | 'journal';
/** « Idle accueil : » 7A : Accueil, Héros, Journal et Options en bas ; Objectifs et Renaissance s'ouvrent depuis Héros et depuis le jeu. */
const ONGLETS: [Onglet | 'options', string, string][] = [['accueil', 'Accueil', '⌂'], ['groupe', 'Héros', '☺'], ['journal', 'Journal', '✎'], ['options', 'Options', '⚙']];
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const nomClasse = (k: string) => GAME_DATA.classes[k]?.name ?? k;
const nf = (n: number) => Math.round(n).toLocaleString('fr-FR');
/** Têtes officielles des classes (class_ Head_N0 / N1 de Dofus 3, numéro de la classe). */
export const TETES: Record<string, number> = { feca: 1, osamodas: 2, enutrof: 3, sram: 4, xelor: 5, ecaflip: 6, eniripsa: 7, iop: 8, cra: 9, sadida: 10, sacrieur: 11, pandawa: 12, forgelance: 20 };
const OBJETS = (APPARATS as unknown as { objets: Record<string, { name: string }> }).objets;
const NOMS_COMPTEURS: Record<string, string> = { donjonsGroupe: 'donjons en groupe', renaissances: 'renaissance', bossMonde: 'boss du monde', contrats: 'contrats du jour' };
const duree = (ms: number) => { const m = Math.max(0, Math.round(ms / 60e3)); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };

export interface OptionsIdle {
  jouer: (slot: number) => void; creer: () => void; options: () => void; compte: () => void;
  /** « Idle en jeu : » la partie qui tourne derrière les fenêtres : l'enregistrer avant de changer les fiches, la relancer
   *  avec le groupe reformé (4A, lumière 4B sur le héros qui renaît), recalculer les bonus sans la relancer. */
  enPartie: () => boolean; sauverJeu: () => void; reformer: (slot: number, renait?: number) => void; majBonus: () => void;
}
const TITRES: Record<Onglet, string> = { accueil: 'Diablofus Idle', groupe: 'Groupe et rôles', objectifs: 'Objectifs', renaissance: 'Renaissance', journal: 'Journal' };

/** « Idle en jeu : » 1A : à l'ouverture, on part droit en jeu. Range le groupe (nouveaux héros, contrats du jour) et donne
 *  le chef à lancer, ou null s'il n'y a encore aucun héros (6B : page de bienvenue). */
export function demarrageIdle(): number | null {
  const e = lireEtatIdle(), persos = lirePersos();
  rangerGroupe(e);
  sauverEtatIdle(e);
  const chef = ensemble(e)[0] ?? e.groupe.membres[0] ?? persos.findIndex(p => p);
  return chef != null && chef >= 0 && persos[chef] ? chef : null;
}
/** Remet le groupe d'aplomb : plus de héros disparus, les nouveaux héros entrent tant qu'il reste des places, contrats du jour. */
function rangerGroupe(e: EtatIdle) {
  const persos = lirePersos(), n = places(e);
  e.groupe.membres = e.groupe.membres.filter(s => persos[s]);
  e.groupe.detaches = e.groupe.detaches.filter(s => e.groupe.membres.includes(s));
  for (let s = 0; s < persos.length && e.groupe.membres.length < n; s++) if (persos[s] && !e.groupe.membres.includes(s) && !e.vus[`entre${s}`]) { e.groupe.membres.push(s); e.vus[`entre${s}`] = { tues: 0, donjons: 0, niveaux: 0, kamas: 0, ordres: 0, elites: 0 }; }
  e.groupe.membres = e.groupe.membres.slice(0, n);
  renouveler(e, jourIdle());
}

export class IdleAccueil {
  private root: HTMLDivElement;
  private onglet: Onglet = 'accueil';
  /** Héros dont l'absence est en train d'être rattrapée (détachés). */
  private enCours = new Map<number, number>();
  /** Renaissance à confirmer (emplacement), et message passager. */
  private confirmer: number | null = null;
  private note = '';
  private recu = false;
  constructor(private o: OptionsIdle) {
    this.root = document.createElement('div');
    this.root.id = 'idle'; this.root.hidden = true;
    document.body.appendChild(this.root);
    const st = document.createElement('style'); st.textContent = CSS + CSS_CADRE; document.head.appendChild(st);
    this.root.addEventListener('click', e => this.clic(e));
    this.root.addEventListener('change', e => this.change(e));
    addEventListener('keydown', e => { if (e.key === 'Escape' && this.visible && this.enJeu) { this.hide(); e.stopPropagation(); } }, true);
    Compte.ecouter(() => { if (!this.root.hidden) this.render(); });
    setInterval(() => { const el = this.root.hidden ? null : this.root.querySelector<HTMLElement>('[data-vivant]'); if (el) { const h = this.vivant(); if (h !== el.innerHTML) el.innerHTML = h; } }, 20_000);
  }
  get visible() { return !this.root.hidden; }
  /** « Idle en jeu : » 3B : fenêtre ouverte par-dessus la partie (Groupe, Objectifs, Renaissance ou Journal). */
  private enJeu = false;
  hide() { this.root.hidden = true; this.confirmer = null; }
  /** Ouvre une fenêtre d'Idle en jeu ; la même ferme si elle était déjà ouverte. */
  ouvrir(onglet: Onglet) {
    if (this.visible && this.enJeu && this.onglet === onglet) { this.hide(); return; }
    this.enJeu = true; this.note = ''; this.show(onglet);
  }
  /** Rattrape les héros détachés et reprend l'état du compte, sans rien montrer (ouverture directe en jeu). */
  enArriere() {
    this.rattraperDetaches();
    if (!this.recu) { this.recu = true; recupererEtatIdle().then(c => { if (c && this.visible) this.render(); }); }
  }
  /** Page de bienvenue (6B) : seulement tant qu'il n'y a aucun héros. */
  bienvenue() { this.enJeu = false; this.show('accueil'); }
  show(onglet?: Onglet) {
    if (onglet) this.onglet = onglet;
    this.root.hidden = false;
    Son.menu();
    const e = lireEtatIdle();
    this.ranger(e);
    sauverEtatIdle(e);
    this.render();
    this.rattraperDetaches();
    if (!this.recu) { this.recu = true; recupererEtatIdle().then(c => { if (c && this.visible) this.render(); }); }
  }

  private ranger(e: EtatIdle) { rangerGroupe(e); }

  /** Les héros détachés (2C) jouent leur propre file : leur absence est rattrapée ici, un par un, dans le fil à part. */
  async rattraperDetaches() {
    const e = lireEtatIdle();
    for (const s of e.groupe.detaches) {
      const p = lirePersos()[s];
      if (!p?.etat || !p.ordres?.file?.length || p.ordres.pause || this.enCours.has(s) || e.expedition?.membres.includes(s)) continue;
      const secondes = p.ordresQuitte ? (Date.now() - p.ordresQuitte) / 1000 : 0;
      if (secondes < ORDRES_SCENE.absenceMin) continue;
      this.enCours.set(s, 0); this.render();
      try {
        const sorte = p.hardcore ? 'hardcore' : 'normal';
        const r = await horsLigneFiche(p, secondes, x => { this.enCours.set(s, x); this.majAvance(s, x); }, lireCoffre(sorte));
        const q = lirePersos()[s];
        if (q) sauverPersoSeul(s, { ...q, etat: { ...r.etat, zone: r.zone }, ordres: r.pilote, ordresQuitte: Date.now(), maj: Date.now() });
        if (r.coffre) sauverCoffre(sorte, r.coffre);
        noterRapport(r.rapport, p.nom);
      } catch (err) { console.warn('hors ligne (détaché) :', err); }
      this.enCours.delete(s);
      if (this.visible) this.render();
    }
  }
  private majAvance(s: number, x: number) { const el = this.root.querySelector<HTMLElement>(`[data-avance="${s}"]`); if (el) el.style.width = `${Math.round(x * 100)}%`; }

  // --- Rendu -----------------------------------------------------------------------------------------------------------
  private render() {
    if (this.root.hidden) return;
    const e = lireEtatIdle();
    let corps = '';
    switch (this.onglet) {
      case 'accueil': corps = this.pageAccueil(e); break;
      case 'groupe': corps = this.pageGroupe(e); break;
      case 'objectifs': corps = this.pageObjectifs(e); break;
      case 'renaissance': corps = this.pageRenaissance(e); break;
      case 'journal': corps = this.pageJournal(); break;
    }
    const pastille = (o: Onglet | 'options') => o === 'groupe' && this.conseillees(e).length ? '<i class="pt"></i>'
      : o === 'accueil' && [...e.contrats.liste, ...e.defis.liste].some(c => c.fait >= c.n && !c.pris) ? '<i class="pt"></i>' : '';
    const sur = this.onglet === 'groupe' || this.onglet === 'objectifs' || this.onglet === 'renaissance' ? 'groupe' : this.onglet;
    this.root.classList.toggle('lance', !this.enJeu && this.onglet === 'accueil');
    this.root.classList.toggle('jeu', this.enJeu);
    if (this.enJeu) {
      this.root.innerHTML = `<div class="haut"><b class="titreF">${TITRES[this.onglet]}</b><div class="eclats" title="Éclats temporels">⧗ ${nf(e.eclats)}</div>
          <button type="button" class="petit" data-a="fermer" title="Fermer (Échap)">✕</button></div>
        <div>${this.note ? `<div class="note">${esc(this.note)}</div>` : ''}</div><main>${corps}</main>
        ${this.confirmer != null ? this.modaleRenaissance(e, this.confirmer) : ''}`;
      return;
    }
    this.root.innerHTML = `<div class="haut"><img class="logo" src="${v('assets/logo/idle-logo.webp')}" alt="Diablofus Idle">
        <div class="eclats" title="Éclats temporels">⧗ ${nf(e.eclats)}</div>
        <a class="diablofus" href="./" title="Le jeu d'action, avec les mêmes héros"><span class="long">Jouer à </span>Diablofus</a>
        <button type="button" class="petit" data-a="compte" title="Compte">${Compte.etat === 'connecte' ? '●' : '○'} ${Compte.etat === 'connecte' ? esc(Compte.infos?.nom ?? 'Compte') : 'Discord'}</button></div>
      <div>${this.note ? `<div class="note">${esc(this.note)}</div>` : ''}</div>
      <main>${corps}</main>
      <nav>${ONGLETS.map(([k, n, i]) => `<button type="button" ${k === 'options' ? 'data-a="options"' : `data-onglet="${k}"`} class="${k === sur ? 'on' : ''}"><b>${i}</b><span>${n}</span>${pastille(k)}</button>`).join('')}</nav>
      ${this.confirmer != null ? this.modaleRenaissance(e, this.confirmer) : ''}`;
  }

  private heros(): [number, Perso][] { return lirePersos().map((p, i) => [i, p] as [number, Perso | null]).filter((x): x is [number, Perso] => !!x[1]); }
  private carteHeros(e: EtatIdle, s: number, p: Perso, compacte = false): string {
    const niv = p.etat?.level ?? 1, ordre = p.ordres?.file?.[0], exp = e.expedition?.membres.includes(s);
    const role = roleDe(e, s, p.classe), det = e.groupe.detaches.includes(s), membre = e.groupe.membres.includes(s);
    const avance = this.enCours.get(s);
    const etat = exp ? 'En expédition' : avance != null ? 'Rattrape son absence…' : ordre ? nomOrdre(null, ordre) : 'Attend tes ordres';
    return `<div class="heros ${compacte ? 'compacte' : ''}">
      <img src="${v(`assets/accueil/${TETES[p.classe] ? `h_${TETES[p.classe]}${p.sexe === 'f' ? 1 : 0}` : `c_${p.classe}`}.png`)}" alt="">
      <div><b>${esc(p.nom)}</b> <span class="niv">niv. ${niv}</span>${renaissanceConseillee(e, s, niv) ? ' <i class="pt" title="Renaissance conseillée"></i>' : ''}
        <div class="sous">${nomClasse(p.classe)} · <span class="role r-${role}">${ROLES[role].nom}</span>${membre ? (det ? ' · détaché' : e.groupe.membres[0] === s ? ' · chef' : '') : ' · hors du groupe'}</div>
        <div class="ordre">${esc(etat)}</div>${avance != null ? `<div class="barre"><i data-avance="${s}" style="width:${Math.round(avance * 100)}%"></i></div>` : ''}</div></div>`;
  }
  private conseillees(e: EtatIdle) { return this.heros().filter(([s, p]) => renaissanceConseillee(e, s, p.etat?.level ?? 1)); }

  /** Héros : le groupe, les objectifs et la renaissance (7A : un seul onglet en bas). */
  private sousOnglets(): string {
    if (this.enJeu) return '';
    const e = lireEtatIdle(), n = this.conseillees(e).length;
    return `<div class="sousO">${([['groupe', 'Groupe et rôles'], ['objectifs', 'Objectifs'], ['renaissance', 'Renaissance']] as [Onglet, string][]).map(([k, t]) =>
      `<button type="button" data-onglet="${k}" class="${k === this.onglet ? 'on' : ''}">${t}${k === 'renaissance' && n ? ' <i class="pt"></i>' : ''}</button>`).join('')}</div>`;
  }

  /** « Idle accueil : » 1A écran de lancement : le groupe en grand (3A, places à gagner 3B), l'absence en une ligne (4A),
   *  « Reprendre » (5A), et à droite le monde vivant (6A), ce qui est à encaisser (6B) et le dernier carnet (6D).
   *  Le fond est la vitrine du jeu derrière (2A : la carte du dernier héros, assombrie). */
  private pageAccueil(e: EtatIdle): string {
    const hs = this.heros(), persos = lirePersos(), g = ensemble(e), chef = g[0] ?? hs[0]?.[0];
    const cadre = cadreDe(e), n = places(e);
    const cartes = e.groupe.membres.map(s => persos[s] ? this.grandHeros(e, s, persos[s]!, cadre) : '').join('');
    const vides = Array.from({ length: Math.max(0, GROUPE.max - e.groupe.membres.length) }, (_, j) => {
      const i = e.groupe.membres.length + j;
      if (i < n) return `<button type="button" class="gh vide" data-onglet="groupe"><b>＋</b><span>Place ${i + 1} libre</span><span class="sous">${hs.length > e.groupe.membres.length ? 'Ajoute un héros' : 'Crée un héros'}</span></button>`;
      const ob = OBJECTIFS.find(o => o.slot === i + 1); if (!ob) return '';
      const c = (k: string) => e.compteurs[k as Compteur] ?? 0;
      const av = ob.c.reduce((a, x) => a + Math.min(1, c(x.k) / x.n), 0) / Math.max(1, ob.c.length);
      return `<button type="button" class="gh verrou" data-onglet="objectifs"><b>🔒</b><span>Place ${i + 1}</span><span class="sous">${esc(ob.texte)}</span><div class="barre"><i style="width:${Math.round(av * 100)}%"></i></div></button>`;
    }).join('');
    const r = e.rapport;
    const absence = r ? `<div class="absence"><b>Pendant ton absence · ${duree(r.duree * 1000)}</b><span class="fort">✦ ${esc(r.moment)}</span>${r.lignes.map(l => `<span>${esc(l)}</span>`).join('')}<button type="button" class="lien" data-a="rapportVu" title="Masquer">✕</button></div>` : '';
    const x = e.expedition;
    const exped = x ? `<div class="carte"><span class="t">EXPÉDITION · ${esc(x.donjon).toUpperCase()}</span>${expeditionFinie(e, Date.now())
      ? `<div class="l"><span>Le groupe est rentré !</span><button type="button" class="or" data-a="rentrer">Voir le butin</button></div>`
      : `<div class="barre"><i style="width:${Math.round(100 * (Date.now() - x.debut) / x.duree)}%"></i></div><span class="sous">Retour dans ${duree(x.debut + x.duree - Date.now())}</span>`}</div>` : '';
    const tous = [...e.contrats.liste, ...e.defis.liste], finis = tous.filter(c => c.fait >= c.n && !c.pris);
    const nb = (l: typeof tous) => `${l.filter(c => c.pris).length} / ${l.length}`;
    const encaisser = `<div class="carte"><span class="t">À ENCAISSER</span>${finis.length ? finis.map(c => `<div class="l"><span>${esc(c.texte)} <span class="sous">⧗ ${c.eclats}${c.kamas ? ` · ${nf(c.kamas)} kamas` : ''}</span></span><button type="button" data-encaisser="${esc(c.id)}">Encaisser</button></div>`).join('')
      : '<span class="sous">Rien pour l’instant : tes héros y travaillent.</span>'}<span class="sous">Contrats encaissés ${nb(e.contrats.liste)} · défis ${nb(e.defis.liste)}</span></div>`;
    const j = (JOURNAL.entrees as { date: string; titre: string; resume: string }[])[0];
    const carnet = j ? `<div class="carte"><span class="t">CARNET DU ${new Date(`${j.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).toUpperCase()}</span><b>${esc(j.titre)}</b><span class="sous">${esc(j.resume)}</span><button type="button" class="petit" data-onglet="journal">Lire</button></div>` : '';
    const nomChef = chef != null ? persos[chef]?.nom : null;
    return `<div class="lanceur"><div class="gauche">
        <div class="titre"><span class="sous">${hs.length ? `Ton groupe · ${g.length} héros` : 'Bienvenue'}</span><h2>${nomChef ? `De retour, ${esc(nomChef)} !` : 'Crée ton premier héros'}</h2></div>
        ${hs.length ? `<div class="grands">${cartes}${vides}</div>` : `<div class="absence" style="display:grid;gap:6px;padding:14px 16px"><b>Ton groupe de héros joue pour toi.</b>
          <span>Donne-leur des ordres (chasser, donjons, quêtes, récolter), ils jouent seuls dans le Monde des Douze, même quand tu n'es pas là.</span>
          <span>Jusqu'à 4 héros ensemble, la renaissance dès le niveau 50, et des contrats chaque jour.</span></div>`}
        ${absence}
        <div class="go"><button type="button" class="reprendre" data-a="${chef != null ? 'jouer' : 'creer'}" ${chef != null ? `data-slot="${chef}"` : ''}>${chef != null ? 'Reprendre' : 'Créer un héros'}</button>
          <button type="button" data-onglet="groupe">Héros et groupe</button></div></div>
      <div class="droite"><div class="carte" data-vivant>${this.vivant()}</div>${exped}${encaisser}${carnet}</div></div>`;
  }

  /** Un héros en grand (3A) : portrait et cadre, classe, niveau, rôle, XP, ce qu'il fait. */
  private grandHeros(e: EtatIdle, s: number, p: Perso, cadre: string): string {
    const niv = p.etat?.level ?? 1, base = GAME_DATA.classes[p.classe]?.xpBase ?? 0, xp = base ? Math.max(0, Math.min(1, (p.etat?.xp ?? 0) / (base * niv))) : 0;
    const role = roleDe(e, s, p.classe), ordre = p.ordres?.file?.[0], avance = this.enCours.get(s), det = e.groupe.detaches.includes(s);
    const etat = e.expedition?.membres.includes(s) ? 'En expédition' : avance != null ? 'Rattrape son absence…' : det ? (ordre ? nomOrdre(null, ordre) : 'Attend tes ordres') : s === ensemble(e)[0] ? (ordre ? nomOrdre(null, ordre) : 'Attend tes ordres') : 'Suit le chef';
    const tete = v(`assets/accueil/${TETES[p.classe] ? `h_${TETES[p.classe]}${p.sexe === 'f' ? 1 : 0}` : `c_${p.classe}`}.png`);
    return `<div class="gh ${s === ensemble(e)[0] ? 'chef' : ''}">${portrait(`<img src="${tete}" alt="">`, cadre)}
      <b>${esc(p.nom)}${s === ensemble(e)[0] ? ' ★' : ''}${renaissanceConseillee(e, s, niv) ? ' <i class="pt" title="Renaissance conseillée"></i>' : ''}</b>
      <span class="sous">${nomClasse(p.classe)} · niv. ${niv}</span><span class="role r-${role}">${ROLES[role].nom}</span>
      <div class="barre"><i ${avance != null ? `data-avance="${s}" ` : ''}style="width:${Math.round((avance ?? xp) * 100)}%"></i></div><span class="ordre">${esc(etat)}</span></div>`;
  }

  /** 6A : boss du monde et invasion en cours, à l'heure de Paris (comme l'accueil de Diablofus). */
  private candidats: number[] | null = null;
  private vivant(): string {
    const t = heureParis(), rv = rendezVous(t), cur = rv.enCours, def = BOSS_MONDE[cur ? cur.cle : rv.suivant.cle];
    if (!def) return '<span class="t">MONDE</span>';
    const subs = GAME_DATA.zones.astrub?.open?.subareas ?? {}, lieu = subs[String(def.sousZone)]?.name ?? 'Amakna';
    const min = (n: number) => { const m = Math.max(1, Math.ceil(n / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
    if (!this.candidats) this.candidats = candidatsInvasion(GAME_DATA);
    const inv = invasionDe(t, this.candidats), nomInv = inv ? subs[String(inv.sub)]?.name : '';
    return `<span class="t">MONDE</span><div class="l"><span>${cur ? 'Boss du monde' : 'Prochain boss'} : <em>${esc(def.nom)}</em><br><span class="sous">${esc(lieu)}</span></span><span>${cur ? `encore ${min(cur.debut + VIVANT.boss.attente - t)}` : heureTexte(rv.suivant.debut)}</span></div>
      ${nomInv ? `<div class="l"><span><i class="rouge"></i>Invasion : ${esc(nomInv)}</span><span>${min(inv!.fin - t)}</span></div>` : ''}`;
  }

  private pageGroupe(e: EtatIdle): string {
    const hs = this.heros(), n = places(e), roles = ensemble(e).map(s => roleDe(e, s, lirePersos()[s]?.classe ?? ''));
    const varie = Math.round(bonusVariete(e, roles) * 100);
    const places4 = Array.from({ length: GROUPE.max }, (_, i) => {
      const s = e.groupe.membres[i];
      if (i >= n) { const ob = OBJECTIFS.find(o => o.slot === i + 1); return `<div class="place verrou"><b>Place ${i + 1}</b><span class="sous">${esc(ob?.texte ?? '')}</span></div>`; }
      if (s == null) return `<div class="place vide"><b>Place ${i + 1}</b><span class="sous">Libre : ajoute un héros ci-dessous ou crée-en un.</span></div>`;
      const p = lirePersos()[s]!;
      return `<div class="place">${this.carteHeros(e, s, p, true)}
        <div class="actions"><select data-role="${s}">${(Object.keys(ROLES) as Role[]).map(r => `<option value="${r}" ${roleDe(e, s, p.classe) === r ? 'selected' : ''}>${ROLES[r].nom}</option>`).join('')}</select>
        ${i > 0 ? `<button type="button" data-chef="${s}">Chef</button>` : ''}
        <button type="button" data-detacher="${s}">${e.groupe.detaches.includes(s) ? 'Rejoindre' : 'Détacher'}</button>
        <button type="button" data-retirer="${s}">Retirer</button>
        <button type="button" class="or" data-a="jouer" data-slot="${s}" ${e.expedition?.membres.includes(s) ? 'disabled' : ''}>Ordres</button></div></div>`;
    }).join('');
    const horsGroupe = hs.filter(([s]) => !e.groupe.membres.includes(s));
    const regles = Object.entries(REGLES).map(([k, r]) => {
      const ok = regleOuverte(e, k);
      return `<label class="regle ${ok ? '' : 'verrou'}"><input type="checkbox" data-regle="${k}" ${e.groupe.regles.includes(k) ? 'checked' : ''} ${ok ? '' : 'disabled'}><span><b>${esc(r.nom)}</b><span class="sous">${esc(ok ? r.texte : 'À débloquer dans la Recherche, branche Groupe')}</span></span></label>`;
    }).join('');
    // retour Discord (2026-12-03) : la fenêtre en jeu doit montrer le retour et le bouton du butin, sinon l'expédition ne finit jamais
    const x = e.expedition, fini = x && expeditionFinie(e, Date.now());
    const exp = x ? (fini
      ? `<div class="ligne"><span>Le groupe est rentré de ${esc(x.donjon)} !</span><button type="button" class="or" data-a="rentrer">Voir le butin</button></div>`
      : `<p class="sous">Le groupe est en expédition (${esc(x.donjon)}) : retour dans ${duree(x.debut + x.duree - Date.now())}.</p><div class="barre"><i style="width:${Math.round(100 * (Date.now() - x.debut) / x.duree)}%"></i></div>`) : `<div class="ligne">
      <select data-f="donjon">${Object.values(DONJONS_V1).flat().map(d => `<option>${esc(d)}</option>`).join('')}</select>
      <select data-f="heures">${EXPEDITIONS.durees.map(h => `<option value="${h}">${h} h</option>`).join('')}</select>
      <button type="button" class="or" data-a="expedition" ${ensemble(e).length ? '' : 'disabled'}>Envoyer le groupe</button></div>
      <p class="sous">Le groupe part hors de ta vue et revient avec de l'XP, des kamas et des donjons comptés. Pendant ce temps, ces héros ne prennent pas d'ordres.</p>`;
    return `${this.sousOnglets()}<section><h3>Le groupe <span class="sous">${e.groupe.membres.length} / ${n} places · bonus de groupe varié : +${varie} % d'XP</span></h3>
      <p class="sous">Les héros du groupe jouent ensemble sur la même carte, derrière le chef. Un héros « détaché » suit sa propre file d'ordres.</p>
      <div class="places">${places4}</div>
      ${horsGroupe.length ? `<h4>Hors du groupe</h4>${horsGroupe.map(([s, p]) => `<div class="place">${this.carteHeros(e, s, p, true)}<div class="actions"><button type="button" data-ajouter="${s}" ${e.groupe.membres.length >= n ? 'disabled' : ''}>Ajouter au groupe</button><button type="button" data-a="jouer" data-slot="${s}">Ordres</button></div></div>`).join('')}` : ''}
      ${hs.length < nbEmplacements() ? '<button type="button" data-a="creer">+ Créer un héros</button>' : ''}</section>
      <section><h3>Règles du groupe</h3>${regles}</section>
      <section><h3>Expédition</h3>${exp}</section>`;
  }

  private pageObjectifs(e: EtatIdle): string {
    const c = (k: string) => e.compteurs[k as Compteur] ?? 0;
    const obj = OBJECTIFS.map(o => `<div class="objectif ${objectifRempli(e, o) ? 'fait' : ''}"><b>${esc(o.nom)}</b> <span class="sous">${esc(o.texte)}</span>
      ${o.c.map(x => `<div class="barre"><i style="width:${Math.min(100, Math.round(100 * c(x.k) / x.n))}%"></i></div><span class="sous">${nf(Math.min(c(x.k), x.n))} / ${nf(x.n)} ${NOMS_COMPTEURS[x.k] ?? x.k}</span>`).join('')}</div>`).join('');
    const succes = SUCCES_IDLE.map(s => { const fait = e.succes.includes(s.id), ap = s.apparat ? OBJETS[s.apparat]?.name : null;
      return `<div class="succes ${fait ? 'fait' : ''}"><b>${fait ? '✓ ' : ''}${esc(s.nom)}</b><span class="sous">${esc(s.texte)} · ⧗ ${s.eclats}${ap ? ` · apparat « ${esc(ap)} » pour Diablofus` : ''}</span>
        ${fait ? '' : `<div class="barre"><i style="width:${Math.min(100, Math.round(100 * c(s.k) / s.n))}%"></i></div>`}</div>`; }).join('');
    return `${this.sousOnglets()}<section><h3>Places de héros</h3>${obj}</section><section><h3>Succès de groupe <span class="sous">${e.succes.length} / ${SUCCES_IDLE.length}</span></h3>${succes}</section>`;
  }

  private pageRenaissance(e: EtatIdle): string {
    const hs = this.heros().map(([s, p]) => {
      const niv = p.etat?.level ?? 1, h = e.heros[s], gain = eclatsRenaissance(e, niv, h?.donjons ?? 0);
      return `<div class="place">${this.carteHeros(e, s, p, true)}
        <div class="sous">Record : niveau ${h?.record ?? niv} · ${h?.renaissances ?? 0} renaissance${(h?.renaissances ?? 0) > 1 ? 's' : ''}${h && niv < h.record ? ` · rattrapage XP ×${(100 + RENAISSANCE.rattrapage) / 100} jusqu'au niveau ${h.record}` : ''}</div>
        <div class="actions"><button type="button" class="or" data-renaitre="${s}" ${niv >= RENAISSANCE.niveauMin && !e.expedition?.membres.includes(s) ? '' : 'disabled'}>${e.expedition?.membres.includes(s) ? 'En expédition : renaissance au retour' : niv >= RENAISSANCE.niveauMin ? `Renaître (+${nf(gain)} ⧗)` : `Renaissance au niveau ${RENAISSANCE.niveauMin}`}</button></div></div>`;
    }).join('');
    const branches = Object.entries(RECHERCHE.branches).map(([b, br]) => `<div class="branche" style="--c:${br.couleur}"><h4>${esc(br.nom)}</h4>${RECHERCHE.noeuds.filter(n => n.b === b).map(n => {
      const r = e.recherche[n.id] ?? 0, max = r >= n.rangs;
      return `<div class="noeud ${r ? 'pris' : ''}"><b>${esc(n.nom)}</b> <span class="rang">${r} / ${n.rangs}</span><span class="sous">${esc(n.texte)}</span>
        ${max ? '' : `<button type="button" data-rang="${n.id}" ${peutMonter(e, n.id) ? '' : 'disabled'}>+1 (⧗ ${prixRang(n, r)})</button>`}</div>`; }).join('')}</div>`).join('');
    return `${this.sousOnglets()}<section class="ren"><h3>Renaissance</h3>
      <p class="sous">Dès le niveau ${RENAISSANCE.niveauMin}, un héros peut renaître quand tu le décides : il repart au niveau ${niveauDepart(e)} et gagne des Éclats temporels, d'autant plus qu'il est monté haut (et +${RENAISSANCE.parDonjon} par donjon fini depuis sa dernière renaissance). Son record est gardé : jusqu'à lui, il gagne l'XP deux fois plus vite. Le coffre, la Recherche et les objectifs restent ; son équipement va au coffre.</p>
      ${hs}</section>
      <section><h3>Recherche <span class="sous">⧗ ${nf(e.eclats)} à dépenser</span></h3><div class="branches">${branches}</div>
      <button type="button" data-a="reaffecter">Tout réaffecter (gratuit)</button></section>`;
  }

  private modaleRenaissance(e: EtatIdle, s: number): string {
    const p = lirePersos()[s]; if (!p) return '';
    const niv = p.etat?.level ?? 1, gain = eclatsRenaissance(e, niv, e.heros[s]?.donjons ?? 0);
    return `<div class="voile"><div class="modale"><h3>Renaître ${esc(p.nom)} ?</h3>
      <p>Il repart au niveau <b>${niveauDepart(e)}</b> et gagne <b>${nf(gain)} Éclats temporels</b>.</p>
      <p class="sous">Son équipement porté et son sac vont au coffre. Sa file d'ordres et son arbre repartent de zéro. Record gardé : niveau ${Math.max(niv, e.heros[s]?.record ?? 0)}, avec l'XP ×2 jusque-là.</p>
      <div class="actions"><button type="button" data-a="annuler">Annuler</button><button type="button" class="or" data-a="renaitreOk">Renaître</button></div></div></div>`;
  }

  private pageJournal(): string {
    return (JOURNAL.entrees as { date: string; titre: string; resume: string; lignes: string[] }[]).map(j => `<section><h3>${esc(j.titre)} <span class="sous">${new Date(`${j.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span></h3>
      <p>${esc(j.resume)}</p><ul>${j.lignes.map(l => `<li>${esc(l)}</li>`).join('')}</ul></section>`).join('');
  }

  // --- Actions ---------------------------------------------------------------------------------------------------------
  private changer(f: (e: EtatIdle) => string | void) {
    const e = lireEtatIdle();
    const n = f(e);
    for (const s of verifierSucces(e)) this.note = `Succès de groupe : ${s.nom} (+${s.eclats} ⧗)`;
    if (typeof n === 'string') this.note = n;
    sauverEtatIdle(e, true); this.render();
    if (this.enJeu && this.o.enPartie()) this.o.majBonus();
  }
  /** Change le groupe ou les fiches pendant que la partie tourne (4A) : on l'enregistre d'abord, on change, puis le groupe
   *  se reforme sur place autour du chef (fondu court, lumière sur le héros qui renaît). Hors partie : simple changement. */
  private recomposer(f: (e: EtatIdle) => string | void, renait?: number) {
    const jeu = this.enJeu && this.o.enPartie();
    if (jeu) this.o.sauverJeu();
    this.changer(f);
    if (!jeu) return;
    const e = lireEtatIdle(), chef = ensemble(e)[0] ?? e.groupe.membres[0];
    this.hide();
    if (chef != null) this.o.reformer(chef, renait);
  }
  private clic(ev: Event) {
    const t = (ev.target as HTMLElement).closest<HTMLElement>('button, [data-onglet]');
    if (!t || (t as HTMLButtonElement).disabled) return;
    const d = t.dataset;
    if (d.onglet) { this.onglet = d.onglet as Onglet; this.note = ''; this.render(); this.root.querySelector('main')?.scrollTo(0, 0); return; }
    if (d.encaisser) return this.changer(e => {
      const r = encaisser(e, d.encaisser!); if (!r) return;
      if (r.kamas) { const s = ensemble(e)[0] ?? e.groupe.membres[0]; const p = s != null ? lirePersos()[s] : null; if (p?.etat) { p.etat.kamas += r.kamas; sauverPersoSeul(s!, p); } }
      return `+${r.eclats} Éclats temporels${r.kamas ? `, +${nf(r.kamas)} kamas` : ''}`;
    });
    if (d.rang) return this.changer(e => { monterRang(e, d.rang!); });
    if (d.chef) return this.recomposer(e => { const s = +d.chef!; e.groupe.membres = [s, ...e.groupe.membres.filter(x => x !== s)]; e.groupe.detaches = e.groupe.detaches.filter(x => x !== s); });
    if (d.detacher) return this.recomposer(e => { const s = +d.detacher!; e.groupe.detaches = e.groupe.detaches.includes(s) ? e.groupe.detaches.filter(x => x !== s) : [...e.groupe.detaches, s]; });
    if (d.retirer) return this.recomposer(e => { const s = +d.retirer!; e.groupe.membres = e.groupe.membres.filter(x => x !== s); e.groupe.detaches = e.groupe.detaches.filter(x => x !== s); });
    if (d.ajouter) return this.recomposer(e => { const s = +d.ajouter!; if (e.groupe.membres.length < places(e) && !e.groupe.membres.includes(s)) e.groupe.membres.push(s); });
    if (d.renaitre) { this.confirmer = +d.renaitre; this.render(); return; }
    switch (d.a) {
      case 'fermer': this.hide(); return;
      case 'jouer':
        if (this.enJeu && this.o.enPartie()) { this.o.sauverJeu(); this.hide(); this.o.reformer(+d.slot!); return; }
        this.o.jouer(+d.slot!); return;
      case 'creer': if (this.enJeu && this.o.enPartie()) this.o.sauverJeu(); this.hide(); this.o.creer(); return;
      case 'options': this.o.options(); return;
      case 'compte': if (Compte.etat === 'connecte') this.o.compte(); else Compte.connecter(); return;
      case 'rapportVu': return this.changer(e => { e.rapport = null; });
      case 'annuler': this.confirmer = null; this.render(); return;
      case 'renaitreOk': return this.renaitreConfirme();
      case 'reaffecter': return this.changer(e => { reaffecter(e); return 'Tous les Éclats sont revenus.'; });
      case 'expedition': return this.recomposer(e => {
        const don = this.root.querySelector<HTMLSelectElement>('[data-f="donjon"]')!.value, h = +this.root.querySelector<HTMLSelectElement>('[data-f="heures"]')!.value;
        const m = ensemble(e), persos = lirePersos(), niv = Math.round(m.reduce((a, s) => a + (persos[s]?.etat?.level ?? 1), 0) / Math.max(1, m.length));
        if (partirExpedition(e, m, don, h, niv, Date.now())) return `Le groupe part ${h} h vers ${don}.`;
      });
      case 'rentrer': return this.recomposer(e => {
        const membres = e.expedition?.membres ?? [], r = rentrerExpedition(e); if (!r) return;
        const persos = lirePersos();
        for (const s of membres) {
          const p = persos[s]; if (!p?.etat) continue;
          gagnerNiveaux(p.etat, GAME_DATA.classes[p.classe]?.xpBase ?? 100, r.xpNiveaux);
          p.etat.kamas += Math.round(r.kamas / membres.length);
          sauverPersoSeul(s, p);
        }
        return `Retour d'expédition : ${r.donjons} donjons, ${nf(r.kamas)} kamas et ${r.xpNiveaux.toFixed(1)} niveau${r.xpNiveaux >= 2 ? 'x' : ''} d'XP pour chacun.`;
      });
    }
  }
  private change(ev: Event) {
    const t = ev.target as HTMLInputElement | HTMLSelectElement;
    if (t.dataset.role) { const s = t.dataset.role; this.changer(e => { e.groupe.roles[s] = t.value as Role; }); }
    else if (t.dataset.regle) { const k = t.dataset.regle, on = (t as HTMLInputElement).checked; this.changer(e => { e.groupe.regles = on ? [...new Set([...e.groupe.regles, k])] : e.groupe.regles.filter(r => r !== k); }); }
  }
  private renaitreConfirme() {
    const s = this.confirmer; this.confirmer = null;
    if (s == null) return this.render();
    if (this.enJeu && this.o.enPartie()) this.o.sauverJeu();
    const p = lirePersos()[s];
    if (!p?.etat) return this.render();
    this.recomposer(e => {
      const sorte = p.hardcore ? 'hardcore' : 'normal', coffre = lireCoffre(sorte);
      const r = renaitre(e, s, p.etat!, coffre, p.ordres, GAME_DATA.classes[p.classe]?.xpBase ?? 100);
      sauverCoffre(sorte, coffre);
      sauverPersoSeul(s, { ...p, etat: r.etat, ordres: r.pilote ?? undefined, maj: Date.now(), ordresQuitte: Date.now() });
      return `${p.nom} renaît ! +${nf(r.eclats)} Éclats temporels, ${r.ranges} objet${r.ranges > 1 ? 's' : ''} rangé${r.ranges > 1 ? 's' : ''} au coffre.`;
    }, s);
  }
}

const CSS = `
#idle{position:fixed;inset:0;z-index:29;display:grid;grid-template-rows:auto auto 1fr auto;background:radial-gradient(ellipse at 50% 0%,#2a2414,#12141b 70%);color:#e8e2d4;font:500 15px Lexend,Nunito,system-ui,sans-serif}
#idle[hidden]{display:none}
#idle.jeu{inset:auto;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1040px,94vw);height:min(84vh,880px);z-index:38;grid-template-rows:auto auto minmax(0,1fr);background:#16171bf7;border:2px solid #5a5034;border-radius:12px;box-shadow:0 18px 50px #000d}
#idle.jeu .haut{padding:6px 12px}
#idle.jeu .titreF{margin-right:auto;font:400 20px Rowdies,Lexend,sans-serif;color:#f4ead0}
#idle.jeu main{max-width:none;padding:10px 14px 18px}
#idle.lance{background:linear-gradient(90deg,#0b0c10f2 0%,#0b0c10d8 48%,#0b0c1066 78%,#0b0c1030 100%)}
#idle.lance::before{content:'';position:fixed;inset:0;z-index:-1;background:radial-gradient(ellipse at 50% 0%,#2a2414,#12141b 70%);animation:idleFondu 1.2s 2.5s forwards;pointer-events:none}
@keyframes idleFondu{to{opacity:0}}
#idle.lance .haut{border-bottom-color:transparent}
#idle.lance main{max-width:min(1700px,94vw);align-content:center;padding:2vh 2vw}
#idle .diablofus{font:600 13px Lexend,sans-serif;color:#f4ead0;text-decoration:none;background:linear-gradient(#7a2018,#4a120c);border:1px solid #c9583a;border-radius:8px;padding:6px 12px}
#idle .lanceur{display:grid;grid-template-columns:minmax(0,1fr) clamp(280px,24vw,440px);gap:clamp(20px,2.5vw,48px);align-items:center}
#idle .gauche{display:grid;gap:clamp(14px,2.2vh,28px);align-content:start}
#idle .titre h2{margin:2px 0 0;font:400 clamp(28px,2.8vw,52px) Rowdies,Lexend,sans-serif;color:#f4ead0;text-shadow:0 2px 8px #000}
#idle .titre .sous{letter-spacing:.12em;text-transform:uppercase;font-size:clamp(12px,.85vw,15px);font-weight:700}
#idle .grands{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(10px,1.2vw,22px)}
#idle .gh{display:grid;justify-items:center;align-content:start;gap:clamp(4px,.5vh,8px);text-align:center;padding:clamp(14px,2vh,26px) 10px clamp(12px,1.8vh,22px);font-size:clamp(13px,.95vw,17px);border-radius:14px;background:#14161ee8;border:1px solid #3d4356;font:inherit;color:inherit}
#idle .gh.chef{border-color:#c9a35a;box-shadow:0 0 18px #c9a35a33}
#idle .gh img{width:clamp(76px,7vw,132px);height:clamp(76px,7vw,132px);object-fit:contain;border-radius:50%;background:#2a2c22;display:block}
#idle .gh .idle-po{margin:clamp(26px,2.4vw,46px) 0 clamp(24px,2.2vw,42px)}
#idle .gh>img{margin:6px 0}
#idle .gh b{font-size:clamp(15px,1.25vw,24px)}
#idle .gh .barre{width:100%}
#idle .gh .ordre{font-size:clamp(12px,.85vw,15px);color:#d8cfb4}
#idle .gh .role{font-size:clamp(11px,.75vw,13px);letter-spacing:.06em;text-transform:uppercase;background:#2b3040;border-radius:5px;padding:1px 7px}
#idle .gh.vide,#idle .gh.verrou{border-style:dashed;background:#14161eb0;cursor:pointer;justify-content:center;align-content:center;min-height:clamp(200px,24vh,320px)}
#idle .gh.vide>b,#idle .gh.verrou>b{font-size:clamp(26px,2.2vw,40px);color:#8e8a78}
#idle .gh.verrou .barre i{background:linear-gradient(90deg,#8a6a2a,#e6c47a)}
#idle .absence{position:relative;display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;padding:10px 40px 10px 14px;border-radius:12px;background:#1d2414e8;border:1px solid #5d7a2c;font-size:clamp(14px,1vw,18px)}
#idle .absence b{color:#d3f46f}
#idle .absence .fort{color:#ffc14d;font-weight:700}
#idle .absence .lien{position:absolute;right:8px;top:6px}
#idle .go{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
#idle .reprendre{font:400 clamp(24px,2.2vw,40px) Rowdies,Lexend,sans-serif;padding:clamp(14px,1.8vh,22px) clamp(48px,5vw,96px);background:linear-gradient(#d3f46f,#a2d332);border:0;color:#1d2a06;border-radius:14px;box-shadow:0 6px 0 #5b7a17,0 10px 24px #000a}
#idle .droite{display:grid;gap:clamp(10px,1.6vh,20px)}
#idle .go>button:not(.reprendre){font-size:clamp(14px,1vw,18px);padding:10px 18px}
#idle .carte{display:grid;gap:6px;padding:12px 14px;border-radius:12px;background:#14161ee8;border:1px solid #3d4356;font-size:clamp(14px,.95vw,17px)}
#idle .carte .t{font-size:11px;font-weight:700;letter-spacing:.1em;color:#a7a28a}
#idle .carte .l{display:flex;justify-content:space-between;align-items:center;gap:10px}
#idle .carte em{font-style:normal;color:#ffc14d;font-weight:700}
#idle .carte button{justify-self:start;padding:5px 12px;font-size:13px}
#idle .rouge{display:inline-block;width:8px;height:8px;border-radius:50%;background:#e8665a;margin-right:6px;box-shadow:0 0 6px #e8665a}
#idle .sousO{display:flex;gap:6px;flex-wrap:wrap}
#idle .sousO button.on{background:#3a3424;border-color:#ffc14d;color:#ffc14d}
@media (max-width:820px){#idle .lanceur{grid-template-columns:1fr}#idle .grands{grid-template-columns:repeat(2,minmax(0,1fr))}#idle .reprendre{flex:1}}
#idle .haut{display:flex;align-items:center;gap:10px;padding:8px 16px;border-bottom:1px solid #3a3424}
#idle .logo{height:56px;width:auto;margin-right:auto;filter:drop-shadow(0 4px 8px #000a)}
#idle .eclats{font:400 18px Rowdies,Lexend,sans-serif;color:#7fe07a;text-shadow:0 0 8px #3c8a2c}
#idle button{font:600 14px Lexend,sans-serif;color:#f4ead0;background:#2b2a22;border:1px solid #5a5034;border-radius:8px;padding:8px 12px;cursor:pointer}
#idle button:disabled{opacity:.45;cursor:default}
#idle button.or{background:linear-gradient(#c9a35a,#8a6a2a);border-color:#e6c47a;color:#1a1408}
#idle button.petit{padding:6px 10px;font-size:13px}
#idle button.lien{background:none;border:0;color:#c9a35a;padding:4px 0}
#idle main{overflow-y:auto;padding:12px 16px 24px;display:grid;gap:14px;align-content:start;max-width:980px;width:100%;margin:0 auto;box-sizing:border-box}
#idle section{background:#1b1c1ccc;border:1px solid #3a3424;border-radius:12px;padding:12px 14px}
#idle h3{margin:0 0 8px;font:400 18px Rowdies,Lexend,sans-serif;color:#f4ead0}
#idle h4{margin:10px 0 6px;color:#c9a35a}
#idle .sous{color:#a7a28a;font-size:13px;font-weight:500}
#idle .note{margin:8px 16px 0;padding:8px 12px;border-radius:8px;background:#24361f;border:1px solid #4d7a3a;color:#d8f0c8}
#idle nav{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid #3a3424;background:#0e0f13;padding-bottom:env(safe-area-inset-bottom)}
#idle nav button{position:relative;display:grid;justify-items:center;gap:2px;background:none;border:0;border-radius:0;padding:8px 2px;color:#8e8a78}
#idle nav button b{font-size:20px;line-height:1}
#idle nav button span{font-size:12px}
#idle nav button.on{color:#ffc14d;box-shadow:inset 0 3px 0 #ffc14d}
#idle .pt{display:inline-block;width:9px;height:9px;border-radius:50%;background:#7fe07a;box-shadow:0 0 6px #7fe07a}
#idle nav .pt{position:absolute;top:6px;right:calc(50% - 22px)}
#idle .heros{display:grid;grid-template-columns:48px 1fr;gap:10px;align-items:center;padding:6px 0}
#idle .heros img{width:48px;height:48px;object-fit:contain;border-radius:50%;background:#2a2c22;box-shadow:0 0 0 2px #5a5034}
#idle .heros .niv{color:#ffc14d;font-size:13px}
#idle .heros .ordre{font-size:13px;color:#d8cfb4}
#idle .role{font-weight:700}.r-rempart{color:#6fa8dc}.r-degats{color:#e8743b}.r-soin{color:#7fe07a}.r-soutien{color:#c9a35a}
#idle .barre{height:7px;border-radius:5px;background:#2a2c22;overflow:hidden;margin:4px 0}
#idle .barre i{display:block;height:100%;background:linear-gradient(90deg,#3c8a2c,#7fe07a)}
#idle .ordre-btn{justify-self:center;width:min(100%,420px);padding:16px;font:400 22px Rowdies,Lexend,sans-serif;background:linear-gradient(#e2b24a,#9a6a1a);border:2px solid #ffd77a;color:#1a1408;border-radius:14px;box-shadow:0 6px 0 #5a3a0a,0 10px 24px #000a}
#idle .contrat{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;padding:6px 0;border-top:1px solid #2a2a22}
#idle .contrat.pris{opacity:.55}
#idle .ok{color:#7fe07a;font-size:20px}
#idle .rapport .fort{font:400 17px Rowdies,Lexend,sans-serif;color:#ffc14d;margin:4px 0}
#idle .rapport ul,#idle section ul{margin:4px 0;padding-left:20px}
#idle .places{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
#idle .place{border:1px solid #3a3424;border-radius:10px;padding:8px 10px;background:#15161a}
#idle .place.verrou{opacity:.6;display:grid;gap:4px}
#idle .place.vide{display:grid;gap:4px;border-style:dashed}
#idle .actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
#idle select{font:600 14px Lexend,sans-serif;background:#15161a;color:#f4ead0;border:1px solid #5a5034;border-radius:8px;padding:7px}
#idle .ligne{display:flex;flex-wrap:wrap;gap:8px}
#idle .regle{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:start;padding:6px 0}
#idle .regle span{display:grid}
#idle .regle.verrou{opacity:.55}
#idle .objectif,#idle .succes{padding:8px 0;border-top:1px solid #2a2a22;display:grid;gap:2px}
#idle .fait b{color:#7fe07a}
#idle .branches{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:10px}
#idle .branche{border-top:3px solid var(--c);border-radius:8px;background:#15161a;padding:8px}
#idle .branche h4{color:var(--c);margin:0 0 6px}
#idle .noeud{display:grid;gap:3px;padding:6px 0;border-top:1px solid #2a2a22}
#idle .noeud.pris b{color:var(--c)}
#idle .noeud .rang{color:#ffc14d;font-size:13px}
#idle .noeud button{justify-self:start;padding:5px 10px;font-size:13px}
#idle .voile{position:fixed;inset:0;background:#000b;display:grid;place-items:center;z-index:2;padding:16px}
#idle .modale{max-width:440px;background:#1b1c1c;border:2px solid #c9a35a;border-radius:14px;padding:18px}
@media (max-width:600px){#idle .diablofus .long{display:none}#idle .logo{height:40px}#idle main{padding:10px 16px 20px}#idle .haut button.petit:last-child{max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}
`;
