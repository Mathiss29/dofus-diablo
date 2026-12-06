import { QUALITES, REGLAGES_DEFAUT, sauverReglages, type Reglages } from './ambiance';
import { FILETS, RACES, objetCapture, statsMonture, monture as montureActive } from '../sim/montures';
import { ALLEGEMENTS } from './allege';
import { reculPetitEcran } from './pixel';
import { modeConsole, reglerModeConsole } from './console';
import { tactileActif } from './tactile';
import { brancherPoseAuToucher, CSS_POSE } from './poseAuToucher';
import { appliNative, manetteActive, reglerControles, reglerVibrations, capturerBouton, carteDisposition, echangerBouton, NOMS_BOUTONS, BTN } from './manette';
import * as Touches from './touches';
import { ICON_CSS, iconHtml, prechargerIcones } from './icons';
import { MANIFESTE, Son } from './son';
import { BENEDICTION, BENEDICTIONS, CONFORT, MAGASIN, MARCHE, type Article, type Benediction } from '../sim/magasin';
import { htmlPalettes, brancherPalettes, type CtxPalettes } from './palettesUi';
import { PALETTES_PERSO, paletteFermee, paletteOuverte } from '../sim/palettes';
import { APPARATS, BOUTIQUES, FAMILIERS, GAME_DATA, ITEMS, QUETES, RECOLTES, TEINTURES, THEMES_HAVRESAC } from '../sim/data';
import { ouTrouver, rareteApparat } from '../sim/apparats';
import { FAMILIERS_SOURCES, ouTrouverFamilier, sourceFamilier } from '../sim/menagerie';
import { REGLAGES_BUTIN } from '../sim/butin';
import { REGLES_BETES, invocationsMaxDe } from '../sim/bete';
import { nomOrne, placesTenues, prixPlaceTenue, STYLE, TITRES_IDLUS, type SorteStyle, type StyleDef } from '../sim/style';
/** Ce que donne un palier de Vétéran d'Idlus (message du code cadeau). */
const nomsIdlus = (palier: number, adieu: boolean) => [...(palier >= 1 ? [`titre « ${TITRES_IDLUS.veteran} »`] : []), ...(palier >= 2 ? ['ornement « Feuille d\'Idlus »'] : []),
  ...(palier >= 3 ? ['auréole « Émeraude d\'Idlus »'] : []), ...(adieu ? [`titre « ${TITRES_IDLUS.adieu} »`] : [])];
import { themeChoisi, themesEnJeu, themesPossedes } from '../sim/havresac';
import { v } from './assetUrl';
import { MEUBLES, raresDuTheme, meubleDeRecette } from '../sim/meubles';
import { BUTIN_CSS, archisParLieu, butinMonstre, dessinerPortraits, esc as escB, groupesBestiaire, nomObjet, iconeObjet, sourcesHtml } from './butinVue';
import { PALIERS } from './carnet';
import { CODEX_CSS, codexPageHtml } from './codexVue';
import { nouveauPourCodex } from '../sim/codex';
import { ALMANAX, effetTexte } from '../sim/almanax';
import { DOFUS, PORTABLE, TROPHEES } from '../sim/dofus';
/** Source d'un trophée (0.4 suite 3A+3B) : son boss, ou le Façonneur. */
function sourceTrophee(id: string): string {
  const t = TROPHEES[id], b = t?.boss ? GAME_DATA.monsters[t.boss]?.name : null;
  const r = ITEMS.recipes?.some(x => x.result === id);
  return [b ? `Butin rare : ${b}` : '', r ? 'Façonneur (niveau 50 de métier)' : ''].filter(Boolean).join(' · ') || 'Façonneur, avec les ressources d\'Amakna (plus tard)';
}
/** Fiche d'un Dofus (0.3) ou d'un trophée (0.4) : stats, passif traduit, source. */
function dofusTip(id: string, porte = false): string {
  if (TROPHEES[id]) {
    const t = TROPHEES[id], st = Object.entries(t.stats).map(([k, v]) => `<div>${v > 0 ? '+' : ''}${v} ${STAT_NAMES[k as Stat] ?? k}</div>`).join('');
    return `<h4 style="color:#e8c76b">${t.nom}</h4><div class="sub">Trophée · niveau ${t.niveau}</div>${st}<div class="hint">${porte ? 'Glisse-le vers le sac pour le retirer' : sourceTrophee(id)}</div>`;
  }
  const d = DOFUS[id]; if (!d) return '';
  const st = Object.entries(d.stats).map(([k, v]) => `<div>+${v} ${STAT_NAMES[k as Stat] ?? k}</div>`).join('');
  return `<h4 style="color:#e8c76b">${d.nom}</h4><div class="sub">Dofus · niveau ${d.niveau}</div>${st}${d.passif ? `<div style="margin-top:6px"><b style="color:#e8c76b">${d.passif.nom}</b> : ${d.passif.texte}</div>` : ''}<div class="hint">${porte ? 'Glisse-le vers le sac pour le retirer' : d.source}</div>`;
}
/** Fenêtre des Dofus (touche D, ligne « Onglet Dofus : 1B 2A 3A 4A 5A 6B 7A+7C »). */
const DOF_CSS = `.dw .win.dofw{width:640px}.dw .dof-c .ic{width:70%;height:70%}.dw .dof{padding:8px 14px 14px;display:flex;flex-direction:column;gap:8px}
.dw .dof-t{display:flex;gap:6px;align-items:center}.dw .dof-t .eo{padding:3px 12px;border-radius:12px;background:rgba(255,255,255,.06);cursor:pointer}.dw .dof-t .eo.on{background:rgba(255,210,122,.2);color:#ffd27a}.dw .dof-t .eo.off{opacity:.4;cursor:default}.dw .dof-t .k{margin-left:auto;font-family:Rowdies,serif;color:#ffd27a}
.dw .dof-row{display:flex;justify-content:center;gap:8px}.dw .dof-row .slot{width:50px;height:50px;opacity:1;background-size:100%}
.dw .dof-g{display:grid;grid-template-columns:repeat(8,1fr);gap:6px;max-height:330px;overflow:auto}
.dw .dof-c{position:relative;aspect-ratio:1;border:1px solid rgba(255,210,122,.25);border-radius:8px;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.25);cursor:pointer}
.dw .dof-c.non{filter:grayscale(1) brightness(.45)}.dw .dof-c.porte{border-color:#ffd27a;box-shadow:0 0 8px rgba(255,210,122,.5)}.dw .dof-c.on{outline:2px solid #fff}
.dw .dof-c small{position:absolute;bottom:1px;right:4px;font-size:10px;opacity:.8}.dw .dof-c .fr{position:absolute;top:2px;left:4px;font-size:10px;color:#b9e54b;filter:none}
.dw .dof-d{background:rgba(255,210,122,.06);border:1px solid rgba(255,210,122,.2);border-radius:6px;padding:8px 10px;font-size:13px;min-height:92px}
.dw .dof-d h4{margin:0 0 2px;color:#e8c76b}.dw .dof-s{display:flex;gap:6px;flex-wrap:wrap}.dw .dof-s span{background:rgba(255,255,255,.06);border-radius:10px;padding:2px 8px;font-size:12px}
.dw .dof-s span.ok{background:rgba(185,229,75,.18);color:#d7f59a}`;
/** Fenêtre de l'Almanax (15C). */
const MENU_CSS = CSS_POSE + `.dw .win.menu{width:330px;grid-template-rows:46px auto}
.dw .mp{display:flex;flex-direction:column;padding:4px 0 14px}
.dw .mp .grp{display:flex;flex-direction:column;align-items:center;gap:10px;padding:14px 26px;border-bottom:1px solid #0d0c0a;box-shadow:0 1px 0 #ffffff12}
.dw .mp .grp:last-child{border:0;box-shadow:none;padding-bottom:4px}
.dw .mp .mb{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;height:34px;border:6px solid transparent;border-image:url(assets/ui/d3/btn_grey_small_normal.png) 8 fill/6px;font:14px Rowdies,Lexend,sans-serif;color:#f4efe0;text-shadow:0 1px 2px #000;text-transform:uppercase;cursor:pointer;user-select:none}
.dw .mp .mb:hover{border-image-source:url(assets/ui/d3/btn_grey_small_over.png)}
.dw .mp .mb:active{filter:brightness(.85)}
.dw .mp .mb.off{opacity:.4;cursor:default;pointer-events:none}
.dw .mp .mb.jeu{width:70%}
.dw .mp .mb img{width:20px;height:20px;object-fit:contain;filter:brightness(0) invert(1)}
.dw .mp .mb svg{width:18px;height:18px}
`;
const ALM_CSS = `.dw .win.almanax{width:420px}.dw .alm{padding:10px 14px 14px;display:flex;flex-direction:column;gap:6px}
.dw .alm-d{font-family:Rowdies,serif;font-size:18px;color:#ffd27a;text-transform:capitalize;text-align:center}
.dw .alm-b{background:rgba(255,210,122,.07);border:1px solid rgba(255,210,122,.25);border-radius:6px;padding:8px 10px}
.dw .alm-b b{color:#ffe7b0}.dw .alm-b p{margin:4px 0 0;font-size:12px;opacity:.75;font-style:italic}
.dw .alm-e{color:#b9e54b;font-weight:bold}.dw .alm-o{display:flex;gap:10px;align-items:center}.dw .alm-o small{display:block}
.dw .alm-r{font-size:13px}.dw .alm-f{color:#b9e54b;text-align:center;padding:6px}.dw .alm .btn{align-self:center}`;
import { SOCIAL_CSS, rendreSocial, tickSocial } from './social';
import { EnLigne } from './presence';
import { Coop } from './coop';
import { IDOLES_CSS, brancherIdoles, idolesHtml } from './idolesVue';
import { ELEVAGE_CSS, brancherElevage, elevageHtml, etatElevageVide } from './elevageVue';
import { ARENE_CSS, areneHtml, brancherArene, etatAreneVide } from './areneVue';
import { PANOPLIE_CSS, ficheHtml, fichesPortees, nbActives, paliersGagnes, panosPortees } from './panoplieVue';
import { CARNET_CSS, brancherCarnet, carnetHtml, type EtatCarnet } from './carnetFelures';
import { TRESOR_CSS, objetTresor, signatureTresor, tresorHtml } from './tresorVue';
import { ECLAT, FORGE_CSS, defaireHtml, etatForge, forgeHtml, lotConcasseur, mmss, pastillesFM, texteForge, type LigneLog } from './forgeVue';
import type { SimEvent } from '../sim/events';
import { REGLES_V2, RUNES, dmgArme, etatFM, ligneMax } from '../sim/forgemagie';
import { BONUS_FAB, BONUS_RECOLTE, PAR_PALIER_FAB, paliers, POUCE } from '../sim/artisans';
import { texteRenfort } from '../sim/clesRenforcees';
import { CHASSE, OEUVRE, PIERRES, bonusPierre, metiersOeuvre, pieceArtisan } from '../sim/oeuvre';
import { CONSO, NOM_SORTE, PARCHEMINS, sorteConso, texteConso } from '../sim/consommables';
import { LOOKS } from './looks';
import { niveauHorsPartie, rangDe } from '../sim/butin';
import { DOSSIER, ZONES, apparenceValide, assemblagePour, fiches, objetsPortes, type Apparence, type Assemblage, type FichePerso } from './squelette';
import {
  BASE_STATS, REDUCTION_RECHARGES_MAX, FAMILIER_MAX, FAMILIER_XP, familierValeur, familierProchain, METIER_XP, lignePouvoir, PEPITE, RARITY_COLORS, RARITY_NAMES, STATS, STAT_NAMES, metierXpNeeded, kamasDefaire, noteObjet,
  type EquipSlot, type Item, type Rarity, type ResourceDef, type Stat, type FamilierDef,
} from '../sim/items';
import { Player } from '../sim/player';
import { POUVOIR_PAR_ID } from '../sim/pouvoirs';
import { PC_PAR_ID } from '../sim/pouvoirsClasse';
import { dmgMoyen, gradeAuNiveau, type SortOfficiel } from '../sim/sorts';
import { n1, spellDetail } from './spellTip';
import { ROLES_SORTS, avecMotsCles, texteSort } from './sortsTextes';
import type { Element, SkillId, SpellDef } from '../sim/defs';
import type { SortGrade } from '../sim/sorts';

/** Menu sorts 7A : schéma vu de dessus (ton perso au centre, portée en gris, zone en couleur), tiré des données du sort. */
function schemaZone(d: SpellDef | null, g: SortGrade, col: string): string {
  const k = 120 / 2 / 7.5, cx = 60, cy = 60, cases = (px: number) => px / 48 * k;
  const c = (x: number, y: number, r: number, f: string, st: string, dash = '') => `<circle cx="${x}" cy="${y}" r="${Math.max(0, r).toFixed(1)}" fill="${f}" stroke="${st}" stroke-width="1.4"${dash}/>`;
  const trait = (y: number) => `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${y.toFixed(1)}" stroke="#e8e2d4" stroke-dasharray="3 3"/>`;
  let s = '';
  const h = d?.hit;
  if (!d || !h) {
    const r = Math.min(7, g.po[1]) * k;
    if (r) s += c(cx, cy, r, 'none', '#57554c') + trait(cy - r * 0.85) + c(cx, cy - r * 0.85, 6, `${col}55`, col);
  } else {
    const portee = 'range' in h ? h.range : d.move?.maxRange ?? 0;
    if (portee) s += c(cx, cy, cases(portee), 'none', '#57554c');
    if (h.shape === 'circle') { const y = d.move ? cy - cases(d.move.maxRange) : cy; s += c(cx, y, cases(h.radius), `${col}55`, col); if (d.move) s += trait(y); }
    else if (h.shape === 'line') s += `<rect x="${(cx - cases(h.width) / 2 - 3).toFixed(1)}" y="${(cy - cases(h.length)).toFixed(1)}" width="${(cases(h.width) + 6).toFixed(1)}" height="${cases(h.length).toFixed(1)}" fill="${col}55" stroke="${col}"/>`;
    else if (h.shape === 'cone') { const r = cases(h.range), a = (h.arc / 2) * Math.PI / 180; s += `<path d="M${cx} ${cy} L${(cx - r * Math.sin(a)).toFixed(1)} ${(cy - r * Math.cos(a)).toFixed(1)} A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(cx + r * Math.sin(a)).toFixed(1)} ${(cy - r * Math.cos(a)).toFixed(1)} Z" fill="${col}55" stroke="${col}"/>`; }
    else { const y = cy - cases(h.range) * 0.85, z = 'explode' in h && h.explode ? cases(h.explode) : Math.max(5, cases(h.shape === 'point' ? h.radius : 10)); s += trait(y) + c(cx, y, z, `${col}55`, col); }
  }
  return `<svg class="zo" viewBox="0 0 120 120" role="img" aria-label="Zone du sort">${s}<circle cx="${cx}" cy="${cy}" r="4.5" fill="#f4efe0"/></svg>`;
}
import { ELEMENT_COLORS } from './fx';
import { World } from '../sim/world';
import { COFFRE } from '../sim/coffre';
import { Compte } from './compte';
import { BOUTIQUE_OGRINES, PALIERS as PALIERS_ABO, apparatDuMois, enVente, prixOgrines, rangAbo, texteAvantages, vitrine, type ArticleOgrines, type Palier } from '../sim/boutiqueOgrines';
import { feteDuJour } from '../sim/apparats';
import { METIERS_FAB, chanceRare, prochainPalier, recettesAvec, recettesDe, sourcesDe } from '../sim/metiers';
/** Produit d'une recette : ressource, ou équipement (métiers de fabrication, 0.3). */
/** « Métiers : » 6A + 7A + 7B : ce que le métier apporte au perso (un palier tous les 20 niveaux). */
function bonusMetierHtml(k: string, lv: number): string {
  const n = paliers(lv), r = BONUS_RECOLTE[k], f = BONUS_FAB[k], pouce = POUCE[k];
  const l: string[] = [];
  if (r) l.push(`+${Math.round(n * r.par * 100)} % ${r.texte}`);
  if (f) l.push(`+${Math.round(n * PAR_PALIER_FAB * 100)} % de stats sur ${k === 'bijoutier' ? 'les anneaux et l\'amulette' : k === 'cordonnier' ? 'les bottes et la ceinture' : k === 'tailleur' ? 'la coiffe et la cape' : k === 'faconneur' ? 'le bouclier' : 'l\'arme'} que tu portes`);
  if (!l.length && !pouce) return '';
  return `<div class="hint" style="color:#b9e54b">Bonus permanent (palier ${n} / 10, un tous les 20 niveaux) : ${l.join(' · ') || 'aucun'}${pouce ? `<br>Ressource dorée : ${pouce.texte} pendant 20 s` : ''}</div>`;
}
const produit = (id: string): { name: string; icon: number; soin?: number; img?: string } | undefined => ITEMS.resources[id] ?? ITEMS.equipment[id] ?? meubleProduit(id);
/** « Métiers : » 9A : un meuble du Havre-Sac fabriqué (nom : sorte, thème et numéro ; image du meuble). */
function meubleProduit(id: string) {
  const m = meubleDeRecette(id);
  if (!m) return undefined;
  const memes = (ITEMS.recipes ?? []).filter(r => meubleDeRecette(r.result)?.theme === m.theme && meubleDeRecette(r.result)?.couche === m.couche).map(r => r.result);
  const n = memes.length > 1 ? ` n°${memes.indexOf(id) + 1}` : '';
  return { name: `${m.couche === 0 ? 'Tapis' : m.couche === 2 ? 'Bibelot' : 'Meuble'} ${THEMES_HAVRESAC.themes.find(t => t.id === m.theme)?.nom ?? ''}${n} (Havre-Sac)`, icon: 0, img: v(`assets/sprites/meubles/${m.gfx}.webp`) };
}
const icProduit = (o: { icon: number; img?: string } | undefined) => o?.img ? `<i class="ic" style="background-image:url(${o.img})"></i>` : iconHtml(o?.icon ?? 0);
import { chrono, pepitesSucces, type SuccesDef } from '../sim/quests';
import { EN_GRILLE, categorieAffichee, ordreSous, etatEntree, passeFiltre, rangOrdre, rangerSucces, type Entree, type EtatEntree, type Filtre } from './succesRangement';
/** Catégories officielles de la fenêtre Succès de Dofus 3 (achievementcategories : nom, bannière cat_N, couleur), dans l'ordre du jeu ;
 *  celles sans succès chez nous restent cachées (Élevage avant les montures, Événements, 2D). Collection est à nous (« Succès : 4A », 2026-11-15). */
export const SUCCES_CATS = [
  { nom: 'Général', banniere: 1, couleur: '#fee034' }, { nom: 'Collection', banniere: 3, couleur: '#ff7e26' }, { nom: 'Exploration', banniere: 4, couleur: '#a6ca36' },
  { nom: 'Donjons', banniere: 2, couleur: '#3376d2' }, { nom: 'Monstres', banniere: 8, couleur: '#bc130e' },
  { nom: 'Quêtes', banniere: 6, couleur: '#4dd5ae' }, { nom: 'Métiers', banniere: 5, couleur: '#ee437d' },
  { nom: 'Élevage', banniere: 3, couleur: '#ff7e26' }, { nom: 'Événements', banniere: 7, couleur: '#cb35fd' },
];
/** Entrée « Titres et ornements » de la colonne des succès (9C). */
const TITRES = '__titres';
/** Défilement des listes d'une fenêtre (repérées par leur classe et leur rang), à remettre après un redessin. */
function positionsDefilement(w: HTMLElement): [string, number, number][] {
  const r: [string, number, number][] = [];
  for (const e of Array.from(w.querySelectorAll<HTMLElement>('*'))) {
    if (!e.scrollTop) continue;
    const cle = `${e.tagName}.${e.className}`, i = Array.from(w.querySelectorAll<HTMLElement>(e.tagName)).filter(x => x.className === e.className).indexOf(e);
    r.push([cle, i, e.scrollTop]);
  }
  return r;
}
function remettreDefilement(w: HTMLElement, pos: [string, number, number][]) {
  for (const [cle, i, top] of pos) {
    const [tag, ...cls] = cle.split('.'), nom = cls.join('.');
    const e = Array.from(w.querySelectorAll<HTMLElement>(tag)).filter(x => x.className === nom)[i];
    if (e) e.scrollTop = top;
  }
}
const CADENAS_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path fill="none" stroke="#a9a48b" stroke-width="2" d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="5" y="11" width="14" height="10" rx="2" fill="#a9a48b"/></svg>';
import { LADDER_CSS, VueLadder, chargerLadder, idDuPerso, ladderCharge } from './ladder';
import { HDV_CSS, VueHdv } from './hdvVue';
import type { MarqueCarte } from './carteMonde';
import { bossAnnonce } from '../sim/mondeVivant';

const SLOT_NAMES: Record<EquipSlot, string> = {
  chapeau: 'Coiffe', cape: 'Cape', amulette: 'Amulette', anneau1: 'Anneau', anneau2: 'Anneau', ceinture: 'Ceinture',
  bottes: 'Bottes', arme: 'Arme', bouclier: 'Bouclier', familier: 'Familier',
};
/** Place des emplacements autour du perso, comme l'inventaire de Dofus 3 (null = case vide de l'interface). */
const LEFT: (EquipSlot | null)[] = ['chapeau', 'cape', 'familier', 'arme', 'bouclier'];
const RIGHT: (EquipSlot | null)[] = ['amulette', 'anneau1', 'anneau2', 'ceinture', 'bottes'];
/** Onglets verticaux de l'inventaire de Dofus 3 : tout, équipements, consommables, ressources, objets de quête, apparats. */
const TABS: [string, string, string][] = [['tout', 'all', 'Tout'], ['equip', 'equipments', 'Équipements'], ['conso', 'consumables', 'Consommables'],
  ['ressource', 'resources', 'Ressources'], ['quete', 'key', 'Objets de quête'], ['apparat', 'cosmetics', 'Apparats']];
const KINDS: [string, string][] = [['', 'Toutes les catégories'], ['arme', 'Armes'], ['amulette', 'Amulettes'], ['anneau', 'Anneaux'],
  ['chapeau', 'Coiffes'], ['cape', 'Capes'], ['ceinture', 'Ceintures'], ['bottes', 'Bottes'], ['bouclier', 'Boucliers'], ['familier', 'Familiers']];
/** Tri du sac ; « stat:… » = la plus forte valeur de cette caractéristique d'abord (idée Discord de Mycs, 2026-11-14). */
const STATS_TRI: Stat[] = ['vitalite', 'sagesse', 'force', 'intelligence', 'chance', 'agilite', 'puissance', 'dommages', 'critique', 'soins', 'pa', 'pm', 'portee', 'invocations', 'prospection', 'initiative'];
const SORTS: [string, string][] = [['', 'Aucun tri'], ['meilleur', 'Meilleur d\'abord'], ['niveau', 'Niveau'], ['rarete', 'Rareté'], ['nom', 'Nom'],
  ...STATS_TRI.map((k): [string, string] => [`stat:${k}`, STAT_NAMES[k].replace(/^% /, '')])];
const RARITY_ORDER: Record<string, number> = { commun: 0, rare: 1, epique: 2, legendaire: 3, mythique: 4 };
const INV = 'assets/ui/inv';
/** Cadenas officiel (icons_assets_1x/lockShadowOutline) posé sur un objet protégé du recyclage. */
const CADENAS = '<img class="cad" src="assets/ui/emp/cadenas.png" alt="" title="Sous cadenas">';
/** Vraies pièces de l'interface de Dofus 3 (uidarkstone / uielements) : cadre des fenêtres, cases, onglets, cases à cocher. */
const D3 = 'assets/ui/d3';
/** Fond officiel des emplacements d'équipement (silhouette comprise). */
const SLOT_D3: Record<EquipSlot, string> = {
  chapeau: 'helmet', cape: 'cape', amulette: 'collar', anneau1: 'ring', anneau2: 'ring', ceinture: 'belt',
  bottes: 'shoe', arme: 'weapon', bouclier: 'shield', familier: 'pet',
};
const TAB_D3: Record<string, string> = { all: 'all', equipments: 'equipment', consumables: 'consumable', resources: 'resources', key: 'quest', cosmetics: 'cosmetics' };

/** Icône d'un objet d'apparat (planche à part ui/apparat.webp, apparat_export.py). */
function apparatHtml(id: string) {
  const d = APPARATS.objets[id]; if (!d) return '<i class="ic"></i>';
  if (d.case < 0) return iconHtml(d.icon);   // familier d'apparat : planche des objets
  const x = (d.case % APPARATS.cols) / (APPARATS.cols - 1) * 100, y = Math.floor(d.case / APPARATS.cols) / Math.max(1, APPARATS.rows - 1) * 100;
  return `<i class="ic" style="background-image:url(assets/ui/apparat.webp);background-size:${APPARATS.cols * 100}% ${APPARATS.rows * 100}%;background-position:${x.toFixed(3)}% ${y.toFixed(3)}%"></i>`;
}
const hexa = (c: number) => '#' + c.toString(16).padStart(6, '0');
/** Familier « aux couleurs du porteur » (comme dans Dofus 3) : mention dans sa fiche. */
/** Teintures (Magasin 6E) : couleurs officielles des 19 classes, pour tout le compte, posées à la garde-robe. */
function teinturesHtml(W: World, prix: (n: number, m: string, attr: string) => string) {
  const a = W.coffre.teintures ?? [];
  return `<div class="ent">Teintures <span class="hint">· couleurs officielles d'une classe, pour tout le compte, à poser à la garde-robe</span></div>
    <div class="teints">${TEINTURES.teintures.map(t => `<div class="teint"><span class="sw">${t.c.map(c => `<i style="background:#${c.toString(16).padStart(6, '0')}"></i>`).join('')}</span><b>${t.nom}</b>
      ${a.includes(t.id) ? '<span class="hint">À toi</span>' : prix(TEINTURES.prix, PEPITE, `data-teint="${t.id}"`)}</div>`).join('')}</div>
    ${palettesFermeesHtml(W, prix)}
    <div class="ent">Apparences</div>`;
}
/** « Palettes : » 3C : les palettes Dofus et des Enfers pas encore ouvertes s'achètent ici, pour tout le compte. */
function palettesFermeesHtml(W: World, prix: (n: number, m: string, attr: string) => string) {
  const dofus = W.players.flatMap(p => p.dofus), l = PALETTES_PERSO.familles.flatMap(f => f.palettes.filter(p => paletteFermee(p)));
  return `<div class="ent">Palettes <span class="hint">· Dofus et Enfers, sinon ouvertes en trouvant le Dofus ou en finissant un palier d'Enfer ; pour tout le compte</span></div>
    <div class="teints">${l.map(p => `<div class="teint"><span class="sw">${p.c.map(c => `<i style="background:#${c.toString(16).padStart(6, '0')}"></i>`).join('')}</span><b>${p.nom}</b>
      ${paletteOuverte(p, W.coffre, dofus) ? '<span class="hint">À toi</span>' : prix(PALETTES_PERSO.prix, PEPITE, `data-palachat="${p.id}"`)}</div>`).join('')}</div>`;
}
const porteur = (id: string) => FAMILIERS.familiers[id]?.porteur ? '<div class="hint" style="color:#e8c46a">Prend les couleurs de son porteur</div>' : '';
type Visible = 'chapeau' | 'cape' | 'bouclier' | 'familier';
const VISIBLES: [Visible, string][] = [['chapeau', 'Coiffe'], ['cape', 'Cape'], ['bouclier', 'Bouclier'], ['familier', 'Familier']];

const CSS = `
.dw canvas.vivant{display:block}
.dw .stage canvas.who{position:relative;bottom:118px;height:min(270px,calc(40 * var(--vh, 1vh)));width:200px;max-width:100%}
.dw .appa{display:flex;justify-content:center;align-items:center;gap:10px;padding:8px 14px 0;z-index:1;position:relative}
.carac2 .cmont{margin:6px 10px 0;padding:6px 10px;border-radius:6px;background:rgba(242,196,90,.08);border:1px solid rgba(242,196,90,.25);font-size:12px;color:#e8dfc4;line-height:1.5}
.dw .capt{display:flex;justify-content:center;align-items:center;gap:10px;padding:8px 14px 0;z-index:1;position:relative;font-size:12px;color:#c9c2b0}
.dw .capt .slot{width:44px;height:44px;position:relative;background-size:100%}.dw .capt .slot .nb{position:absolute;right:3px;bottom:1px;font-size:12px;color:#fff;text-shadow:0 0 3px #000}.dw .capt .slot.vide .ic{opacity:.35}
.dw .appa > span{font-weight:bold;color:#f4efe0;text-shadow:0 1px 2px #000;font-size:12px}
.dw .appa .slot{width:50px;height:50px;background-size:100%}
.dw .appa .slot.cache::after{content:'';position:absolute;inset:8px;background:linear-gradient(45deg,transparent 46%,#e0625a 46%,#e0625a 54%,transparent 54%)}
.dw .cell.porte{outline:2px solid #b9e54b;outline-offset:-2px}
.dw .cell.pas{opacity:.45}
.dw .emp .cata{display:grid;grid-template-columns:200px 1fr;gap:12px;min-height:0}
.dw .emp .apercu{position:sticky;top:0;align-self:start;display:grid;justify-items:center;gap:6px;background:radial-gradient(ellipse at 50% 70%,#4f8a58,#1b231c 70%);border:1px solid #34322b;border-radius:4px;padding:8px}
.dw .emp .apercu canvas{width:180px;height:260px}
.dw .emp .filtre{display:flex;gap:6px;align-items:center}
.dw .emp .filtre input{flex:1}
.dw .win.garde{width:min(820px,calc(96 * var(--vw, 1vw)));height:min(640px,calc(92 * var(--vh, 1vh)))}
.dw .in.garde{display:grid;grid-template-columns:280px 1fr;gap:16px;padding:14px 16px;min-height:0;overflow:auto}
.dw .garde .apercu{display:grid;justify-items:center;align-content:start;gap:8px;background:radial-gradient(ellipse at 50% 70%,#4f8a58,#1b231c 70%);border:1px solid #34322b;border-radius:4px;padding:10px}
.dw .garde .apercu canvas{width:250px;height:360px}
.dw .garde .tetes{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.dw .garde .tetes button{all:unset;cursor:pointer;aspect-ratio:1;border-radius:4px;background-color:#2a2b1f;background-repeat:no-repeat;border:1px solid #45452f}
.dw .garde .tetes button.on{border-color:#b9e54b;box-shadow:0 0 0 2px #b9e54b;background-color:#3a4a1c}
.dw .garde .coul{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.dw .garde .coul label{display:flex;gap:6px;align-items:center;font-size:12px;color:#c9c4ab}
.dw .garde .coul input{width:34px;height:26px;border:1px solid #57554c;padding:0;border-radius:3px;cursor:pointer}
.dw .garde .pals{display:flex;flex-wrap:wrap;gap:6px}
.dw .garde .pal-ui{font-size:12px}
.dw .garde .pals button{all:unset;cursor:pointer;display:flex;gap:2px;align-items:center;padding:4px 8px;border:1px solid #45433b;border-radius:3px;background:#2e2d28;font-size:12px}
.dw .garde .pals i{width:10px;height:14px;border-radius:2px;display:inline-block}
.dw .garde h5{margin:6px 0 2px;font-size:13px;color:#f4efe0}
.dw{position:fixed;inset:0;pointer-events:none;font:13px Lexend,Verdana,sans-serif;color:#e8e2d4;z-index:10}
.dw .win{pointer-events:auto;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#24231f;border:1px solid #0d0c0a;
 box-shadow:inset 0 0 0 1px #4a4840,0 12px 40px #000c;border-radius:4px;display:grid;grid-template-rows:38px 1fr;overflow:hidden}
.dw .win.inv{width:min(910px,calc(96 * var(--vw, 1vw)));height:min(720px,calc(92 * var(--vh, 1vh)))}
.dw .win.car{width:min(470px,calc(96 * var(--vw, 1vw)));height:auto;max-height:min(700px,calc(94 * var(--vh, 1vh)));grid-template-rows:46px minmax(0,1fr) auto}
.dw .carac2{padding:8px 12px 10px;overflow:auto;display:grid;gap:6px;align-content:start}
.dw .clv{display:flex;gap:10px;align-items:center;font-weight:600;font-size:14px;color:#f4efe0;padding:2px 4px}
.dw .clv .cxp{flex:1;height:8px;background:#111;border:1px solid #000;border-radius:4px;overflow:hidden}.dw .clv .cxp i{display:block;height:100%;background:linear-gradient(#c9f04c,#7fb81e)}
.dw .clv small{font-weight:400;color:#c9c4ab;font-size:12px}
.dw .chead,.dw .crow{display:grid;grid-template-columns:1.25fr .6fr 1fr .8fr;align-items:center}
.dw .chead{font-size:12px;color:#c9c4ab;padding:2px 8px}.dw .chead span:nth-child(2),.dw .chead span:nth-child(3){text-align:center}.dw .chead span:last-child{text-align:right}
.dw .crows{display:grid;gap:4px}
.dw .crow{background:#4a4334b8;border:1px solid #0006;border-radius:5px;padding:2px 8px;position:relative}
.dw .crow:hover{background:#5a503dc8}
.dw .cnom{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:8px;align-items:center;font-weight:600;font-size:12.5px;color:#f4efe0}
.dw .cnom .blason{grid-row:1/3;width:30px;height:34px;display:grid;place-items:center;background:#2a201b;clip-path:polygon(0 0,100% 0,100% 72%,50% 100%,0 72%);border-top:2px solid #6b4b3a}
.dw .cnom .blason img{width:20px;height:20px}
.dw .cnom b{font-size:15px;line-height:1.1}
.dw .ccout{display:flex;gap:4px;justify-content:center;align-items:center;color:#b9e54b;font-weight:bold;font-size:14px}.dw .ccout img{width:15px}
.dw .cdist{display:flex;gap:4px;justify-content:center}
.dw .cdist button{width:24px;height:24px;padding:0;border:1px solid #000;border-radius:3px;background:#e8e2d2;cursor:pointer;display:grid;place-items:center}
.dw .cdist button:hover{background:#fff}.dw .cdist button:disabled{opacity:.3;cursor:default}
.dw .cdist img{width:18px;filter:brightness(0)}
.dw .cmod{display:grid;justify-items:end;font-size:11.5px;line-height:1.25;color:#f4efe0}.dw .cmod span{display:flex;gap:5px;align-items:center}.dw .cmod .z{color:#8f8a73}
.dw .cmod img{width:13px;filter:brightness(0) invert(1);opacity:.85}
.dw .crow .pp{grid-column:1/-1;display:flex;gap:6px;justify-content:center;padding:6px 0 2px}
.dw .crow .pp input{width:70px;background:#14130f;border:1px solid #57554c;color:#f4efe0;border-radius:3px;padding:3px 6px;font:inherit}
.dw .crow .pp button{background:#3a3428;border:1px solid #000;color:#f4efe0;border-radius:3px;padding:3px 10px;cursor:pointer;font:inherit;font-size:12px}
.dw .crow .pp button.ok{background:#5d7a1e}
.dw .cder{display:grid;grid-template-columns:1fr 1fr;gap:5px 12px;padding:8px 6px 2px;font-size:13px}
.dw .cder span{display:flex;gap:6px;align-items:center}.dw .cder img{width:18px;height:18px;object-fit:contain}.dw .cder b{color:#f4efe0}
.dw .cdet{display:grid;gap:6px;padding:0 4px}
.dw .cpied{display:flex;align-items:center;gap:8px;padding:8px 14px 12px;border-top:1px solid #0006;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#c9c4ab}
.dw .cpied b{color:#b9e54b;font-size:16px;letter-spacing:0}.dw .cpied img{width:18px}
.dw .cpied .rst{width:26px;height:26px;padding:0;border:1px solid #000;border-radius:3px;background:#3a3428;display:grid;place-items:center;cursor:pointer}.dw .cpied .rst img{filter:brightness(0) invert(1)}
.dw .cpied .det{margin-left:auto;font:13px Rowdies,sans-serif;color:#fff;background:#57513f;border:1px solid #000;border-radius:4px;padding:6px 12px;cursor:pointer;text-transform:uppercase}
.dw .cpied .det.on,.dw .cpied .det:hover{background:#6d6650}
.dw .ttl{position:relative;display:grid;place-items:center;background:linear-gradient(#34322b,#26241f);border-bottom:1px solid #0d0c0a;box-shadow:inset 0 -1px 0 #4a4840}
.dw .ttl b{font:bold 17px Lexend,sans-serif;color:#f4efe0;text-shadow:0 1px 2px #000;letter-spacing:.3px}
.dw .ttl img{position:absolute;left:8px;top:5px;width:28px;height:28px}
.dw .ttl .x{position:absolute;right:10px;top:4px;cursor:pointer;color:#f4efe0;font-size:22px;line-height:28px}
.dw .ttl .x:hover{color:#b9e54b}
.dw .body{display:grid;grid-template-columns:minmax(0,465px) minmax(0,1fr);min-height:0}
.dw .left{position:relative;display:grid;grid-template-rows:1fr auto;background:radial-gradient(ellipse 30% 48% at 50% 50%,#e4f59a 0%,#9fd27a 18%,#4f8a58 42%,#2b4632 68%,#1b231c 100%);border-right:1px solid #0d0c0a;min-height:0}
.dw .left::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0004,transparent 18%,transparent 82%,#0004);pointer-events:none}
.dw .perso{position:relative;display:grid;grid-template-columns:64px 1fr 64px;gap:8px;padding:14px 14px 0;min-height:0}
.dw .slots{display:grid;grid-auto-rows:64px;gap:10px;align-content:start;z-index:1}
.dw .slot{width:62px;height:62px;border-radius:4px;background:linear-gradient(#4a4943,#383732);border:1px solid #6a675c;box-shadow:inset 0 0 0 1px #0007,0 2px 4px #0006;position:relative;display:grid;place-items:center;cursor:pointer}
.dw .slot.none{visibility:hidden}
.dw .slot .sil{width:34px;height:34px;opacity:.9}
.dw .slot .ic{width:52px;height:52px}
.dw .slot:hover{border-color:#b9e54b}
.dw .stage{position:relative;display:grid;place-items:end center;min-height:0}
.dw .stage .socle{position:absolute;bottom:40px;width:250px;max-width:100%;filter:drop-shadow(0 8px 10px #0008)}
.dw .stage .who{position:relative;bottom:118px;height:min(270px,calc(40 * var(--vh, 1vh)));max-width:100%;object-fit:contain}
.dw .stage .lv{position:absolute;top:2px;left:0;right:0;text-align:center;font-weight:bold;color:#f4efe0;text-shadow:0 1px 3px #000}
.dw .dofus{display:flex;justify-content:center;gap:10px;padding:12px 14px 16px;z-index:1}
.dw .dofus .slot{width:54px;height:54px;opacity:.85}
.dw .right{display:grid;grid-template-columns:44px minmax(0,1fr);min-height:0;background:#292824}
.dw .tabs{display:flex;flex-direction:column;gap:6px;padding:14px 4px 0 6px;border-right:1px solid #0d0c0a;background:#1d1c19}
.dw .tab{width:32px;height:32px;border-radius:4px;display:grid;place-items:center;cursor:pointer;background:#2e2d28;border:1px solid #45433b}
.dw .tab img{width:24px;height:24px}
.dw .tab.on{background:linear-gradient(#6f9a2a,#4c6e17);border-color:#b9e54b}
.dw .tab:hover{border-color:#b9e54b}
.dw .list{display:grid;grid-template-rows:auto auto 1fr auto auto;gap:8px;padding:12px 12px 10px;min-height:0}
.dw input,.dw select{width:100%;box-sizing:border-box;background:#141310;border:1px solid #45433b;color:#e8e2d4;padding:7px 9px;border-radius:3px;font:13px Lexend,sans-serif}
.dw select{cursor:pointer}
.dw .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dw .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));grid-auto-rows:62px;gap:6px;overflow:auto;align-content:start;padding-right:2px}
.dw .cell{border-radius:3px;background:linear-gradient(#3e3d37,#33322d);border:1px solid #57554c;box-shadow:inset 0 0 0 1px #0005;position:relative;cursor:pointer;display:grid;place-items:center}
.dw .cell.empty{cursor:default;background:#2e2d29;border-color:#46443d}
.dw .cell:not(.empty):hover{border-color:#b9e54b}
.dw .cell .ic{width:52px;height:52px}
.dw .cell .n{position:absolute;left:4px;top:2px;font-size:13px;font-weight:bold;color:#fff;text-shadow:0 0 3px #000,0 0 2px #000}
.dw .cell .r{position:absolute;left:4px;right:4px;bottom:3px;height:3px;border-radius:2px}
.dw .cell.up::after{content:'';position:absolute;right:4px;top:4px;border:5px solid transparent;border-bottom:7px solid #7be07b;border-top:0}
.dw .cell.low{opacity:.5}
.dw .cell .cad{position:absolute;right:3px;top:3px;width:16px;height:19px;filter:drop-shadow(0 1px 1px #000)}
.dw .win.emp{width:min(760px,calc(96 * var(--vw, 1vw)));height:min(640px,calc(92 * var(--vh, 1vh)))}
.dw .win.boutique{width:min(1080px,calc(96 * var(--vw, 1vw)));height:min(720px,calc(92 * var(--vh, 1vh)))}
.dw .bk{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr);min-height:0;overflow:hidden}
.dw .bk-haut{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid #0b0a07;background:#0003}
.dw .bk-tabs{display:flex;gap:3px;flex-wrap:wrap}
.dw .bk-tabs span{cursor:pointer;padding:6px 13px;border-radius:3px;background:#2e2d28;border:1px solid #45433b;font-weight:600;color:#d8d2bf;font-size:12px}
.dw .bk-tabs span:hover{border-color:#7fe3f2}.dw .bk-tabs span.on{background:linear-gradient(#2a7a9a,#17526e);border-color:#7fe3f2;color:#fff}
.dw .bk-solde{display:flex;align-items:center;gap:6px;font:20px Rowdies,sans-serif;color:#7fe3f2;white-space:nowrap}.dw .bk-solde img{width:26px;height:26px}
.dw .bk-msg{font:12px Lexend,sans-serif;color:#ffd77a;white-space:normal;max-width:360px;text-align:right}
.dw .bk-corps{display:grid;grid-template-columns:190px minmax(0,1fr) 230px;gap:10px;padding:10px 12px;min-height:0}
.dw .bk-corps.large{grid-template-columns:190px minmax(0,1fr)}
.dw .bk-perso{display:grid;gap:6px;justify-items:center;align-content:start;background:radial-gradient(ellipse at 50% 70%,#33486f,#14172a 70%);border:1px solid #34322b;border-radius:4px;padding:8px 6px;overflow:hidden}
.dw .bk-perso canvas{width:174px;height:250px}.dw .bk-perso small{color:#c9c4ab;text-align:center;font-size:11px}
.dw .bk-centre{overflow:auto;min-height:0;display:grid;gap:10px;align-content:start;padding-right:4px}
.dw .bk-fiche{display:grid;gap:7px;align-content:start;justify-items:center;text-align:center;background:#1a1916;border:1px solid #3d3b33;border-radius:4px;padding:12px 10px;overflow:auto;min-height:0}
.dw .bk-vide{color:#a8a290;font-size:12px;padding:40px 6px}
.dw .bk-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:7px}
.dw .bk-v{display:grid;justify-items:center;gap:4px;padding:8px 5px 7px;background:#1a1916;border:1px solid #3d3b33;border-top:3px solid var(--r);border-radius:4px;text-align:center;cursor:pointer}
.dw .bk-v:hover{background:#24231e}.dw .bk-v.sel{outline:2px solid #7fe3f2;outline-offset:-1px}.dw .bk-v:focus-visible{outline:2px solid #7fe3f2}
.dw .bk-v b{font-size:11.5px;line-height:1.2;font-weight:600;min-height:2.4em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dw .bk-v.moi{opacity:.8}
.dw .r-rare{--r:#4fa3ff}.dw .r-epique{--r:#b56cff}.dw .r-legendaire{--r:#ff9a2e}
.dw .bk-ics{display:flex;gap:1px;padding:3px;border-radius:6px;background:radial-gradient(color-mix(in srgb,var(--r) 35%,transparent),transparent 70%)}
.dw .bk-ics .ic{width:52px;height:52px}.dw .bk-ics.n .ic{width:38px;height:38px}
.dw .bk-halo{display:inline-block;width:52px;height:26px;border-radius:50%;margin:14px 0}.dw .bk-halo.g{width:86px;height:40px}
.dw .bk-orn{font-size:22px;line-height:58px}.dw .bk-pot{width:52px;height:52px}
.dw .bk-p{display:flex;gap:5px;align-items:center;font-size:12px}.dw .bk-p s,.dw .bk-prix s,.dw .bk-promo-p s{color:#a8a290}
.dw .bk-og{display:inline-flex;align-items:center;gap:3px;color:#7fe3f2;font-weight:700}.dw .bk-og img{width:15px;height:15px}.dw .bk-og.off{color:#8a8578;filter:grayscale(.7)}
.dw .bk-a{color:#b9e54b;font-size:11px;font-weight:600}
.dw .bk-t{font:600 11px Lexend,sans-serif;color:#7fe3f2;text-transform:uppercase;letter-spacing:.06em}
.dw .bk-promo{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center;padding:14px 16px;border-radius:6px;background:linear-gradient(100deg,#1f3a4a,#1a1916 70%);border:1px solid #2a7a9a;cursor:pointer}
.dw .bk-promo .ic{width:64px;height:64px}.dw .bk-promo small{color:#7fe3f2;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
.dw .bk-promo b{display:block;font:20px Rowdies,sans-serif;color:#f4efe0}.dw .bk-promo span{color:#c9c4ab;font-size:12px}
.dw .bk-promo-p{display:grid;justify-items:end;gap:2px}.dw .bk-promo-p .bk-og{font:22px Rowdies,sans-serif}.dw .bk-promo-p .bk-og img{width:22px;height:22px}
.dw .bk-r{color:#b9e54b!important;font-weight:700}
.dw .bk-bandeau{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:6px;background:#1a1916;border:1px solid #3d3b33;cursor:pointer;flex-wrap:wrap}
.dw .bk-bandeau b{color:#ffd77a}.dw .bk-bandeau span{color:#c9c4ab;font-size:12px;flex:1;min-width:160px}.dw .bk-bandeau i{font-style:normal;color:#7fe3f2}
.dw .bk-gagner{display:grid;gap:4px;padding:10px 12px;border:1px dashed #5a5040;border-radius:6px;font-size:12px;color:#c9bfa8}.dw .bk-gagner>b{color:#7fe3f2}
.dw .bk-note{color:#c9c4ab;font-size:12px}
.dw .bk-filtre{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12px}
.dw .bk-filtre input[type=search]{flex:1 1 200px;width:auto;min-width:120px;margin:0;background:#15130f;border:1px solid #5a5040;color:#f4efe0;padding:4px 8px}
.dw .bk-filtre select{width:auto;flex:0 0 auto;margin:0;background:#15130f;border:1px solid #5a5040;color:#f4efe0;padding:3px 6px}
.dw .bk-pas{cursor:pointer;padding:3px 9px;border-radius:10px;border:1px solid var(--r);color:var(--r);font-size:11px;font-weight:600}.dw .bk-pas.on{background:var(--r);color:#14130f}
.dw .bk-ck{display:flex;gap:4px;align-items:center;color:#c9c4ab;white-space:nowrap}.dw .bk-ck input{width:auto;margin:0;flex:none}.dw .bk-n{color:#a8a290;margin-left:auto}
.dw .bk-plus{text-align:center}
.dw .bk-btn{cursor:pointer;display:inline-block;padding:6px 16px;border-radius:3px;font-weight:700;font-size:12px;background:#2e6f8a;color:#fff;border:1px solid #7fe3f2}
.dw .bk-btn.v{background:linear-gradient(#8cc43a,#5a8a1e);border-color:#b9e54b;width:100%;box-sizing:border-box;text-align:center;font-size:14px}
.dw .bk-btn.g{background:#2e2d28;border-color:#45433b;color:#d8d2bf;font-weight:600}
.dw .bk-btn.off{background:#2a2925;border-color:#3d3b33;color:#8a8578;cursor:default}
.dw .bk-big{width:120px;height:120px;display:grid;place-items:center;border-radius:8px;background:radial-gradient(color-mix(in srgb,var(--r) 40%,transparent),transparent 70%)}
.dw .bk-big .bk-ics{background:none}.dw .bk-big .ic{width:88px;height:88px}.dw .bk-big .bk-ics.n .ic{width:50px;height:50px}
.dw .bk-nom{font:17px Rowdies,sans-serif;color:#f4efe0;line-height:1.2}.dw .bk-rar{color:var(--r,#c9c4ab);font-size:11px;font-weight:600}
.dw .bk-fiche p{margin:0;color:#c9c4ab;font-size:12px}
.dw .bk-cont{display:grid;gap:3px;width:100%}.dw .bk-cont span{display:flex;gap:6px;align-items:center;font-size:11px;text-align:left}.dw .bk-cont .ic{width:26px;height:26px}
.dw .bk-fiche small{color:#a8a290;font-size:11px}
.dw .bk-prix{display:flex;gap:6px;align-items:center}.dw .bk-prix .bk-og{font:22px Rowdies,sans-serif}.dw .bk-prix .bk-og img{width:22px;height:22px}
.dw .bk-abos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.dw .bk-abo{display:grid;gap:8px;align-content:start;padding:12px;border:1px solid #3d3b33;border-top:4px solid var(--c);border-radius:6px;background:#1a1916}
.dw .bk-abo.on{box-shadow:inset 0 0 0 1px var(--c)}.dw .bk-abo h3{margin:0;font:20px Rowdies,sans-serif;color:var(--c)}
.dw .bk-abo-p{display:flex;gap:6px;align-items:baseline}.dw .bk-abo-p .bk-og{font:18px Rowdies,sans-serif}.dw .bk-abo-p small{color:#a8a290}
.dw .bk-abo ul{margin:0;padding-left:16px;font-size:12px;color:#d8d2bf;display:grid;gap:4px}
.dw .bk-abo .bk-btn{text-align:center}
.dw .bk-modale{position:absolute;inset:0;background:#000a;display:grid;place-items:center;z-index:5}
.dw .bk-modale>div{display:grid;gap:10px;min-width:300px;max-width:420px;padding:18px 20px;background:#24231f;border:1px solid #5a4a2a;border-radius:6px;box-shadow:0 12px 40px #000c;text-align:center}
.dw .bk-modale b{font:18px Rowdies,sans-serif;color:#f4efe0}.dw .bk-modale span{color:#c9c4ab}.dw .bk-modale>div>div{display:flex;gap:8px;justify-content:center}
.dw .bk-modale .bk-btn.v{width:auto}
.dw .prer{position:absolute;top:30px;left:0;right:0;z-index:2;display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;font-size:12px;color:#c9c2ad;text-shadow:0 1px 2px #000}.dw .prer .btn{min-width:30px;padding:3px 8px;text-align:center}.dw .prer .btn.vide{opacity:.55}.dw .prer small{color:#d6cfb8;flex-basis:100%;text-align:center}
.dw .win.coffre{width:min(760px,calc(96 * var(--vw, 1vw)));height:min(680px,calc(92 * var(--vh, 1vh)))}
/* Zaap (maquette « Zaap : » 5A+5D) : la vraie fenêtre de Dofus 3 (Territoire / Région / Coordonnées / Niveau), groupée par zone */
.dw .win.zaap{width:min(860px,calc(96 * var(--vw, 1vw)));height:min(620px,calc(92 * var(--vh, 1vh)))}
.dw .in.zaap{display:grid;grid-template-rows:auto auto 1fr;gap:6px;padding:12px 16px 14px;min-height:0}
.dw .zaap .zt,.dw .zaap .zl{display:grid;grid-template-columns:2.2fr 1.6fr 1.1fr .6fr;gap:8px;align-items:center}
.dw .zaap .zt{padding:6px 16px 2px 46px;color:#c9bfa8;font-size:14px}
.dw .zaap .zt span:last-child,.dw .zaap .zl span:last-child{text-align:right}
.dw .zaap .zls{overflow:auto;display:grid;gap:5px;align-content:start;padding-right:2px}
.dw .zaap .zg{margin:8px 2px 0;font:bold 11px Lexend,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#e6b85c}
.dw .zaap .zl{padding:9px 16px 9px 12px;background:#3b342b;border-radius:5px;font-size:14px;font-weight:600;cursor:pointer;border:1px solid transparent}
.dw .zaap .zl:hover{background:#4a4237;border-color:#b9e54b55}
.dw .zaap .zl .t{display:flex;gap:10px;align-items:center;min-width:0}.dw .zaap .zl .t b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dw .zaap .zl .t img{width:22px;height:22px;flex:none}
.dw .zaap .zl.ici{cursor:default;border-color:#b9e54b44}.dw .zaap .zl.ici .t b{color:#b9e54b}.dw .zaap .zl.ici:hover{background:#3b342b}
.dw .zaap .zl.nd{opacity:.42;cursor:default}.dw .zaap .zl.nd:hover{background:#3b342b;border-color:transparent}
.dw .zaap .zl .ici-m{font-size:11px;color:#b9e54b;font-weight:600;margin-left:6px;white-space:nowrap}
.dw .zaap .zl.cons{border-color:#e6b85c88;background:#463b28}.dw .zaap .zl.cons .ici-m{color:#f2c94c}
.dw .zaap .n1{color:#7fd34e}.dw .zaap .n2{color:#e8c33a}.dw .zaap .n3{color:#ef8a3a}.dw .zaap .n4{color:#e0503e}
.dw .zaap .zp{font-size:12px;color:#9a8f7c;margin-top:6px}
.dw .in.emp{display:grid;gap:10px;align-content:start;overflow:auto;padding:14px 16px}
.dw .emp .eh{display:flex;justify-content:space-between;align-items:center}
.dw .emp .eos{display:flex;gap:6px;flex-wrap:wrap}
.dw .emp .ks{display:flex;gap:14px}
.dw .emp .px{display:grid;justify-items:end;gap:2px}
.dw .emp .px i{font-style:normal;font-size:11px;color:#ff6b5a}
.dw .emp .px .btn.off{color:#ff6b5a}
.dw .emp .remise{color:#b9e54b;font-weight:bold}
.dw .emp .ent{font:600 11px Lexend,sans-serif;color:#c9a55a;text-transform:uppercase;letter-spacing:.06em;margin-top:6px}
.dw .emp .sacs{display:flex;gap:10px}
.dw .emp .eo{cursor:pointer;padding:6px 16px;border-radius:3px;background:#2e2d28;border:1px solid #45433b;font-weight:bold;color:#d8d2bf}
.dw .emp .eo.on{background:linear-gradient(#6f9a2a,#4c6e17);border-color:#b9e54b;color:#fff}
.dw .emp .k{display:flex;gap:4px;align-items:center;font-weight:bold;color:#b9e54b;font-size:16px}.dw .emp .k .ic{width:30px;height:30px}
.dw .emp .lots{display:flex;gap:8px;flex-wrap:wrap}.dw .emp .lots .btn{display:grid;text-align:center}.dw .emp .lots small{font-weight:normal;font-size:11px;opacity:.85}
.dw .emp .eg{max-height:none;overflow:visible}
.dw .emp .cell .pv{position:absolute;right:3px;top:1px;font-size:11px;font-weight:bold;color:#b9e54b;text-shadow:0 0 3px #000}
.dw .emp .cell.verrou{opacity:.75}
.dw .emp .sub2{color:#c9a55a;font-size:12px;text-transform:uppercase;letter-spacing:.06em}
.dw .emp .themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;max-height:430px;overflow:auto;padding-right:4px}
.dw .emp .theme{display:grid;gap:4px;justify-items:center;padding:6px;border:1px solid #3d3b33;border-radius:6px;background:#1a1916;text-align:center}
.dw .emp .theme.on{border-color:#b9e54b}.dw .emp .theme img{width:100%;aspect-ratio:3/2;object-fit:contain;background:#0d0c0a;border-radius:4px}
.dw .emp .theme .btn{display:flex;gap:4px;align-items:center}.dw .emp .theme .btn .ic{width:20px;height:20px}
.dw .emp .teints{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px}
.dw .emp .teint{display:flex;gap:6px;align-items:center;padding:4px 6px;border:1px solid #3d3b33;border-radius:6px;background:#1a1916}.dw .emp .teint b{flex:1}
.dw .emp .teint .sw{display:flex}.dw .emp .teint .sw i,.dw .garde .pals i.t{display:inline-block;width:12px;height:16px}
.dw .emp .teint .btn{display:flex;gap:4px;align-items:center}.dw .emp .teint .btn .ic{width:18px;height:18px}
.dw .emp .shop{display:grid;gap:6px}.dw .emp .shop .btn{display:flex;gap:4px;align-items:center}.dw .emp .shop .btn .ic{width:22px;height:22px}
.dw .foot{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#c9c4ab}
.dw .foot b{color:#f4efe0}
.dw .foot .k{display:flex;gap:5px;align-items:center;font-weight:bold;color:#b9e54b;font-size:15px}
.dw .foot .k img{width:18px;height:18px}
.dw .hint{color:#8f8a73;font-size:11px}
.dw .carac{padding:16px 18px;overflow:auto;display:grid;gap:10px;align-content:start}
.dw .who2{display:flex;gap:12px;align-items:center}
.dw .who2 img{width:54px;height:54px;border-radius:50%;background:#1d1c19;border:1px solid #57554c;object-fit:cover;object-position:top}
.dw .who2 b{font-size:16px;color:#f4efe0}
.dw .carac .sub{color:#c9a55a;font-size:12px;text-transform:uppercase;letter-spacing:.06em;margin-top:4px}.dw .stats{display:grid;gap:3px}.dw .stats div{display:flex;justify-content:space-between;align-items:center;padding:4px 2px;border-bottom:1px solid #34322b}
.dw .plus{cursor:pointer;background:#2c3a12;border:1px solid #6f8f2a;color:#d6f57a;border-radius:3px;padding:0 6px;margin-left:6px;font-weight:bold}
.dw .plus.off{opacity:.3;pointer-events:none}
.dw .pts{color:#b9e54b;font-weight:bold}
.dw .tip{position:fixed;pointer-events:none;z-index:11;min-width:240px;max-width:320px;background:#14130ff4;border:1px solid #57554c;border-radius:4px;padding:10px 12px;box-shadow:0 6px 20px #000a;line-height:1.45}
.dw .tip h4{margin:0 0 2px;font-size:15px}.dw .tip .sub{color:#a9a48b;font-size:12px;margin-bottom:6px}
.dw .tip .tl{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.dw .tip .tl .jt{color:#7f7a64;font-size:11.5px;white-space:nowrap}
.dw .tip .tl.exo{color:#d68cff}.dw .tip .tl.over{color:#f08a2c}.dw .tip .jm{color:#a9a48b;font-size:11.5px}
.dw .etq{font:700 9.5px/1 Lexend,sans-serif;letter-spacing:.08em;padding:2px 4px;border-radius:2px;margin-left:5px;vertical-align:1px}
.dw .etq.x{background:#d68cff;color:#1b0f22}.dw .etq.o{background:#f08a2c;color:#241303}
.dw .tip .pfm{border-top:1px solid #34322b;margin-top:5px;padding-top:4px;font-size:12px;color:#7cc4ff}.dw .tip .pfm span{color:#a9a48b}
.dw .tip .potfm{color:#e6b85c;font-size:12px}
.dw .pfx{position:absolute;top:3px;right:3px;width:9px;height:9px;background:#d68cff;transform:rotate(45deg);box-shadow:0 0 5px #d68cff;pointer-events:none}
.dw .pfo{position:absolute;top:2px;left:3px;width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:9px solid #f08a2c;filter:drop-shadow(0 0 2px #f08a2c);pointer-events:none}
.dw .tip .up{color:#7be07b}.dw .tip .down{color:#e0625a}.dw .tip .ex{color:#6fb2e8}.dw .tip .leg{color:#f08a2c;margin-top:4px}.dw .tip .leg.off{color:#8a7f70}.dw .tip .leg.off i{font-style:normal;color:#a89c88}
.dw .tip .set{color:#9ad15a;margin-top:6px;font-size:12px}.dw .tip .sig{color:#e6b85c;margin-top:6px;font-style:italic;font-size:12px}.dw .tip .hint{color:#7f7a64;font-size:11px;margin-top:6px}
.dw .win.opt{width:min(1000px,calc(96 * var(--vw, 1vw)));height:min(720px,calc(92 * var(--vh, 1vh)))}
.dw .opt .ob{display:grid;grid-template-columns:270px minmax(0,1fr);min-height:0}
.dw .opt .nav{background:#2a2823;border-right:1px solid #0d0c0a;display:grid;grid-template-rows:auto 1fr auto;min-height:0}
.dw .opt .nav input{margin:10px;width:calc(100% - 20px);box-sizing:border-box;padding:7px 9px;background:#1d1c19;border:1px solid #4a4840;border-radius:3px;color:#e8e2cc;font:inherit}
.dw .opt .nav .cats{overflow:auto;padding:0 0 10px}
.dw .opt .nav .cat{font-weight:bold;font-size:14px;color:#f4efe0;padding:9px 14px 4px}
.dw .opt .nav .it{padding:6px 14px 6px 30px;color:#d8d2bf;cursor:pointer;font-size:13.5px}
.dw .opt .nav .it:hover,.dw .opt .nav .it.on{color:#b9e54b}
.dw .opt .nav .bas{display:grid;gap:4px;padding:10px 14px;border-top:1px solid #3a3830}
.dw .opt .lien{display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;color:#e8e2cc;font-weight:bold;font-size:12px;text-transform:uppercase;letter-spacing:.04em;padding:5px}
.dw .opt .lien:hover{color:#b9e54b}
.dw .opt .main{overflow:auto;padding:16px 22px 26px;display:grid;gap:16px;align-content:start;background:#24231f}
.dw .opt .grp{display:grid;gap:12px}
.dw .opt .grp>h2{margin:6px 0 0;font:bold 21px Lexend,sans-serif;color:#f4efe0}
.dw .opt .grp>.desc{background:#1d1c19;border-radius:3px;padding:8px 10px;font-style:italic;color:#d8d2bf;font-size:12.5px}
.dw .opt .sec{background:#36332c;border-radius:5px;padding:12px 16px 14px;display:grid;gap:4px}
.dw .opt .sec .sh{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.dw .opt .sec .sh b{font-size:15px;color:#f4efe0}
.dw .opt .sec .sh .lien{font-size:11.5px}
.dw .opt .row{display:grid;grid-template-columns:minmax(0,1fr) minmax(140px,240px) 46px;gap:10px;align-items:center;min-height:32px;font-size:13.5px;color:#e8e2cc}
.dw .opt .row.ck{grid-template-columns:22px minmax(0,1fr);cursor:pointer}
.dw .opt .row.ck.on>span{color:#b9e54b}
.dw .opt .row input[type=checkbox]{appearance:none;width:18px;height:18px;margin:0;border:1px solid #6a675c;border-radius:2px;background:#1d1c19;display:grid;place-items:center;cursor:pointer}
.dw .opt .row input[type=checkbox]:checked{border-color:#b9e54b}
.dw .opt .row input[type=checkbox]:checked::after{content:'';width:9px;height:5px;border:solid #b9e54b;border-width:0 0 2px 2px;transform:translate(0,-2px) rotate(-45deg)}
.dw .opt .row input[type=range]{width:100%;accent-color:#b9e54b}
.dw .opt .row select{background:#57534a;color:#f4efe0;border:1px solid #2a2823;border-radius:3px;padding:5px 8px;font:inherit;grid-column:2/4}
.dw .opt .row output{text-align:right;color:#c9c4ab;font-variant-numeric:tabular-nums}
.dw .opt .row small{display:block;color:#a9a390;font-size:11.5px}
.dw .opt .keys{display:grid;grid-template-columns:auto 1fr;gap:5px 14px;font-size:13px;color:#d8d2bf}
.dw .opt .keys b{color:#f4efe0;font-family:monospace;font-size:12.5px;background:#1d1c19;border:1px solid #4a4840;border-radius:3px;padding:1px 6px;justify-self:start}
.dw .opt .vide{color:#a9a390;font-style:italic;padding:20px}
.dw .win.sorts{width:min(900px,calc(96 * var(--vw, 1vw)));height:min(680px,calc(92 * var(--vh, 1vh)))}
.dw .sorts .sb{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;min-height:0}
.dw .sorts .ls{overflow:auto;padding:10px;border-right:1px solid #0d0c0a;background:#292824;display:grid;gap:5px;align-content:start}
.dw .sorts .pr{display:grid;grid-template-columns:1fr 16px 1fr;gap:4px;align-items:center}
.dw .sorts .pr .x{color:#8f8a73;text-align:center;font-size:12px}
.dw .sorts .sp{display:grid;grid-template-columns:40px 1fr;gap:8px;align-items:center;padding:4px 6px;border-radius:3px;background:linear-gradient(#3e3d37,#33322d);border:1px solid #57554c;cursor:pointer;min-width:0;line-height:1.2}
.dw .sorts .sp img{width:40px;height:40px;border-radius:4px}
.dw .sorts .sp small{display:block;color:#a9a48b;font-size:11px}
.dw .sorts .sp.lock{opacity:.4;filter:grayscale(1)}
.dw .sorts .sp.on{border-color:#b9e54b;box-shadow:inset 0 0 0 1px #b9e54b}
.dw .sorts .sp.vu{outline:2px solid #f2d36b;outline-offset:1px}
.dw .sorts .sp .soon{color:#c9a55a}
.dw .sorts .fi{padding:14px 16px;overflow:auto;display:grid;gap:10px;align-content:start}
.dw .sorts .fh{display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:center}
.dw .sorts .fh img{width:64px;height:64px;border-radius:6px;border:1px solid #6a675c}
.dw .sorts .fh b{font-size:18px;color:#f4efe0}
.dw .sorts .gr{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
.dw .sorts .gr span{font-size:11px;padding:3px 7px;border-radius:3px;border:1px solid #45433b;color:#a9a48b;cursor:pointer}
.dw .sorts .gr span.on{border-color:#b9e54b;color:#e8e2d4}
.dw .sorts dl{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:0}
.dw .sorts dt{color:#a9a48b}.dw .sorts dd{margin:0}
.dw .sorts .ds{background:#1d1c19;border:1px solid #34322b;border-radius:3px;padding:8px 10px;white-space:pre-line;font-size:12.5px}
.dw .sorts .ef{margin:8px 0 0;padding-left:18px;font-size:12.5px;color:#d8d2bc}.dw .sorts .ef li{margin:2px 0}
.dw .sorts .rg{color:#f08a2c;font-size:12.5px;margin:6px 0 8px}
.dw .sorts .bb{grid-column:1/-1;display:flex;gap:6px;align-items:end;padding:10px 12px;border-top:1px solid #0d0c0a;background:#1d1c19;flex-wrap:wrap}
.dw .sorts .bs{width:52px;display:grid;gap:2px;justify-items:center;font-size:11px;color:#a9a48b;font-weight:bold}
.dw .sorts .bs i{width:50px;height:50px;border-radius:4px;border:1px solid #57554c;background:#2e2d29 center/44px no-repeat;display:block;cursor:pointer}
.dw .sorts .bs i.drop{border-color:#b9e54b;box-shadow:0 0 8px #b9e54b88}
.dw .sorts .bs.gap{margin-left:12px}
.dw .sorts .bb .hint{flex-basis:100%}
.dw .sorts .ls{gap:4px}
.dw .sorts .flt{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:2px}
.dw .sorts .flt span{font-size:11px;padding:2px 8px;border-radius:99px;border:1px solid #45433b;color:#a9a48b;cursor:pointer;background:#1d1c19}
.dw .sorts .flt span.on{border-color:#b9e54b;color:#e8e2d4}
.dw .sorts .gh{font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:#a9a48b;padding:8px 2px 1px}
.dw .sorts .gh.av{cursor:pointer;color:#c9a55a}
.dw .sorts .sp{grid-template-columns:40px 1fr 24px}
.dw .sorts .sp small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dw .sorts .sp img.vv{width:24px;height:24px;border-radius:3px;opacity:.45;filter:grayscale(1);cursor:pointer}
.dw .sorts .sp img.vv:hover,.dw .sorts .sp img.vv.vu{opacity:1;filter:none;outline:1px solid #f2d36b}
.dw .sorts .tg{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
.dw .sorts .tg span{font-size:11px;padding:1px 6px;border-radius:3px;background:#1d1c19;border:1px solid #45433b;color:#a9a48b}
.dw .sorts .chips{display:flex;gap:6px;flex-wrap:wrap}
.dw .sorts .chips span{background:#1d1c19;border:1px solid #34322b;border-radius:3px;padding:3px 8px;font-size:12px;color:#a9a48b}
.dw .sorts .chips b{color:#e8e2d4}
.dw .sorts .acc{font-weight:600;font-size:15px;color:#f4efe0}
.dw .sorts .txt{font-size:13.5px;line-height:1.5;color:#ddd7c6}
.dw k{color:#f2d36b;border-bottom:1px dotted #f2d36b;cursor:help;position:relative}
.dw k:hover::after,.dw k:focus::after{content:attr(data-def);position:absolute;left:0;top:1.5em;z-index:20;width:240px;background:#11100e;border:1px solid #6a675c;color:#e8e2d4;font-size:12px;line-height:1.4;padding:6px 8px;border-radius:4px;white-space:normal;font-weight:400}
.dw .sorts .zr{display:grid;grid-template-columns:120px 1fr;gap:12px;align-items:start}
.dw .sorts svg.zo{width:120px;height:120px;background:#151411;border:1px solid #34322b;border-radius:4px}
.dw .sorts .zr .ef{margin:0}
.dw .sorts .lg{border:1px solid #6a5427;background:#2a2410;border-radius:4px;padding:6px 10px;font-size:12.5px;color:#f2d36b;display:grid;gap:3px}
.dw .sorts .lg .hd{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:#c9a55a}
.dw .sorts .lg .off{opacity:.55}
.dw .sorts .amb{font-style:italic;color:#a9a48b;font-size:12.5px}
.dw .sorts .var{display:flex;gap:8px;align-items:center;border-top:1px solid #34322b;padding-top:8px;font-size:12px;color:#a9a48b;flex-wrap:wrap}
.dw .sorts .var img{width:30px;height:30px;border-radius:4px}
.dw .sorts .var b{color:#e8e2d4}.dw .sorts .var>span:nth-child(2){flex:1;min-width:140px}
.dw .sorts .cmpv{display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px}
.dw .sorts .cmpv>div{background:#1d1c19;border:1px solid #34322b;border-radius:3px;padding:8px;display:grid;gap:2px}
.dw .sorts .cmpv small{color:#a9a48b;margin-bottom:4px}.dw .sorts .cmpv i{font-style:normal}
.dw .sorts .up,.dw .sorts .cmpv .up{color:#7be07b}.dw .sorts .cmpv .down{color:#e0625a}
.dw .tip .acc{display:block;color:#f4efe0;margin-bottom:2px}
.dw .tip .court{color:#d8d2bc;font-size:12.5px}
.dw .tip .long{display:none}.dw.maj-tip .tip .long{display:block;margin-top:5px}.dw.maj-tip .tip .court-seul{display:none}
.dw .win.job{width:min(940px,calc(96 * var(--vw, 1vw)));height:min(680px,calc(92 * var(--vh, 1vh)))}
/* Métiers UI (2026-11-07) : fenêtre Métiers (J) et fenêtre Artisanat, pièces officielles de Dofus 3 */
.dw .jb{display:grid;grid-template-columns:230px minmax(0,1fr);min-height:0}
.dw .jl{background:#0000002e;border-right:1px solid #0b0a07;padding:10px 8px;display:grid;gap:4px;align-content:start;overflow:auto}
.dw .jm{display:grid;grid-template-columns:40px 1fr;gap:8px;align-items:center;padding:6px 8px;border-radius:3px;cursor:pointer;position:relative}
.dw .jm img{width:40px;height:40px;object-fit:contain}
.dw .jm b{font-size:13.5px;display:flex;justify-content:space-between;color:#f4efe0}.dw .jm b small{font-weight:normal;color:#b9e54b}
.dw .jm:hover{background:#ffffff0d}
.dw .jm.on{background:#b9e54b1f;box-shadow:inset 3px 0 0 #b9e54b}
.dw .jm.on::before{content:'';position:absolute;inset:0;background:#b9e54b;-webkit-mask:url(${'assets/ui/d3'}/sectionHeaderSelection.png) left/100% 100%;mask:url(${'assets/ui/d3'}/sectionHeaderSelection.png) left/100% 100%;opacity:.2;pointer-events:none}
.dw .jm.lock{opacity:.45;cursor:default}
.dw .xpb{height:5px;margin-top:4px;border-radius:3px;background:#15140f;box-shadow:inset 0 1px 2px #000,0 0 0 1px #3d3b33;overflow:hidden}
.dw .xpb i{display:block;height:100%;background:linear-gradient(90deg,#8fae3a,#b9e54b)}
.dw .xpb.big{height:10px;margin:6px 0 3px}
.dw .jd{padding:12px 18px 14px;display:grid;gap:10px;align-content:start;overflow:auto;min-height:0}
.dw .jt{display:grid;grid-template-columns:64px 1fr auto;gap:12px;align-items:center}
.dw .jt img{width:64px;height:64px;object-fit:contain}
.dw .jt h3{margin:0;font-size:20px;color:#f4efe0}.dw .jt h3 span{font-size:15px;color:#b9e54b}
.dw .jt .pal{text-align:right;font-size:12px;color:#cfc9b6;max-width:240px}.dw .jt .pal b{display:block;font-size:14px;color:#f4efe0}
.dw .otabs{display:flex;justify-content:center;gap:34px}
.dw .otabs span{position:relative;padding:8px 22px 10px;font-weight:bold;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#cfc9b6;cursor:pointer}
.dw .otabs span.on{color:#b9e54b}
.dw .otabs span.on::after{content:'';position:absolute;left:-26px;right:-26px;bottom:0;height:40px;background:#b9e54b;-webkit-mask:url(assets/ui/d3/headerHighlight.png) center/100% 100%;mask:url(assets/ui/d3/headerHighlight.png) center/100% 100%;opacity:.35;pointer-events:none}
.dw .jf{display:grid;grid-template-columns:1fr auto auto;gap:12px;align-items:center}
.dw .jf input[data-jr],.dw .livre input[data-asr]{background:#1a1915 url(assets/ui/d3/btnIcon_magnifierSearch.png) right 8px center/16px no-repeat;padding-right:30px}
.dw label.ck{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#d9d3c2;cursor:pointer;white-space:nowrap}
.dw label.ck input{width:24px;height:20px;margin:0;padding:0;appearance:none;-webkit-appearance:none;border:0;border-radius:0;background:url(assets/ui/d3/btn_checkbox_normal.png) center/100% no-repeat;box-shadow:none;cursor:pointer}
.dw label.ck input:checked{background-image:url(assets/ui/d3/btn_checkbox_selected.png)}
.dw .recs{display:grid;gap:4px}
.dw .jd .rec{background:#0000003a;border:1px solid #0000;padding:4px 10px 4px 4px}
.dw .jd .rec.ok{background:#3a4a1a44;border-color:#5b6f2a66}
.dw .jd .rec.lock{opacity:.55}
.dw .rec .rs{width:52px;height:52px;background:url(assets/ui/d3/slot_dark_background_full.png) center/100% no-repeat;display:grid;place-items:center}
.dw .rec .rs .ic{width:40px;height:40px}
.dw .rec .ing{cursor:help}.dw .rec .ing:hover b{text-decoration:underline}
.dw .rec .cb{flex-direction:row;align-items:center;gap:8px}
.dw .rec .nb{border:6px solid transparent;border-image:url(assets/ui/d3/btn_green_normal.png) 8 fill/6px;color:#1e2a05;font-weight:bold;padding:0 6px}
.dw .rec .pin{width:24px;height:24px;cursor:pointer;opacity:.4;filter:saturate(.3)}
.dw .rec .pin:hover{opacity:.8}.dw .rec .pin.on{opacity:1;filter:drop-shadow(0 0 4px #f2d36b)}
.dw .tip .ou{border-top:1px solid #3a3a2c;margin-top:6px;padding-top:6px;font-size:12px;display:grid;gap:2px}
.dw .tip .ou .hd{color:#a9a48b;font-size:11px;letter-spacing:.08em;text-transform:uppercase}
.dw .tip .ok{color:#9ad15a}.dw .tip .ko{color:#e0625a}
.dw .win.art{width:min(980px,calc(96 * var(--vw, 1vw)));height:min(700px,calc(92 * var(--vh, 1vh)))}
.dw .win.art:has(>.amets),.dw .win.art:has(>.otabs){grid-template-rows:38px auto minmax(0,1fr)}
.dw .win.art:has(>.amets+.otabs){grid-template-rows:38px auto auto minmax(0,1fr)}
.dw .ab{display:grid;grid-template-columns:300px minmax(0,1fr);min-height:0}
.dw .livre{background:#0000002e;border-right:1px solid #0b0a07;padding:10px;display:grid;grid-template-rows:auto auto 1fr;gap:6px;min-height:0}
.dw .als{overflow:auto;display:grid;gap:2px;align-content:start}
.dw .al{display:grid;grid-template-columns:40px 1fr auto;gap:8px;align-items:center;padding:3px 6px;border-radius:3px;font-size:12.5px;cursor:pointer;position:relative}
.dw .al .ic{width:36px;height:36px}.dw .al small{color:#9b9585}.dw .al.non{opacity:.5}
.dw .al:hover{background:#ffffff0d}
.dw .al.on{opacity:1;background:#b9e54b1f;box-shadow:inset 3px 0 0 #b9e54b}.dw .al.on::before{content:'';position:absolute;inset:0;background:#b9e54b;-webkit-mask:url(assets/ui/d3/sectionHeaderSelection.png) left/100% 100%;mask:url(assets/ui/d3/sectionHeaderSelection.png) left/100% 100%;opacity:.22;pointer-events:none}
.dw .plan{padding:14px 22px 20px;display:grid;gap:14px;justify-items:center;align-content:start;position:relative;overflow:auto}
.dw .plan::before{content:'';position:absolute;left:50%;top:150px;width:420px;height:420px;transform:translate(-50%,-50%);background:#a6e35a;-webkit-mask:url(assets/ui/d3/light_bg_inventory.png) center/contain no-repeat;mask:url(assets/ui/d3/light_bg_inventory.png) center/contain no-repeat;opacity:.16;pointer-events:none}
.dw .plan>*{position:relative}
.dw .am{font-size:12px;color:#cfc9b6;display:flex;gap:6px;align-items:center}.dw .am img{width:26px;height:26px}
.dw .ares{display:grid;justify-items:center;gap:4px;text-align:center}.dw .ares b{font-size:17px;color:#f4efe0}.dw .ares small{color:#b9e54b}
.dw .ac{width:52px;height:52px;background:url(assets/ui/d3/slot_dark_background_full.png) center/100% no-repeat;display:grid;place-items:center;position:relative;cursor:help}
.dw .ac.vide{background-image:url(assets/ui/d3/slot_dark_background_empty.png);cursor:default}
.dw .ac .ic{width:40px;height:40px}
.dw .ac b{position:absolute;right:4px;bottom:2px;font-size:11px;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000}.dw .ac b.lack{color:#ff7a6b}
.dw .ac.manque .ic{filter:grayscale(1) brightness(.55)}.dw .ac.manque{outline:1px solid #d9534f88;outline-offset:-4px}
.dw .ac.on{outline:2px solid #6fb2e8;outline-offset:-4px;cursor:pointer}.dw .ac[data-arare]{cursor:pointer}
.dw .ac.big{width:84px;height:84px}.dw .ac.big .ic{width:64px;height:64px}
.dw .acs{display:grid;grid-template-columns:repeat(4,52px);gap:8px 14px}
.dw .amets{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:8px 10px 6px;border-bottom:1px solid #0b0a07;background:#0000001f}.dw .amets img{width:34px;height:34px;cursor:pointer;opacity:.55;border-radius:4px}.dw .amets img.on{opacity:1;background:#b9e54b33;box-shadow:0 0 0 1px #b9e54b}.dw .amets img:hover{opacity:1}
.dw .ajet{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:420px}.dw .ajet .lab{width:100%;text-align:center;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#9b9585}.dw .ajet .btn.on{outline:2px solid #b9e54b}
.dw .axp.regle{max-width:420px;text-align:center;color:#cfc9b6;font-size:12px}.dw .plan .ttr{font:15px Rowdies,Lexend,sans-serif;color:#f4efe0}.dw .plan .note{max-width:440px;text-align:center}
.dw .acs .lab{grid-column:1/-1;text-align:center;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#9b9585}
.dw .aq{display:flex;gap:8px;align-items:center}
.dw .aq .pm{width:34px;height:34px;display:grid;place-items:center;border:6px solid transparent;border-image:url(assets/ui/d3/btn_grey_small_normal.png) 8 fill/6px;cursor:pointer;box-sizing:border-box}
.dw .aq .pm:hover{border-image-source:url(assets/ui/d3/btn_grey_small_over.png)}
.dw .aq .pm img{width:14px;height:14px;object-fit:contain;filter:brightness(0) invert(.95)}
.dw .aq input{width:70px;height:34px;text-align:center;font-weight:bold;font-size:16px}
.dw .gros{display:grid;place-items:center;width:220px;height:66px;background:url(assets/ui/d3/btn_greenLargeBorder_normal.png) center/100% 100% no-repeat;font:20px Rowdies,Lexend,sans-serif;color:#1e2a05;text-shadow:0 1px 0 #e8ff7a;text-transform:uppercase;cursor:pointer;user-select:none}
.dw .gros:hover{background-image:url(assets/ui/d3/btn_greenLargeBorder_over.png)}
.dw .gros:active{background-image:url(assets/ui/d3/btn_greenLargeBorder_pressed.png)}
.dw .gros.off{background-image:url(assets/ui/d3/btn_greenLargeBorder_disabled.png);color:#3b3b33;text-shadow:none;cursor:default}
.dw .abar{width:330px;max-width:100%;height:12px;border-radius:6px;background:#15140f;box-shadow:inset 0 1px 2px #000,0 0 0 1px #3d3b33;overflow:hidden}
.dw .abar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8fae3a,#d6ff6b)}
.dw .abar i.run{animation:fabbar linear forwards}
@keyframes fabbar{to{width:100%}}
.dw .axp{font-size:12px;color:#cfc9b6;display:flex;gap:6px;align-items:center}.dw .axp img{width:20px;height:17px}.dw .axp .lack{color:#ff7a6b}
.dw .job .in{padding:14px 16px;overflow:auto;display:grid;gap:12px;align-content:start}
.dw .mh{display:flex;gap:12px;align-items:center}.dw .mh img{width:56px;height:56px}
.dw .mh b{font-size:17px;color:#f4efe0}.dw .bar{height:8px;border-radius:4px;background:#2c281f;overflow:hidden;margin-top:5px;width:260px;max-width:100%}
.dw .bar i{display:block;height:100%;background:#b9e54b}
.dw .note{font-size:12px;color:#c9c4ab;background:#1d1c19;border:1px solid #34322b;border-radius:3px;padding:8px 10px}
.dw .note.ok{border-color:#4c6e17;color:#d6f57a}
.dw .job .ings{display:flex;gap:8px;flex-wrap:wrap;font-size:12px}.dw .job .ing{display:flex;align-items:center;gap:3px}.dw .job .ing .ic{width:26px;height:26px}.dw .job .ing.lack{opacity:.45}
.dw .rec{display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;padding:8px;border:1px solid #34322b;border-radius:4px;background:#26251f}
.dw .rec .cb{display:flex;flex-direction:column;gap:4px;align-items:stretch;text-align:center}.dw .rec .ic{width:48px;height:48px}.dw .rec .ings{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;font-size:12px}
.dw .rec .ing{display:flex;align-items:center;gap:3px}.dw .rec .ing .ic{width:26px;height:26px}
.dw .rec .lack{color:#e0625a}.dw .rec .have{color:#9ad15a}
.dw .btn{cursor:pointer;background:linear-gradient(#6f9a2a,#4c6e17);border:1px solid #b9e54b;color:#fff;border-radius:3px;padding:6px 12px;font-weight:bold}
.dw .btn.off{opacity:.35;pointer-events:none;filter:grayscale(1)}
.dw .tip .cmp{border-top:1px solid #3a3a2c;margin-top:6px;padding-top:6px;font-size:12px}
.dw .tip .xpf{height:5px;background:#2a2620;border-radius:3px;margin:3px 0 5px;overflow:hidden}.dw .tip .xpf i{display:block;height:100%;background:#6fb2e8}

.dw .win.quetes,.dw .win.succes{width:min(900px,calc(96 * var(--vw, 1vw)));height:min(660px,calc(92 * var(--vh, 1vh)))}
.dw .carnet{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:8px;margin-bottom:10px}
.dw .carnet .pg{background:#e9dcbc;color:#3b2b14;border-radius:4px;padding:9px 7px 7px;display:grid;gap:3px;justify-items:center;text-align:center;min-height:132px;box-shadow:inset 0 0 0 1px #c9b386}
.dw .carnet .pg b{font-size:12.5px;line-height:1.2}
.dw .carnet .pg small{font-size:10.5px;color:#6b5530;line-height:1.25}
.dw .carnet .tp{width:58px;height:58px;border-radius:50%;border:3px solid #9b2d24;color:#9b2d24;display:grid;place-items:center;font-weight:800;font-size:10px;letter-spacing:.04em;text-transform:uppercase;transform:rotate(-14deg);margin:2px 0}
.dw .carnet .pg.vide .tp{border:2px dashed #b9a57c;color:#b9a57c;transform:none}
.dw .carnet .pg.bientot{opacity:.55}
.dw .carnet .pg.bientot .tp{border:2px dashed #a0937a;color:#8a7d62;transform:none;font-size:9px}
.dw .win.bestiaire{width:min(980px,calc(96 * var(--vw, 1vw)));height:min(700px,calc(92 * var(--vh, 1vh)))}
.dw .bes{display:grid;grid-template-columns:minmax(0,250px) minmax(0,1fr);min-height:0}
.dw .bes .bl{overflow:auto;padding:10px;border-right:1px solid #0d0c0a;background:#292824;display:grid;gap:3px;align-content:start}
.dw .bes .bh{color:#c9a55a;font-size:11px;text-transform:uppercase;letter-spacing:.06em;margin:8px 2px 2px;line-height:1.3}
.dw .bes .bm{display:grid;grid-template-columns:34px 1fr auto;gap:6px;align-items:center;padding:3px 6px;border-radius:3px;cursor:pointer;line-height:1.2;font-size:12.5px;border:1px solid transparent}
.dw .bes .bm canvas{width:34px;height:34px}
.dw .bes .bm small{color:#a9a48b;font-size:11px;font-variant-numeric:tabular-nums}
.dw .bes .bm:hover{border-color:#57554c}.dw .bes .bm.on{border-color:#b9e54b;background:#2c3a16}
.dw .bes .bm.inc{color:#8a8672}.dw .bes .bm.boss span{color:#f08a7a}.dw .bes .bm.elite span{color:#f2d36b}
.dw .bes .bm .ic{width:30px;height:30px}
.dw .bes .bd{padding:14px 16px;overflow:auto;display:grid;gap:10px;align-content:start;background:linear-gradient(#2b2a25,#24231f);min-width:0}
.dw .bes .tete{display:flex;gap:14px;align-items:center}
.dw .bes .tete canvas{width:110px;height:110px;background:radial-gradient(circle at 50% 75%,#3a4a1c,transparent 70%);border-radius:6px}
.dw .bes .tete .ic{width:64px;height:64px;background-color:#1d1c19;border:1px solid #45433b;border-radius:6px}
.dw .bes h3{margin:0;font-size:20px;color:#f4efe0}.dw .bes .sub{color:#a9a48b;font-size:12px}
.dw .bes .ongl{display:flex;gap:4px;margin-top:6px}
.dw .bes .ongl button{all:unset;cursor:pointer;font-size:12px;padding:3px 10px;border:1px solid #45433b;border-radius:3px;color:#c9c4ab}
.dw .bes .ongl button.on{background:#b9e54b;border-color:#b9e54b;color:#15140f;font-weight:bold}
.dw .bes .lock{color:#8a8672;font-style:italic}
.dw .bes .bv{display:flex;gap:4px;margin-bottom:4px}.dw .bes .bv button{all:unset;flex:1;text-align:center;cursor:pointer;font-size:12px;padding:4px 6px;border:1px solid #45433b;border-radius:3px;color:#c9c4ab}
.dw .bes .bv button.on{background:#e8c76b;border-color:#e8c76b;color:#15140f;font-weight:bold}
.dw .bes .bm.ar span{color:#f2d36b}.dw .bes .bm.ar.manque span{color:#8a8672}.dw .bes .bm.manque canvas{filter:grayscale(1) brightness(.55)}
.dw .bes .bm em{display:block;font-style:normal;color:#8a8672;font-size:10.5px}
.dw .bes .ame{display:flex;gap:8px;align-items:center;padding:8px 10px;border:1px solid #6b5a2a;border-radius:4px;background:#2f2a1a;font-size:13px}.dw .bes .ame .ic{width:36px;height:36px}
.dw .bes .kv{display:grid;gap:4px;font-size:13px}.dw .bes .kv div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #3a383055;padding:3px 0}
.dw .tip .bu-src{font-size:12px}.dw .tip .bu-ou{margin-top:8px}
.dw .qb{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);min-height:0}
.dw .qb .ql{overflow:auto;padding:10px;border-right:1px solid #0d0c0a;background:#292824;display:grid;gap:4px;align-content:start}
.dw .qb .qh{color:#c9a55a;font-size:12px;text-transform:uppercase;letter-spacing:.06em;margin:8px 2px 2px}
.dw .qb .qi{display:grid;grid-template-columns:22px 1fr auto;gap:8px;align-items:center;padding:6px 8px;border-radius:3px;background:linear-gradient(#3e3d37,#33322d);border:1px solid #57554c;cursor:pointer;line-height:1.2}
.dw .qb .qi img{width:20px;height:20px;object-fit:contain}
.dw .qb .qi small{color:#a9a48b;font-size:11px}
.dw .qb .qi.on{border-color:#b9e54b;box-shadow:inset 0 0 0 1px #b9e54b}
.dw .qb .qi.fin{opacity:.6}
.dw .qb .qi .pin{color:#f2d36b;font-size:12px}
.dw .qb .qd{padding:16px 18px;overflow:auto;display:grid;gap:10px;align-content:start;background:linear-gradient(#2b2a25,#24231f)}
.dw .qb .qd h3{margin:0;font-size:18px;color:#f4efe0}.dw .qb .qd .sub{color:#a9a48b;font-size:12px}
.dw .qb .qd p{margin:0;line-height:1.5;color:#d8d2bf}
.dw .qb .et{border:1px solid #45433b;border-radius:4px;padding:8px 10px;background:#1f1e1a}
.dw .qb .et b{color:#e8e2cc}.dw .qb .et.done{opacity:.55}.dw .qb .et.cur{border-color:#8fae3a}
.dw .qb .ob{display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:3px 0 0 6px;color:#c9c4ab}
.dw .qb .ob.ok{color:#7be07b}
.dw .qb .rw{display:flex;flex-wrap:wrap;gap:12px;align-items:center;font-size:12px}
.dw .qb .rw .ic{width:30px;height:30px}.dw .qb .rw span{display:flex;align-items:center;gap:4px}
.dw .qb .btn{justify-self:start}
.dw .btn{cursor:pointer;background:linear-gradient(#6f9a2a,#4c6e17);border:1px solid #b9e54b;color:#f4efe0;border-radius:3px;padding:5px 12px;font-weight:bold}
.dw .btn.off{opacity:.35;pointer-events:none}
.dw .sp2{height:6px;border-radius:3px;background:#14130f;border:1px solid #45433b;overflow:hidden}.dw .sp2 i{display:block;height:100%;background:linear-gradient(90deg,#8fae3a,#b9e54b)}
.dw .sx{display:grid;grid-template-rows:auto minmax(0,1fr);min-height:0}
.dw .sx .sxh{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:8px 14px;border-bottom:1px solid #0d0c0a;background:#23221e}
.dw .sx .pts{display:grid;gap:4px;flex:1;min-width:200px;font-size:12px;color:#d8d2bf}.dw .sx .pts b{color:#f2d36b}
.dw .sx input[type=search]{background:#14130f;border:1px solid #57554c;border-radius:3px;color:#f4efe0;font:inherit;font-size:12px;padding:5px 8px;width:180px}
.dw .sx .chips{display:flex;gap:3px}.dw .sx .chips span{border:1px solid #57554c;border-radius:3px;padding:3px 8px;font-size:12px;color:#a9a48b;cursor:pointer}
.dw .sx .chips span.on{border-color:#b9e54b;color:#f4efe0;background:#2c3a16}
.dw .sx .btn.off{opacity:.45;pointer-events:none}
.dw .sxb{display:grid;grid-template-columns:240px minmax(0,1fr);min-height:0}
.dw .sxb .cats{overflow:auto;padding:8px;display:grid;gap:6px;align-content:start;border-right:1px solid #0d0c0a;background:#292824}
.dw .sxb .cat{position:relative;height:60px;border-radius:4px;overflow:hidden;cursor:pointer;border:1px solid #57554c;background-size:cover;background-position:right center}
.dw .sxb .cat::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#000d 0,#0009 45%,#0000 85%)}
.dw .sxb .cat.res{height:40px;background:linear-gradient(90deg,#3e3a2c,#292824)}
.dw .sxb .cat .n{position:absolute;left:10px;top:7px;font:15px Rowdies,Lexend,sans-serif;color:#fff;text-shadow:0 1px 3px #000}
.dw .sxb .cat.res .n{top:9px}
.dw .sxb .cat .c{position:absolute;left:10px;top:31px;font-size:11px;color:#e6e0c8}
.dw .sxb .cat .pb{position:absolute;left:0;right:0;bottom:0;height:4px;background:#000a}.dw .sxb .cat .pb i{display:block;height:100%}
.dw .sxb .cat.on{border-color:#f2d36b;box-shadow:inset 0 0 0 1px #f2d36b}
.dw .sxb .badge{position:absolute;right:7px;top:7px;background:#c0392b;color:#fff;font-size:11px;font-weight:bold;border-radius:99px;padding:0 6px}
.dw .sxl{overflow:auto;padding:10px 14px;display:grid;gap:8px;align-content:start;background:linear-gradient(#2b2a25,#24231f)}
.dw .sxl .qh{color:#c9a55a;font-size:12px;text-transform:uppercase;letter-spacing:.06em;margin:6px 2px 0}
.dw .sxl .vide{color:#a9a48b;padding:20px 4px}
.dw .sx .cach{display:flex;align-items:center;gap:5px;font-size:12px;color:#a9a48b;cursor:pointer;white-space:nowrap;width:auto;margin:0}
.dw .sx .cach input{appearance:auto;-webkit-appearance:checkbox;width:14px;height:14px;margin:0;padding:0;flex:none}
.dw .sx .sxh select{width:auto;flex:none;font-size:12px;padding:4px 30px 4px 8px}
.dw .sxb .sscs{display:grid;gap:1px;padding:0 0 4px 10px}
.dw .sxb .ssc{display:flex;justify-content:space-between;gap:6px;font-size:12.5px;color:#a9a48b;padding:4px 8px;border-left:2px solid #45433b;cursor:pointer}
.dw .sxb .ssc:hover{color:#f4efe0}.dw .sxb .ssc.on{color:#f4efe0;border-left-color:#f2d36b;background:#ffffff08}.dw .sxb .ssc small{color:#7e7a68}
.dw .sxl .qh{display:flex;justify-content:space-between;gap:10px}.dw .sxl .qh span{color:#7e7a68;text-transform:none;letter-spacing:0}
.dw .sl{border:1px solid #45433b;border-radius:4px;background:#1f1e1a}
.dw .sl.ok{opacity:.62}.dw .sl.arec{opacity:1;border-color:#8f7a3a;background:linear-gradient(#2e2a1c,#24211a)}.dw .sl.vu,.dw .sg2.vu{box-shadow:0 0 0 2px #b9e54b}
.dw .slh{display:grid;grid-template-columns:30px minmax(0,1fr) auto 50px 12px;gap:10px;align-items:center;padding:4px 10px;cursor:pointer}
.dw .slh img{width:30px;height:30px;object-fit:contain}
.dw .slh .t{min-width:0}.dw .slh .t b{display:block;font-weight:normal;color:#f4efe0;font-size:13px}.dw .slh .t small{display:block;color:#a9a48b;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dw .slh .p{color:#f2d36b;font-size:12px;text-align:right;white-space:nowrap}.dw .slh .eta{color:#7be07b;font-size:13px;justify-self:end}
.dw .mb{display:block;width:90px;height:5px;border-radius:3px;background:#14130f;border:1px solid #45433b;overflow:hidden}.dw .mb i{display:block;height:100%;background:linear-gradient(90deg,#8fae3a,#b9e54b)}
.dw .chev{color:#a9a48b;transition:transform .15s;font-size:15px;line-height:1}.dw .chev.on{transform:rotate(90deg)}
.dw .sld{display:grid;gap:6px;padding:2px 12px 10px 50px;font-size:12px}.dw .sld .sub{color:#a9a48b}
.dw .sld .obs{display:grid;gap:1px}.dw .sld .ob{display:flex;justify-content:space-between;gap:10px;color:#c9c4ab}
.dw .sld .ob.ok{color:#7be07b}.dw .sld .ob a{color:inherit;text-decoration:underline dotted;cursor:pointer}
.dw .sld .rw{display:flex;flex-wrap:wrap;gap:6px}.dw .sld .rw span{display:flex;align-items:center;gap:4px;background:#0006;border:1px solid #45433b;border-radius:3px;padding:1px 7px;color:#e5dcb5}
.dw .sld .rw .ic{width:20px;height:20px}.dw .sld .rw .oi{width:18px;height:18px}
.dw .sga{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.dw .sga .lien,.dw .sl .lien{font-size:12px;color:#c9c4ab;cursor:pointer;white-space:nowrap}.dw .sga .lien:hover{color:#f4efe0}.dw .sga .lien.on{color:#f2d36b}
.dw .sg2{border:1px solid #45433b;border-radius:4px;background:#1f1e1a;padding:8px 10px;display:grid;gap:7px}
.dw .sg2.ok{opacity:.62}.dw .sg2.arec{border-color:#8f7a3a;background:linear-gradient(#2e2a1c,#24211a)}
.dw .sgh{display:grid;grid-template-columns:40px minmax(0,1fr) auto 12px;gap:10px;align-items:center}
.dw .sgh[data-tog]{cursor:pointer}.dw .sgh .ic{width:40px;height:40px;object-fit:contain}
.dw .sgh .t b{color:#f4efe0;font-weight:normal;font-size:14px}.dw .sgh .t small{display:block;color:#a9a48b;font-size:12px}
.dw .sgh .r{text-align:right;color:#f2d36b;font-size:13px;white-space:nowrap}.dw .sgh .r small{display:block;color:#a9a48b;font-size:11px}
.dw .sgd{display:grid;gap:4px;margin-top:2px}
.dw .meds{display:flex;flex-wrap:wrap;gap:6px}
.dw .md{display:flex;align-items:center;gap:5px;font-size:11.5px;border:1px solid #57554c;border-radius:12px;padding:2px 9px 2px 3px;color:#a9a48b}
.dw .md i{width:16px;height:16px;border-radius:50%;border:1.5px solid #6b675a;display:grid;place-items:center;font-style:normal;font-size:10px;color:#1b2108}
.dw .md.ok{border-color:#7b9a2f;color:#f4efe0}.dw .md.ok i{background:#b9e54b;border-color:#b9e54b}
.dw .frise{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));position:relative;margin:2px 0 0}
.dw .frise::before{content:"";position:absolute;left:calc(50%/var(--n));right:calc(50%/var(--n));top:7px;height:3px;background:#4a473e}
.dw .frise .fill{position:absolute;left:calc(50%/var(--n));top:7px;height:3px;background:#b9e54b}
.dw .pal{position:relative;display:grid;justify-items:center;gap:2px;font-size:11px;color:#a9a48b;white-space:nowrap}
.dw .pal i{width:17px;height:17px;border-radius:50%;background:#2a2924;border:2px solid #6b675a;display:grid;place-items:center;font-style:normal;font-size:9px;color:#1b2108}
.dw .pal.ok i{background:#b9e54b;border-color:#b9e54b}.dw .pal.next{color:#f2d36b}.dw .pal.next i{border-color:#f2d36b;box-shadow:0 0 0 3px #f2d36b33}
.dw .zns{display:flex;flex-wrap:wrap;gap:4px}.dw .zns span{font-size:11.5px;border-radius:3px;padding:1px 7px;background:#2a2924;color:#7e7a68;border:1px dashed #4a473e}
.dw .zns span.ok{background:#2c3a16;color:#e3f3b8;border:1px solid #5f7d22}
.dw .slock{display:flex;align-items:center;gap:10px;border:1px dashed #57554c;border-radius:4px;padding:9px 12px;color:#a9a48b;font-size:12px;cursor:pointer}
.dw .slock b{display:block;color:#f4efe0;font-weight:normal;font-size:13px}.dw .slock:hover{border-color:#8a8572}
.dw .scg{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px}
.dw .sca{border:1px solid #45433b;border-radius:4px;background:#1f1e1a;padding:6px 8px;font-size:12px;display:grid;gap:4px;cursor:pointer}
.dw .sca b{font-weight:normal;color:#f4efe0}.dw .sca.ok{border-color:#5f7d22}.dw .sca.arec{border-color:#8f7a3a}.dw .sca.on{box-shadow:0 0 0 1px #f2d36b}
.dw .sca .dots{display:flex;gap:4px;align-items:center;color:#a9a48b;font-size:11px;flex-wrap:wrap}.dw .sca .dots span{margin-left:auto}
.dw .sca .dots i{width:9px;height:9px;border-radius:50%;background:#4a473e}.dw .sca .dots i.ok{background:#b9e54b}
.dw .srec{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid #8f7a3a;border-radius:4px;background:linear-gradient(#2e2a1c,#24211a);padding:8px 12px;font-size:13px;color:#e8e2cc}.dw .srec b{color:#f2d36b}
.dw .sug{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px}
.dw .sgc{border:1px solid #57554c;border-radius:4px;background:linear-gradient(#2a2822,#201f1b);padding:8px 10px;display:grid;gap:4px;cursor:pointer;font-size:12px}
.dw .sgc:hover{border-color:#8a8572}.dw .sgc .k{color:#c9a55a;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em}
.dw .sgc .sgt{display:flex;align-items:center;gap:6px}.dw .sgc .sgt img{width:26px;height:26px;object-fit:contain}.dw .sgc b{font-weight:normal;color:#f4efe0;font-size:13px}.dw .sgc small{color:#a9a48b}
.dw .sto{display:flex;gap:4px}.dw .sto span{border:1px solid #45433b;border-radius:3px;padding:4px 10px;font-size:12.5px;color:#a9a48b;cursor:pointer}.dw .sto span.on{color:#f4efe0;border-color:#f2d36b}
.dw .sap{display:flex;align-items:center;justify-content:center;gap:12px;padding:14px;border:1px solid #45433b;border-radius:4px;background:radial-gradient(#3a3a30,#1f1e1a)}
.dw .sap img{width:46px;height:46px}.dw .sap div{display:grid;justify-items:center}.dw .sap .tt{color:#f2d36b;font-size:12px}.dw .sap b{font:16px Rowdies,Lexend,sans-serif;color:#f4efe0;font-weight:normal}
.dw .tchips{display:flex;flex-wrap:wrap;gap:4px}.dw .tchips span{border:1px solid #57554c;border-radius:3px;padding:3px 9px;font-size:12px;color:#c9c4ab;cursor:pointer}.dw .tchips span.on{border-color:#b9e54b;background:#2c3a16;color:#f4efe0}
.dw .sxr{display:grid;gap:8px}
.dw .sxr .rg{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px}
.dw .sxr .rc{border:1px solid #45433b;border-radius:4px;background:#1f1e1a;padding:7px 9px;display:grid;gap:5px;cursor:pointer}
.dw .sxr .rc .l{display:flex;justify-content:space-between;font-size:12px;color:#d8d2bf}
.dw .sxr .mini{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:8px;align-items:center;border:1px solid #45433b;border-radius:4px;background:#1f1e1a;padding:4px 8px;font-size:13px;color:#e8e2cc;cursor:pointer}
.dw .sxr .mini img{width:36px;height:36px;object-fit:contain}.dw .sxr .mini small{display:block;color:#a9a48b;font-size:11px}.dw .sxr .mini .p{color:#f2d36b}
.dw .sxr .to{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;color:#d8d2bf}.dw .sxr .to small{color:#a9a48b}
.dw .sxr select{background:#14130f;border:1px solid #57554c;color:#f4efe0;font:inherit;border-radius:3px;padding:3px 6px;margin-left:6px}
.dw .sxr .orn{width:34px;height:34px;border-radius:4px;border:1px solid #45433b;cursor:pointer;display:inline-grid;place-items:center;color:#a9a48b}
.dw .sxr .orn.on{border-color:#f2d36b;box-shadow:0 0 0 1px #f2d36b}
.dw .su{border:1px solid #45433b;border-radius:4px;padding:8px 10px;background:#1f1e1a;display:grid;gap:4px}
.dw .su.ok{border-color:#8f7a3a;background:linear-gradient(#2e2a1c,#24211a)}
.dw .su .hd{display:flex;justify-content:space-between;gap:10px}.dw .su .hd b{color:#f4efe0}.dw .su .pt{color:#f2d36b;font-weight:bold;white-space:nowrap}

/* ——— Vraie interface de Dofus 3 : cadre, titre, fond, cases, onglets (assets/ui/d3) ——— */
.dw .win{background:#262520 url(assets/ui/d3/block_background_second.jpg) center/cover;border:0;border-radius:3px;box-shadow:0 16px 50px #000d;grid-template-rows:46px 1fr;overflow:visible}
.dw .win::after{content:'';position:absolute;inset:0 -9px -20px;pointer-events:none;z-index:4;border:40px solid transparent;border-image:url(assets/ui/d3/window_border_bottom.png) 40}
.dw .win>*{min-height:0}
.dw .ttl{background:linear-gradient(#4d4535,#332e23 70%,#2a261d);border-bottom:1px solid #0b0a07;box-shadow:inset 0 1px 0 #6b6150,0 2px 6px #0008;border-radius:3px 3px 0 0;overflow:hidden}
.dw .ttl::before,.dw .ttl::after{content:'';position:absolute;top:0;bottom:0;width:150px;background:url(assets/ui/d3/slideCornerBgHeader.png) left top/150px 100% no-repeat;opacity:.9;pointer-events:none}
.dw .ttl::before{left:0}.dw .ttl::after{right:0;transform:scaleX(-1)}
.dw .ttl b{font:bold 19px Lexend,sans-serif;color:#fff;text-shadow:0 1px 3px #000;position:relative;z-index:1}
.dw .ttl img{z-index:1;top:8px;left:10px}
.dw .ttl .x{z-index:1;top:10px;right:12px;width:30px;height:25px;background:url(assets/ui/d3/btn_close_normal.png) center/contain no-repeat;filter:brightness(0) invert(1)}
.dw .ttl .x:hover{filter:brightness(0) invert(1) sepia(1) saturate(6) hue-rotate(28deg)}
.dw .btn{border:6px solid transparent;border-image:url(assets/ui/d3/btn_green_normal.png) 8 fill/6px;background:none;color:#1e2a05;text-shadow:0 1px 0 #e8ff7a;padding:0 10px;border-radius:0;text-transform:uppercase;font-size:12px;letter-spacing:.03em}
.dw .btn:hover{border-image-source:url(assets/ui/d3/btn_green_over.png)}
.dw .btn:active{border-image-source:url(assets/ui/d3/btn_green_pressed.png)}
.dw input,.dw select{background-color:#1a1915;border:1px solid #3d3b33;box-shadow:inset 0 1px 3px #000a}
.dw select{appearance:none;-webkit-appearance:none;background:#57514a url(assets/ui/d3/contextMenuDownArrow.png) right 10px center/12px no-repeat;border:1px solid #23211b;box-shadow:inset 0 1px 0 #77705f;padding-right:30px;color:#f4efe0}
.dw select option{background:#2a2823;color:#f4efe0}
/* inventaire */
.dw .left{background:transparent}
.dw .left::after{content:'';position:absolute;left:50%;top:44%;width:440px;height:440px;transform:translate(-50%,-50%);background:#a6e35a;-webkit-mask:url(assets/ui/d3/light_bg_inventory.png) center/contain no-repeat;mask:url(assets/ui/d3/light_bg_inventory.png) center/contain no-repeat;opacity:.55;pointer-events:none}
.dw .perso,.dw .dofus{position:relative;z-index:1}
.dw .slot{width:64px;height:64px;border:0;border-radius:0;background:url(assets/ui/d3/slot_dark_background_empty.png) center/100% no-repeat;box-shadow:none}
.dw .slot.plein{background-image:url(assets/ui/d3/slot_dark_background_full.png)}
.dw .slot:hover{outline:1px solid #b9e54b;outline-offset:-3px}
.dw .dofus .slot{width:56px;height:56px;opacity:1;background-size:100%}
.dw .right{background:#0003;border-left:1px solid #0b0a07}
.dw .left{border-right:0}
.dw .tabs{width:auto;padding:12px 0 0 4px;gap:2px;background:#0003;border-right:1px solid #0b0a07}
.dw .right{grid-template-columns:52px minmax(0,1fr)}
.dw .tab{width:46px;height:52px;border:0;border-radius:0;background:url(assets/ui/d3/tab_right_normal.png) center/100% 100% no-repeat}
.dw .tab:hover{border:0;background-image:url(assets/ui/d3/tab_right_over.png)}
.dw .tab.on{border:0;background:url(assets/ui/d3/tab_right_selected.png) center/100% 100% no-repeat}
.dw .tab img{width:28px;height:28px;object-fit:contain}
.dw .list input[data-search]{background:#1a1915 url(assets/ui/d3/btnIcon_magnifierSearch.png) right 8px center/18px no-repeat;padding-right:32px}
.dw .cell{border:0;border-radius:0;background:url(assets/ui/d3/slot_dark_background_full.png) center/100% no-repeat;box-shadow:none}
.dw .cell.empty{background:url(assets/ui/d3/slot_dark_background_empty.png) center/100% no-repeat}
.dw .cell:not(.empty):hover{outline:1px solid #b9e54b;outline-offset:-3px}
/* options */
.dw .opt .ob{background:none}
.dw .opt .nav{background:#0000002e;border-right:1px solid #0b0a07;border-radius:0 0 0 3px}
.dw .opt .nav input{background:#15140f;border-color:#3d3b33}
.dw .opt .nav .it{position:relative}
.dw .opt .nav .it.on::before{content:'';position:absolute;inset:2px 0;background:#b9e54b;-webkit-mask:url(assets/ui/d3/sectionHeaderSelection.png) left/100% 100%;mask:url(assets/ui/d3/sectionHeaderSelection.png) left/100% 100%;opacity:.18}
.dw .opt .main{background:none;padding-top:6px}
.dw .opt .otabs{display:flex;justify-content:center;gap:40px;margin-bottom:-4px}
.dw .opt .otabs span{position:relative;padding:8px 26px 10px;font-weight:bold;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#cfc9b6}
.dw .opt .otabs span.on{color:#b9e54b}
.dw .opt .otabs span.on::after{content:'';position:absolute;left:-30px;right:-30px;bottom:0;height:42px;background:#b9e54b;-webkit-mask:url(assets/ui/d3/headerHighlight.png) center/100% 100%;mask:url(assets/ui/d3/headerHighlight.png) center/100% 100%;opacity:.8;pointer-events:none}
.dw .opt .grp>.desc{background:#0000004d}
.dw .opt .sec{background:#4a443a99;box-shadow:inset 0 1px 0 #ffffff10,0 1px 3px #0006;border-radius:6px}
.dw .opt .row input[type=checkbox]{width:26px;height:22px;border:0;border-radius:0;background:url(assets/ui/d3/btn_checkbox_normal.png) center/100% no-repeat}
.dw .opt .row input[type=checkbox]:checked{background-image:url(assets/ui/d3/btn_checkbox_selected.png)}
.dw .opt .row input[type=checkbox]:checked::after{display:none}
.dw .opt .row.ck{grid-template-columns:28px minmax(0,1fr)}
.dw .opt .rs{display:inline-block;width:18px;height:18px;background:url(assets/ui/d3/btnIcon_reset.png) center/contain no-repeat;filter:brightness(0) invert(.92)}
.dw .opt .lien:hover .rs{filter:brightness(0) invert(1) sepia(1) saturate(6) hue-rotate(28deg)}
.dw .opt .nav .bas .lien[data-accueil]{border:6px solid transparent;border-image:url(assets/ui/d3/btn_grey_small_normal.png) 8 fill/6px;padding:2px 6px;color:#f4efe0;text-shadow:0 1px 2px #000}
.dw .opt .nav .bas .lien[data-accueil]:hover{border-image-source:url(assets/ui/d3/btn_grey_small_over.png)}
.dw .opt .row input[type=range]{-webkit-appearance:none;appearance:none;height:8px;border-radius:4px;background:linear-gradient(90deg,#8fae3a,#b9e54b) 0/var(--v,50%) 100% no-repeat,#15140f;box-shadow:inset 0 1px 2px #000,0 0 0 1px #3d3b33;cursor:pointer}
.dw .opt .row input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:20px;border-radius:3px;background:linear-gradient(#e8ff8a,#9cc62a);border:1px solid #1e2a05;box-shadow:0 1px 3px #000}
.dw .opt .row input[type=range]::-moz-range-thumb{width:12px;height:20px;border-radius:3px;background:linear-gradient(#e8ff8a,#9cc62a);border:1px solid #1e2a05}
.dw .win{transform:translate(-50%,-50%) scale(calc(var(--echelle,1) * var(--ajuste,1)))}
.dw .opt .main{grid-template-columns:minmax(0,1fr);scroll-behavior:smooth}
.dw .opt .row{grid-template-columns:minmax(0,1fr) minmax(140px,240px) 46px 18px}
.dw .opt .row.ck{grid-template-columns:28px minmax(0,1fr) 18px}
.dw .opt .row>span{min-width:0;overflow-wrap:anywhere}
.dw .opt .row small{margin-top:3px;line-height:1.35}
.dw .opt .fl{width:18px;height:18px;cursor:pointer;justify-self:end;opacity:.75;background:currentColor;color:#e8e2cc;-webkit-mask:url(assets/ui/d3/contextMenuDownArrow.png) center/12px no-repeat;mask:url(assets/ui/d3/contextMenuDownArrow.png) center/12px no-repeat;transition:transform .15s}
.dw .opt .fl:hover{opacity:1;color:#b9e54b}.dw .opt .fl.on{transform:rotate(180deg);color:#b9e54b}
.dw .opt .cpt{display:flex;flex-direction:column;gap:8px;padding:6px 4px}
.dw .opt .cpt .og{display:flex;align-items:baseline;gap:8px}.dw .opt .cpt .og b{font:22px Rowdies,sans-serif;color:#e7b5ff}.dw .opt .cpt .og span{color:#c9bfa8}
.dw .opt .cpt p{margin:0;color:#c9bfa8;font-size:12px}
.dw .opt .cpt .cl{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.dw .opt .cpt input{background:#15130f;border:1px solid #5a5040;color:#f4efe0;padding:4px 8px;font:inherit;font-size:12px;min-width:0}
.dw .opt .cpt input[data-code]{flex:1;text-transform:uppercase;letter-spacing:1px}.dw .opt .cpt input[type=number]{width:80px}
.dw .opt .cpt .btn{border-image-source:url(assets/ui/d3/btn_grey_small_normal.png);color:#f4efe0;padding:3px 12px;font-size:12px}
.dw .opt .cpt .cm{color:#ffd77a;font-size:12px}.dw .opt .cpt summary{cursor:pointer;color:#c9bfa8;font-size:12px;margin-bottom:6px}
.dw .opt .obtns{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:6px 0 2px}
.dw .opt .obtns .btn,.dw .opt .tw .btn{border-image-source:url(assets/ui/d3/btn_grey_small_normal.png);color:#f4efe0;text-shadow:0 1px 2px #000;padding:3px 12px;font-size:12px}
.dw .opt .obtns .btn:hover,.dw .opt .tw .btn:hover{border-image-source:url(assets/ui/d3/btn_grey_small_over.png)}
.dw .opt .tw .btn.vert{border-image-source:url(assets/ui/d3/btn_green_normal.png);color:#1e2a05;text-shadow:0 1px 0 #e8ff7a}
.dw .opt .tw .btn.vert:hover{border-image-source:url(assets/ui/d3/btn_green_over.png)}
.dw .opt .keys{margin-top:8px}
.dw .opt .tw{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);width:min(720px,92%);max-height:84%;display:grid;grid-template-rows:auto auto minmax(0,1fr) auto auto;background:#2e2b25 url(assets/ui/d3/block_background_second.jpg) center/cover;border:1px solid #5a5446;border-radius:6px;box-shadow:0 14px 60px #000,0 0 0 9999px #0007;z-index:5}
.dw .opt .twt{position:relative;text-align:center;padding:11px;border-bottom:1px solid #403b31;font-size:16px;color:#f4efe0}
.dw .opt .twt .x{position:absolute;right:10px;top:7px;width:28px;height:24px;cursor:pointer;background:url(assets/ui/d3/btn_close_normal.png) center/contain no-repeat;filter:brightness(0) invert(1)}
.dw .opt .tw p{margin:0;padding:10px 16px 4px;font-size:12.5px;color:#d8d2bf}
.dw .opt .tg{overflow:auto;padding:4px 16px 8px;display:grid;grid-template-columns:1fr 1fr;gap:4px 22px;align-content:start}
.dw .opt .tg h4{grid-column:1/-1;margin:8px 0 2px;font-size:13px;color:#b9e54b;font-weight:bold}
.dw .opt .tl{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;color:#e8e2cc}
.dw .opt .tk{flex:none;width:150px;background:#0f0e0c;border:1px solid #47423a;color:#f4efe0;font:12.5px Lexend,sans-serif;padding:4px 8px;cursor:pointer;border-radius:2px}
.dw .opt .tk:hover{border-color:#9b9484}.dw .opt .tk.perso{color:#e6d38a}
.dw .opt .tk.ecoute{border-color:#b9e54b;color:#b9e54b}.dw .opt .tk.dbl{border-color:#e0605a;color:#ff9a90}
.dw .opt .tmsg{min-height:18px;padding:2px 16px;font-size:12.5px;color:#ff9a90}
.dw .opt .tb{display:flex;justify-content:center;gap:12px;padding:10px;border-top:1px solid #403b31}
@media (max-width:640px){.dw .opt .tg{grid-template-columns:1fr}}
.dw .guide .ob{grid-template-columns:240px minmax(0,1fr)}
.dw .guide .nav{grid-template-rows:auto 1fr}
.dw .guide .nav .it{padding:9px 14px;font-size:14px;color:#e8e2cc}
.dw .guide .page{display:grid;gap:8px;font-size:14px;line-height:1.55;color:#e8e2cc;max-width:62ch}
.dw .guide .page h3{margin:10px 0 0;font:bold 15px Lexend,sans-serif;color:#f4efe0}
.dw .guide .page p{margin:0}
.dw .guide .page .chapo{font-weight:bold;color:#f4efe0}
.dw .guide .page .k,.dw .guide .keys b{color:#f4efe0;font-family:monospace;font-size:12.5px;background:#15140f;border:1px solid #4a4840;border-radius:3px;padding:1px 6px;white-space:nowrap}
.dw .guide .keys{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:13.5px;color:#d8d2bf}
.dw .guide .keys b{justify-self:start}
.dw .btn,.dw .opt .nav .bas .lien[data-accueil]{font-family:Rowdies,Lexend,sans-serif;font-weight:400;letter-spacing:.02em}
.dw .ttl b{font-weight:700}
`;

export type Mode = 'inv' | 'car' | 'job' | 'art' | 'opt' | 'sorts' | 'quetes' | 'succes' | 'guide' | 'emp' | 'garde' | 'zaap' | 'bestiaire' | 'forge' | 'coffre' | 'almanax' | 'dofus' | 'menu' | 'social' | 'ladder' | 'tresor' | 'boutique' | 'idoles' | 'campagne' | 'arene' | 'hdv' | 'elevage';

/** Fenêtres façon Dofus 3 : « Inventaire » (le perso sur son socle, ses emplacements autour, le sac à onglets)
 *  et « Caractéristiques » (les points à placer). Le jeu continue derrière (pas de pause : multijoueur prévu).
 *  Les clics appellent l'API de la partie (World / Player). */
/** Onglets de la fenêtre des marchands : Défaire (Kerubim), boutique d'un PNJ, et ceux du Marché du Bastion. */
type OngletEmp = 'recycler' | 'boutique' | 'apparat' | 'etal' | 'conso' | 'cles' | 'animalerie' | 'style' | 'confort' | 'havresac';
/** Bonus d'un familier en une ligne : « 1 à 70 », « 20 (fixe) », « 0 à 1 (au niveau 80) ». */
function fourchetteFamilier(l: [Stat, number, number, number?]): string {
  const a = familierValeur(l, 1), b = familierValeur(l, FAMILIER_MAX);
  return l[2] === 0 || a === b ? `${b} (fixe)` : `${a} à ${b}${l[3] && l[3] < FAMILIER_MAX ? ` (au niveau ${l[3]})` : ''}`;
}
/** Infobulle d'un familier : ses bonus à son niveau, et ce qu'il donnera au bout. */
function bonusFamilierHtml(f: FamilierDef, n: number): string {
  const l = (f.stats ?? []).map(x => {
    const v = familierValeur(x, n), max = familierValeur(x, FAMILIER_MAX), pro = familierProchain(x, n);
    const jt = x[2] === 0 ? 'fixe' : v >= max ? 'maximum' : `${max} au niveau ${x[3] ?? FAMILIER_MAX}${x[3] && pro && pro !== x[3] ? ` · +1 au niveau ${pro}` : ''}`;
    return `<div class="tl"${v > 0 ? '' : ' style="opacity:.55"'}><span>+${v} ${STAT_NAMES[x[0]]}</span><span class="jt">${jt}</span></div>`;
  }).join('');
  return l ? `<div class="sub" style="margin-top:6px">Ce qu'il te donne au niveau ${n}</div>${l}` : '<div class="hint">Aucun bonus : pour le plaisir</div>';
}
export class Windows {
  private root: HTMLDivElement;
  private win: HTMLDivElement | null = null;
  private mode: Mode = 'inv';
  private tip: HTMLDivElement;
  private tab = 'tout';
  /** Journal des quêtes (5C) : quête affichée ; Succès : catégorie affichée. */
  private queteVue: string | null = null;
  /** Carnet de route du tour du monde ouvert à la place du détail de la quête (Tour 8B). */
  private carnetVu = false;
  private succesCat = '';   // '' = Résumé
  /** Fenêtre des services d'un PNJ du Havre-Sac (maquette Hub 4A) : le PNJ, et l'onglet Recycler, Boutique ou Apparats (Apparence 5A). */
  empPnj = 'kerubim';
  empOnglet: OngletEmp = 'recycler';
  /** Zaap du Havre-Sac (2C) : choix fait dans sa fenêtre (-1 = là où l'on était), lu par la scène. */
  onZaap: (i: number) => void = () => {};
  /** Apparat survolé dans la boutique d'Emp : le perso de l'aperçu le porte. */
  private essaiApparat: string | null = null;
  private apparatRecherche = '';
  private apparatSlot: '' | 'chapeau' | 'cape' | 'familier' = '';
  /** Perso du joueur dessiné en direct (classe et sexe, tête et couleurs) : inventaire, aperçu des apparats, garde-robe. */
  perso: { cle: string; app: Apparence } | null = null;
  /** Garde-robe (Apparence 6B) : nouvelle tête et nouvelles couleurs, enregistrées par l'affichage du jeu. */
  onApparence: (app: Apparence) => void = () => {};
  private garde: Apparence | null = null;
  private fiche: FichePerso | null = null;
  private kind = '';
  private sort = '';
  /** Interfaces Thor 3A : Y = cadenas, LT = défaire, sur l'objet du sac visé à la croix. Faux si ce n'est pas un objet du sac. */
  objetManette(uid: number, a: 'cadenas' | 'defaire'): boolean {
    const p = this.world.player, it = p.bag.find(b => b.uid === uid);
    if (!it || this.mode !== 'inv') return false;
    if (a === 'cadenas') this.world.cadenas(uid);
    else if (!rangAbo(p.abo) || !this.world.briserObjet(uid)) { this.toastFn?.(rangAbo(p.abo) ? 'Impossible de défaire cet objet' : 'Défaire : chez Kerubim Crépin, au Bastion (partout avec un abonnement)'); return true; }
    this.changed(); return true;
  }
  private search = '';
  private rechercheZaap = '';
  /** Image du perso (frame de repos de sa planche). */
  portrait = '';
  /** Réglages (render/ambiance.ts), modifiés en direct par la fenêtre Réglages. */
  reglages: Reglages = { ...REGLAGES_DEFAUT };
  onReglages: (r: Reglages) => void = () => {};
  /** « Tchat : » 6A : Ctrl+clic sur un objet pendant qu'on écrit : le tchat prend son lien (vrai s'il l'a pris). */
  lienObjet: ((it: Item, nom: string) => boolean) | null = null;
  /** Objet dont la fiche est montrée (survol). */
  private tipItem: Item | null = null;
  private lienPris = false;
  /** Effets d'impact (touche F), et l'étape d'ambiance du moment pour l'affichage. */
  juice = { get: () => true, set: (_on: boolean) => {} };
  heureNom = () => '';
  /** Bouton « Retour à l'accueil » de la fenêtre Réglages (sauvegarde puis écran d'accueil). */
  onAccueil: (() => void) | null = null;
  /** Menu principal (Échap) : changer de personnage ou se déconnecter (retour à l'accueil, partie sauvegardée). */
  onMenu: ((choix: 'persos' | 'accueil') => void) | null = null;
  onChange: () => void = () => {};
  /** Petit message du jeu (toast du HUD, ou l'écran du bas). */
  toastFn: ((t: string) => void) | null = null;
  /** Bestiaire (maquette « Drops » 1A) : monstres vaincus par le compte (lus par la scène) ; partie de test : tout est visible. */
  vaincus: () => Record<string, number> = () => ({});
  toutVoir = false;
  private dofusOnglet: 'dofus' | 'trophees' | 'prysma' = 'dofus';
  private dofusSel = '';
  private bestType = '';
  private bestObjet: string | null = null;
  private bestOnglet: 'butin' | 'sorts' | 'res' = 'butin';
  private bestRecherche = '';
  /** « Archis : » 8A : le Bestiaire montre les monstres ou le carnet des archimonstres. */
  private bestVue: 'monstres' | 'archis' | 'menagerie' = 'monstres';
  /** « Familiers : » 6A : familier choisi dans la Ménagerie. */
  private bestFam = '';
  /** Fenêtre du forgemage (maquette « Forgemagie ») : onglet, objet choisi, journal des essais, mode « viser ». */
  private forge = etatForge();

  constructor(private world: World) {
    const style = document.createElement('style'); style.textContent = DOF_CSS + MENU_CSS + ALM_CSS + SOCIAL_CSS + CSS + ICON_CSS + BUTIN_CSS + FORGE_CSS + CODEX_CSS + LADDER_CSS + TRESOR_CSS + IDOLES_CSS + ELEVAGE_CSS + ARENE_CSS + PANOPLIE_CSS + CARNET_CSS + HDV_CSS; document.head.appendChild(style);
    this.root = document.createElement('div'); this.root.className = 'dw'; document.body.appendChild(this.root);
    this.lacherPose = brancherPoseAuToucher(this.root, t => this.onDire?.(t));
    // « Tchat : » 6A : le mousedown garde le champ du tchat actif ; le clic qui suit ne fait rien d'autre (pas de cadenas)
    this.root.addEventListener('mousedown', e => {
      const it = this.tipItem;
      this.lienPris = !!(it && (e.ctrlKey || e.metaKey) && this.lienObjet?.(it, ITEMS.equipment[it.id]?.name ?? 'Objet'));
      if (this.lienPris) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    this.root.addEventListener('click', e => { if (this.lienPris) { this.lienPris = false; e.preventDefault(); e.stopPropagation(); } }, true);
    this.tip = document.createElement('div'); this.tip.className = 'tip'; this.tip.style.display = 'none'; this.root.appendChild(this.tip);
    window.addEventListener('keydown', this.captureTouche, true);
    window.addEventListener('keydown', this.majTip); window.addEventListener('keyup', this.majTip); window.addEventListener('blur', this.majTip);
    // fenêtre Social : suit le groupe (arrivées, départs, vie des membres)
    this.finCoop = Coop.ecouter(() => { if (this.ouverte === 'social') this.refresh(); });
    // (pas pendant qu'on tape un nom dans la fenêtre : le champ garderait sinon ni le texte ni le curseur)
    this.finEnLigne = EnLigne.ecouter(() => { const a = document.activeElement; if (this.ouverte === 'social' && !(a instanceof HTMLInputElement && a.type === 'text' && this.win?.contains(a))) this.refresh(); });
    this.minuteSocial = window.setInterval(() => { if (this.ouverte === 'social') tickSocial(this.win!, this.ctxSocial()); }, 1000);
  }
  private finCoop: () => void;
  private finEnLigne: () => void;
  private minuteSocial: number;
  /** Fenêtre Social : emplacement du perso joué (-1 : aucun) et partie de test, posés par la scène. */
  socialSlot = -1;
  socialTest = false;
  private ctxSocial() { return { world: this.world, slot: this.socialSlot, test: this.socialTest, fermer: () => this.close(), refaire: () => this.refresh() }; }
  /** Enutrof (interface du coffre 2C) : bouton « Ouvrir » de la fenêtre du coffre, branché par la scène sur la touche du coffre. */
  onOuvrirTresor: () => void = () => {};
  /** Carnet des Fêlures : « Voir sur la carte » (la carte M s'ouvre sur le but du chapitre). */
  onCarteQuete: () => void = () => {};
  private tresorSig = '';
  private tresorGlisse = false;
  /** À chaque image : la fenêtre du coffre se redessine quand ce qu'elle montre change (pas pendant un glisser-déposer). */
  majTresor() {
    if (this.ouverte !== 'tresor' || this.tresorGlisse) return;
    if (!this.world.player.cls.coffre) { this.close(false); return; }
    if (signatureTresor(this.world) !== this.tresorSig) this.render();
  }
  /** Fenêtre du coffre au trésor de l'Enutrof (src/render/tresorVue.ts). */
  // --- Boutique Ogrines (« Apparats : » 9-17 ; refaite selon « Boutique : 1A 2A 3A+3B 4A+4B 5A 6A+6B 7A 8A 9A+9B 10A ») ----------
  // 1A : onglets en haut, perso à gauche, vignettes au centre, fiche de l'article à droite. Classes « bk- » (les .tab/.tabs du jeu sont pris).
  private renderBoutique() {
    const w = this.win!, W = this.world, p = W.players[0], B = Compte.boutique, enLigne = Compte.enLigne && !!B, A = BOUTIQUE_OGRINES.articles;
    const jour = W.opts.aujourdhui ?? '', vit = vitrine(jour), fete = feteDuJour(jour), e = escB, bq = this.bq, solde = enLigne ? B!.solde : 0;
    const og = (n: number, cls = '') => `<span class="bk-og ${cls}">${n.toLocaleString('fr-FR')}<img src="assets/ui/ogrine.png" alt="Ogrines"></span>`;
    const styleDe = (a: ArticleOgrines) => { const [so, sid] = (a.style ?? ':').split(':'); return { so: so as SorteStyle, sid, d: STYLE[so as SorteStyle]?.find(x => x.id === sid) }; };
    const aMoi = (id: string) => { const a = A[id]; if (!a || a.cat === 'service') return false; if (a.meubles != null) return !!B?.achats.includes(id) || raresDuTheme(a.meubles).every(x => W.coffre.meubles?.includes(x)); if (a.style) { const s = styleDe(a); return W.aLeStyle(s.so, s.sid); } if (a.monture) return !!B?.achats.includes(id) || p.ecurie.apparences.includes(a.monture); return !!B?.achats.includes(id) || (a.apparats ?? []).every(x => p.apparats.includes(x)); };
    const nomArt = (id: string) => { const a = A[id]; if (a.nom) return a.nom; if (a.service) return BOUTIQUE_OGRINES.services[a.service].nom; if (a.style) return styleDe(a).d?.nom ?? id; return APPARATS.objets[a.apparats![0]]?.name ?? id; };
    const SOUS: Record<string, string> = { meuble: 'Meubles du Havre-Sac', chapeau: 'Coiffe d\'apparat', cape: 'Cape d\'apparat', familier: 'Familier d\'apparat', costume: 'Costume complet', service: 'Potion', style: 'Style', monture: 'Apparence de monture' };
    const sousTitre = (id: string) => { const a = A[id]; if (a.style) return { aureoles: 'Auréole', zaaps: 'Effet de Zaap', ornements: 'Ornement de nom' }[styleDe(a).so] ?? 'Style'; return SOUS[a.cat] ?? ''; };
    const RANG: Record<string, number> = { rare: 0, epique: 1, legendaire: 2 };
    const rarete = (id: string) => { const a = A[id]; return a.apparats?.length === 1 ? rareteApparat(a.apparats[0]) as string : a.cat === 'costume' ? 'legendaire' : a.prix >= 500 ? 'epique' : 'rare'; };
    const icone = (a: ArticleOgrines, grand = false) => {
      if (a.meubles != null) { const r = raresDuTheme(a.meubles)[0]; return `<img class="bk-pot" style="object-fit:contain" src="${r ? v(`assets/sprites/meubles/${MEUBLES[r].gfx}.webp`) : ''}" alt="">`; }
      if (a.monture) { const t = RACES[a.monture]?.teinte ?? [0], h = (x: number) => `#${(x & 0xffffff).toString(16).padStart(6, '0')}`;
        return `<span class="bk-halo ${grand ? 'g' : ''}" style="background:conic-gradient(${h(t[0])} 0 50%,${h(t[1] || t[0])} 0 75%,${h(t[3] || t[2] || t[0])} 0)"></span>`; }
      if (a.apparats) return `<span class="bk-ics ${a.apparats.length > 1 ? 'n' : ''}">${a.apparats.map(apparatHtml).join('')}</span>`;
      if (a.style) { const { so, sid, d } = styleDe(a);
        return so === 'ornements' ? `<b class="bk-orn" style="color:${d?.couleur}">${e(nomOrne('', sid).trim())}</b>` : `<span class="bk-halo ${grand ? 'g' : ''}" style="background:radial-gradient(${d?.c2}, ${d?.c} 55%, transparent 72%);box-shadow:0 0 14px ${d?.c}"></span>`; }
      return '<img class="bk-pot" src="assets/ui/inv/tab_consumables.png" alt="">';
    };
    const prixDe = (id: string) => prixOgrines(id, jour);
    const vignette = (id: string) => { const a = A[id], pr = prixDe(id), promo = vit.promo === id && pr != null && pr < a.prix, moi = aMoi(id);
      const bas = moi ? '<span class="bk-a">Sur ton compte</span>' : pr == null ? '<small>Pendant sa fête</small>' : `${promo ? `<s>${a.prix}</s>` : ''}${og(pr, enLigne && solde >= pr ? '' : 'off')}`;
      return `<div class="bk-v r-${rarete(id)} ${bq.choisi === id ? 'sel' : ''} ${moi ? 'moi' : ''}" data-bkv="${id}" tabindex="0">${icone(a)}<b>${e(nomArt(id))}</b><span class="bk-p">${bas}</span></div>`; };
    const comment = `<div class="bk-gagner"><b>Comment gagner des Ogrines ?</b><span>Les Ogrines ne s'achètent pas. Elles viennent des <b>codes cadeaux</b> (Options › Compte) et des <b>événements du Discord</b> : lives, concours, fêtes.${enLigne ? '' : ' Connecte-toi avec Discord à l\'accueil et passe en mode « En ligne » pour les recevoir.'}</span></div>`;
    const ONGLETS: [string, string][] = [['accueil', 'Accueil'], ['chapeau', 'Coiffes'], ['cape', 'Capes'], ['familier', 'Familiers'], ['costume', 'Costumes'], ['style', 'Style'], ...(p.v06 ? [['meuble', 'Meubles']] as [string, string][] : []), ...(p.v07 ? [['monture', 'Montures']] as [string, string][] : []), ['service', 'Services'], ['abonnements', 'Abonnements']];
    const abo = B?.abonnement && B.abonnement.fin > Date.now() ? B.abonnement : null, P = BOUTIQUE_OGRINES.abonnement;
    const finAbo = abo ? new Date(abo.fin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '';
    let centre = '';
    if (bq.onglet === 'accueil') {
      // 2A : la promo de la semaine, 5 mises en avant, bandeau d'abonnement, articles de fête
      const pr = vit.promo, ap = A[pr], prix = prixDe(pr) ?? ap.prix, fetes = fete ? Object.keys(A).filter(id => A[id].fete === fete) : [];
      centre = `<div class="bk-promo r-${rarete(pr)}" data-bkv="${pr}">${icone(ap, true)}<div><small>Promotion de la semaine, jusqu'à lundi</small><b>${e(nomArt(pr))}</b><span>${sousTitre(pr)}</span></div>
          <div class="bk-promo-p"><s>${ap.prix}</s><span class="bk-r">-${Math.round(BOUTIQUE_OGRINES.semaine.promo * 100)} %</span>${og(prix)}</div></div>
        <div class="bk-t">Mises en avant</div><div class="bk-grille">${vit.avant.slice(1).map(vignette).join('')}</div>
        ${fetes.length ? `<div class="bk-t">Fête en cours · en vente jusqu'à la fin de la fête</div><div class="bk-grille">${fetes.slice(0, 8).map(vignette).join('')}</div>` : ''}
        <div class="bk-bandeau" data-bko="abonnements"><b>${abo ? `Abonnement ${P.paliers[abo.palier].nom}` : 'Abonnements'}</b><span>${abo ? abo.vie ? 'à vie' : `en cours jusqu'au ${finAbo}` : `Aventurier, Héros, Légende : XP, butin, confort et style pour 30 jours${enLigne && !B?.essai ? ` · ${P.essai.jours} jours offerts pour essayer` : ''}`}</span><i>Voir ›</i></div>
        ${solde < 300 ? comment : ''}`;
    } else if (bq.onglet === 'abonnements') {
      // 8A : trois colonnes ; 16D essai ; 17B apparat du mois
      const ra = rangAbo(abo?.palier), dm = apparatDuMois(jour.slice(0, 7)), dmPris = !!B?.apparats.includes(dm);
      const col = (k: Palier) => { const d = P.paliers[k], r = rangAbo(k);
        const action = !enLigne ? '<small>En ligne seulement</small>' : r < ra ? '<small>Après ton abonnement en cours</small>'
          : `<span class="bk-btn ${solde >= d.prix || r > ra ? '' : 'off'}" data-bkab="${k}">${r === ra ? 'Prolonger 30 jours' : ra ? `Passer à ${d.nom}` : 'S\'abonner'}</span>`;
        return `<div class="bk-abo ${abo?.palier === k ? 'on' : ''}" style="--c:${d.couleur}"><h3>${d.nom}</h3><div class="bk-abo-p">${og(d.prix)}<small>/ 30 jours</small></div><ul>${texteAvantages(k).map(t => `<li>${e(t)}</li>`).join('')}</ul>${abo?.palier === k ? `<small class="bk-a">En cours jusqu'au ${finAbo}</small>` : ''}${action}</div>`; };
      centre = `<div class="bk-note">Chaque palier donne tout ce du dessous. Le jeu reste entier et gratuit sans abonnement. Passer à un palier plus haut reprend les jours restants.</div>
        <div class="bk-abos">${PALIERS_ABO.map(col).join('')}</div>
        ${enLigne && !B?.essai && !abo ? `<div class="bk-bandeau"><b>${P.essai.jours} jours offerts</b><span>L'abonnement ${P.paliers[P.essai.palier].nom}, une fois par compte.</span><span class="bk-btn" data-bkessai>Essayer</span></div>` : ''}
        ${dm ? `<div class="bk-bandeau r-legendaire" data-bkv="m${dm}">${apparatHtml(dm)}<b>Apparat du mois</b><span>${e(APPARATS.objets[dm]?.name ?? dm)} · exclusif Héros et Légende, gardé pour toujours</span>${dmPris ? '<span class="bk-a">Sur ton compte</span>' : ra >= 2 ? '<span class="bk-btn" data-bkmois>Le prendre</span>' : ''}</div>` : ''}
        ${solde < 300 ? comment : ''}`;
    } else {
      // 6A + 6B : recherche, tri, rareté, masquer ce que j'ai ; 5A : grandes vignettes
      const q = bq.rech.trim().toLowerCase();
      let l = Object.keys(A).filter(id => A[id].cat === bq.onglet && enVente(id, jour) && (!q || nomArt(id).toLowerCase().includes(q)) && !(bq.cacher && aMoi(id)) && (!bq.raretes.length || bq.raretes.includes(rarete(id))));
      l = l.sort((x, y) => bq.tri === 'nom' ? nomArt(x).localeCompare(nomArt(y), 'fr') : bq.tri === 'rarete' ? RANG[rarete(y)] - RANG[rarete(x)] || nomArt(x).localeCompare(nomArt(y), 'fr') : (prixDe(x) ?? 0) - (prixDe(y) ?? 0) || nomArt(x).localeCompare(nomArt(y), 'fr'));
      const avecRarete = ['chapeau', 'cape', 'familier'].includes(bq.onglet);
      const services = bq.onglet === 'service' ? `<div class="bk-note">Tu as : ${Object.entries(BOUTIQUE_OGRINES.services).map(([k, d]) => `${e(d.nom)} × ${B?.services[k] ?? 0}`).join(' · ')}. Elles s'utilisent à l'accueil, dans Mes personnages.</div>` : '';
      centre = `${services}<div class="bk-filtre"><input type="search" placeholder="Rechercher" value="${e(bq.rech)}" data-bkr aria-label="Rechercher">
          <select data-bktri aria-label="Trier"><option value="prix" ${bq.tri === 'prix' ? 'selected' : ''}>Prix</option><option value="rarete" ${bq.tri === 'rarete' ? 'selected' : ''}>Rareté</option><option value="nom" ${bq.tri === 'nom' ? 'selected' : ''}>Nom</option></select>
          ${avecRarete ? ['rare', 'epique', 'legendaire'].map(r => `<span class="bk-pas r-${r} ${bq.raretes.includes(r) ? 'on' : ''}" data-bkra="${r}">${RARITY_NAMES[r as Rarity]}</span>`).join('') : ''}
          <label class="bk-ck"><input type="checkbox" data-bkc ${bq.cacher ? 'checked' : ''}> Masquer ce que j'ai</label><span class="bk-n">${l.length} article${l.length > 1 ? 's' : ''}</span></div>
        <div class="bk-grille">${l.slice(0, bq.max).map(vignette).join('') || '<div class="bk-note">Aucun article.</div>'}</div>${l.length > bq.max ? '<div class="bk-plus"><span class="bk-btn g" data-bkplus>Afficher plus</span></div>' : ''}`;
    }
    // 3A : fiche de l'article choisi
    const c = bq.choisi && A[bq.choisi] ? bq.choisi : null;
    let fiche = `<div class="bk-vide">Clique sur un article pour voir sa fiche et l'essayer sur ton perso.</div>`;
    if (c) {
      const a = A[c], pr = prixDe(c), moi = aMoi(c), r = rarete(c);
      const contenu = a.cat === 'costume' ? `<div class="bk-cont">${a.apparats!.map(id => `<span>${apparatHtml(id)}${e(APPARATS.objets[id]?.name ?? id)}</span>`).join('')}</div><small>Prix des pièces : ${a.apparats!.reduce((n, id) => n + (A[`a${id}`]?.prix ?? 0), 0)}</small>` : '';
      const texte = a.meubles != null ? `Les ${raresDuTheme(a.meubles).length} meubles rares de ce thème, à poser dans ton Havre-Sac (touche ${Touches.nomAction('deco')} chez toi), pour tout le compte. Ils tombent aussi, un par un, des coffres de donjon et des succès.` : a.monture ? `Les couleurs de la race « ${RACES[a.monture]?.nom ?? '?'} » pour toutes tes montures, sans changer leurs bonus. Pour tout le compte : à poser dans la fenêtre des montures.` : a.service ? BOUTIQUE_OGRINES.services[a.service].texte : a.style ? (styleDe(a).d?.texte ?? `Autour de ton nom : ${nomOrne(p.nom || 'Ton nom', styleDe(a).sid)}`) : 'Pour tout le compte : chaque perso le porte par-dessus son équipement, sans changer ses caractéristiques.';
      const bouton = moi ? '<span class="bk-a">Déjà sur ton compte</span>' : pr == null ? `<small>En vente pendant sa fête</small>` : !enLigne ? '<span class="bk-btn off">En ligne seulement</span>'
        : solde < pr ? `<span class="bk-btn off">Il manque ${(pr - solde).toLocaleString('fr-FR')} Ogrines</span>` : '<span class="bk-btn v" data-bkacheter>Acheter</span>';
      fiche = `<div class="bk-big r-${r}">${icone(a, true)}</div><b class="bk-nom">${e(nomArt(c))}</b><span class="bk-rar r-${r}">${a.apparats ? `${RARITY_NAMES[r as Rarity] ?? ''} · ` : ''}${sousTitre(c)}</span>
        <p>${e(texte)}</p>${contenu}${pr != null ? `<div class="bk-prix">${vit.promo === c && pr < a.prix ? `<s>${a.prix}</s>` : ''}${og(pr)}</div>` : ''}${bouton}${a.service ? `<small>Tu en as ${B?.services[a.service] ?? 0}</small>` : ''}`;
    }
    // 4A + 4B : essais posés au clic, cumulés par emplacement
    const essais = Object.values(bq.essais);
    const objets = objetsPortes(p.equipment, { ...p.apparat, ...bq.essais } as typeof p.apparat);
    const modale = bq.confirme && A[bq.confirme] ? `<div class="bk-modale"><div><b>Acheter ${e(nomArt(bq.confirme))} ?</b><span>Pour ${og(prixDe(bq.confirme) ?? 0)}. Il te restera ${(solde - (prixDe(bq.confirme) ?? 0)).toLocaleString('fr-FR')} Ogrines.</span><div><span class="bk-btn g" data-bknon>Annuler</span><span class="bk-btn v" data-bkoui>Acheter</span></div></div></div>`
      : bq.confirme.startsWith('abo:') ? (() => { const k = bq.confirme.slice(4) as Palier, d = P.paliers[k]; return `<div class="bk-modale"><div><b>Abonnement ${d.nom} ?</b><span>30 jours pour ${og(d.prix)}${abo && abo.palier !== k ? ' (moins les jours restants de ton abonnement)' : ''}.</span><div><span class="bk-btn g" data-bknon>Annuler</span><span class="bk-btn v" data-bkoui>Confirmer</span></div></div></div>`; })() : '';
    w.innerHTML = `${this.title('Boutique', 'shop')}<div class="bk">
      <div class="bk-haut"><div class="bk-tabs">${ONGLETS.map(([k, n]) => `<span class="${bq.onglet === k ? 'on' : ''}" data-bko="${k}">${n}</span>`).join('')}</div>
        <div class="bk-solde">${bq.msg ? `<span class="bk-msg">${e(bq.msg)}</span>` : ''}<img src="assets/ui/ogrine.png" alt="">${enLigne ? solde.toLocaleString('fr-FR') : '—'}</div></div>
      <div class="bk-corps ${bq.onglet === 'abonnements' ? 'large' : ''}">
        <div class="bk-perso">${this.perso ? this.canevas('', objets) : ''}<small>${essais.length ? `Essai : ${essais.map(id => e(APPARATS.objets[id]?.name ?? id)).join(', ')}` : 'Clique sur un article pour l\'essayer'}</small>${essais.length ? '<span class="bk-btn g" data-bkretirer>Retirer les essais</span>' : ''}</div>
        <div class="bk-centre">${centre}</div>
        ${bq.onglet === 'abonnements' ? '' : `<div class="bk-fiche">${fiche}</div>`}
      </div>${modale}</div>`;
    const re = () => this.render();
    w.querySelectorAll<HTMLElement>('[data-bko]').forEach(x => x.addEventListener('click', () => { bq.onglet = x.dataset.bko!; bq.max = 48; bq.msg = ''; bq.raretes = []; re(); }));
    w.querySelectorAll<HTMLElement>('[data-bkv]').forEach(x => x.addEventListener('click', () => {
      const k = x.dataset.bkv!;
      if (k.startsWith('m')) { const id = k.slice(1), s = APPARATS.objets[id]?.slot; if (s) bq.essais[s] = id; re(); return; }
      bq.choisi = k;
      for (const id of A[k]?.apparats ?? []) { const s = APPARATS.objets[id]?.slot; if (s) bq.essais[s] = id; }
      re();
    }));
    w.querySelector('[data-bkretirer]')?.addEventListener('click', () => { bq.essais = {}; re(); });
    const fin = (r: { erreur: string } | { apparat?: string }, ok: string) => { bq.confirme = ''; bq.msg = 'erreur' in r ? r.erreur : ok; if (!('erreur' in r)) Son.jouer(MANIFESTE.ui.ok, 'interface'); re(); };
    w.querySelector('[data-bkacheter]')?.addEventListener('click', () => { if (c) { bq.confirme = c; re(); } });
    w.querySelectorAll<HTMLElement>('[data-bkab]').forEach(x => x.addEventListener('click', () => { if (!x.classList.contains('off')) { bq.confirme = `abo:${x.dataset.bkab}`; re(); } }));
    w.querySelector('[data-bknon]')?.addEventListener('click', () => { bq.confirme = ''; re(); });
    w.querySelector('[data-bkoui]')?.addEventListener('click', async () => {
      const k = bq.confirme;
      if (k.startsWith('abo:')) { const pl = k.slice(4) as Palier; fin(await Compte.boutiqueAppel('abonnement', { palier: pl }), `Abonnement ${P.paliers[pl].nom} actif.`); }
      else fin(await Compte.boutiqueAppel('acheter', { article: k, prix: prixDe(k) }), `${nomArt(k)} : sur ton compte, pour tous tes persos.`);
    });
    w.querySelector('[data-bkessai]')?.addEventListener('click', async () => fin(await Compte.boutiqueAppel('essai'), 'Essai lancé : profite bien !'));
    w.querySelector('[data-bkmois]')?.addEventListener('click', async () => fin(await Compte.boutiqueAppel('mois'), 'Apparat du mois ajouté à ta collection.'));
    w.querySelector('[data-bkplus]')?.addEventListener('click', () => { bq.max += 48; re(); });
    w.querySelector('[data-bkc]')?.addEventListener('change', ev => { bq.cacher = (ev.target as HTMLInputElement).checked; re(); });
    w.querySelector<HTMLSelectElement>('[data-bktri]')?.addEventListener('change', ev => { bq.tri = (ev.target as HTMLSelectElement).value as typeof bq.tri; re(); });
    w.querySelectorAll<HTMLElement>('[data-bkra]').forEach(x => x.addEventListener('click', () => { const r = x.dataset.bkra!; bq.raretes = bq.raretes.includes(r) ? bq.raretes.filter(y => y !== r) : [...bq.raretes, r]; re(); }));
    const ch = w.querySelector<HTMLInputElement>('[data-bkr]');
    ch?.addEventListener('keydown', ev => ev.stopPropagation());
    ch?.addEventListener('input', () => { bq.rech = ch.value; bq.max = 48; re(); const n = this.win?.querySelector<HTMLInputElement>('[data-bkr]'); n?.focus(); n?.setSelectionRange(n.value.length, n.value.length); });
  }
  private renderTresor() {
    const w = this.win!, wo = this.world;
    if (!wo.player.cls.coffre) { w.innerHTML = this.title('Coffre au trésor', 'inventory'); return; }
    this.tresorSig = signatureTresor(wo);
    w.innerHTML = tresorHtml(wo, this.title('Coffre au trésor', 'inventory'));
    const donner = (uid: number) => { this.hideTip(); if (wo.donnerAuCoffre(uid)) { Son.jouer(MANIFESTE.ui.ok, 'interface', { cle: 'clic', ecart: 0.05 }); this.changed(); } };
    const gueule = w.querySelector<HTMLElement>('[data-gueule]')!;
    w.querySelectorAll<HTMLElement>('[data-du]').forEach(e => {
      const it = objetTresor(wo, +e.dataset.du!);
      if (!it) return;
      e.addEventListener('mouseenter', ev => this.showTip(it, ev, false));
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
      e.addEventListener('click', ev => { if (ev.shiftKey && !it.cadenas) donner(it.uid); });   // 4B : Maj + clic, comme dans le sac
      e.addEventListener('dragstart', ev => { this.tresorGlisse = true; this.hideTip(); ev.dataTransfer?.setData('text/plain', String(it.uid)); });
      e.addEventListener('dragend', () => { this.tresorGlisse = false; gueule.classList.remove('sur'); });
    });
    // 4A : glisser un objet sur la gueule du coffre
    gueule.addEventListener('dragover', ev => { ev.preventDefault(); gueule.classList.add('sur'); });
    gueule.addEventListener('dragleave', () => gueule.classList.remove('sur'));
    gueule.addEventListener('drop', ev => { ev.preventDefault(); this.tresorGlisse = false; const uid = Number(ev.dataTransfer?.getData('text/plain')); if (uid) donner(uid); });
    // 4C : tout donner
    w.querySelector('[data-tout]')?.addEventListener('click', () => { if (wo.donnerToutAuCoffre()) this.changed(); });
    // 2C : ouvrir le coffre (il s'ouvre en jeu, la fenêtre se ferme pour voir le butin jaillir)
    w.querySelector('[data-ouvrir]')?.addEventListener('click', () => { this.onOuvrirTresor(); this.close(false); });
  }
  /** Idoles (maquette 0.6, 17-18) : fabriquer chez le Bricoleur, activer, jeux enregistrés. */
  private idolesMsg = '';
  private renderIdoles() {
    const w = this.win!;
    if (!this.world.player.v06) { this.close(false); return; }
    w.innerHTML = idolesHtml(this.world, this.title('Idoles', 'bestiary'), this.idolesMsg);
    this.idolesMsg = '';
    brancherIdoles(w, this.world, msg => { this.idolesMsg = msg ?? ''; this.changed(); });
  }
  /** 0.7 (Élevage 8A) : montures, enclos, croisements, expéditions. */
  private elevageEtat = etatElevageVide();
  /** « Enclos : 2C » : ouvre la fenêtre sur une monture (clic dans l'enclos du Havre-Sac). */
  ouvrirElevage(uid?: number) {
    if (uid) { this.elevageEtat.sel = uid; this.elevageEtat.onglet = 'ecurie'; }
    this.show('elevage');
  }
  private renderElevage() {
    const w = this.win!;
    if (!this.world.player.v07) { this.close(false); return; }
    if (this.world.player.ecurie.nouvelles) this.world.elevage({ k: 'lu' });   // « Enclos : 6C » : la pastille du bouton s'efface
    w.innerHTML = elevageHtml(this.world, this.title('Montures et élevage', 'mount'), this.elevageEtat);
    this.elevageEtat.msg = '';
    brancherElevage(w, this.world, this.elevageEtat, () => this.changed());
  }
  /** Arène des âmes (« Arène : » 3A-3D) : fenêtre de la Gardienne et du Gardien de l'arène. */
  private areneVue = etatAreneVide();
  private renderArene() {
    const w = this.win!;
    w.innerHTML = areneHtml(this.world, this.title('Arène des âmes', 'bestiary'), this.areneVue);
    this.areneVue.msg = '';
    brancherArene(w, this.world, this.areneVue, () => this.changed(), () => this.show('idoles'), () => this.close());
  }
  /** Le Carnet des Fêlures (maquette Campagne 1A, touche W). */
  private carnetVue: EtatCarnet = { acte: null, confirmer: null };
  private renderCampagne() {
    const w = this.win!, Q = this.world.quetes;
    if (!Q?.campagneOuverte) { this.close(false); return; }
    w.innerHTML = carnetHtml(this.world, this.title('Le Carnet des Fêlures', 'campagne'), this.carnetVue);
    brancherCarnet(w, this.world, this.carnetVue, () => this.changed(), () => { this.close(false); this.onCarteQuete(); });
  }
  private renderSocial() { rendreSocial(this.win!, this.title('Social', 'social'), this.ctxSocial()); }
  /** Classement (maquette « Ladder : » 1B) : centré sur le perso joué, ouvert sur « Autour de moi ». */
  private ladder = new VueLadder(true);
  private renderLadder() {
    const w = this.win!;
    w.innerHTML = `${this.title('Classement', 'ladder')}<div class="lad" data-ladder></div>`;
    const el = w.querySelector<HTMLElement>('[data-ladder]')!;
    this.ladder.monId = this.socialSlot >= 0 ? idDuPerso(this.socialSlot) : '';
    el.innerHTML = this.ladder.html();
    this.ladder.brancher(el, () => { if (this.ouverte === 'ladder') this.refresh(); });
    if (!ladderCharge() || this.ladderVieux()) void chargerLadder(true).then(() => { if (this.ouverte === 'ladder') this.refresh(); });
  }
  /** Hôtel de Vente (« HDV : » 1D) : ouvert de partout ; la scène sauve le perso avant et après chaque geste (hdvSauver). */
  hdvSauver: () => Promise<void> = async () => {};
  readonly hdv = new VueHdv(() => ({ world: this.world, slot: this.socialSlot, miroir: () => Coop.miroir, sauver: () => this.hdvSauver(),
    refaire: () => { if (this.ouverte === 'hdv') this.refresh(); else this.onChange(); } }));
  private renderHdv() {
    const w = this.win!;
    w.innerHTML = `${this.title('Hôtel de Vente', 'hdv')}<div class="hdvc" data-hdv style="flex:1;min-height:0;display:flex;flex-direction:column">${this.hdv.html()}</div>`;
    this.hdv.brancher(w.querySelector<HTMLElement>('[data-hdv]')!);
  }
  private ladderLu = 0;
  /** Relu au plus une fois par minute pendant que la fenêtre est ouverte. */
  private ladderVieux() { const t = Date.now(); if (t - this.ladderLu < 60_000) return false; this.ladderLu = t; return true; }
  /** « Menus téléphone : » appelé après chaque dessin d'une fenêtre (render/menusTel.ts). */
  apresRendu: ((mode: Mode, w: HTMLElement) => void) | null = null;
  /** Diablofus Idle (« Idle menus : » 2C, 8-11) : sélecteur du héros et boutons d'Idle ajoutés à la fenêtre. */
  apresIdle: ((mode: Mode, w: HTMLElement) => void) | null = null;
  /** Diablofus Idle (2A) : les fenêtres montrent un autre héros (un monde vu par lui, render/idle/menus.ts). */
  voirPar(w: World) { this.world = w; this.refresh(); }
  /** Monstre dont le Bestiaire montre la fiche (ou null). */
  get monstreVu(): string | null { return this.mode === 'bestiaire' && this.bestVue === 'monstres' && !this.bestObjet && this.bestType ? this.bestType : null; }
  /** Redessine et sauve, comme après un clic (menusTel.ts). */
  changeTel() { this.changed(); }
  /** 9A : le sac montre seulement les objets de cet emplacement (toucher à nouveau : tout). */
  filtrerSac(kind: string) { this.kind = this.kind === kind ? '' : kind; this.tab = 'tout'; this.render(); }
  get open() { return !!this.win; }
  /** Fenêtre ouverte, pour la manette (render/manette.ts). */
  get fenetre(): HTMLElement | null { return this.win; }
  /** Fenêtre ouverte (ou null). */
  get ouverte(): Mode | null { return this.win ? this.mode : null; }
  /** Ouvre la fenêtre demandée, ou la ferme si c'est déjà elle. */
  private lacherPose: (() => void) | null = null;
  /** Petit message à montrer au joueur (toast du jeu). */
  onDire: ((t: string) => void) | null = null;
  toggle(mode: Mode = 'inv') { if (this.win && this.mode === mode) this.close(); else this.show(mode); }
  close(son = true) {
    this.lacherPose?.();
    if (this.win && son) Son.jouer(MANIFESTE.ui.fermer, 'interface', { cle: 'fenetre', ecart: 0.1 });   // 6B
    this.win?.remove(); this.win = null; this.ajusteur?.disconnect(); this.ajusteur = null; this.tip.style.display = 'none'; this.touchesVue = false; this.touchesEcoute = null; if (this.boutonEcoute != null) { this.boutonEcoute = null; capturerBouton(null); }
    this.root.style.zIndex = '';
    document.documentElement.classList.remove('fen-ouverte');
  }
  destroy() { document.documentElement.classList.remove('fen-ouverte'); this.root.remove(); window.removeEventListener('keydown', this.captureTouche, true); window.removeEventListener('resize', this.surResize);
    window.removeEventListener('keydown', this.majTip); window.removeEventListener('keyup', this.majTip); window.removeEventListener('blur', this.majTip); this.finCoop(); this.finEnLigne(); clearInterval(this.minuteSocial); }

  show(mode: Mode = 'inv') {
    this.close(false);
    Son.jouer(MANIFESTE.ui.ouvrir, 'interface', { cle: 'fenetre', ecart: 0.1 });   // 6B : ouverture, puis clic sur les boutons

    document.documentElement.classList.add('fen-ouverte');   // petit écran : le tchat replié ne passe plus par-dessus la fenêtre
    this.mode = mode;
    if (mode === 'garde') {
      this.garde = this.perso ? { tete: this.perso.app.tete, couleurs: [...this.perso.app.couleurs] } : null;
      if (this.perso && !this.fiche) fiches().then(f => { this.fiche = f[this.perso!.cle] ?? null; this.refresh(); }, () => {});
    }
    const w = document.createElement('div'); w.className = mode === 'guide' ? 'win opt guide' : `win ${mode === 'dofus' ? 'dofw' : mode}`;   // le Guide reprend la mise en page des Options
    w.addEventListener('contextmenu', e => e.preventDefault());
    w.addEventListener('pointerdown', e => e.stopPropagation());
    w.addEventListener('click', e => {
      const t = e.target as HTMLElement;
      if (t.closest('.btn,button')) Son.jouer(MANIFESTE.ui.ok, 'interface', { cle: 'clic', ecart: 0.05 });
      else if (t.closest('.it,[data-c],[data-tab],.tab,.lien')) Son.jouer(MANIFESTE.ui.onglet, 'interface', { cle: 'clic', ecart: 0.05 });
    });
    this.win = w; this.root.appendChild(w);
    this.ajuster();
    this.render();
    // petit écran (AYN Thor, ~850×480 px CSS) : la fenêtre rétrécit pour tenir entière dans l'écran au lieu d'être coupée
    this.ajusteur?.disconnect();
    this.ajusteur = new ResizeObserver(() => this.ajuster()); this.ajusteur.observe(w);
    if (mode === 'hdv') this.hdv.ouvrir();
  }
  private ajusteur: ResizeObserver | null = null;
  private surResize = (() => { const f = () => this.ajuster(); if (typeof window !== 'undefined') window.addEventListener('resize', f); return f; })();
  /** Échelle qui fait tenir la fenêtre ouverte dans l'écran (1 = taille normale ; jamais plus grande, jamais sous 0,5). */
  private ajuster() {
    // les fenêtres se mettent en page comme sur un écran d'au moins 720 px de haut (--vw / --vh remplacent vw / vh), puis rétrécissent d'autant
    const tel = document.documentElement.classList.contains('tel');   // « Menus téléphone : » la fenêtre prend tout l'écran, sans rétrécir
    const k = tel ? 1 : reculPetitEcran(), racine = document.documentElement.style;
    if (k < 1) { racine.setProperty('--vw', `${(innerWidth / k / 100).toFixed(2)}px`); racine.setProperty('--vh', `${(innerHeight / k / 100).toFixed(2)}px`); }
    else { racine.removeProperty('--vw'); racine.removeProperty('--vh'); }
    const w = this.win; if (!w) return;
    if (tel) { w.style.setProperty('--ajuste', '1'); return; }
    const e = Number(getComputedStyle(document.documentElement).getPropertyValue('--echelle')) || 1;
    const ow = w.offsetWidth * e * k, oh = w.offsetHeight * e * k;
    const a = ow && oh ? k * Math.max(0.5, Math.min(1, (innerWidth - 8) / ow, (innerHeight - 8) / oh)) : k;
    w.style.setProperty('--ajuste', a < 0.999 ? a.toFixed(3) : '1');
  }
  /** Redessine si la fenêtre est ouverte (après un ramassage, un niveau...). */
  refresh() { if (this.win) this.render(); }

  /** Fenêtre et onglet du dernier dessin : un redessin du même écran (cadenas, équiper...) garde la position de défilement. */
  private dessine = '';
  private render() {
    const ecran = `${this.mode}|${this.tab}|${this.kind}`, defil = this.win && this.dessine === ecran ? positionsDefilement(this.win) : null;
    this.dessine = ecran;
    this.renderEcran();
    if (defil) remettreDefilement(this.win!, defil);
  }
  private renderEcran() {
    if (this.mode === 'guide') this.renderGuide();
    else if (this.mode === 'car') this.renderCarac(); else if (this.mode === 'job') this.renderJob(); else if (this.mode === 'art') this.renderArt(); else if (this.mode === 'opt') this.renderOpt();
    else if (this.mode === 'sorts') this.renderSorts(); else if (this.mode === 'quetes') this.renderQuetes();
    else if (this.mode === 'succes') this.renderSucces(); else if (this.mode === 'emp') this.renderEmp(); else if (this.mode === 'zaap') this.renderZaap();
    else if (this.mode === 'garde') this.renderGarde(); else if (this.mode === 'bestiaire') this.renderBestiaire(); else if (this.mode === 'forge') this.renderForge(); else if (this.mode === 'coffre') this.renderCoffre(); else if (this.mode === 'almanax') this.renderAlmanax(); else if (this.mode === 'dofus') this.renderDofus(); else if (this.mode === 'menu') this.renderMenu(); else if (this.mode === 'social') this.renderSocial(); else if (this.mode === 'ladder') this.renderLadder(); else if (this.mode === 'tresor') this.renderTresor(); else if (this.mode === 'boutique') this.renderBoutique(); else if (this.mode === 'idoles') this.renderIdoles(); else if (this.mode === 'elevage') this.renderElevage(); else if (this.mode === 'campagne') this.renderCampagne(); else if (this.mode === 'arene') this.renderArene(); else if (this.mode === 'hdv') this.renderHdv(); else this.renderInv();
    this.win!.querySelector('[data-close]')!.addEventListener('click', () => this.close());
    this.apresRendu?.(this.mode, this.win!);   // « Menus téléphone : » render/menusTel.ts
    this.apresIdle?.(this.mode, this.win!);   // Diablofus Idle : render/idle/menus.ts
    this.imageVivant = -1; this.majPerso(this.tVivant);   // perso dessiné dès cette image (pas un canevas vide jusqu'à la suivante)
  }
  private title(name: string, icon: string) {
    return `<div class="ttl"><img src="assets/ui/menu/${icon}.png" alt="" style="object-fit:contain"><b>${name}</b><span class="x" data-close title="Fermer (Échap)"></span></div>`;
  }

  private renderInv() {
    const w = this.win!, p = this.world.player;
    const slot = (s: EquipSlot | null) => {
      if (!s) return '<div class="slot none"></div>';
      const it = p.equipment[s], d = it && ITEMS.equipment[it.id];
      return `<div class="slot ${d ? 'plein' : ''}" data-slot="${s}" title="${d ? '' : SLOT_NAMES[s]}" style="${it ? `box-shadow:inset 0 -3px 0 ${RARITY_COLORS[it.rarity]}` : `background-image:url(${D3}/tx_slot_${SLOT_D3[s]}.png)`}">${d ? iconHtml(d.icon) + pastillesFM(it) : ''}</div>`;
    };
    const { html, n } = this.cells();
    w.innerHTML = `${this.title('Inventaire', 'inventory')}
      <div class="body">
        <div class="left">
          <div class="perso">
            <div class="slots">${LEFT.map(slot).join('')}</div>
            <div class="stage"><div class="lv">${p.cls.name} · niveau ${p.level}</div>${p.v03 ? `<div class="prer"><span title="Préréglages : équipement, barre de sorts et variantes. Clic : mettre ; Maj + clic : enregistrer ce que tu portes">Préréglages</span>${p.prereglages.map((r, i) =>
            `<span class="btn ${r ? '' : 'vide'}" data-prer="${i}" title="${r ? `${r.nom} : clic pour le mettre, Maj + clic pour le remplacer` : 'Vide : Maj + clic (ou clic) pour enregistrer ce que tu portes'}">${i + 1}</span>`).join('')}<small data-prerm>${this.prerMsg}</small></div>` : ''}<img class="socle" src="assets/ui/socle.png" alt="">${this.perso ? this.canevas('who', objetsPortes(p.equipment, p.apparat)) : `<img class="who" src="${this.portrait}" alt="">`}${this.panoBtnHtml()}</div>
            <div class="slots">${RIGHT.map(slot).join('')}</div>
          </div>
          <div class="appa"><span title="Apparat : change seulement l'apparence. Clic : choisir ; clic droit : retirer, ou cacher l'objet porté">Apparence</span>${VISIBLES.map(([k, n]) => {
            const a = p.apparat[k], ic = a && a !== '0' ? apparatHtml(a) : '';
            return `<div class="slot ${a === '0' ? 'cache' : ''}" data-appa="${k}" title="${n} : ${a === '0' ? 'cachée' : a ? APPARATS.objets[a]?.name ?? '' : 'objet porté'}" style="${ic ? '' : `background-image:url(${D3}/tx_slot_${SLOT_D3[k]}.png)`}">${ic}</div>`; }).join('')}</div>
          ${p.v07 ? this.captureHtml() : ''}
          ${this.panoFenHtml()}
          <div class="dofus">${p.dofusPortes.map((id, i) => { const d = id && p.v03 ? PORTABLE(id) : null;
            return `<div class="slot ${d ? 'plein' : ''}" data-dofus="${i}" ${d ? '' : `title="${p.v03 ? (p.dofus.some(x => !p.dofusPortes.includes(x)) ? 'Clic : porter un de tes Dofus' : 'Dofus : gagnés par les quêtes du Gawdien du Dofus (Bastion)') : 'Dofus (plus tard)'}"`} style="${d ? '' : `background-image:url(${D3}/tx_slot_dofus.png)`}">${d ? iconHtml(d.icon) : ''}</div>`; }).join('')}</div>
        </div>
        <div class="right">
          <div class="tabs">${TABS.map(([k, ic, name]) => `<div class="tab ${this.tab === k ? 'on' : ''}" data-tab="${k}" title="${name}"><img src="${D3}/inventory_${TAB_D3[ic]}.png" alt=""></div>`).join('')}</div>
          <div class="list">
            <input placeholder="Rechercher..." value="${this.search.replace(/"/g, '&quot;')}" data-search>
            <div class="row2">
              <select data-sort>${SORTS.map(([k, v]) => `<option value="${k}" ${(this.sort || (manetteActive() ? 'meilleur' : '')) === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
              <select data-kind>${KINDS.map(([k, v]) => `<option value="${k}" ${this.kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
            </div>
            <div class="grid">${html}</div>
            <div class="foot"><span>Visible(s) : <b>${n}</b> · sac <b>${p.bag.length} / ${p.tailleSac}</b><br><span class="hint">${manetteActive() ? 'Manette : A fiche · X équiper · Y cadenas · LT défaire · B retour</span><span class="hint" hidden>' : ''}Clic droit : équiper / retirer · Ctrl + clic : cadenas${p.equipment.familier ? ' · Alt + clic : nourrir le familier' : ''}${p.cls.coffre ? ' · Maj + clic : donner un Rare ou un Épique au coffre' : ''}${rangAbo(p.abo) ? ' · Ctrl + Maj + clic : défaire (abonnement)' : ''}</span></span>
              <span class="k">${p.kamas.toLocaleString('fr-FR')} <img src="${INV}/kamas.png" alt="" title="Kamas"></span></div>
            <div class="foot"><span>Butin affiché au sol</span>
              <select data-filter style="width:auto">${['Tout', 'Rare et plus', 'Épique et plus'].map((n, i) => `<option value="${i}" ${p.lootFilter === i ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
            <div class="foot" title="Les objets ramassés sont défaits tout de suite : runes (et kamas sans l'Hôtel de Vente) dans le sac, une coiffe, cape ou bouclier inconnu rejoint ta collection. Jamais un objet meilleur que celui que tu portes, ni un objet sous cadenas (panoplies et Légendaires en ont un tout seuls, voir « Cadenas tout seul »)."><span>Défaire au ramassage</span>
              <select data-autodef style="width:auto">${([['', 'Jamais'], ['commun', 'Les Communs'], ['rare', 'Communs et Rares']] as const).map(([k, n]) => `<option value="${k}" ${(p.autoDefaire ?? '') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
            <div class="foot" title="Au ramassage, les objets de panoplie et les Légendaires (ou mieux) reçoivent un cadenas tout seuls, pour ne jamais les défaire par erreur. Ctrl + clic l'ôte."><span>Cadenas tout seul</span>
              <select data-cadauto style="width:auto"><option value="1" ${p.cadenasAuto ? 'selected' : ''}>Panoplies et Légendaires</option><option value="0" ${p.cadenasAuto ? '' : 'selected'}>Jamais</option></select></div>
          </div>
        </div>
      </div>`;
    w.querySelectorAll<HTMLElement>('[data-tab]').forEach(e => e.addEventListener('click', () => { this.tab = e.dataset.tab!; this.render(); }));
    // 13A+13D : préréglages ; refusé moins de 5 s après un coup reçu
    w.querySelectorAll<HTMLElement>('[data-prer]').forEach(e => e.addEventListener('click', ev => {
      const i = +e.dataset.prer!;
      if (ev.shiftKey || !p.prereglages[i]) { p.enregistrerPrereglage(i); this.prerMsg = `Préréglage ${i + 1} enregistré`; }
      else if (p.mettrePrereglage(i)) this.prerMsg = `${p.prereglages[i]!.nom} mis`;
      else this.prerMsg = p.attentePrereglage > 0 ? `Touché il y a moins de ${Player.PREREGLAGE_DELAI} s : attends ${Math.ceil(p.attentePrereglage)} s` : 'Impossible pour l\'instant';
      this.changed();
    }));
    w.querySelector<HTMLSelectElement>('[data-sort]')!.addEventListener('change', e => { this.sort = (e.target as HTMLSelectElement).value; this.render(); });
    w.querySelector<HTMLSelectElement>('[data-kind]')!.addEventListener('change', e => { this.kind = (e.target as HTMLSelectElement).value; this.render(); });
    w.querySelector<HTMLSelectElement>('[data-filter]')!.addEventListener('change', e => { p.lootFilter = +(e.target as HTMLSelectElement).value; this.render(); });
    w.querySelector<HTMLSelectElement>('[data-autodef]')!.addEventListener('change', e => { const v = (e.target as HTMLSelectElement).value; p.autoDefaire = v === 'commun' || v === 'rare' ? v : null; this.changed(); });
    w.querySelector<HTMLSelectElement>('[data-cadauto]')!.addEventListener('change', e => { p.cadenasAuto = (e.target as HTMLSelectElement).value === '1'; this.changed(); });
    w.querySelectorAll('select').forEach(s => s.addEventListener('keydown', e => e.stopPropagation()));
    const inp = w.querySelector<HTMLInputElement>('[data-search]')!;
    inp.addEventListener('input', () => { this.search = inp.value; this.render(); const m = this.win!.querySelector<HTMLInputElement>('[data-search]')!; m.focus(); m.setSelectionRange(m.value.length, m.value.length); });
    inp.addEventListener('keydown', e => e.stopPropagation());
    w.querySelectorAll<HTMLElement>('[data-slot]').forEach(e => {
      const s = e.dataset.slot as EquipSlot;
      e.addEventListener('mouseenter', ev => { const it = p.equipment[s]; if (it) this.showTip(it, ev, true); });
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
      e.addEventListener('contextmenu', () => { p.unequip(s); this.changed(); });
      e.addEventListener('dblclick', () => { p.unequip(s); this.changed(); });
    });
    this.lierDofus(w);
    this.lierCapture(w);
    // Case Apparence (5A) : clic = les apparats de cet emplacement ; clic droit = retirer l'apparat, sinon cacher / montrer l'objet porté
    w.querySelectorAll<HTMLElement>('[data-appa]').forEach(e => {
      const k = e.dataset.appa as Visible;
      e.addEventListener('click', () => { this.tab = 'apparat'; this.kind = k; this.render(); });
      e.addEventListener('contextmenu', () => { this.world.porterApparat(k, p.apparat[k] ? null : '0'); this.changed(); });
    });
    w.querySelectorAll<HTMLElement>('[data-app]').forEach(e => {
      const id = e.dataset.app!, d = APPARATS.objets[id];
      const porter = () => { this.world.porterApparat(d.slot, p.apparat[d.slot] === id ? null : id); this.changed(); };
      e.addEventListener('mouseenter', ev => { this.tip.innerHTML = `<h4>${d.name}</h4><div class="sub">${d.collection ? `${SLOT_NAMES[d.slot]} · apparence de ta collection` : `${d.slot === 'chapeau' ? 'Coiffe' : d.slot === 'cape' ? 'Cape' : 'Familier'} d'apparat`}</div>${porteur(id)}<div class="hint">Change seulement l'apparence. Clic droit : porter / retirer</div>`; this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
      e.addEventListener('contextmenu', porter); e.addEventListener('dblclick', porter);
    });
    w.querySelectorAll<HTMLElement>('[data-res]').forEach(e => {
      const id = e.dataset.res!, r = ITEMS.resources[id];
      const eat = () => { if (r.ame ? this.world.relacherAme(id) : r.rappel ? this.world.rappel(id) : r.deguisement ? this.world.boire(id) : this.world.utiliser(id)) { if (r.rappel || r.ame) this.close(); else this.changed(); } };
      const cap = p.v07 && objetCapture(id);   // « Montures : » 2A : clic droit = dans l'emplacement Capture
      if (cap) { const mettre = () => { this.world.elevage({ k: 'capture', id: p.ecurie.capture === id ? '' : id }); this.changed(); }; e.addEventListener('contextmenu', mettre); e.addEventListener('dblclick', mettre); }
      else
      e.addEventListener('mouseenter', ev => { this.tip.innerHTML = this.resTip(r, id); this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
      if (r.soin || r.rappel || r.deguisement || r.ame || sorteConso(id)) { e.addEventListener('contextmenu', eat); e.addEventListener('dblclick', eat); }
      else e.addEventListener('contextmenu', () => { this.hideTip(); this.recettesAvec(id); });
      e.addEventListener('click', ev => { if (ev.altKey && this.world.nourrirFamilier({ res: id, tout: ev.shiftKey })) { ev.preventDefault(); this.changed(); } });
    });
    this.brancherPano(w);
    w.querySelectorAll<HTMLElement>('[data-uid]').forEach(e => {
      const uid = +e.dataset.uid!, it = p.bag.find(b => b.uid === uid)!;
      const equip = () => { if (!p.equip(uid)) this.flash(e); this.changed(); };
      e.addEventListener('mouseenter', ev => this.showTip(it, ev, false));
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
      e.addEventListener('contextmenu', equip);
      e.addEventListener('dblclick', equip);
      e.addEventListener('click', ev => {
        if (ev.altKey) { ev.preventDefault(); if (this.world.nourrirFamilier({ uid })) this.changed(); else this.flash(e); }
        else if (ev.shiftKey && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); if (rangAbo(p.abo) && this.world.briserObjet(uid)) this.changed(); else this.flash(e); }   // « Apparats : » 17C : défaire partout
        else if (ev.shiftKey && p.cls.coffre) { ev.preventDefault(); if (this.world.donnerAuCoffre(uid)) this.changed(); else this.flash(e); }   // Enutrof 15C
        else if (ev.ctrlKey || ev.metaKey) { this.world.cadenas(uid); this.changed(); } });
    });
  }

  /** Fenêtre Caractéristiques façon Dofus 3 (maquette Caracs 7A, 2026-11-08) : Coût / Distribution (+ et ++) / Modificateur
   *  (base, objets, bonus), stats qui en découlent en bas, Détails pour le combat et les résistances, infobulle au survol (1A 2A+2C 5A). */
  private caracDetail = false;
  private caracPP: Stat | null = null;
  private renderCarac() {
    const w = this.win!, p = this.world.player, st = (k: Stat) => p.stat(k), r1 = (v: number) => Math.round(v * 10) / 10, C = `${D3}/caracs`;
    const ICONE: Record<string, string> = { vitalite: 'vitality', sagesse: 'wisdom', force: 'strength', intelligence: 'intelligence', chance: 'chance', agilite: 'agility' };
    const tips: Record<string, string> = {};
    const tipOf = (id: string, html: string) => { tips[id] = html; return `data-ctip="${id}"`; };
    const lignes = BASE_STATS.map(k => {
      const base = p.base[k] ?? 0, total = st(k), objets = (p.stats[k] ?? 0) - base, bonus = total - base - objets, cout = p.coutPoint(k), ok = p.points >= cout;
      const mod = (v: number, ic: string, t: string) => `<span class="${v ? '' : 'z'}">${v < 0 ? '-' : '+'} ${Math.abs(v)} <img src="${C}/btnIcon_${ic}.png" alt="" title="${t}"></span>`;
      const pp = this.caracPP === k ? `<div class="pp"><input type="number" min="1" max="${p.points}" value="${Math.max(1, Math.floor(p.points / cout))}" data-ppn="${k}" aria-label="Points à placer">
        <button type="button" data-ppmax="${k}">Max</button><button type="button" class="ok" data-ppok="${k}">OK</button></div>` : '';
      return `<div class="crow" ${tipOf(k, this.caracTip(k))}><div class="cnom"><span class="blason"><img src="${C}/tx_${ICONE[k]}.png" alt=""></span>${STAT_NAMES[k]}<b>${total}</b></div>
        <div class="ccout">${cout} <img src="${C}/characteristic.png" alt=""></div>
        <div class="cdist"><button type="button" data-plus="${k}" ${ok ? '' : 'disabled'} title="+1 (Maj : +10)"><img src="${C}/btnIcon_plus.png" alt=""></button><button type="button" data-pp="${k}" ${ok ? '' : 'disabled'} title="Placer plusieurs points"><img src="${C}/arrowTopDoubleLine.png" alt=""></button></div>
        <div class="cmod">${mod(base, 'character', 'Base (tes points)')}${mod(objets, 'sword', 'Objets (équipement, panoplie, familier)')}${mod(bonus, 'parchment', 'Bonus (effets passagers, Parangon plus tard)')}</div>${pp}</div>`;
    }).join('');
    const der = (ic: string, nom: string, v: string | number, tip: string) => `<span ${tipOf(`d_${nom}`, `<h4>${nom}</h4><div>${tip}</div>`)}><img src="${C}/tx_${ic}.png" alt="">${nom} <b>${v}</b></span>`;
    const chanceP = Math.floor(Math.max(0, st('chance')) / 10);
    const derivees = [
      der('lifePoints', 'Points de vie', `${Math.ceil(p.hp)} / ${p.maxHp}`, `${p.cls.hp} de base (${p.cls.name}) + 5 par niveau + Vitalité`),
      der('prospecting', 'Prospection', p.prospection, `Objets ${st('prospection')} + Chance / 10 (${chanceP}). +1 % de chances de butin par point, et un peu plus de raretés`),
      der('multiElement', 'Puissance', st('puissance'), '+1 % de dommages dans tous les éléments par point'),
      der('damage', 'Dommages', st('dommages'), 'Ajoutés à chaque coup, après les pourcentages'),
      der('heal', 'Soins', st('soins'), 'PV ajoutés à chaque soin reçu (potion, nourriture, monstre tué), après le bonus d\'Intelligence'),
      der('crit', 'Critique', `${Math.round(p.critChance * 100)} %`, `Chance de coup critique (${p.cls.name} : ${Math.round(p.cls.critChance * 100)} % de base), dommages ×${String(p.cls.critMult).replace('.', ',')}`),
      der('criticalDamage', 'Dommages critiques', st('dommagesCritiques'), 'Ajoutés à chaque coup critique'),
      der('initiative', 'Vitesse d\'attaque', `${(1 / p.attackInterval()).toFixed(2).replace('.', ',')} / s`, `Auto-attaques par seconde. % Vitesse d'attaque : ${st('vitesse')}`),
      der('actionPoints', 'PA', p.paMax, `Réserve qui paie les sorts, +${String(p.cls.pa.regen).replace('.', ',')} PA par seconde. +1 PA au niveau 100`),
      der('movementPoints', 'PM', p.pmMax, `Charges de déplacement rapide, une revient toutes les ${String(p.cls.pm.recharge).replace('.', ',')} s`),
      der('summonableCreaturesBoost', 'Invocations', invocationsMaxDe(p), `Nombre d'invocations en même temps : ${REGLES_BETES.invocationsBase} de base + ${Math.max(0, st('invocations'))} (objets et bonus). Une bête prend 1 à 3 places selon son rang ; s'il n'y a plus de place, la plus ancienne repart`),
    ].join('');
    const row = (label: string, v: number | string, tip: string) => `<div ${tipOf(`r_${label}`, `<h4>${label}</h4><div>${tip}</div>`)}><span>${label}</span><b>${v}</b></div>`;
    const detail = !this.caracDetail ? '' : `<div class="cdet">
        <div class="sub">Combat</div>
        <div class="stats">
          ${row('Initiative', p.initiative, 'Initiative + Force + Intelligence + Chance + Agilité. Le premier coup porté à un monstre fait +1 % par 10 points (jusqu\'à +50 %)')}
          ${row('Tacle', r1(p.tacle), 'Agilité / 10 + Tacle. Ralentit les monstres à ton contact (leur Fuite y résiste)')}
          ${row('Fuite', r1(p.fuite), 'Agilité / 10 + Fuite. Résiste au Tacle des monstres et réduit les ralentissements subis')}
          ${row('Retrait PA · PM', `${r1(p.retrait('PA'))} · ${r1(p.retrait('PM'))}`, 'Sagesse / 10 + Retrait. Chance que tes retraits de PA / PM passent l\'Esquive du monstre')}
          ${row('Esquive PA · PM', `${r1(p.esquive('PA'))} · ${r1(p.esquive('PM'))}`, 'Sagesse / 10 + Esquive. Chance d\'éviter les retraits de PA / PM des monstres')}
          ${row('Portée', st('portee'), '+1 case de portée par point pour les sorts à distance')}
          ${row('Réduction des recharges', `${Math.round(p.reductionRecharges * 100)} %`, `Raccourcit les recharges et le retour des charges des sorts (plafond ${REDUCTION_RECHARGES_MAX} %)`)}
          ${row('Dommages Poussée', st('dommagesPoussee'), 'S\'ajoutent aux coups qui repoussent')}
          ${row('Résistance Poussée · Critiques', `${st('resPoussee')} · ${st('resCritiques')}`, 'Sans effet pour l\'instant : les monstres ne font ni dommages de poussée ni coups critiques')}
          ${row('Pods', st('pods'), 'Pas encore de limite de poids')}
        </div>
        <div class="sub">Résistances (fixe · %)</div>
        <div class="stats">
          ${(['Terre', 'Feu', 'Eau', 'Air', 'Neutre'] as const).map(e => row(e, `${st(`red${e}` as Stat)} · ${st(`res${e}` as Stat)} %`, `Les dommages ${e} reçus perdent d'abord la résistance fixe, puis le pourcentage (50 % au plus)`)).join('')}
        </div></div>`;
    const xpF = Math.min(100, Math.round(p.xp / Math.max(1, p.xpNeeded) * 100));
    w.innerHTML = `${this.title('Caractéristiques', 'characteristic')}
      <div class="carac2">
        <div class="clv">Niveau ${p.level} <div class="cxp"><i style="width:${xpF}%"></i></div><small>${Math.floor(p.xp).toLocaleString('fr-FR')} / ${p.xpNeeded.toLocaleString('fr-FR')}</small></div>
        <div class="chead"><span>Caractéristique</span><span>Coût</span><span>Distribution</span><span>Modificateur</span></div>
        <div class="crows">${lignes}</div>
        <div class="cder">${derivees}</div>
        ${this.montureCaracHtml()}
        ${detail}
      </div>
      <div class="cpied">Points de caractéristiques <b>${p.points}</b><img src="${C}/characteristic.png" alt="">
        <button type="button" class="rst" data-reset title="Rendre tous les points (gratuit, hors donjon)"><img src="${C}/btnIcon_reset.png" alt=""></button>
        <button type="button" class="det ${this.caracDetail ? 'on' : ''}" data-det>Détails</button></div>`;
    w.querySelectorAll<HTMLElement>('[data-ctip]').forEach(e => {
      e.addEventListener('mouseenter', ev => { if ((ev.target as HTMLElement).closest('.pp')) return; this.tip.innerHTML = tips[e.dataset.ctip!]; this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mousemove', ev => { if ((ev.target as HTMLElement).closest('.pp')) { this.hideTip(); return; } this.tip.innerHTML = tips[e.dataset.ctip!]; this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mouseleave', () => this.hideTip());
    });
    w.querySelectorAll<HTMLElement>('[data-plus]').forEach(e => e.addEventListener('click', ev => {
      p.spendPoint(e.dataset.plus as Stat, ev.shiftKey ? 10 : 1); this.caracPP = null; this.changed();
    }));
    w.querySelectorAll<HTMLElement>('[data-pp]').forEach(e => e.addEventListener('click', () => {
      const k = e.dataset.pp as Stat; this.caracPP = this.caracPP === k ? null : k; this.hideTip(); this.render();
      w.querySelector<HTMLInputElement>('[data-ppn]')?.select();
    }));
    const placer = (k: Stat) => { const n = Math.floor(Number(w.querySelector<HTMLInputElement>('[data-ppn]')?.value) || 0); if (n > 0) p.spendPoint(k, n); this.caracPP = null; this.changed(); };
    w.querySelectorAll<HTMLElement>('[data-ppok]').forEach(e => e.addEventListener('click', () => placer(e.dataset.ppok as Stat)));
    w.querySelectorAll<HTMLElement>('[data-ppmax]').forEach(e => e.addEventListener('click', () => { p.spendPoint(e.dataset.ppmax as Stat, p.points); this.caracPP = null; this.changed(); }));
    w.querySelector<HTMLInputElement>('[data-ppn]')?.addEventListener('keydown', ev => {
      ev.stopPropagation();
      if (ev.key === 'Enter') placer(this.caracPP!); else if (ev.key === 'Escape') { this.caracPP = null; this.render(); }
    });
    w.querySelector('[data-reset]')?.addEventListener('click', () => { if (this.world.reinitialiserCaracs()) { this.caracPP = null; this.changed(); } });
    w.querySelector('[data-det]')?.addEventListener('click', () => { this.caracDetail = !this.caracDetail; this.render(); });
  }
  /** Infobulle d'une caractéristique de base : ce qu'elle donne maintenant, d'où elle vient, et ce que rapporte le prochain point (2A + 2C). */
  private caracTip(k: Stat): string {
    const p = this.world.player, v = p.stat(k), cout = p.coutPoint(k), base = p.base[k] ?? 0, objets = (p.stats[k] ?? 0) - base;
    const pct = (n: number) => `${n >= 0 ? '+' : ''}${n} %`, d10 = (n: number) => Math.floor(Math.max(0, n) / 10);
    const effets: Record<string, string[]> = {
      vitalite: [`+${v} points de vie`],
      sagesse: [`${pct(v)} d'XP gagnée`, `+${d10(v)} Retrait et +${d10(v)} Esquive PA · PM`],
      force: [`${pct(v)} de dommages Terre et Neutre (auto-attaques comprises)`, `+${v} Initiative`],
      intelligence: [`${pct(v)} de dommages Feu`, `${pct(v)} aux soins reçus`, `+${v} Initiative`],
      chance: [`${pct(v)} de dommages Eau`, `+${d10(v)} Prospection`, `+${v} Initiative`],
      agilite: [`${pct(v)} de dommages Air`, `+${d10(v)} Tacle et +${d10(v)} Fuite`, `+${Math.round(Math.min(10, Math.max(0, v) / 20))} % de vitesse de course (+1 % par 20, 10 % au plus)`, `+${v} Initiative`],
    };
    const suivant: Record<string, string> = {
      vitalite: '+1 point de vie', sagesse: '+1 % d\'XP', force: '+1 % de dommages Terre et Neutre', intelligence: '+1 % de dommages Feu et de soins',
      chance: '+1 % de dommages Eau', agilite: '+1 % de dommages Air',
    };
    const sorts = Object.values(p.cls.spells).filter(s => (k === 'force' && s.element === 'terre') || (k === 'intelligence' && s.element === 'feu')
      || (k === 'chance' && s.element === 'eau') || (k === 'agilite' && s.element === 'air')).map(s => s.name);
    return `<h4>${STAT_NAMES[k]} · ${v}</h4><div class="sub">Base ${base} · objets ${objets} · coût ${cout} point${cout > 1 ? 's' : ''} pour +1</div>
      ${(effets[k] ?? []).map(t => `<div>${t}</div>`).join('')}
      ${sorts.length ? `<div class="hint">Sorts concernés : ${[...new Set(sorts)].join(', ')}</div>` : ''}
      <div class="up" style="margin-top:6px">Prochain point : ${suivant[k]}${cout > 1 ? ` (coûte ${cout})` : ''}</div>
      ${k !== 'vitalite' && k !== 'sagesse' ? '<div class="hint">Coût officiel : 1 point jusqu\'à 100, puis 2, 3 et 4 par tranche de 100.</div>' : k === 'sagesse' ? '<div class="hint">Coût officiel : 3 points pour +1 Sagesse.</div>' : ''}`;
  }

  // --- Métiers (maquette Métiers UI, 2026-11-07) -------------------------------------------------------------------
  /** Fenêtre Métiers (J, 1A) : métiers à gauche, détail à droite (niveau, XP, prochain palier 2B), onglets Recettes / Récoltes (2A),
   *  recherche par recette ou ingrédient et filtres (7A+7B), épingle de suivi (9A), « Où le trouver » au survol des ingrédients (8B). */
  jobSel = '';
  private jobOnglet: 'recettes' | 'recoltes' = 'recettes';
  private jobRecherche = '';
  private jobFaisables = true;
  private jobMonNiveau = false;
  /** Fenêtre Artisanat (3A) : métier de l'atelier, recette choisie, quantité, recherche et filtre du livre. */
  artMetier = '';
  private artRecette = -1;
  private artQte = 1;
  private artRecherche = '';
  private artSeulement = false;
  /** 10B : ingrédient rare ajouté à la fabrication d'un équipement (Rare garanti). */
  private artRare: string | null = null;
  /** « Métiers : » 3B : ligne choisie qui sort à son maximum ; 2A + 2C : onglet « Travailler un objet » et objet choisi. */
  private artJet: string | null = null;
  private artOnglet: 'fab' | 'objet' = 'fab';
  private artMetiers: string[] = [];
  private artObjet = -1;
  /** « Montrer sur la carte » (8B, 11B) : ouvre la carte M avec ces cartes et points mis en évidence. */
  onCarte: (m: MarqueCarte) => void = () => {};

  /** Ouvre l'Artisanat d'un atelier (clic sur une machine). */
  /** liste : tous les métiers du poste (machine partagée, établi des artisans du Havre-Sac, « Métiers : » 9B). */
  artisanat(metier: string, liste: string[] = [metier]) {
    const p = this.world.player;
    this.artMetiers = liste.filter(m => p.v03 || !METIERS_FAB.includes(m));
    if (this.artMetiers.includes(this.artMetier)) metier = this.artMetier;
    this.choisirMetierArt(metier);
    this.show('art');
  }
  private choisirMetierArt(metier: string) {
    if (this.artMetier !== metier) { this.artMetier = metier; this.artRecette = -1; this.artQte = 1; this.artRecherche = ''; this.artJet = null; this.artOnglet = 'fab'; this.artObjet = -1; }
  }
  /** 12A : « Recettes qui l'utilisent » (clic droit sur une ressource du sac) : J filtré sur l'ingrédient. */
  recettesAvec(id: string) {
    const r = recettesAvec(ITEMS, id)[0], nom = ITEMS.resources[id]?.name ?? '';
    if (!r) return false;
    this.jobSel = r.metier; this.jobOnglet = 'recettes'; this.jobRecherche = nom; this.jobMonNiveau = false;
    this.show('job');
    return true;
  }

  private sources(id: string) {
    return sourcesDe(id, ITEMS, { monsterName: k => GAME_DATA.monsters[k]?.name, zones: Object.values(GAME_DATA.zones), recoltes: RECOLTES, boutiques: BOUTIQUES });
  }
  /** Bulle « Où le trouver » d'un ingrédient (8B) + « Sert à » (12B). */
  private ingTip(id: string, besoin?: number) {
    const r = ITEMS.resources[id], have = this.world.player.resources[id] ?? 0, s = this.sources(id), M = ITEMS.metiers ?? {};
    const l: string[] = [];
    if (s.recolte) l.push(`<b>Récolte</b> · ${RECOLTES.metiers[s.recolte.metier]?.nom ?? 'Puiser'}${s.recolte.metier ? ` niveau ${s.recolte.niveau}` : ''}${this.lieuxRecolte(id).length ? ` · ${this.lieuxRecolte(id).slice(0, 3).join(', ')}` : ''}`);
    for (const m of s.monstres.slice(0, 4)) l.push(`<b>Butin</b> · ${m.nom} (${n1(m.chance)} %)${m.chasse ? ', arme de chasse' : ''} · ${m.lieux.slice(0, 2).join(', ')}`);
    if (s.monstres.length > 4) l.push(`<span class="hint">+${s.monstres.length - 4} autres monstres</span>`);
    if (s.recette) l.push(`<b>Fabrication</b> · ${M[s.recette.metier]?.name ?? s.recette.metier} niveau ${s.recette.level}`);
    if (s.boutique) l.push(`<b>Boutique</b> · ${QUETES.pnj[s.boutique]?.nom ?? s.boutique}${(QUETES.pnj[s.boutique]?.zone ?? 'bastion') === 'bastion' ? ', au Bastion des Douze' : ', sur l\'île des Wabbits'}`);
    const sert = recettesAvec(ITEMS, id).map(x => produit(x.result)?.name).filter(Boolean);
    const ici = this.marquesDe(id);
    return `<h4>${r?.name ?? id}</h4><div class="sub">${besoin != null ? `<span class="${have >= besoin ? 'ok' : 'ko'}">${have} / ${besoin}</span> dans ton sac` : `${have} dans ton sac`}</div>
      <div class="ou"><div class="hd">Où le trouver</div>${l.length ? l.map(x => `<div>${x}</div>`).join('') : '<div class="hint">Pas encore dans le jeu.</div>'}</div>
      ${sert.length ? `<div class="ou"><div class="hd">Sert à</div><div>${sert.slice(0, 5).join(', ')}${sert.length > 5 ? '…' : ''}</div></div>` : ''}
      ${ici.tags.length || ici.points.length ? '<div class="hint">Clic : montrer sur la carte (M)</div>' : ''}`;
  }
  /** Sous-zones du monde actuel où pousse une ressource. */
  private lieuxRecolte(id: string) {
    const wg = this.world.worldGrid, sa = this.world.zone.open?.subareas ?? {}, n = new Set<string>();
    for (const r of this.world.recoltes) if (r.item === id) { const s = wg?.mapByTag(r.tag)?.sub; const nom = s != null ? sa[String(s)]?.name : undefined; if (nom) n.add(nom); }
    return [...n];
  }
  /** Cartes et points du monde actuel où trouver une ressource (récolte, monstres qui la lâchent, entrée des donjons). */
  private marquesDe(id: string): { tags: string[]; points: { x: number; y: number }[] } {
    const w = this.world, wg = w.worldGrid, open = w.zone.open;
    if (!wg || !open) return { tags: [], points: [] };
    const tags = new Set<string>(), points: { x: number; y: number }[] = [];
    for (const r of w.recoltes) if (r.item === id) tags.add(r.tag);
    const s = this.sources(id), subs = new Set<number>();
    for (const m of s.monstres) {
      for (const [k, sa] of Object.entries(open.subareas)) if (sa.monsters.includes(m.cle) || sa.elite === m.cle) subs.add(+k);
      for (const d of open.donjons ?? []) if (Object.values(d.salles).some(g => g.some(x => x.includes(m.cle)))) {
        const po = w.entreeDonjon(d.nom); if (po) points.push({ x: po.ends[0].x, y: po.ends[0].y });
      }
    }
    for (const m of wg.world.maps) if (!m.inside && subs.has(m.sub) && /^-?\d+_-?\d+$/.test(m.tag)) tags.add(m.tag);
    return { tags: [...tags], points };
  }
  private montrer(id: string) {
    const m = this.marquesDe(id), r = ITEMS.resources[id];
    if (!m.tags.length && !m.points.length) return;
    this.close(false); this.onCarte({ titre: r?.name ?? id, icone: r?.icon ?? 0, ...m });
  }
  /** Ligne d'ingrédient (icône, a/besoin, nom) avec sa bulle « Où le trouver ». */
  private ingHtml(id: string, q: number, fois = 1) {
    const have = this.world.player.resources[id] ?? 0, r = ITEMS.resources[id];
    return `<span class="ing" data-ing="${id}" data-q="${q * fois}">${iconHtml(r?.icon ?? 0)}<b class="${have >= q * fois ? 'have' : 'lack'}">${have}/${q * fois}</b> ${r?.name ?? ''}</span>`;
  }
  private lierIngredients(w: HTMLElement) {
    w.querySelectorAll<HTMLElement>('[data-ing]').forEach(e => {
      const id = e.dataset.ing!, q = e.dataset.q ? +e.dataset.q : undefined;
      e.addEventListener('mouseenter', ev => { this.tip.innerHTML = this.ingTip(id, q); this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
      e.addEventListener('click', ev => { ev.stopPropagation(); this.hideTip(); this.montrer(id); });
    });
  }

  private renderJob() {
    const w = this.win!, p = this.world.player, M = ITEMS.metiers ?? {};
    const cles = Object.keys(M).filter(c => p.v03 || !METIERS_FAB.includes(c));
    if (!M[this.jobSel]) this.jobSel = cles.slice().sort((a, b) => p.metierLevel(b) - p.metierLevel(a))[0] ?? '';
    const k = this.jobSel, m = M[k];
    const liste = cles.map(c => {
      const st = p.metiers[c] ?? { level: 1, xp: 0 };
      return `<div class="jm ${c === k ? 'on' : ''}" data-met="${c}"><img src="assets/ui/metier_${c}.png" alt=""><div><b>${M[c].name}<small>${Math.max(1, st.level)}</small></b><div class="xpb"><i style="width:${Math.round(st.xp / metierXpNeeded(Math.max(1, st.level)) * 100)}%"></i></div></div></div>`;
    }).join('') + (p.v03 ? '' : '<div class="jm lock" title="Fabrication d\'équipement : version 0.3"><img src="assets/ui/menu/job.png" alt=""><div><b>Forgeron, Tailleur…</b><small class="hint">en 0.3</small></div></div>');
    if (!m) { w.innerHTML = `${this.title('Métiers', 'job')}<div class="in"><div class="hint">Aucun métier.</div></div>`; return; }
    const st = p.metiers[k] ?? { level: 1, xp: 0 }, lv = Math.max(1, st.level), need = metierXpNeeded(lv);
    const recolte = Object.entries(RECOLTES.ressources).filter(([, r]) => r.metier === k).sort((a, b) => a[1].niveau - b[1].niveau);
    const pal = prochainPalier(ITEMS, k, lv);
    const gain = k === 'chasseur' ? 'une viande ramassée ou un plat cuisiné' : recolte.length ? 'chaque récolte et chaque objet fabriqué' : 'chaque objet fabriqué';
    const ateliers = [...new Set(this.world.ateliersDe(k).map(a => a.nom))];
    const tete = `<div class="jt"><img src="assets/ui/metier_${k}.png" alt=""><div><h3>${m.name} <span>niveau ${lv}</span></h3>
        <div class="xpb big"><i style="width:${Math.round(st.xp / need * 100)}%"></i></div><div class="hint">${st.xp} / ${need} XP · ${gain} fait monter le métier</div>${bonusMetierHtml(k, lv)}</div>
        ${pal ? `<div class="pal"><b>Prochain palier : ${pal.niveau}</b>${pal.recettes.map(r => produit(r.result)?.name).join(', ')}</div>` : ''}</div>`;
    const onglets = `<div class="otabs"><span class="${this.jobOnglet === 'recettes' ? 'on' : ''}" data-jo="recettes">Recettes (${recettesDe(ITEMS, k).length})</span><span class="${this.jobOnglet === 'recoltes' ? 'on' : ''}" data-jo="recoltes">Récoltes (${recolte.length})</span></div>`;
    let corps = '';
    if (this.jobOnglet === 'recettes') {
      const q = this.jobRecherche.trim().toLowerCase();
      let l = recettesDe(ITEMS, k).filter(({ r }) => !q || produit(r.result)?.name.toLowerCase().includes(q) || r.ingredients.some(([id]) => ITEMS.resources[id]?.name.toLowerCase().includes(q)));
      if (this.jobMonNiveau) l = l.filter(({ r }) => r.level <= lv);
      if (this.jobFaisables) l = [...l.filter(({ i }) => this.world.craftMax(i) > 0), ...l.filter(({ i }) => this.world.craftMax(i) <= 0)];
      const filtres = `<div class="jf"><input placeholder="Chercher une recette ou un ingrédient…" value="${this.jobRecherche.replace(/"/g, '&quot;')}" data-jr>
        <label class="ck"><input type="checkbox" data-jfa ${this.jobFaisables ? 'checked' : ''}>Faisables d'abord</label><label class="ck"><input type="checkbox" data-jmn ${this.jobMonNiveau ? 'checked' : ''}>Mon niveau</label></div>`;
      const ou = ateliers.length ? `<div class="note">On fabrique en cliquant une machine : ${ateliers.join(', ')}.</div>` : `<div class="note">Pas d'atelier de ${m.name.toLowerCase()} dans cette zone.</div>`;
      corps = filtres + ou + `<div class="recs">${l.map(({ r, i }) => {
        const out = produit(r.result), ok = lv >= r.level, max = this.world.craftMax(i), suivie = p.recetteSuivie === r.result;
        return `<div class="rec ${max > 0 ? 'ok' : ''} ${ok ? '' : 'lock'}"><span class="rs" data-rtip="${r.result}">${icProduit(out)}</span>
          <div><b>${out?.name ?? r.result}</b> <span class="hint">niv. ${r.level}${out?.soin ? ` · +${out.soin} PV` : ''}${sorteConso(r.result) ? ` · ${texteConso(r.result)}` : ''}</span>
          ${ok ? '' : `<div class="lack" style="font-size:12px">Niveau ${r.level} requis</div>`}<div class="ings">${r.ingredients.map(([id, n]) => this.ingHtml(id, n)).join('')}</div></div>
          <span class="cb">${max > 0 ? `<span class="nb" title="Tu peux en faire ${max}">×${max}</span>` : ''}<img class="pin ${suivie ? 'on' : ''}" data-pin="${r.result}" src="${D3}/pin_mark_yellow.png" alt="" title="${suivie ? 'Ne plus suivre' : 'Suivre cette recette à l\'écran'}"></span></div>`;
      }).join('') || '<div class="hint">Aucune recette ne correspond.</div>'}</div>`;
    } else if (recolte.length) {
      corps = `<div class="recs">${recolte.map(([id, r]) => {
        const ok = lv >= r.niveau, max = 1 + Math.floor(Math.max(0, lv - r.niveau) / 20), lieux = this.lieuxRecolte(id), voir = this.marquesDe(id).tags.length > 0;
        return `<div class="rec ${ok ? '' : 'lock'}"><span class="rs" data-ing="${id}">${iconHtml(r.icone)}</span><div><b>${r.nom}</b> <span class="hint">niv. ${r.niveau}</span>
          ${ok ? `<div style="font-size:12px">${max > 1 ? `1 à ${max}` : '1'} par récolte à ton niveau · ×5 si dorée</div>` : `<div class="lack" style="font-size:12px">Niveau ${r.niveau} requis</div>`}
          <div class="hint">${lieux.length ? lieux.join(', ') : 'Pas dans cette zone'}</div></div>
          <span class="cb">${voir ? `<span class="btn" data-voir="${id}">Carte</span>` : ''}</span></div>`;
      }).join('')}</div>`;
    } else corps = k === 'chasseur'
      ? `<div class="note ${p.huntingWeapon ? 'ok' : ''}">${p.huntingWeapon ? 'Arme de chasse en main : les monstres peuvent lâcher leurs viandes.' : 'Le Chasseur ne récolte pas : équipe une arme avec l\'effet « Arme de chasse » (Couteau de Chasse, Arc de Chasse…) et les monstres lâchent leurs viandes.'}</div>`
      : `<div class="note">${m.name} ne récolte rien : ses ingrédients viennent des autres métiers et du butin des monstres.</div>`;
    w.innerHTML = `${this.title('Métiers', 'job')}<div class="jb"><div class="jl">${liste}</div><div class="jd">${tete}${onglets}${corps}</div></div>`;
    w.querySelectorAll<HTMLElement>('[data-met]').forEach(e => e.addEventListener('click', () => { this.jobSel = e.dataset.met!; this.jobRecherche = ''; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-jo]').forEach(e => e.addEventListener('click', () => { this.jobOnglet = e.dataset.jo as 'recettes' | 'recoltes'; this.render(); }));
    const inp = w.querySelector<HTMLInputElement>('[data-jr]');
    if (inp) {
      inp.addEventListener('input', () => { this.jobRecherche = inp.value; this.render(); const i2 = this.win!.querySelector<HTMLInputElement>('[data-jr]')!; i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); });
      inp.addEventListener('keydown', e => e.stopPropagation());
    }
    w.querySelector<HTMLInputElement>('[data-jfa]')?.addEventListener('change', e => { this.jobFaisables = (e.target as HTMLInputElement).checked; this.render(); });
    w.querySelector<HTMLInputElement>('[data-jmn]')?.addEventListener('change', e => { this.jobMonNiveau = (e.target as HTMLInputElement).checked; this.render(); });
    w.querySelectorAll<HTMLElement>('[data-pin]').forEach(e => e.addEventListener('click', () => { const id = e.dataset.pin!; p.recetteSuivie = p.recetteSuivie === id ? null : id; this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-voir]').forEach(e => e.addEventListener('click', () => this.montrer(e.dataset.voir!)));
    w.querySelectorAll<HTMLElement>('[data-rtip]').forEach(e => {
      const r = ITEMS.resources[e.dataset.rtip!], eq = ITEMS.equipment[e.dataset.rtip!];
      e.addEventListener('mouseenter', ev => { if (!r && !eq) return; this.tip.innerHTML = r ? this.resTip(r, e.dataset.rtip!) : this.equipFabTip(e.dataset.rtip!); this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
    });
    this.lierIngredients(w);
  }

  /** Fenêtre Artisanat (3A, clic sur une machine d'atelier) : livre des recettes du métier, cases remplies en un clic (4A),
   *  quantité −/+/Max (6A), gros bouton Fabriquer, une barre d'une seconde pour toute la série (5B). */
  private renderArt() {
    const w = this.win!, p = this.world.player, k = this.artMetier, M = ITEMS.metiers ?? {}, m = M[k];
    const travail = p.v03 && (k === 'mineur' || !!BONUS_FAB[k]);
    if (!travail) this.artOnglet = 'fab';
    if (this.artOnglet === 'objet') { this.renderTravail(); return; }
    const lv = Math.max(1, p.metierLevel(k)), ici = this.world.atelierIci(k);
    const toutes = recettesDe(ITEMS, k), q = this.artRecherche.trim().toLowerCase();
    let l = toutes.filter(({ r }) => !q || produit(r.result)?.name.toLowerCase().includes(q) || r.ingredients.some(([id]) => ITEMS.resources[id]?.name.toLowerCase().includes(q)));
    if (this.artSeulement) l = l.filter(({ i }) => this.world.craftMax(i) > 0);
    if (!toutes.some(x => x.i === this.artRecette)) this.artRecette = (toutes.find(({ i }) => this.world.craftMax(i) > 0) ?? toutes[0])?.i ?? -1;
    const rec = this.artRecette >= 0 ? ITEMS.recipes![this.artRecette] : null, equip = !!rec && !!ITEMS.equipment[rec.result];
    // 3B : lignes de l'objet qu'on peut choisir de sortir à leur maximum
    const jets = equip ? (Object.entries(ITEMS.equipment[rec!.result].stats) as [Stat, [number, number]][]).filter(([, [a, b]]) => a >= 0 && b > a) : [];
    if (this.artJet && !jets.some(([s]) => s === this.artJet)) this.artJet = null;
    // 10B : ingrédients rares du sac (ressources de boss ou d'élite) ; un par objet, Rare garanti
    const rares = equip ? [...this.world.ingredientsRares].filter(id => (p.resources[id] ?? 0) > 0) : [];
    if (this.artRare && !rares.includes(this.artRare)) this.artRare = null;
    const max = rec ? this.world.craftMax(this.artRecette, equip ? this.artRare : null) : 0;
    this.artQte = Math.max(1, Math.min(this.artQte, Math.max(1, max)));
    const f = this.world.enFabrication, out = rec && produit(rec.result);
    const livre = l.map(({ r, i }) => {
      const o = produit(r.result), mx = this.world.craftMax(i), ok = lv >= r.level;
      return `<div class="al ${i === this.artRecette ? 'on' : ''} ${mx > 0 ? '' : 'non'}" data-ar="${i}">${icProduit(o)}<div>${o?.name ?? r.result}<br><small>niv. ${r.level}</small></div>${mx > 0 ? `<b class="have">×${mx}</b>` : ok ? '<small>manque</small>' : `<small class="lack">niv. ${r.level}</small>`}</div>`;
    }).join('') || '<div class="hint">Aucune recette.</div>';
    const cases = rec ? Array.from({ length: 8 }, (_, j) => {
      const g = rec.ingredients[j];
      if (!g) return '<span class="ac vide"></span>';
      const [id, n] = g, have = p.resources[id] ?? 0, besoin = n * this.artQte;
      return `<span class="ac ${have >= besoin ? '' : 'manque'}" data-ing="${id}" data-q="${besoin}">${iconHtml(ITEMS.resources[id]?.icon ?? 0)}<b class="${have >= besoin ? '' : 'lack'}">${have}/${besoin}</b></span>`;
    }).join('') : '';
    const xp = rec ? this.artQte * METIER_XP.parIngredient * rec.ingredients.reduce((s, [, n]) => s + n, 0) : 0;
    const raison = !rec ? '' : lv < rec.level ? `${m?.name ?? ''} niveau ${rec.level} requis` : ici === null ? 'Tu n\'es plus à l\'atelier' : max <= 0 ? 'Il manque des ingrédients' : '';
    const peut = !!rec && !raison && !f;
    w.innerHTML = `${this.title(ici?.nom ?? `Artisanat · ${m?.name ?? ''}`, 'job')}${this.artOngletsHtml()}<div class="ab">
      <div class="livre"><input placeholder="Chercher…" value="${this.artRecherche.replace(/"/g, '&quot;')}" data-asr>
        <label class="ck"><input type="checkbox" data-aso ${this.artSeulement ? 'checked' : ''}>Seulement ce que je peux faire</label><div class="als">${livre}</div></div>
      <div class="plan"><div class="am"><img src="assets/ui/metier_${k}.png" alt="">${m?.name ?? ''} niveau ${lv}</div>
        ${rec && out ? `<div class="ares"><span class="ac big" data-rtip="${rec.result}">${icProduit(out)}</span><b>${out.name}</b><small>${out.soin ? `Rend ${out.soin} PV · ` : ''}${sorteConso(rec.result) ? `${texteConso(rec.result)} · ` : ''}${equip ? `${ITEMS.equipment[rec.result].slot.replace(/^./, c => c.toUpperCase())} · ` : ''}niveau ${rec.level}</small></div>
        <div class="acs"><span class="lab">Ingrédients</span>${cases}</div>
        ${equip ? `<div class="acs"><span class="lab">Ingrédient rare</span>${rares.map(id => `<span class="ac ${this.artRare === id ? 'on' : ''}" data-arare="${id}" data-ing="${id}">${iconHtml(ITEMS.resources[id]?.icon ?? 0)}<b>${p.resources[id]}</b></span>`).join('') || '<span class="hint">Aucun dans ton sac : les boss et les élites en lâchent.</span>'}</div>
        ${jets.length ? `<div class="ajet"><span class="lab">Jet choisi : une ligne sort à son maximum</span>${jets.map(([s, [, b]]) => `<span class="btn ${this.artJet === s ? 'on' : ''}" data-ajet="${s}">${b} ${STAT_NAMES[s]}</span>`).join('')}</div>` : ''}
        <div class="axp" style="color:${RARITY_COLORS.rare}">${this.artRare ? `Rare garanti (1 ${ITEMS.resources[this.artRare]?.name} par objet)` : `Commun ou Rare : ${Math.round(chanceRare(lv) * 100)} % de chance de Rare à ton niveau · ajoute un ingrédient rare pour le garantir`}</div>
        <div class="axp regle">Fabriqué = Commun ou Rare. <b>Rare + Codex = ton Légendaire à la carte</b> : imprime-lui un pouvoir de ton Codex chez Malek.${pieceArtisan(ITEMS, rec!.result) ? '<br><b>Panoplie d\'artisan</b> : elle ne tombe d\'aucun monstre, seul l\'atelier la fabrique.' : ''}</div>` : ''}
        <div class="aq"><span class="pm" data-aq="-1"><img src="${D3}/minus.png" alt="−"></span><input value="${this.artQte}" data-aqv inputmode="numeric"><span class="pm" data-aq="1"><img src="${D3}/plus.png" alt="+"></span><span class="btn ${max > 1 ? '' : 'off'}" data-amax>Max (${max})</span></div>
        <div class="gros ${peut ? '' : 'off'}" data-fab>${f ? 'Fabrication…' : 'Fabriquer'}</div>
        <div class="abar"><i class="${f ? 'run' : ''}" style="${f ? `animation-duration:${Math.max(0.05, 1 - f.t)}s` : ''}"></i></div>
        <div class="axp">${raison ? `<span class="lack">${raison}</span>` : `<img src="${D3}/experience.png" alt="">+${xp} XP de ${m?.name ?? ''} · une seconde pour toute la série`}</div>` : '<div class="hint">Choisis une recette dans le livre.</div>'}
      </div></div>`;
    w.querySelectorAll<HTMLElement>('[data-ar]').forEach(e => e.addEventListener('click', () => { this.artRecette = +e.dataset.ar!; this.artQte = Math.max(1, this.world.craftMax(this.artRecette)); this.render(); }));
    const inp = w.querySelector<HTMLInputElement>('[data-asr]')!;
    inp.addEventListener('input', () => { this.artRecherche = inp.value; this.render(); const i2 = this.win!.querySelector<HTMLInputElement>('[data-asr]')!; i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); });
    inp.addEventListener('keydown', e => e.stopPropagation());
    w.querySelector<HTMLInputElement>('[data-aso]')!.addEventListener('change', e => { this.artSeulement = (e.target as HTMLInputElement).checked; this.render(); });
    w.querySelectorAll<HTMLElement>('[data-aq]').forEach(e => e.addEventListener('click', () => { this.artQte = Math.max(1, Math.min(Math.max(1, max), this.artQte + +e.dataset.aq!)); this.render(); }));
    const qv = w.querySelector<HTMLInputElement>('[data-aqv]');
    qv?.addEventListener('keydown', e => e.stopPropagation());
    qv?.addEventListener('change', () => { this.artQte = Math.max(1, Math.min(Math.max(1, max), Math.floor(+qv.value || 1))); this.render(); });
    w.querySelector<HTMLElement>('[data-amax]')?.addEventListener('click', () => { this.artQte = Math.max(1, max); this.render(); });
    w.querySelector<HTMLElement>('[data-fab]')?.addEventListener('click', () => { if (this.world.lancerFabrication(this.artRecette, this.artQte, equip ? this.artRare : null, equip ? this.artJet : null)) this.render(); });
    w.querySelectorAll<HTMLElement>('[data-ajet]').forEach(e => e.addEventListener('click', () => { this.artJet = this.artJet === e.dataset.ajet ? null : e.dataset.ajet!; this.render(); }));
    this.lierArtOnglets(w);
    w.querySelectorAll<HTMLElement>('[data-arare]').forEach(e => e.addEventListener('click', ev => { ev.stopPropagation(); this.hideTip(); this.artRare = this.artRare === e.dataset.arare ? null : e.dataset.arare!; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-rtip]').forEach(e => {
      const r = ITEMS.resources[e.dataset.rtip!], eq = ITEMS.equipment[e.dataset.rtip!];
      e.addEventListener('mouseenter', ev => { if (!r && !eq) return; this.tip.innerHTML = r ? this.resTip(r, e.dataset.rtip!) : this.equipFabTip(e.dataset.rtip!); this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
    });
    this.lierIngredients(w);
  }

  /** Choix du métier quand le poste en a plusieurs (« Métiers : » 9B). */
  private artMetiersHtml() {
    if (this.artMetiers.length < 2) return '';
    return `<div class="amets">${this.artMetiers.map(m => `<img class="${m === this.artMetier ? 'on' : ''}" data-amet="${m}" src="assets/ui/metier_${m}.png" alt="" title="${ITEMS.metiers?.[m]?.name ?? m}">`).join('')}</div>`;
  }
  private artOngletsHtml() {
    const k = this.artMetier, travail = this.world.player.v03 && (k === 'mineur' || !!BONUS_FAB[k]);
    if (!travail) return this.artMetiersHtml();
    return `${this.artMetiersHtml()}<div class="otabs"><span class="${this.artOnglet === 'fab' ? 'on' : ''}" data-aon="fab">Fabriquer</span><span class="${this.artOnglet === 'objet' ? 'on' : ''}" data-aon="objet">${k === 'mineur' ? 'Percer une châsse' : 'Travailler un objet'}</span></div>`;
  }
  private lierArtOnglets(w: HTMLElement) {
    w.querySelectorAll<HTMLElement>('[data-aon]').forEach(e => e.addEventListener('click', () => { this.artOnglet = e.dataset.aon as 'fab' | 'objet'; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-amet]').forEach(e => e.addEventListener('click', () => { this.choisirMetierArt(e.dataset.amet!); this.render(); }));
  }
  /** « Métiers : » 2A + 2C : chef-d'œuvre (métier de l'emplacement), châsse percée (Mineur), pierre sertie (Bijoutier). */
  private renderTravail() {
    const w = this.win!, W = this.world, p = W.player, k = this.artMetier, m = ITEMS.metiers?.[k], ici = W.atelierIci(k);
    const ok = (id: string) => { const d = ITEMS.equipment[id]; return !!d && !d.familier && (k === 'mineur' || metiersOeuvre(d.slot).includes(k) || (k === 'bijoutier')); };
    const portes = (Object.values(p.equipment).filter(Boolean) as Item[]).filter(it => ok(it.id)), sac = p.bag.filter(it => ok(it.id));
    const tous = [...portes, ...sac];
    if (!tous.some(it => it.uid === this.artObjet)) this.artObjet = tous[0]?.uid ?? -1;
    const nomPal = (it: Item) => it.oeuvre ? ` · ${it.oeuvre}/${OEUVRE.paliers}` : '';
    const ligne = (it: Item, porte: boolean) => {
      const d = ITEMS.equipment[it.id];
      return `<div class="al ${it.uid === this.artObjet ? 'on' : ''}" data-aobj="${it.uid}">${iconHtml(d.icon)}<div><span style="color:${RARITY_COLORS[it.rarity]}">${d.name}</span><br><small>niv. ${d.level}${porte ? ' · porté' : ''}${nomPal(it)}${it.perce ? ` · ${it.pierre ? ITEMS.resources[it.pierre]?.name ?? 'pierre' : 'châsse vide'}` : ''}</small></div></div>`;
    };
    const livre = (portes.length ? '<div class="hint">Équipement porté</div>' + portes.map(it => ligne(it, true)).join('') : '')
      + (sac.length ? '<div class="hint">Dans le sac</div>' + sac.map(it => ligne(it, false)).join('') : '') || '<div class="hint">Aucun objet à travailler ici.</div>';
    const it = tous.find(x => x.uid === this.artObjet), d = it && ITEMS.equipment[it.id];
    const cases = (res: [string, number][]) => res.map(([id, n]) => { const have = p.resources[id] ?? 0;
      return `<span class="ac ${have >= n ? '' : 'manque'}" data-ing="${id}" data-q="${n}">${iconHtml(ITEMS.resources[id]?.icon ?? 0)}<b class="${have >= n ? '' : 'lack'}">${have}/${n}</b></span>`; }).join('');
    const kamas = (n: number) => `<div class="axp"><img src="${INV}/kamas.png" alt="" style="width:16px"> <span class="${p.kamas >= n ? '' : 'lack'}">${n.toLocaleString('fr-FR')} kamas</span></div>`;
    let corps = '<div class="hint">Choisis un objet dans la liste.</div>';
    if (it && d) {
      const tete = `<div class="ares"><span class="ac big">${iconHtml(d.icon)}</span><b style="color:${RARITY_COLORS[it.rarity]}">${d.name}</b><small>${RARITY_NAMES[it.rarity]} · niveau ${d.level}</small></div>`;
      if (k === 'mineur') {
        const e = W.etatPerce(it.uid);
        corps = tete + (it.perce ? `<div class="note ok">Châsse percée${it.pierre ? ` · ${ITEMS.resources[it.pierre]?.name} sertie` : ''}. Le Bijoutier y sertit une pierre précieuse.</div>`
          : `<div class="note">Le Mineur perce une châsse dans l'objet. Le Bijoutier y sertit ensuite une pierre précieuse (Rubis, Saphir, Émeraude, Diamant, Cristal), qu'on change quand on veut.</div>
            ${e.cout ? `<div class="acs"><span class="lab">Il faut</span>${cases(e.cout.res)}</div>${kamas(e.cout.kamas)}` : ''}
            <div class="gros ${e.raison ? 'off' : ''}" data-percer>Percer</div><div class="axp">${e.raison ? `<span class="lack">${e.raison}</span>` : `+${CHASSE.xp} XP de Mineur`}</div>`);
      } else {
        const e = W.etatOeuvre(it.uid), pal = it.oeuvre ?? 0, peutOeuvre = metiersOeuvre(d.slot).includes(k);
        const oeuvre = !peutOeuvre ? '' : `<div class="ttr">Chef-d'œuvre · palier ${pal} / ${OEUVRE.paliers}</div>
          <div class="note">Chaque palier monte tous les jets de l'objet de ${Math.round(OEUVRE.parPalier * 100)} %${pal ? ` (déjà +${pal * 5} %)` : ''}. Ressources liées à l'objet, et une ressource de boss au dernier palier.</div>
          ${e.cout ? `<div class="acs"><span class="lab">Palier ${pal + 1}</span>${cases(e.cout.res)}</div>${kamas(e.cout.kamas)}` : ''}
          <div class="gros ${e.raison ? 'off' : ''}" data-oeuvre>${pal >= OEUVRE.paliers ? 'Achevé' : `Palier ${pal + 1}`}</div>
          <div class="axp">${e.raison ? `<span class="lack">${e.raison}</span>` : `+${OEUVRE.xp * (pal + 1)} XP de ${m?.name ?? ''}`}</div>`;
        const pierres = Object.keys(PIERRES).filter(id => (p.resources[id] ?? 0) > 0);
        const chasse = k !== 'bijoutier' ? '' : `<div class="ttr">Châsse</div>${!it.perce ? '<div class="note">Pas de châsse : un Mineur doit d\'abord la percer (atelier des mineurs).</div>'
          : `<div class="note">${it.pierre ? `Sertie : ${ITEMS.resources[it.pierre]?.name} (+${bonusPierre(it.pierre, d.level)![1]} ${STAT_NAMES[PIERRES[it.pierre]]}). Une autre pierre la remplace, l'ancienne est perdue.` : 'Châsse vide : sertis une pierre précieuse.'}</div>
            <div class="acs"><span class="lab">Pierres du sac</span>${pierres.map(id => { const b = bonusPierre(id, d.level)!;
              return `<span class="ac ${it.pierre === id ? 'on' : ''}" data-sertir="${id}" title="${ITEMS.resources[id]?.name} : +${b[1]} ${STAT_NAMES[b[0]]}">${iconHtml(ITEMS.resources[id]?.icon ?? 0)}<b>${p.resources[id]}</b></span>`; }).join('') || '<span class="hint">Aucune : les mineurs en trouvent en récoltant, certains monstres en lâchent.</span>'}</div>
            ${ici === null ? '<div class="axp"><span class="lack">Tu n\'es plus à l\'atelier</span></div>' : ''}`}`;
        corps = tete + oeuvre + chasse;
      }
    }
    w.innerHTML = `${this.title(ici?.nom ?? `Artisanat · ${m?.name ?? ''}`, 'job')}${this.artOngletsHtml()}<div class="ab"><div class="livre" style="grid-template-rows:1fr"><div class="als">${livre}</div></div><div class="plan">${corps}</div></div>`;
    this.lierArtOnglets(w);
    w.querySelectorAll<HTMLElement>('[data-aobj]').forEach(e => e.addEventListener('click', () => { this.artObjet = +e.dataset.aobj!; this.render(); }));
    const dire = (r: string | null) => { if (r) this.world.emit({ k: 'status', x: p.x, y: p.y - 60, text: r, color: '#ff9a5a' }); this.render(); };
    w.querySelector<HTMLElement>('[data-oeuvre]')?.addEventListener('click', () => dire(this.world.oeuvrer(this.artObjet)));
    w.querySelector<HTMLElement>('[data-percer]')?.addEventListener('click', () => dire(this.world.percer(this.artObjet)));
    w.querySelectorAll<HTMLElement>('[data-sertir]').forEach(e => e.addEventListener('click', () => dire(this.world.sertir(this.artObjet, e.dataset.sertir!))));
    this.lierIngredients(w);
  }

  /** Journal des quêtes (fenêtre Quêtes de Dofus 3, 10A+10B) : en cours et terminées à gauche, détail à droite
   *  (texte complet 5C, étapes et objectifs, récompenses) ; une seule quête suivie (10C). */
  private renderQuetes() {
    const w = this.win!, Q = this.world.quetes!, QI = 'assets/ui/quetes';
    const icon = (id: string, rendre = false) => {
      const t = Q.def(id).type, m: Record<string, [string, string]> = { tutoriel: ['questInitiation', 'questObjective'], principale: ['questPrincipale', 'questPrincipaleObjective'],
        secondaire: ['quest', 'questObjective'], prime: ['questRepeatable', 'questRepeatableObjective'], evenement: ['questEvent', 'questObjective'], campagne: ['questPrincipale', 'questPrincipaleObjective'] };
      return `${QI}/${m[t][rendre ? 1 : 0]}.png`;
    };
    const ids = Q.enCours.map(c => c.id), fin = [...Q.finies].filter(id => Q.existe(id));
    if (!this.queteVue || !Q.existe(this.queteVue)) this.queteVue = Q.suivie ?? ids[0] ?? fin[0] ?? null;
    const item = (id: string, done: boolean) => {
      const q = Q.def(id), c = Q.enCours.find(x => x.id === id);
      return `<div class="qi ${this.queteVue === id ? 'on' : ''} ${done ? 'fin' : ''}" data-q="${id}"><img src="${icon(id, !!c?.aRendre)}" alt="">
        <div>${q.nom}<br><small>${q.serie ?? ({ tutoriel: 'Tutoriel', principale: 'Quête principale', secondaire: 'Quête', prime: 'Prime', evenement: 'Événement', campagne: 'Campagne' })[q.type]} · niv. ${q.niveau}</small></div>
        ${Q.suivie === id ? '<span class="pin" title="Quête suivie">◆</span>' : ''}</div>`;
    };
    let det = '<div class="hint">Aucune quête. Les PNJ avec une icône verte au-dessus de la tête en ont une à te confier.</div>';
    const id = this.queteVue;
    if (id && this.carnetVu) det = this.htmlCarnet();
    else if (id) {
      const q = Q.def(id), c = Q.enCours.find(x => x.id === id), done = Q.finies.has(id), et = Q.etapes(id);
      const pnj = q.pnj ? Q.data.pnj[q.pnj]?.nom : null;
      const steps = et.map((e, i) => {
        const st = done || (c && (i < c.etape || c.aRendre)) ? 'done' : c && i === c.etape ? 'cur' : '';
        const obs = st === 'cur' && c ? e.objectifs.map((o, k) => { const t = Q.total(o), n = Math.min(c.compte[k] ?? 0, t);
          return `<div class="ob ${n >= t ? 'ok' : ''}"><span>${n >= t ? '✓' : '•'} ${o.texte}</span><span>${t > 1 ? `${n}/${t}` : ''}</span></div>`; }).join('') : '';
        return `<div class="et ${st}"><b>${i + 1}. ${e.nom}</b>${st === 'done' ? ' <span class="hint">· terminée</span>' : ''}${obs}</div>`;
      }).join('') + (c?.aRendre && q.rendre ? `<div class="et cur"><b>${et.length + 1}. Retourner voir ${Q.data.pnj[q.rendre]?.nom}</b></div>` : '');
      const r = q.recompense, res = (o: string) => ITEMS.resources[o] ?? ITEMS.equipment[o];
      const rw = [r.xp ? `<span><b>${r.xp}</b> XP</span>` : '', r.kamas ? `<span><img src="${INV}/kamas.png" alt="" style="width:16px">${r.kamas} kamas</span>` : '',
        ...(r.objets ?? []).map(([o, n]) => `<span title="${res(o)?.name ?? o}">${iconHtml(res(o)?.icon ?? 0)}${n} × ${res(o)?.name ?? o}</span>`),
        r.sac ? `<span style="color:${RARITY_COLORS[r.sac]}">Sac ${RARITY_NAMES[r.sac]} garanti</span>` : '',
        r.pepites ? `<span>${iconHtml(ITEMS.resources[PEPITE]?.icon ?? 0)}${r.pepites} Pépites</span>` : '',
        r.metier ? `<span>${r.metier[1]} XP ${ITEMS.metiers?.[r.metier[0]]?.name ?? ''}</span>` : '',
        r.potions ? '<span>Potions remplies</span>' : ''].filter(Boolean).join('');
      det = `<div><h3>${q.nom}</h3><div class="sub">${q.serie ? `${q.serie} · ` : ''}Niveau ${q.niveau}${pnj ? ` · ${pnj}` : ''}${done ? ' · Terminée' : ''}</div></div>
        <p>${q.texte}</p>${steps}<div class="qh">Récompenses</div><div class="rw">${rw || '<span class="hint">Aucune</span>'}</div>
        ${c ? `<span class="btn ${Q.suivie === id ? 'off' : ''}" data-suivre>${Q.suivie === id ? 'Quête suivie' : 'Suivre cette quête'}</span>` : ''}
        ${q.serie === 'Le tour du monde' ? '<span class="btn" data-carnet>Carnet de route</span>' : ''}`;
    }
    w.innerHTML = `${this.title('Quêtes', 'quest')}<div class="qb"><div class="ql">
      <div class="qh">En cours (${ids.length})</div>${ids.map(i => item(i, false)).join('') || '<div class="hint">Aucune</div>'}
      <div class="qh">Terminées (${fin.length})</div>${fin.map(i => item(i, true)).join('') || '<div class="hint">Aucune</div>'}
      </div><div class="qd">${det}</div></div>`;
    w.querySelectorAll<HTMLElement>('[data-q]').forEach(e => e.addEventListener('click', () => { this.queteVue = e.dataset.q!; this.carnetVu = false; this.render(); }));
    w.querySelector('[data-carnet]')?.addEventListener('click', () => { this.carnetVu = !this.carnetVu; this.render(); });
    w.querySelector('[data-suivre]')?.addEventListener('click', () => { if (id) { Q.suivie = id; this.render(); } });
  }

  /** Carnet de route (Tour 8B) : une page par donjon du tour du monde, tamponnée au premier passage (date, temps jusqu'au boss). */
  private htmlCarnet(): string {
    const Q = this.world.quetes!, pages = Q.carnet(), faits = pages.filter(p => p.premier).length;
    const date = (d?: string) => d ? new Date(`${d}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    let html = '', ch = 0;
    for (const p of pages) {
      if (p.chapitre !== ch) { ch = p.chapitre; html += `${ch > 1 ? '</div>' : ''}<div class="qh">Chapitre ${ch} · ${p.nomChapitre}${p.bientot ? ' · bientôt' : ''}</div><div class="carnet">`; }
      const f = p.premier, cl = f ? '' : p.bientot ? 'bientot' : 'vide';
      const bas = f ? [date(f.d), f.t != null ? chrono(f.t) : '', p.victoires > 1 ? `${p.victoires} victoires` : ''].filter(Boolean).join(' · ') || 'vaincu' : p.bientot ? `${p.region}` : 'pas encore';
      html += `<div class="pg ${cl}" title="${p.donjon} · niv. ${p.niveau}"><b>${p.boss}</b><span class="tp">${f ? 'Vaincu' : p.bientot ? 'Bientôt' : '?'}</span><small>${p.donjon}</small><small>${bas}</small></div>`;
    }
    return `<div><h3>Carnet de route</h3><div class="sub">${faits} / ${pages.length} donjons · une page tamponnée par boss vaincu</div></div>${html}${pages.length ? '</div>' : ''}
      <span class="btn" data-carnet>Revenir à la quête</span>`;
  }

  /** Succès (menu des succès façon Dofus 3, PR #272) rangé le 2026-11-15 (« Succès : 1A … 9A ») : arbre des catégories qui se déplie (1A),
   *  séries à paliers en frise (2A), donjon + défis en médailles (3A), catégorie Collection (4A), zones d'une région en pastilles (5A),
   *  lignes compactes qui se déplient (6A), ordre utile (7A) + filtres (7B) + « Cacher les terminés » (7C) + région (7D),
   *  succès des endroits pas encore atteints repliés (8A), Résumé avec conseils (9A) et épinglés (9B), Titres et ornements à part (9C). */
  private renderSucces() {
    const w = this.win!, Q = this.world.quetes!;
    const rech = w.querySelector<HTMLInputElement>('#sxRech'), focus = !!rech && document.activeElement === rech, pos = rech?.selectionStart ?? 0;
    const sc = this.scSucces(), all = sc.all;
    const cats = SUCCES_CATS.filter(c => all.some(([, s]) => categorieAffichee(s) === c.nom));
    if (this.succesCat && this.succesCat !== TITRES && !cats.some(c => c.nom === this.succesCat)) this.succesCat = '';
    const total = all.reduce((n, [, s]) => n + s.points, 0), pts = all.filter(([id]) => Q.succes.has(id)).reduce((n, [, s]) => n + s.points, 0);
    const nRec = Q.nbARecuperer;
    const catList = `<div class="cat res ${this.succesCat ? '' : 'on'}" data-c=""><span class="n">Résumé</span>${nRec ? `<span class="badge">${nRec}</span>` : ''}</div>` + cats.map(c => {
      const ss = all.filter(([, s]) => categorieAffichee(s) === c.nom), ok = ss.filter(([id]) => Q.succes.has(id)).length, r = ss.filter(([id]) => Q.aRecuperer(id)).length;
      const on = this.succesCat === c.nom;
      const subs = on ? ordreSous([...new Set(sc.entrees.filter(e => e.categorie === c.nom).map(e => e.sous))]).map(sn => {
        const ids = sc.entrees.filter(e => e.categorie === c.nom && e.sous === sn).flatMap(e => e.ids);
        return `<div class="ssc ${this.succesSous === sn ? 'on' : ''}" data-ss="${escB(sn)}"><span>${sn}</span><small>${ids.filter(id => Q.succes.has(id)).length} / ${ids.length}</small></div>`;
      }).join('') : '';
      return `<div class="cat ${on ? 'on' : ''}" data-c="${c.nom}" style="background-image:url(assets/ui/succes/cat_${c.banniere}.webp)">
        <span class="n">${c.nom}</span><span class="c">${ok} / ${ss.length}</span>${r ? `<span class="badge">${r}</span>` : ''}
        <span class="pb"><i style="width:${ss.length ? ok / ss.length * 100 : 0}%;background:${c.couleur}"></i></span></div>${subs ? `<div class="sscs">${subs}</div>` : ''}`;
    }).join('') + `<div class="cat res ${this.succesCat === TITRES ? 'on' : ''}" data-c="${TITRES}"><span class="n">Titres et ornements</span></div>`;
    const regions = [...new Set(sc.entrees.map(e => e.region).filter((r): r is string => !!r))];
    if (this.succesRegion && !regions.includes(this.succesRegion)) this.succesRegion = '';
    const FILTRES: [Filtre, string][] = [['tous', 'Tous'], ['rec', 'À récupérer'], ['cours', 'En cours'], ['ok', 'Terminés'], ['neuf', 'Pas commencés']];
    w.innerHTML = `${this.title('Succès', 'success')}<div class="sx">
      <div class="sxh"><div class="pts"><span>Points de succès : <b>${pts} / ${total}</b> · ${total ? Math.floor(pts / total * 100) : 0} %</span>
        <div class="sp2"><i style="width:${total ? pts / total * 100 : 0}%"></i></div></div>
        <input id="sxRech" type="search" placeholder="Rechercher un succès" value="${escB(this.succesRech)}" aria-label="Rechercher un succès">
        <div class="chips">${FILTRES.map(([f, n]) => `<span class="${this.succesFiltre === f ? 'on' : ''}" data-f="${f}">${n}</span>`).join('')}</div>
        <label class="cach"><input type="checkbox" data-cacher ${this.succesCacher ? 'checked' : ''}> Cacher les terminés</label>
        <select data-region aria-label="Région"><option value="">Région : partout</option>${regions.map(r => `<option ${r === this.succesRegion ? 'selected' : ''} value="${escB(r)}">${escB(r)}</option>`).join('')}</select>
        <span class="btn ${nRec ? '' : 'off'}" data-toutrec>${nRec ? `Tout récupérer (${nRec})` : 'Rien à récupérer'}</span></div>
      <div class="sxb"><div class="cats">${catList}</div><div class="sxl">${this.listeSucces()}</div></div></div>`;
    const r2 = w.querySelector<HTMLInputElement>('#sxRech')!;
    if (focus) { r2.focus(); r2.setSelectionRange(pos, pos); }
    r2.addEventListener('keydown', e => e.stopPropagation());
    r2.addEventListener('input', () => { this.succesRech = r2.value; const l = w.querySelector<HTMLElement>('.sxl')!; l.innerHTML = this.listeSucces(); this.lierSucces(l); });
    w.querySelectorAll<HTMLElement>('.cats [data-c]').forEach(e => e.addEventListener('click', () => {
      this.succesCat = e.dataset.c!; this.succesSous = ''; this.succesVu = null; this.succesRegion = ''; this.render(); }));
    w.querySelectorAll<HTMLElement>('.cats [data-ss]').forEach(e => e.addEventListener('click', () => {
      this.succesSous = this.succesSous === e.dataset.ss ? '' : e.dataset.ss!; this.succesVu = null; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-f]').forEach(e => e.addEventListener('click', () => {
      this.succesFiltre = e.dataset.f as Filtre;
      if (!this.succesCat && !this.succesRech && !this.succesRegion) this.succesCat = cats[0]?.nom ?? '';
      this.render();
    }));
    w.querySelector<HTMLInputElement>('[data-cacher]')?.addEventListener('change', e => {
      this.succesCacher = (e.target as HTMLInputElement).checked;
      try { localStorage.setItem('diablofus.succesCacher', this.succesCacher ? '1' : ''); } catch { /* navigateur sans stockage */ }
      this.render();
    });
    w.querySelector<HTMLSelectElement>('[data-region]')?.addEventListener('change', e => { this.succesRegion = (e.target as HTMLSelectElement).value; this.render(); });
    w.querySelector('[data-toutrec]')?.addEventListener('click', () => { if (Q.recupererTout()) this.changed(); });
    this.lierSucces(w.querySelector<HTMLElement>('.sxl')!);
    const vu = this.succesVu ? w.querySelector(`[data-sid="${this.succesVu}"]`) ?? w.querySelector(`[data-e="${window.CSS.escape(this.cleDe(this.succesVu) ?? '')}"]`) : null;
    if (vu) vu.scrollIntoView({ block: 'center' });
    else if (this.succesSous) w.querySelector('.sxl .qh')?.scrollIntoView({ block: 'start' });
  }
  private succesRech = '';
  private succesFiltre: Filtre = 'tous';
  /** Sous-catégorie choisie dans l'arbre (1A) ; '' = toute la catégorie. */
  private succesSous = '';
  /** Filtre par région (7D), valable dans toutes les catégories. */
  private succesRegion = '';
  /** Entrées dépliées (6A) et groupes « à découvrir » montrés quand même (8A). */
  private succesOuverts = new Set<string>();
  private succesMontres = new Set<string>();
  /** 7C : retenu d'une ouverture à l'autre (navigateur). */
  private succesCacher = (() => { try { return !!localStorage.getItem('diablofus.succesCacher'); } catch { return false; } })();
  /** Titres et ornements (9C) : onglet. */
  private succesTO: 'titres' | 'orn' = 'titres';
  /** Succès mis en avant (clic sur un succès demandé par un autre, 4E ; clic sur la ligne du suivi, 8B). */
  private succesVu: string | null = null;
  /** Rangement des succès visibles (calculé une fois par partie : la liste des succès visibles ne change pas en jeu). */
  private scCache: { w: unknown; all: [string, SuccesDef][]; entrees: Entree[]; parId: Map<string, Entree> } | null = null;
  private scSucces() {
    const Q = this.world.quetes!;
    if (this.scCache?.w !== Q) {
      const all = Object.entries(Q.data.succes).filter(([id]) => Q.visible(id));
      const reg = new Map(Q.carnet().map(p => [p.donjon, p.region] as const));
      const entrees = rangerSucces(all, d => { const r = reg.get(d); return r && r !== '?' ? r : null; });
      const parId = new Map<string, Entree>(); for (const e of entrees) for (const id of e.ids) parId.set(id, e);
      this.scCache = { w: Q, all, entrees, parId };
    }
    return this.scCache;
  }
  private cleDe(id: string) { return this.scSucces().parId.get(id)?.cle ?? null; }
  /** Ouvre la fenêtre Succès sur ce succès (8B : clic sur « Succès : … » du suivi) : sa catégorie, son entrée dépliée. */
  ouvrirSucces(id?: string) {
    const e = id ? this.scSucces().parId.get(id) : null;
    if (e && id) {
      this.succesCat = e.categorie; this.succesSous = ''; this.succesVu = id; this.succesRech = ''; this.succesFiltre = 'tous'; this.succesRegion = '';
      this.succesOuverts.add(e.cle); this.succesMontres.add(`${e.categorie}|${e.sous}|${e.region}`);
    }
    this.show('succes');
  }
  /** 8A : la région de l'entrée est-elle atteinte ? (une zone de ses succès d'exploration découverte ; sans zones connues, oui). */
  private regionAtteinte(r: string | null): boolean {
    if (!r) return true;
    const z = this.scSucces().entrees.find(e => e.cle === `zones:${r}`), Q = this.world.quetes!;
    return !z || z.ids.some(id => Q.avancement(id) > 0);
  }
  /** Liste de droite : Résumé, Titres et ornements, une catégorie (ou une sous-catégorie), ou une recherche / une région. */
  private listeSucces(): string {
    const Q = this.world.quetes!, sc = this.scSucces(), q = this.succesRech.trim().toLowerCase();
    if (this.succesCat === TITRES && !q && !this.succesRegion) return this.vueTitres();
    if (!this.succesCat && !q && !this.succesRegion) return this.vueResume();
    const cherche = (e: Entree) => !q || e.ids.some(id => { const s = Q.data.succes[id]; return `${s.nom} ${s.description} ${s.objectifs.map(o => o.nom).join(' ')}`.toLowerCase().includes(q); })
      || e.nom.toLowerCase().includes(q);
    const transversal = !!q || !!this.succesRegion;
    const es = sc.entrees.filter(e => transversal ? cherche(e) && (!this.succesRegion || e.region === this.succesRegion)
      : e.categorie === this.succesCat && (!this.succesSous || e.sous === this.succesSous));
    const etats = new Map(es.map(e => [e, etatEntree(e, Q)] as const));
    const gardees = es.filter(e => passeFiltre(etats.get(e)!, this.succesFiltre, this.succesCacher))
      .map((e, i) => [e, i] as const).sort((a, b) => rangOrdre(etats.get(a[0])!) - rangOrdre(etats.get(b[0])!) || a[1] - b[1]).map(([e]) => e);
    const titreDe = (e: Entree) => transversal ? `${e.categorie} · ${e.sous}` : e.sous;
    const groupes = (transversal ? [...new Set(es.map(titreDe))] : ordreSous([...new Set(es.map(titreDe))])).filter(t => gardees.some(e => titreDe(e) === t));
    return groupes.map(t => {
      const dans = gardees.filter(e => titreDe(e) === t), cat = dans[0].categorie, sous = dans[0].sous;
      // 8A : endroits pas encore atteints, repliés en une ligne par région
      const replies = new Map<string, Entree[]>();
      const montres = dans.filter(e => {
        const et = etats.get(e)!, cle = `${cat}|${sous}|${e.region}`;
        if (q || this.succesMontres.has(cle) || this.regionAtteinte(e.region) || et.avancement > 0 || et.fait) return true;
        replies.set(e.region!, [...(replies.get(e.region!) ?? []), e]); return false;
      });
      const nb = dans.reduce((n, e) => n + e.ids.length, 0), ok = dans.reduce((n, e) => n + etats.get(e)!.fait, 0);
      const corps = EN_GRILLE.has(Q.data.succes[dans[0].ids[0]].sousCategorie)
        ? this.grilleSucces(montres, etats) : montres.map(e => this.entreeSucces(e, etats.get(e)!)).join('');
      const plis = [...replies].map(([r, l]) => {
        const n = l.reduce((k, e) => k + e.ids.length, 0), d = l.filter(e => e.genre === 'donjon').length;
        const quoi = d === l.length ? `${d} donjon${d > 1 ? 's' : ''} à découvrir · ${escB(r)}` : `${n} succès à découvrir · ${escB(r)}`;
        return `<div class="slock" data-montrer="${escB(`${cat}|${sous}|${r}`)}">${CADENAS_SVG}<div><b>${quoi}</b><small>${n} succès · ils se montrent quand tu y arrives. Cliquer pour les voir quand même.</small></div></div>`;
      }).join('');
      return `<div class="qh">${t}<span>${ok} / ${nb}</span></div>${corps}${plis}`;
    }).join('') || '<div class="vide">Aucun succès ne correspond.</div>';
  }
  /** Une entrée (6A) : ligne compacte pour un succès seul, carte à médailles (3A), à frise (2A) ou à pastilles (5A). */
  private entreeSucces(e: Entree, t: EtatEntree): string {
    const Q = this.world.quetes!, ouvert = this.succesOuverts.has(e.cle);
    if (e.genre === 'seul') return this.ligneSucces(e.ids[0], e.cle);
    const fini = t.fait === t.total, ptsF = e.ids.filter(id => Q.succes.has(id)).reduce((n, id) => n + Q.data.succes[id].points, 0);
    const ptsT = e.ids.reduce((n, id) => n + Q.data.succes[id].points, 0);
    const prochain = e.ids.findIndex(id => !Q.succes.has(id));
    let sous = '', bas = '';
    if (e.genre === 'donjon') {
      const base = Q.data.succes[e.ids[0]], niv = base.objectifs.find(o => 'niveau' in o) as { niveau: number } | undefined;
      sous = [e.region, niv ? `niveau ${niv.niveau}` : ''].filter(Boolean).join(' · ');
      bas = `<div class="meds">${e.ids.map((id, i) => `<span class="md ${Q.succes.has(id) ? 'ok' : ''}" title="${escB(Q.data.succes[id].description)}"><i>${Q.succes.has(id) ? '✓' : ''}</i>${e.etiquettes[i]}</span>`).join('')}</div>`;
    } else if (e.genre === 'serie') {
      const id = e.ids[prochain], s = id ? Q.data.succes[id] : null, [n, m] = s ? Q.progres(s.objectifs[0]) : [0, 0];
      sous = s ? `${n.toLocaleString('fr-FR')} / ${m.toLocaleString('fr-FR')} · prochain palier : ${s.nom}` : 'Tous les paliers obtenus';
      const k = e.ids.filter(x => Q.succes.has(x)).length, N = e.ids.length;
      bas = `<div class="frise" style="--n:${N}"><span class="fill" style="width:${Math.max(0, k - 1) / N * 100}%"></span>${e.ids.map((x, i) =>
        `<div class="pal ${Q.succes.has(x) ? 'ok' : ''} ${i === prochain ? 'next' : ''}" title="${escB(Q.data.succes[x].nom)} : ${escB(Q.data.succes[x].description)}"><i>${Q.succes.has(x) ? '✓' : ''}</i>${e.etiquettes[i]}</div>`).join('')}</div>`;
    } else {
      sous = fini ? 'Toutes les zones découvertes' : `${t.fait} zone${t.fait > 1 ? 's' : ''} sur ${t.total}`;
      bas = `<div class="zns">${e.ids.map((x, i) => Q.succes.has(x) ? `<span class="ok">${escB(e.etiquettes[i])}</span>` : '<span>???</span>').join('')}</div>`;
    }
    const s0 = Q.data.succes[e.ids[0]], m = this.marquesSucces({ ...s0, objectifs: e.ids.filter(id => !Q.succes.has(id)).flatMap(id => Q.data.succes[id].objectifs) });
    const ou = !fini && m.tags.length + m.points.length > 0;
    const actions = `${t.aRecuperer ? `<span class="btn" data-recg="${escB(e.cle)}">Récupérer${t.aRecuperer > 1 ? ` (${t.aRecuperer})` : ''}</span>` : ''}${ou ? `<span class="lien" data-oue="${escB(e.cle)}">📍 Où ?</span>` : ''}`;
    const details = ouvert && e.genre !== 'zones' ? `<div class="sgd">${e.ids.map(id => this.ligneSucces(id, `${e.cle}#${id}`)).join('')}</div>` : '';
    return `<div class="sg2 ${fini && !t.aRecuperer ? 'ok' : ''} ${t.aRecuperer ? 'arec' : ''} ${this.succesVu && e.ids.includes(this.succesVu) ? 'vu' : ''}" data-e="${escB(e.cle)}">
      <div class="sgh" ${e.genre !== 'zones' ? `data-tog="${escB(e.cle)}"` : ''}><img class="ic" src="${this.iconeEntree(e)}" alt="">
        <div class="t"><b>${escB(e.nom)}</b><small>${sous}</small></div>
        <div class="r"><b>${t.fait} / ${t.total}</b><small>${ptsF} / ${ptsT} pts</small></div>${e.genre !== 'zones' ? `<span class="chev ${ouvert ? 'on' : ''}">›</span>` : '<span></span>'}</div>
      ${bas}${actions ? `<div class="sga">${actions}</div>` : ''}${details}</div>`;
  }
  private iconeEntree(e: Entree): string {
    const m = /^serie:Métiers\|[^|]+\|metier:([a-z]+)$/.exec(e.cle);
    return m ? `assets/ui/metier_${m[1]}.png` : `assets/ui/succes/a_${e.icone}.webp`;
  }
  /** Garde-robe et Apparats (4A) : une case par panoplie ou par classe ; la case cliquée se déplie sous la grille. */
  private grilleSucces(es: Entree[], etats: Map<Entree, EtatEntree>): string {
    const Q = this.world.quetes!;
    const cases = es.map(e => {
      const t = etats.get(e)!, s = Q.data.succes[e.ids[0]];
      const points = e.genre === 'serie' ? e.ids.map((id, i) => `<i class="${Q.succes.has(id) ? 'ok' : ''}"></i>${e.etiquettes[i]}`).join(' ')
        : s.objectifs.map(o => `<i class="${t.fait || Q.objectifSuccesFait(o) ? 'ok' : ''}" title="${escB(o.nom)}"></i>`).join('')
          + `<span>${t.fait ? s.objectifs.length : s.objectifs.filter(o => Q.objectifSuccesFait(o)).length} / ${s.objectifs.length}</span>`;
      return `<div class="sca ${t.fait === t.total ? 'ok' : ''} ${t.aRecuperer ? 'arec' : ''} ${this.succesOuverts.has(e.cle) ? 'on' : ''}" data-tog="${escB(e.cle)}" data-e="${escB(e.cle)}">
        <b>${escB(e.nom)}</b><div class="dots">${points}</div></div>`;
    }).join('');
    const ouverts = es.filter(e => this.succesOuverts.has(e.cle)).flatMap(e => e.ids.map(id => this.ligneSucces(id, `${e.cle}#${id}`))).join('');
    return `<div class="scg">${cases}</div>${ouverts}`;
  }
  /** Ligne compacte d'un succès (6A) : icône, nom, prochain objectif, barre, points ; clic = objectifs, récompenses, Où ?, Épingler. */
  private ligneSucces(id: string, cle: string): string {
    const Q = this.world.quetes!, s = Q.data.succes[id], fait = Q.succes.has(id), rec = Q.aRecuperer(id), ouvert = this.succesOuverts.has(cle) || this.succesVu === id;
    const reste = s.objectifs.filter(o => !Q.objectifSuccesFait(o));
    const sous = fait ? (rec ? 'Récompense à récupérer' : 'Obtenu') : reste.length && s.objectifs.length > 1 ? reste.slice(0, 2).map(o => o.nom).join(', ') : s.description;
    const av = Math.round(Q.avancement(id) * 100);
    const droite = rec ? `<span class="btn" data-rec="${id}">Récupérer</span>` : fait ? '<span class="eta">✓</span>' : `<span class="mb"><i style="width:${av}%"></i></span>`;
    return `<div class="sl ${fait && !rec ? 'ok' : ''} ${rec ? 'arec' : ''} ${this.succesVu === id ? 'vu' : ''}" data-sid="${id}">
      <div class="slh" data-tog="${escB(cle)}"><img src="assets/ui/succes/a_${s.icone}.webp" alt=""><div class="t"><b>${s.nom}</b><small>${sous}</small></div>
        ${droite}<span class="p">${s.points} pt${s.points > 1 ? 's' : ''}</span><span class="chev ${ouvert ? 'on' : ''}">›</span></div>
      ${ouvert ? this.detailSucces(id, s) : ''}</div>`;
  }
  /** Détail déplié (4B compteurs, 4C récompenses, 4D « Où ? », 4E succès demandés cliquables, 7C épingler). */
  private detailSucces(id: string, s: SuccesDef): string {
    const Q = this.world.quetes!, fait = Q.succes.has(id), r = s.recompense;
    const it = r?.objet ? ITEMS.resources[r.objet] ?? ITEMS.equipment[r.objet] : null;
    const obs = `<div class="obs">${s.objectifs.map(o => {
      const [n, m] = fait ? [1, 1] : Q.progres(o), f = fait || n >= m;
      const nom = 'succes' in o ? `<a data-va="${o.succes}">${o.nom}</a>` : o.nom;
      return `<div class="ob ${f ? 'ok' : ''}"><span>${f ? '✓' : '•'} ${nom}</span>${m > 1 && !fait ? `<span>${n.toLocaleString('fr-FR')} / ${m.toLocaleString('fr-FR')}</span>` : ''}</div>`; }).join('')}</div>`;
    const rw = [r?.xp ? `<span><b>${r.xp}</b> XP</span>` : '', it ? `<span data-rtip="${r!.objet}">${iconHtml(it.icon)}${it.name}</span>` : '',
      `<span>${iconHtml(ITEMS.resources[PEPITE]?.icon ?? 0)}${pepitesSucces(s)} Pépites</span>`,
      r?.titre ? `<span>Titre « ${escB(r.titre)} »</span>` : '', r?.ornement ? `<span><img class="oi" src="assets/ui/succes/o_${r.ornement.icone}.webp" alt="">Ornement ${escB(r.ornement.nom)}</span>` : ''].filter(Boolean).join('');
    const m = this.marquesSucces(s), ou = !fait && m.tags.length + m.points.length > 0, epingle = Q.epingles.includes(id);
    return `<div class="sld"><div class="sub">${s.description}</div>${obs}<div class="rw">${rw}</div>
      ${fait ? '' : `<div class="sga">${ou ? `<span class="lien" data-ou="${id}">📍 Où ?</span>` : ''}<span class="lien ${epingle ? 'on' : ''}" data-epi="${id}">${epingle ? '★ Épinglé' : '☆ Épingler'}</span></div>`}</div>`;
  }
  /** Résumé (9A conseils, 9B épinglés, progression, derniers obtenus). */
  private vueResume(): string {
    const Q = this.world.quetes!, sc = this.scSucces(), all = sc.all;
    const cats = SUCCES_CATS.filter(c => all.some(([, s]) => categorieAffichee(s) === c.nom));
    const nRec = Q.nbARecuperer;
    const ouvert = (id: string) => { const e = sc.parId.get(id); return !!e && this.regionAtteinte(e.region); };
    const libres = all.filter(([id]) => !Q.succes.has(id) && ouvert(id));
    const pris = new Set<string>(), conseils: { k: string; id: string; txt: string }[] = [];
    const meilleur = (l: [string, SuccesDef][]) => l.filter(([id]) => !pris.has(id)).sort((a, b) => Q.avancement(b[0]) - Q.avancement(a[0]))[0];
    const reste = (s: SuccesDef) => s.objectifs.filter(o => !Q.objectifSuccesFait(o)).slice(0, 2).map(o => o.nom).join(', ') || s.description;
    // tout près : le plus avancé (hors séries)
    const pres = meilleur(libres.filter(([id]) => sc.parId.get(id)!.genre !== 'serie' && Q.avancement(id) > 0));
    if (pres) { pris.add(pres[0]); conseils.push({ k: 'Tout près', id: pres[0], txt: `${Math.floor(Q.avancement(pres[0]) * 100)} % · reste : ${reste(pres[1])}` }); }
    // dans ta zone : monstres de la sous-zone où tu es, ou la sous-zone elle-même
    const wg = this.world.worldGrid, p = this.world.player, ici = wg?.mapAt(p.x, p.y)?.sub, sa = ici != null ? this.world.zone.open?.subareas[String(ici)] : undefined;
    if (sa) {
      const z = meilleur(libres.filter(([, s]) => s.objectifs.some(o => !Q.objectifSuccesFait(o) && (('monstre' in o && (sa.monsters.includes(o.monstre) || sa.elite === o.monstre)) || ('sousZone' in o && o.sousZone === ici)))));
      if (z) { pris.add(z[0]); conseils.push({ k: `Dans ta zone · ${sa.name}`, id: z[0], txt: reste(z[1]) }); }
    }
    // série : le prochain palier le plus proche
    const serie = sc.entrees.filter(e => e.genre === 'serie').map(e => e.ids.find(id => !Q.succes.has(id))).filter((id): id is string => !!id && !pris.has(id))
      .sort((a, b) => Q.avancement(b) - Q.avancement(a))[0];
    if (serie) { const e = sc.parId.get(serie)!; const [n, m] = Q.progres(Q.data.succes[serie].objectifs[0]); conseils.push({ k: 'Série', id: serie, txt: `${e.nom} : ${n.toLocaleString('fr-FR')} / ${m.toLocaleString('fr-FR')}` }); }
    const derniers = [...Q.succes].filter(id => Q.visible(id)).reverse().slice(0, 5);
    const epingles = Q.epingles.filter(id => Q.visible(id));
    return `<div class="sxr">
      ${nRec ? `<div class="srec"><span><b>${nRec} récompense${nRec > 1 ? 's' : ''}</b> à récupérer</span><span class="btn" data-toutrec2>Tout récupérer</span></div>` : ''}
      ${conseils.length ? `<div class="qh">Prochains succès pour toi<span>niveau ${p.level}</span></div><div class="sug">${conseils.map(c => { const s = Q.data.succes[c.id];
        return `<div class="sgc" data-va="${c.id}"><span class="k">${escB(c.k)}</span><div class="sgt"><img src="assets/ui/succes/a_${s.icone}.webp" alt=""><b>${s.nom}</b></div><small>${escB(c.txt)}</small></div>`; }).join('')}</div>` : ''}
      ${epingles.length ? `<div class="qh">Épinglés<span>3 au plus, aussi dans le suivi à l'écran</span></div>${epingles.map(id => this.ligneSucces(id, `epi#${id}`)).join('')}` : ''}
      <div class="qh">Progression</div><div class="rg">${cats.map(c => { const ss = all.filter(([, s]) => categorieAffichee(s) === c.nom), n = ss.filter(([id]) => Q.succes.has(id)).length;
        return `<div class="rc" data-c2="${c.nom}"><div class="l"><b>${c.nom}</b><span>${n} / ${ss.length}</span></div><div class="sp2"><i style="width:${ss.length ? n / ss.length * 100 : 0}%;background:${c.couleur}"></i></div></div>`; }).join('')}</div>
      ${derniers.length ? `<div class="qh">Derniers obtenus</div>${derniers.map(id => this.ligneSucces(id, `der#${id}`)).join('')}` : ''}</div>`;
  }
  /** 9C : Titres et ornements à part, avec aperçu et ceux qu'il reste à gagner. */
  private vueTitres(): string {
    const Q = this.world.quetes!, all = this.scSucces().all, tPorte = Q.titre, oPorte = Q.ornement;
    const aGagner = (k: 'titre' | 'ornement') => all.filter(([id, s]) => s.recompense?.[k] && !Q.succes.has(id)).sort((a, b) => Q.avancement(b[0]) - Q.avancement(a[0]));
    const nom = escB(this.nomPerso() || 'Ton personnage');
    const apercu = `<div class="sap">${oPorte ? `<img src="assets/ui/succes/o_${oPorte.icone}.webp" alt="">` : ''}<div><span class="tt">${tPorte ? `« ${escB(tPorte)} »` : 'Aucun titre'}</span><b>${nom}</b></div></div>`;
    const ligneAG = ([id, s]: [string, SuccesDef], quoi: string) => `<div class="sl" data-sid="${id}"><div class="slh" data-va="${id}"><img src="assets/ui/succes/a_${s.icone}.webp" alt="">
      <div class="t"><b>${quoi}</b><small>${s.nom} · ${Math.floor(Q.avancement(id) * 100)} %</small></div><span class="mb"><i style="width:${Math.round(Q.avancement(id) * 100)}%"></i></span><span class="p">${s.points} pts</span><span class="chev">›</span></div></div>`;
    const onglets = `<div class="sto"><span class="${this.succesTO === 'titres' ? 'on' : ''}" data-to="titres">Titres (${Q.titres.length})</span><span class="${this.succesTO === 'orn' ? 'on' : ''}" data-to="orn">Ornements (${Q.ornements.length})</span></div>`;
    if (this.succesTO === 'titres') {
      const titres = Q.titres, ag = aGagner('titre');
      return `<div class="sxr">${onglets}${apercu}<div class="qh">Gagnés</div><div class="tchips"><span class="${tPorte ? '' : 'on'}" data-titre="">Aucun</span>${titres.map(t => `<span class="${t === tPorte ? 'on' : ''}" data-titre="${escB(t)}">${escB(t)}</span>`).join('')}</div>
        ${titres.length ? '' : '<div class="vide">Les gros succès donnent un titre (Le tour du monde, les Dofus…).</div>'}
        ${ag.length ? `<div class="qh">À gagner<span>${ag.length}</span></div>${ag.map(x => ligneAG(x, `« ${escB(x[1].recompense!.titre!)} »`)).join('')}` : ''}</div>`;
    }
    const orns = Q.ornements, ag = aGagner('ornement');
    return `<div class="sxr">${onglets}${apercu}<div class="qh">Gagnés</div>
      <div class="to orns"><span class="orn ${oPorte ? '' : 'on'}" data-orn="0" title="Aucun">∅</span>${orns.map(o => `<img class="orn ${oPorte?.id === o.id ? 'on' : ''}" data-orn="${o.id}" src="assets/ui/succes/o_${o.icone}.webp" alt="${escB(o.nom)}" title="${escB(o.nom)}">`).join('')}</div>
      ${orns.length ? '' : '<div class="vide">Les ornements officiels viennent des succès de niveau (100, 160, 200).</div>'}
      ${ag.length ? `<div class="qh">À gagner<span>${ag.length}</span></div>${ag.map(x => ligneAG(x, `Ornement ${escB(x[1].recompense!.ornement!.nom)}`)).join('')}` : ''}</div>`;
  }
  private lierSucces(l: HTMLElement) {
    const Q = this.world.quetes!, sc = this.scSucces();
    l.querySelectorAll<HTMLElement>('[data-rec]').forEach(e => e.addEventListener('click', ev => { ev.stopPropagation(); if (Q.recuperer(e.dataset.rec!)) this.changed(); }));
    l.querySelectorAll<HTMLElement>('[data-recg]').forEach(e => e.addEventListener('click', ev => {
      ev.stopPropagation(); let n = 0; for (const id of sc.entrees.find(x => x.cle === e.dataset.recg)?.ids ?? []) if (Q.recuperer(id)) n++; if (n) this.changed(); }));
    l.querySelectorAll<HTMLElement>('[data-toutrec2]').forEach(e => e.addEventListener('click', () => { if (Q.recupererTout()) this.changed(); }));
    l.querySelectorAll<HTMLElement>('[data-epi]').forEach(e => e.addEventListener('click', () => { Q.epingler(e.dataset.epi!); this.changed(); }));
    l.querySelectorAll<HTMLElement>('[data-tog]').forEach(e => e.addEventListener('click', ev => {
      if ((ev.target as HTMLElement).closest('[data-rec],[data-va] a')) return;
      const k = e.dataset.tog!; this.succesVu = null;
      if (!this.succesOuverts.delete(k)) this.succesOuverts.add(k);
      this.render();
    }));
    const versCarte = (s: SuccesDef) => { const m = this.marquesSucces(s); this.close(false); this.onCarte({ titre: s.nom, icone: 0, img: `assets/ui/succes/a_${s.icone}.webp`, ...m }); };
    l.querySelectorAll<HTMLElement>('[data-ou]').forEach(e => e.addEventListener('click', () => versCarte(Q.data.succes[e.dataset.ou!])));
    l.querySelectorAll<HTMLElement>('[data-oue]').forEach(e => e.addEventListener('click', () => {
      const en = sc.entrees.find(x => x.cle === e.dataset.oue); if (!en) return;
      const s0 = Q.data.succes[en.ids[0]];
      versCarte({ ...s0, nom: en.nom, objectifs: en.ids.filter(id => !Q.succes.has(id)).flatMap(id => Q.data.succes[id].objectifs) });
    }));
    l.querySelectorAll<HTMLElement>('[data-va]').forEach(e => e.addEventListener('click', ev => { ev.stopPropagation(); this.ouvrirSucces(e.dataset.va!); }));
    l.querySelectorAll<HTMLElement>('[data-c2]').forEach(e => e.addEventListener('click', () => { this.succesCat = e.dataset.c2!; this.succesSous = ''; this.render(); }));
    l.querySelectorAll<HTMLElement>('[data-montrer]').forEach(e => e.addEventListener('click', () => { this.succesMontres.add(e.dataset.montrer!); this.render(); }));
    l.querySelectorAll<HTMLElement>('[data-to]').forEach(e => e.addEventListener('click', () => { this.succesTO = e.dataset.to as 'titres' | 'orn'; this.render(); }));
    l.querySelectorAll<HTMLElement>('[data-titre]').forEach(e => e.addEventListener('click', () => { Q.titreChoisi = e.dataset.titre!; this.changed(); }));
    l.querySelectorAll<HTMLElement>('[data-orn]').forEach(e => e.addEventListener('click', () => { Q.ornementChoisi = +e.dataset.orn!; this.changed(); }));
    l.querySelectorAll<HTMLElement>('[data-rtip]').forEach(e => {
      const r = ITEMS.resources[e.dataset.rtip!], eq = ITEMS.equipment[e.dataset.rtip!];
      e.addEventListener('mouseenter', ev => { if (!r && !eq) return; this.tip.innerHTML = r ? this.resTip(r, e.dataset.rtip!) : this.equipFabTip(e.dataset.rtip!); this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
    });
  }
  /** « Où ? » (4D) : cartes de la sous-zone, des monstres demandés (sous-zones où ils vivent) et entrées des donjons. */
  private marquesSucces(s: SuccesDef): { tags: string[]; points: { x: number; y: number }[] } {
    const w = this.world, wg = w.worldGrid, open = w.zone.open;
    if (!wg || !open) return { tags: [], points: [] };
    const subs = new Set<number>(), points: { x: number; y: number }[] = [], donjons = new Set<string>();
    for (const o of s.objectifs) {
      if ('sousZone' in o) subs.add(o.sousZone);
      if ('donjon' in o) donjons.add(o.donjon);
      if ('defi' in o) donjons.add(o.defi[0]);
      if ('monstre' in o && !this.world.quetes!.objectifSuccesFait(o)) {
        for (const [k, sa] of Object.entries(open.subareas)) if (sa.monsters.includes(o.monstre) || sa.elite === o.monstre) subs.add(+k);
        for (const d of open.donjons ?? []) if (Object.values(d.salles).some(g => g.some(x => x.includes(o.monstre)))) donjons.add(d.nom);
      }
    }
    for (const d of donjons) { const po = w.entreeDonjon(d); if (po) points.push({ x: po.ends[0].x, y: po.ends[0].y }); }
    const tags = wg.world.maps.filter(m => !m.inside && subs.has(m.sub) && /^-?\d+_-?\d+$/.test(m.tag)).map(m => m.tag);
    return { tags, points };
  }

  /** Réglages façon « Options » de Dofus 3 (demande de Mathis, 2026-11-06) : catégories à gauche avec recherche,
   *  sections à droite avec leur « Réinitialiser », cases vertes. Contenu : choix 10A + 10B (ambiance), maquette Aperçu (sorts),
   *  maquette Son (8A volumes, 8B touche M). Tout est gardé dans le navigateur. */
  private optRecherche = '';
  /** Options › Compte : dernier message du code cadeau. */
  private codeMsg = '';
  /** Boutique Ogrines (« Apparats : » 13A) : onglet, recherche, article à confirmer, message, nombre d'articles montrés. */
  private bq = { onglet: 'accueil', rech: '', confirme: '', msg: '', max: 48, cacher: false, tri: 'prix' as 'prix' | 'rarete' | 'nom', raretes: [] as string[], choisi: null as string | null, essais: {} as Record<string, string> };
  /** Guide (touche G) : rubrique affichée et recherche. */
  private guideVue = 'bienvenue';
  private guideRecherche = '';

  /** Guide façon Dofus 3 (le « Guide de Sanstour » montré par Mathis) : rubriques à gauche, une page à droite, recherche.
   *  Remplace le texte d'aide qui s'affichait sur l'écran. */
  private renderGuide() {
    const w = this.win!, cls = this.world.player.cls, jauge = cls.rage.name, mob = cls.spells[cls.mobility]?.name ?? 'déplacement';
    const iop = cls.rage.mode === 'melee';
    const k = (t: string) => `<b class="k">${t}</b>`;
    // touches choisies dans Options › Touches (Réglages 3A), écrites selon le clavier
    const T = (id: string) => k(Touches.nomAction(id) || '—'), dr = this.reglages.deplacement === 'droit';
    const cG = dr ? 'Clic droit' : 'Clic gauche', cD = dr ? 'Clic gauche' : 'Clic droit';
    const PAGES: { id: string; titre: string; html: string }[] = [
      { id: 'bienvenue', titre: 'Bienvenue', html: `<p class="chapo">Explore le Monde des Douze, rencontre ses habitants et combats en temps réel : tes déplacements et tes sorts se jouent sans attendre.</p>
        <h3>Un monde à parcourir</h3><p>Passe d'une carte à l'autre sans chargement, entre dans les maisons par leurs portes et parle aux PNJ en cliquant dessus. La mini-carte en haut à droite montre les monstres (points rouges), les PNJ qui ont une quête (points verts) et ta destination (point doré).</p>
        <h3>Ton but</h3><p>Suis la quête affichée en bas à gauche. Une flèche au bord de l'écran (verte, bleue pour les quêtes répétables) montre le chemin : la porte, le portail ou le Zaap à prendre, avec le nom du but et la distance en cartes. Clic sur le titre de la quête pour en suivre une autre, sur ses objectifs pour voir le but sur la carte. Un losange vert flotte au-dessus des monstres qui comptent pour tes quêtes, et le Zaap le plus proche du but porte une étoile.</p>` },
      { id: 'combat', titre: 'Se déplacer et combattre', html: `<h3>À la souris</h3><p>${k(cG)} sur le sol : y aller (maintenu : suivre le curseur). Sur un monstre : s'approcher et l'attaquer.</p>
        <p>${k(`Maj + ${cG.toLowerCase()}`)}${Touches.nomAction('attaqueSouris') ? ` ou ${k(Touches.nomAction('attaqueSouris'))} maintenue` : ''} : attaquer sur place vers la souris, sans bouger.</p><p>${k(cD)} : lancer le sort de la case libre de la barre. ${k('Clic droit')} sur un PNJ : ses actions.</p>
        <h3>Esquiver</h3><p>${T('deplacement')} : ${mob}. Il a des charges qui se rechargent toutes seules.</p>
        <h3>Se soigner</h3><p>${T('potion')} : boire une potion. Chaque groupe de monstres vaincu en rend une.</p>
        <h3>Mourir</h3><p>Tu reviens au dernier point de retour. En mode Hardcore, la mort est définitive.</p>` },
      { id: 'sorts', titre: `Sorts et ${jauge}`, html: `<h3>La barre de sorts</h3><p>${[1, 2, 3, 4, 5, 6].map(i => T(`sort${i}`)).join(' ')} lancent les 6 sorts de la barre (Options › Touches pour les changer). Chaque sort coûte des PA, qui remontent tout seuls, et a sa recharge.</p>
        <p>${T('sorts')} ouvre la fenêtre des sorts : de nouveaux sorts arrivent aux niveaux officiels de Dofus. Glisse-les dans la barre.</p>
        <h3>${jauge}</h3><p>${iop ? 'La Rage monte quand tu frappes, surtout au corps à corps, et quand tu es touché.' : 'La Précision monte quand tu touches, surtout de loin (plus de 4 cases).'} Pleine, elle renforce ton prochain sort.</p>
        <p>Dans ${T('options')} Options, tu peux choisir comment lancer un sort : relâcher la touche, tout de suite, ou comme dans Dofus (touche puis clic).</p>` },
      { id: 'butin', titre: 'Inventaire et butin', html: `<h3>Ramasser</h3><p>Clique sur un objet au sol pour le ramasser. Les objets Épiques et mieux apparaissent aussi sur la mini-carte.</p>
        <h3>Raretés</h3><p>${(['commun', 'rare', 'epique', 'legendaire', 'mythique'] as const).map(r => `<span style="color:${RARITY_COLORS[r]}">${RARITY_NAMES[r]}</span>`).join(' · ')}</p>
        <h3>S'équiper</h3><p>${T('inventaire')} ouvre l'inventaire. Clic droit sur un objet : l'équiper ou le retirer. Les objets en trop se recyclent chez Kerubim Crépin, ou se brisent en runes chez Malek.</p>
        <p>${T('caracs')} ouvre les caractéristiques : chaque niveau donne 5 points à placer.</p>` },
      { id: 'havresac', titre: 'Le Havre-Sac', html: `<p>${T('havresac')} (ou l'icône du sac dans la colonne de menus) : 1,5 s d'incantation et tu entres dans ton Havre-Sac, ton monde de poche. Bouger ou être touché coupe l'incantation. Impossible dans un donjon ou poursuivi par des monstres.</p>
        <p>Le Poutch Ingball compte tes dégâts par seconde. ${T('havresac')} à nouveau te ramène là où tu étais ; l'arche est un Zaap vers le Bastion des Douze et tous ceux que tu as découverts.</p>
        <p>${T('deco')} chez toi : le mode déco. Pose les meubles officiels de tes thèmes, des socles de vitrine pour tes trophées, Dofus et familiers, des parcelles de potager (une récolte par jour) et un mannequin par préréglage d'équipement.</p>` },
      { id: 'zaaps', titre: 'Les Zaaps', html: `<p>Clique sur l'arche d'un Zaap : ton perso s'en approche et la liste s'ouvre. Le voyage est gratuit, vers le Bastion des Douze et tous les Zaaps que tu as découverts, rangés par zone.</p>
        <p>Il suffit de passer sur la carte d'un Zaap pour le découvrir : il devient aussi ton point de retour si tu tombes. Ceux que tu n'as pas encore vus sont grisés dans la liste et éteints sur la carte (${T('carte')}).</p>` },
      { id: 'bastion', titre: 'Le Bastion des Douze', html: `<p>Notre ville, en archipel au-dessus du Monde des Douze. On y va par n'importe quel Zaap (il est en tête de liste), par l'arche du Havre-Sac, ou avec une Potion de Rappel. Son Zaap te ramène ensuite là où tu étais.</p>
        <p>Les PNJ de service y vivent : Kerubim Crépin recycle tes objets en Pépites, Tissebelle vend les teintures et tient le miroir, Otomaï ses potions, Mère Bouillotte ses plats, Goultard les clés de donjon. Certains emménagent au fil de ton aventure. Chaque nation libérée y ajoutera son île.</p>` },
      { id: 'metiers', titre: 'Métiers', html: `<p>${T('metiers')} ouvre les métiers. Le Chasseur récupère de la viande sur les monstres quand tu portes une arme de chasse, et cuisine des plats qui soignent.</p>` },
      // « Montures : » 8B : la page des montures (capturer, monter, élever, enclos, HDV Créatures)
      ...(this.world.player.v07 ? [{ id: 'montures', titre: 'Montures', html: `<h3>Capturer</h3><p>Les Dragodindes sauvages vivent sur la Montagne des Koalaks (Territoire des dragodindes sauvages), les Muldos au Bassin des Muldos : les deux lieux sont marqués sur la carte. Mets un Filet de capture dans l'emplacement Capture de l'inventaire (${T('inventaire')}, clic droit sur le filet) et bats la bête : la chance se tire quand elle tombe, et le filet sert une fois, réussi ou non. Ta toute première capture est sûre.</p>
        <p>Le Filet de capture universel (20 %) se vend chez l'Éleveur de dragodindes, au Village d'Amakna, qui te confie aussi ta première quête. Le Bricoleur fabrique les Filets à Dragodinde et à Muldo renforcés (40 %, leur famille seulement). Une bête de première génération se prend un peu plus facilement. Une fois sur cent, une sauvage d'une couleur plus rare apparaît avec un liseré doré.</p>
        <h3>Monter</h3><p>${T('monture')} ou le bouton au-dessus de ta barre : monter ou descendre (+40 % de vitesse, plus avec la Fougue). Tu descends au premier coup, et ta première attaque depuis la selle est une Charge : un bond sur la cible, des dégâts et une poussée. Hors combat depuis 3 s, tu remontes tout seul en courant (réglage dans la fenêtre des montures).</p>
        <p>${T('galop')} : Galop, 2 s de sprint toutes les 10 s. ${T('courseQuete')} : ta monture court seule vers le but de la quête suivie ; sur la carte (${T('carte')}), un clic sur un lieu l'y envoie. Le moindre geste l'arrête.</p>
        <h3>Élever</h3><p>${T('elevage')} ouvre la fenêtre des montures : la part de ton XP qu'elle prend (0 à 90 %), ses traits, l'enclos du Havre-Sac (les voisins se transmettent leurs traits, même jeu fermé), l'enclos d'Amakna à louer, les croisements, les expéditions et le carnet des races. Les montures se vendent et s'achètent à l'Hôtel de Vente (Créatures).</p>` }] : []),
      { id: 'quetes', titre: 'Quêtes et succès', html: `<p>Un PNJ qui a une quête porte une icône au-dessus de la tête. Le suivi en bas à gauche montre l'étape en cours.</p>
        <p>Le journal des quêtes et les succès s'ouvrent depuis la colonne de menus, à droite de l'écran.</p>` },
      { id: 'touches', titre: 'Toutes les touches', html: `<div class="keys">${[[cG, 'aller / attaquer (maintenu : continuer)'], [`Maj + ${cG.toLowerCase()}`, 'attaquer sur place'], ...(Touches.nomAction('attaqueSouris') ? [[Touches.nomAction('attaqueSouris'), 'attaquer vers la souris (maintenue)']] : []), [cD, 'sort de la barre (case libre)'],
          ...Touches.ACTIONS.filter(a => (a.id !== 'dofus' || this.world.player.v03) && Touches.nomAction(a.id)).map(a => [Touches.nomAction(a.id), a.nom.toLowerCase()]),
          ['Molette', 'zoom'], ['Échap', 'fermer, menu']]
          .map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div>` },
    ];
    const q = this.guideRecherche.trim().toLowerCase();
    const texte = (h: string) => h.replace(/<[^>]+>/g, ' ').toLowerCase();
    const vues = PAGES.filter(pg => !q || `${pg.titre} ${texte(pg.html)}`.toLowerCase().includes(q));
    const vu = vues.find(pg => pg.id === this.guideVue) ?? vues[0];
    const nav = vues.map(pg => `<div class="it ${pg === vu ? 'on' : ''}" data-page="${pg.id}">${pg.titre}</div>`).join('') || '<div class="vide">Rien ne correspond.</div>';
    w.innerHTML = `${this.title('Guide', 'guide')}<div class="ob">
      <div class="nav"><input type="search" placeholder="Rechercher dans le guide" value="${this.guideRecherche.replace(/"/g, '&quot;')}" data-cherche><div class="cats">${nav}</div></div>
      <div class="main">${vu ? `<div class="grp"><h2>${vu.titre}</h2><div class="page">${vu.html}</div></div>` : ''}</div></div>`;
    w.querySelectorAll<HTMLElement>('[data-page]').forEach(e => e.addEventListener('click', () => { this.guideVue = e.dataset.page!; this.render(); }));
    const ch = w.querySelector<HTMLInputElement>('[data-cherche]')!;
    ch.addEventListener('input', () => { this.guideRecherche = ch.value; this.render(); const n = this.win?.querySelector<HTMLInputElement>('[data-cherche]'); n?.focus(); n?.setSelectionRange(n.value.length, n.value.length); });
    ch.addEventListener('keydown', e => e.stopPropagation());
  }
  /** Menu principal façon Dofus 3 (Échap quand aucune fenêtre n'est ouverte) : le jeu continue derrière, comme les autres fenêtres. */
  private renderMenu() {
    const w = this.win!, perso = !!this.onAccueil;
    w.innerHTML = `<div class="ttl"><b>Menu principal</b><span class="x" data-close title="Fermer (Échap)"></span></div>
      <div class="mp">
        <div class="grp">${perso ? '<span class="mb" data-m="persos">Changer de personnage</span>' : '<span class="mb off" title="Partie sans personnage">Changer de personnage</span>'}</div>
        <div class="grp"><span class="mb" data-m="opt"><img src="assets/ui/menu/options.png" alt="">Options</span>
          <span class="mb" data-m="accueil" title="La partie est sauvegardée"><svg viewBox="0 0 20 20"><path d="M11 3H4v14h7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10h10m-4-4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="2"/></svg>Déconnecter</span></div>
        <div class="grp"><span class="mb jeu" data-m="jeu">Revenir au jeu</span></div>
      </div>`;
    w.querySelectorAll<HTMLElement>('[data-m]').forEach(e => e.addEventListener('click', () => {
      const m = e.dataset.m;
      if (m === 'opt') this.show('opt');
      else if (m === 'jeu') this.close();
      else { this.close(); this.onMenu?.(m as 'persos' | 'accueil'); }
    }));
  }

  /** Aides dépliées (Réglages 10A : petite flèche à droite de l'option). */
  private optAides = new Set<string>();
  /** Fenêtre des touches (Réglages 3A) ouverte, action qui attend sa nouvelle touche, message (doublon, touche réservée). */
  private touchesVue = false;
  private touchesEcoute: string | null = null;
  /** « Confort 2 : » 4B : bouton du jeu en attente d'un bouton de la manette. */
  private boutonEcoute: number | null = null;
  private touchesMsg = '';
  /** Vrai pendant qu'on choisit une touche : la scène n'y réagit pas. */
  /** Options ouvertes depuis l'écran d'accueil (11A) : les fenêtres passent devant lui jusqu'à leur fermeture. */
  devant() { this.root.style.zIndex = '30'; }
  get capteTouches() { return this.touchesVue && this.mode === 'opt' && !!this.win; }
  private compteHtml() {
    const e = (t: string) => escB(t);
    const ok = Compte.enLigne, adm = ok && !!Compte.infos?.admin;
    return `<div class="cpt"><div class="og"><b>${ok ? Compte.ogrines.toLocaleString('fr-FR') : '—'}</b><span>Ogrines</span></div>
      ${ok ? '' : '<p>Connecte-toi avec Discord à l\'accueil (mode « En ligne ») pour recevoir des Ogrines et utiliser un code.</p>'}
      <div class="cl"><input type="text" data-code placeholder="DIABLO-XXXX-XXXX ou IDLUS-…" maxlength="32" ${ok ? '' : 'disabled'} aria-label="Code cadeau"><span class="btn" data-cbtn="utiliser">Utiliser le code</span></div>
      ${this.codeMsg ? `<div class="cm">${e(this.codeMsg)}</div>` : ''}
      ${adm ? `<details class="adm"><summary>Créer un code (admin)</summary>
        <div class="cl"><input type="number" data-cc="ogrines" min="0" max="100000" value="500" title="Ogrines"><input type="number" data-cc="max" min="1" value="1" title="Utilisations"><input type="number" data-cc="jours" min="1" value="7" title="Jours"></div>
        <div class="cl"><input type="text" data-cc="objets" placeholder="Objets ou apparats (ids, séparés par des virgules)"><input type="text" data-cc="code" placeholder="Nom (option)" maxlength="32"></div>
        <div class="cl"><span class="btn" data-cbtn="creer">Créer</span></div></details>` : ''}</div>`;
  }
  private brancherCompte(w: HTMLElement) {
    const champ = w.querySelector<HTMLInputElement>('[data-code]');
    const utiliser = async () => {
      if (!champ?.value.trim()) return;
      const r = await Compte.utiliserCode(champ.value);
      if ('erreur' in r) { this.codeMsg = r.erreur; this.render(); return; }
      // 11D : les objets du code arrivent sur le perso joué (apparat = collection, sinon sac)
      const noms: string[] = [];
      for (const id of r.objets) {
        if (APPARATS.objets[id]) { this.world.ajouterApparat(id); noms.push(APPARATS.objets[id].name ?? id); }
        else if (ITEMS.equipment[id] || ITEMS.resources?.[id]) { this.world.donnerObjet(id); noms.push(nomObjet(id)); }
      }
      // Vétéran d'Idlus : titre, ornement, auréole selon le palier (world.recevoirIdlus)
      if (r.idlus) { this.world.recevoirIdlus(r.idlus.palier, r.idlus.adieu); noms.push(...nomsIdlus(r.idlus.palier, r.idlus.adieu)); }
      this.codeMsg = `Code utilisé : ${r.ogrines ? `+${r.ogrines} Ogrines` : ''}${r.ogrines && noms.length ? ', ' : ''}${noms.join(', ')}.`;
      Son.jouer(MANIFESTE.ui.ok, 'interface');
      this.render();
    };
    champ?.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') void utiliser(); });
    w.querySelectorAll<HTMLInputElement>('.cpt input').forEach(i => i.addEventListener('keydown', ev => ev.stopPropagation()));
    w.querySelector('[data-cbtn="utiliser"]')?.addEventListener('click', () => void utiliser());
    w.querySelector('[data-cbtn="creer"]')?.addEventListener('click', async () => {
      const v = (k: string) => w.querySelector<HTMLInputElement>(`[data-cc="${k}"]`)?.value.trim() ?? '';
      this.codeMsg = await Compte.creerCode({ ogrines: +v('ogrines') || 0, max: +v('max') || 1, jours: +v('jours') || 7, objets: v('objets').split(/[\s,]+/).filter(Boolean), ...(v('code') ? { code: v('code') } : {}) });
      this.render();
    });
  }
  private renderOpt() {
    const w = this.win!, r = this.reglages;
    const vieux = w.querySelector<HTMLElement>('.main')?.scrollTop ?? 0;   // la page garde sa place quand une option la redessine
    const heures: [string, string][] = [['auto', 'Heure du PC'], ['jour', 'Jour'], ['soir', 'Soir'], ['nuit', 'Nuit']];
    type Opt = { k: string; nom: string; aide?: string } & ({ t: 'range'; min: number; max: number; unite?: string } | { t: 'check' } | { t: 'select'; choix: [string, string][] });
    type Sec = { id: string; titre: string; opts: Opt[]; html?: string; reset?: () => void };
    const T = (id: string) => Touches.nomAction(id) || 'aucune touche';
    const droit = r.deplacement === 'droit';
    const GROUPES: { nom: string; desc: string; secs: Sec[] }[] = [
      { nom: 'Interface', desc: 'Ces options règlent la façon de jouer et ce que l\'écran montre en jeu.', secs: [
        // « Jeu au doigt : » 18A : toutes les options du téléphone ensemble
        ...(tactileActif() ? [{ id: 'telephone', titre: 'Téléphone', opts: [
          { k: 'telDisposition', nom: 'Disposition des boutons', aide: 'Droitier : Attaque et sorts à droite. Gaucher : tout en miroir. Petites mains : plus près du bord, un peu plus petits. Honor déplié : plus grands.', t: 'select', choix: [['droitier', 'Droitier'], ['gaucher', 'Gaucher'], ['petites', 'Petites mains'], ['deplie', 'Honor déplié']] },
          { k: 'telTaille', nom: 'Taille des boutons', t: 'range', min: 70, max: 140 },
          { k: 'telTexte', nom: 'Taille du texte des fenêtres', t: 'range', min: 90, max: 140 },
          { k: 'telFps', nom: 'Images par seconde', aide: '30 chauffe beaucoup moins et use moins la batterie ; sous 20 % de batterie, le jeu repasse à 30 tout seul.', t: 'select', choix: [['30', '30'], ['60', '60']] },
          { k: 'telOpacite', nom: 'Opacité des boutons', t: 'range', min: 30, max: 100 },
          { k: 'telPotionAuto', nom: 'Potion auto sous (0 = jamais)', aide: 'Une potion se boit toute seule quand ta vie passe sous ce seuil.', t: 'range', min: 0, max: 60 },
          { k: 'telBondBouton', nom: 'Bouton Bond en plus du balayage', aide: 'Le balayage vers le haut, du côté des sorts, marche toujours.', t: 'check' },
          { k: 'telAttaqueAuto', nom: 'Attaque auto', aide: 'Ton perso frappe tout seul le monstre à portée quand tu ne touches à rien.', t: 'check' },
          { k: 'telVibrer', nom: 'Vibrations', aide: 'Bond, verrou d\'un monstre, vie basse, objet meilleur que le tien.', t: 'check' },
          { k: 'aideVisee', nom: 'Aide à la visée', aide: 'Jusqu\'où un sort touché sans glisser va chercher un monstre : faible 6 cases, normale 10, forte 14.', t: 'select', choix: [['faible', 'Faible'], ['normale', 'Normale'], ['forte', 'Forte']] },
        ], reset: () => { window.dispatchEvent(new CustomEvent('diablofus:tactile', { detail: 'disposition' })); },
          html: '<div class="obtns"><span class="btn" data-obtn="tactile">Personnaliser les boutons</span></div><div class="keys"><b>Pouce gauche</b><span>joystick (n\'importe où à gauche)</span><b>Toucher le sol</b><span>y aller ; doigt maintenu : il suit</span><b>Toucher un monstre</b><span>le verrouiller</span><b>Glisser depuis un sort</b><span>viser ; ✕ en haut ou retour au bouton : annuler</span><b>Balayer vers le haut</b><span>Bond</span><b>Pincer</b><span>zoom</span><b>Potion maintenue</b><span>roue des consommables</span></div>' }] as Sec[] : []),
        { id: 'general', titre: 'Général', opts: [
          { k: 'lancer', nom: 'Lancer un sort', t: 'select', choix: [['relache', 'Maintenir pour voir, relâcher pour lancer'], ['immediat', 'Tout de suite (aperçu avec Alt)'], ['dofus', 'Comme Dofus : touche puis clic']] },
          { k: 'approche', nom: 'Monstre hors de portée : s\'approcher avant de lancer', t: 'check' },
          { k: 'juice', nom: 'Effets d\'impact (tremblement, gel d\'image)', aide: `Touche ${T('impact')}.`, t: 'check' },
          { k: 'flecheQuete', nom: 'Aides de quête', aide: 'Flèche au bord de l\'écran et sur la mini-carte, losange sur les monstres de quête, Zaap conseillé. Clic sur le titre du suivi : changer de quête ; sur ses objectifs : la carte.', t: 'check' },
          { k: 'chiffres', nom: 'Chiffres de dégâts', aide: 'Les dégâts donnés et reçus, au-dessus des monstres et de ton perso.', t: 'check' },
          { k: 'tailleChiffres', nom: 'Taille des chiffres', t: 'select', choix: [['petite', 'Petite'], ['normale', 'Normale'], ['grande', 'Grande']] },
          { k: 'dps', nom: 'Compteur de dégâts par seconde', aide: 'Petit cadre sous la mini-carte. Il repart de zéro quand tu n\'as touché personne pendant 4 s.', t: 'check' },
          { k: 'barresVie', nom: 'Barres de vie des monstres', t: 'select', choix: [['blesses', 'Monstres blessés'], ['toujours', 'Toujours'], ['survol', 'Monstre survolé']] },
          { k: 'zoomMolette', nom: 'Zoom à la molette de la souris', t: 'check' },
          { k: 'deplacement', nom: 'Bouton de déplacement', aide: `L'autre bouton lance le sort de la case « ${droit ? 'Clic G' : 'Clic D'} » de la barre. Le clic droit sur un PNJ ouvre toujours ses actions.`, t: 'select', choix: [['gauche', 'Clic gauche'], ['droit', 'Clic droit']] },
        ], html: '<div class="obtns"><span class="btn" data-obtn="zoom">Remettre le zoom de départ</span></div>' },
        { id: 'touches', titre: 'Touches', opts: [
          { k: 'clavier', nom: 'Clavier', aide: `Détecté : ${Touches.clavier() === 'azerty' ? 'AZERTY' : 'QWERTY'}. Les touches restent à la même place sur le clavier, seul leur nom change.`, t: 'select', choix: [['auto', 'Détecté tout seul'], ['azerty', 'AZERTY'], ['qwerty', 'QWERTY']] },
        ], reset: () => { r.touches = {}; r.clavier = 'auto'; },
          html: `<div class="obtns"><span class="btn" data-obtn="touches">Configurer les touches</span><span class="btn" data-obtn="rtouches">Réinitialiser les touches</span></div>
          <div class="keys">${[[droit ? 'Clic droit' : 'Clic gauche', 'aller / attaquer (maintenu : continuer)'], [`Maj + ${droit ? 'clic droit' : 'clic'}`, 'attaquer sur place'], [droit ? 'Clic gauche' : 'Clic droit', 'sort de la case « clic » de la barre'],
            [Touches.ACTIONS.slice(0, 6).map(a => Touches.nomAction(a.id)).join(' '), 'barre de sorts'], [T('deplacement'), 'déplacement'], [T('potion'), 'potion'], ['Alt', 'aperçu des sorts, noms'], ['Molette', 'zoom'], ['Échap', 'fermer, menu']]
            .map(([k, d]) => `<b>${k}</b><span>${d}</span>`).join('')}</div>` },
        { id: 'manette', titre: 'Manette', opts: [
          { k: 'controles', nom: 'Jouer avec', aide: 'Automatique : le jeu suit ce que tu touches en dernier. Clavier et souris : la manette ne fait plus rien. Manette : la visée reste à la manette même si la souris ou l\'écran tactile bouge.', t: 'select', choix: [['auto', 'Automatique'], ['clavier', 'Clavier et souris'], ['manette', 'Manette']] },
          { k: 'vibrations', nom: 'Vibrations', aide: 'Gros coup reçu, coup critique, butin Légendaire ou mieux, boss qui arrive.', t: 'check' },
          { k: 'aideVisee', nom: 'Aide à la visée', aide: 'Jusqu\'où l\'auto-visée va chercher un monstre : faible 6 cases, normale 10, forte 14.', t: 'select', choix: [['faible', 'Faible'], ['normale', 'Normale'], ['forte', 'Forte']] },
          { k: 'modeConsole', nom: 'Mode console', aide: 'Barre de sorts mini qui se cache hors combat, textes plus grands. Automatique : sur un petit écran tenu à la main (AYN Thor…).', t: 'select', choix: [['auto', 'Automatique'], ['oui', 'Oui'], ['non', 'Non']] },
          { k: 'zoneMorte', nom: 'Zone morte des sticks', aide: 'Monte-la si ton perso avance tout seul ou si le curseur glisse (stick qui dérive).', t: 'range', min: 5, max: 50 },
          { k: 'vitesseCurseur', nom: 'Vitesse du curseur', aide: 'Le curseur du stick droit dans les menus.', t: 'range', min: 50, max: 200 },
          { k: 'disposition', nom: 'Disposition des boutons', aide: 'Thor : celle de base. Gâchettes = sorts : les sorts 1 à 4 sur RB RT LT LB. Gaucher : tout en miroir (croix et boutons, gâchettes, sticks). Les menus gardent A = cliquer, B = retour.', t: 'select', choix: [['thor', 'Thor'], ['gachettes', 'Gâchettes = sorts'], ['gaucher', 'Gaucher']] },
        ], reset: () => { r.controles = 'auto'; r.vibrations = true; r.modeConsole = 'auto'; r.aideVisee = 'normale'; r.zoneMorte = 0.25; r.vitesseCurseur = 1; r.disposition = 'thor'; r.boutons = undefined; this.boutonEcoute = null; capturerBouton(null); },
          html: `${this.boutonsManetteHtml(r)}<div class="obtns"><a class="btn" href="appli/diablofus-thor.apk" download title="Android 10 ou plus : le jeu en haut, l'écran du bas en bas, sans Chrome">Appli Android pour la Thor</a><a class="btn" href="https://assets.diablofus.com/appli/diablofus-gecko.apk" download title="La même appli avec son propre moteur (celui de Firefox, ~100 Mo) : ne dépend plus du WebView de la Thor">Appli Thor, moteur Firefox</a></div><div class="keys">${[['Stick gauche', 'marcher'], ['Stick droit', 'viser (sinon auto-visée) ; pichenette : cible suivante ; dans un menu : curseur'], ['A', 'frapper ; maintenu : parler, ramasser, Zaap… (la bulle dit quoi)'], ['RT', 'sort de la case « Clic D »'], ['X Y B RB', 'sorts 1 à 4'], ['LT / R3', 'sorts 5 / 6'], ['LB', 'déplacement (Bond, Saut…)'],
            ['Croix', '↓ potion (maintenue : roue des consommables) · ↑ boisson · ← coffre · → carte en surimpression'], ['LT maintenue + X Y B A', 'invocations de l\'Osamodas (LT + RB : sort 5)'], ['Start', 'menu (LB / RB : onglet) ; la partie s\'arrête si tu joues seul'], ['Select', 'carte du monde (onglet suivant de l\'écran du bas)'], ['L3', 'marche auto vers la flèche ; maintenu : Havre-Sac'], ['Dans un menu', 'croix : bouton suivant · A : cliquer · X : clic droit · Y : double clic · B : fermer']]
            .map(([k, d]) => `<b>${k}</b><span>${d}</span>`).join('')}</div>` },
        { id: 'modules', titre: 'Modules d\'interface', opts: [
          { k: 'verrou', nom: 'Verrouiller la position des modules', aide: 'Décoche pour glisser le cadre du perso, la mini-carte, le suivi de quête, le compteur de dégâts et le tchat où tu veux.', t: 'check' },
          { k: 'coords', nom: 'Afficher les coordonnées de la carte', aide: 'Sous la mini-carte, comme [6,-19].', t: 'check' },
          { k: 'recoltesMini', nom: 'Mes récoltes sur la mini-carte', aide: 'Un point vert pour chaque ressource que tes métiers savent récolter, doré pour une ressource dorée.', t: 'check' },
        ], reset: () => { r.verrou = true; r.coords = true; r.modules = {}; }, html: '<div class="obtns"><span class="btn" data-obtn="modules">Réinitialiser l\'affichage</span></div>' },
        // « Tchat : » 9A + 9B (et 7A : l'heure)
        { id: 'tchat', titre: 'Tchat', opts: [
          { k: 'chatHeure', nom: 'Heure devant chaque message', t: 'check' },
          { k: 'chatFond', nom: 'Fond du tchat', aide: 'Opacité du fond quand le tchat est ouvert (Entrée ou survol).', t: 'range', min: 0, max: 100 },
          { k: 'chatTexte', nom: 'Taille du texte', t: 'range', min: 80, max: 150 },
          { k: 'chatEffacement', nom: 'Les messages s\'effacent après', aide: 'Quand tu n\'écris pas, seuls les derniers messages flottent un moment au-dessus du suivi de quête.', t: 'select', choix: [['10', '10 secondes'], ['20', '20 secondes'], ['60', '1 minute'], ['0', 'Jamais']] },
          { k: 'chatTout', nom: 'Recevoir le canal Tout', aide: 'Les messages de tous les joueurs en ligne.', t: 'check' },
          { k: 'chatBastion', nom: 'Recevoir le canal Bastion', aide: 'Les messages des joueurs du Bastion des Douze.', t: 'check' },
        ], reset: () => { r.chatOnglets = REGLAGES_DEFAUT.chatOnglets.map(o => ({ nom: o.nom, f: [...o.f] })); r.chatTaille = [...REGLAGES_DEFAUT.chatTaille]; const m = { ...r.modules }; delete m.chat; r.modules = m; },
          html: '<div class="keys"><b>Entrée</b><span>écrire (Échap : fermer)</span><b>Bouton à gauche du champ</b><span>choisir où tu parles</span><b>Clic droit sur un onglet</b><span>ce qu\'il montre, son nom</span><b>Coin en haut à droite</b><span>taille du tchat</span><b>Ctrl + clic sur un objet</b><span>le montrer (pendant que tu écris)</span><b>↑ / Tab</b><span>derniers messages / compléter un nom</span></div>' },
        { id: 'ambiance', titre: 'Ambiance du monde', opts: [
          { k: 'heure', nom: 'Heure', aide: `En ce moment : ${this.heureNom()}`, t: 'select', choix: heures },
          { k: 'lumieres', nom: 'Lumières (halos, feux)', t: 'range', min: 0, max: 200 },
          { k: 'saturation', nom: 'Couleurs (moins = adouci)', t: 'range', min: 50, max: 120 },
          { k: 'chaleur', nom: 'Chaleur de la lumière', t: 'range', min: -100, max: 100, unite: '' },
        ] },
      ] },
      { nom: 'Affichage', desc: 'Ces options règlent l\'image du jeu. Sur un petit PC, la qualité Basse ou Moyenne rend le jeu plus fluide.', secs: [
        { id: 'ecran', titre: 'Écran', opts: [
          { k: 'pleinEcran', nom: 'Mode d\'affichage', aide: 'F11 passe aussi le navigateur en plein écran.', t: 'select', choix: [['fenetre', 'Fenêtré'], ['plein', 'Plein écran']] },
          { k: 'echelle', nom: 'Échelle de l\'interface', t: 'range', min: 80, max: 150 },
          { k: 'echelleConsole', nom: 'Échelle en mode console', aide: 'Sur la Thor (mode console), l\'interface prend cette taille ; celle du PC ne change pas.', t: 'range', min: 60, max: 150 },
          { k: 'toujoursAllume', nom: 'Écran toujours allumé', aide: 'Pendant une partie, l\'écran ne s\'éteint pas tout seul.', t: 'check' },
        ], reset: () => { r.echelle = 1; r.echelleConsole = 1; r.toujoursAllume = true; } },
        { id: 'graphismes', titre: 'Graphismes', opts: [
          { k: 'qualite', nom: 'Qualité prédéfinie', aide: 'Basse : sans vent, eau animée ni particules, lumières douces, résolution normale, 30 images par seconde. Moyenne : sans particules, 60 images. Haute : tout, sans limite.', t: 'select', choix: [['basse', 'Basse'], ['moyenne', 'Moyenne'], ['haute', 'Haute'], ['perso', 'Personnalisée']] },
          { k: 'resolution', nom: 'Résolution', aide: 'Écran : net, aux vrais pixels de ton écran. Équilibrée : entre les deux, conseillée sur console. Normale : bien plus rapide si Windows est réglé à 125 % ou 150 %, image un peu moins nette.', t: 'select', choix: [['ecran', 'Écran (net)'], ['moyenne', 'Équilibrée'], ['normale', 'Normale (rapide)']] },
          { k: 'fps', nom: 'Images par seconde', t: 'select', choix: [['30', '30'], ['60', '60'], ['120', '120'], ['0', 'Sans limite']] },
          { k: 'compteurFps', nom: 'Afficher le compteur d\'images (FPS)', aide: `Dans le coin de la mini-carte.${Touches.nomAction('fps') ? ` Touche ${Touches.nomAction('fps')}.` : ''}`, t: 'check' },
          { k: 'zoom', nom: 'Zoom de départ', t: 'range', min: 55, max: 120 },
          { k: 'vent', nom: 'Arbres au vent', t: 'check' },
          { k: 'eau', nom: 'Eau animée', t: 'check' },
          { k: 'transparence', nom: 'Voir à travers le décor', aide: 'Le décor devant ton perso s\'efface, les monstres cachés ont une silhouette rouge.', t: 'check' },
          { k: 'particules', nom: 'Particules (spores, braises…)', t: 'check' },
        ] },
        // « Fluidité Thor : » 1B : chaque allègement du mode console a sa case (on coupe, on regarde le compteur)
        ...(modeConsole() ? [{ id: 'allegements', titre: 'Allègements du mode console', opts: [
          ...ALLEGEMENTS.map(([k, nom, aide]) => ({ k, nom, aide, t: 'check' as const })),
          ...(appliNative()?.frequence ? [{ k: 'hzEcran', nom: 'Fréquence de l\'écran', aide: 'La plus haute : 120 images par seconde sur la Thor quand le jeu les tient. 60 Hz : rythme régulier, batterie ménagée.', t: 'select' as const, choix: [['max', 'La plus haute'], ['60', '60 Hz']] as [string, string][] }] : []),
        ], reset: () => { for (const [k] of ALLEGEMENTS) r[k] = true; r.hzEcran = 'max'; } }] : []),
      ] },
      { nom: 'Son', desc: `Ces options règlent la musique et les sons du jeu. ${T('muet')} coupe ou remet tout le son.`, secs: [
        { id: 'son', titre: 'Général', opts: [
          { k: 'muet', nom: 'Couper tout le son', aide: T('muet'), t: 'check' },
          { k: 'volume', nom: 'Volume général', t: 'range', min: 0, max: 100 },
          { k: 'volMusique', nom: 'Musique', t: 'range', min: 0, max: 100 },
          { k: 'volEffets', nom: 'Effets (sorts, coups)', t: 'range', min: 0, max: 100 },
          { k: 'volMonstres', nom: 'Monstres (cris)', t: 'range', min: 0, max: 100 },
          { k: 'volAmbiance', nom: 'Ambiance (vent, eau, feu, Zaap)', t: 'range', min: 0, max: 100 },
          { k: 'volInterface', nom: 'Interface (fenêtres, niveau, quêtes)', t: 'range', min: 0, max: 100 },
          { k: 'musiqueBoss', nom: 'Musique de combat des boss', aide: 'Sinon, la musique de la zone continue pendant les combats de boss.', t: 'check' },
        ] },
      ] },
      // « Apparats : » 10A + 11A + 12A : Ogrines du compte, codes cadeaux (jamais d'achat en argent)
      { nom: 'Compte', desc: 'Les Ogrines vont sur ton compte Discord : elles ne s\'achètent pas, elles viennent des codes cadeaux et des événements.', secs: [
        { id: 'compte', titre: 'Ogrines et codes cadeaux', opts: [], html: this.compteHtml() },
      ] },
      { nom: 'Alertes', desc: 'Ces options règlent ce qui te prévient pendant que tu joues.', secs: [
        { id: 'alertes', titre: 'Alertes', opts: [
          { k: 'alerteButin', nom: 'Son quand un objet Épique ou mieux tombe', t: 'check' },
          { k: 'pulsePv', nom: 'Bords de l\'écran qui battent en rouge sous 25 % de PV', t: 'check' },
        ] },
      ] },
    ];
    // « Menus suite » 9C : au téléphone sans manette, ni page Touches ni page Manette
    if (tactileActif() && !manetteActive()) for (const g of GROUPES) g.secs = g.secs.filter(sc => sc.id !== 'touches' && sc.id !== 'manette');
    const R = r as unknown as Record<string, unknown>;
    const val = (k: string): unknown => k === 'juice' ? this.juice.get() : k === 'pleinEcran' ? (document.fullscreenElement ? 'plein' : 'fenetre') : k === 'fps' ? String(r.fps ?? 0) : R[k];
    const q = this.optRecherche.trim().toLowerCase();
    const garde = (o: Opt) => !q || `${o.nom} ${o.aide ?? ''}`.toLowerCase().includes(q);
    const ligne = (o: Opt) => {
      const ouvert = this.optAides.has(o.k) || (!!q && !!o.aide);
      const fl = o.aide ? `<i class="fl ${ouvert ? 'on' : ''}" data-aide="${o.k}" title="Aide"></i>` : '<i></i>';
      const aide = o.aide && ouvert ? `<small>${o.aide}</small>` : '';
      if (o.t === 'check') return `<label class="row ck ${val(o.k) ? 'on' : ''}"><input type="checkbox" data-ck="${o.k}" ${val(o.k) ? 'checked' : ''}><span>${o.nom}${aide}</span>${fl}</label>`;
      if (o.t === 'select') return `<label class="row"><span>${o.nom}${aide}</span><select data-sel="${o.k}">${o.choix.map(([k, n]) => `<option value="${k}" ${val(o.k) === k ? 'selected' : ''}>${n}</option>`).join('')}</select>${fl}</label>`;
      const n = Math.round((val(o.k) as number) * 100);
      return `<label class="row"><span>${o.nom}${aide}</span><input type="range" data-rg="${o.k}" min="${o.min}" max="${o.max}" value="${n}" style="--v:${(n - o.min) / (o.max - o.min) * 100}%"><output data-o="${o.k}">${n}${o.unite ?? '%'}</output>${fl}</label>`;
    };
    const RESET = '<i class="rs"></i>';
    const main = GROUPES.map(g => {
      const secs = g.secs.map(s => {
        const lignes = s.opts.filter(garde);
        if (q && !lignes.length && !s.titre.toLowerCase().includes(q)) return '';
        return `<div class="sec" id="opt-${s.id}"><div class="sh"><b>${s.titre}</b>${s.opts.length || s.reset ? `<span class="lien" data-reset="${s.id}">${RESET} Réinitialiser</span>` : ''}</div>${lignes.map(ligne).join('')}${s.html ?? ''}</div>`;
      }).join('');
      return secs ? `<div class="grp"><h2>${g.nom}</h2><div class="desc">${g.desc}</div>${secs}</div>` : '';
    }).join('') || '<div class="vide">Aucune option ne correspond à la recherche.</div>';
    const nav = GROUPES.map(g => `<div class="cat">${g.nom}</div>${g.secs.map(s => `<div class="it" data-va="${s.id}">${s.titre}</div>`).join('')}`).join('');
    // Réglages 3A : la fenêtre des touches, par-dessus les Options
    const dbl = Touches.doublons();
    const tw = this.touchesVue ? `<div class="tw"><div class="twt"><b>Touches</b><span class="x" data-tfermer title="Fermer"></span></div>
      <p>Clique sur une touche, puis appuie sur la nouvelle (Alt + touche ou Ctrl + touche possibles). Échap annule, Suppr ou Retour arrière retire la touche.</p>
      <div class="tg">${[...new Set(Touches.ACTIONS.map(a => a.groupe))].map(gp => `<h4>${gp}</h4>${Touches.ACTIONS.filter(a => a.groupe === gp).map(a =>
        `<div class="tl"><span>${a.nom}</span><button class="tk ${this.touchesEcoute === a.id ? 'ecoute' : ''} ${dbl.has(a.id) ? 'dbl' : ''} ${a.id in r.touches ? 'perso' : ''}" data-tk="${a.id}">${this.touchesEcoute === a.id ? 'Appuie sur une touche…' : Touches.nomAction(a.id) || '—'}</button></div>`).join('')}`).join('')}</div>
      <div class="tmsg">${this.touchesMsg || (dbl.size ? 'Une même touche sert à deux actions (en rouge) : seule la première marche.' : '')}</div>
      <div class="tb"><span class="btn" data-obtn="rtouches">Réinitialiser</span><span class="btn vert" data-tfermer>Fermer</span></div></div>` : '';
    w.innerHTML = `${this.title('Options', 'options')}<div class="ob">
      <div class="nav"><input type="search" placeholder="Rechercher" value="${this.optRecherche.replace(/"/g, '&quot;')}" data-cherche><div class="cats">${nav}</div>
        <div class="bas"><span class="lien" data-tout>${RESET} Tout réinitialiser</span>${this.onAccueil ? '<span class="lien" data-accueil>Sauvegarder et revenir à l\'accueil</span>' : ''}</div></div>
      <div class="main"><div class="otabs"><span class="on">Options générales</span></div>${main}</div></div>${tw}`;
    const apply = () => { sauverReglages(r); this.onReglages(r); };
    const mainEl = w.querySelector<HTMLElement>('.main')!;
    // 1A : une seule page qui défile ; le menu de gauche s'allume sur la rubrique visible
    const suivre = () => {
      let cur = '';
      for (const sec of Array.from(mainEl.querySelectorAll<HTMLElement>('.sec'))) if (sec.offsetTop - mainEl.offsetTop - 40 <= mainEl.scrollTop) cur = sec.id.slice(4);
      if (!cur) cur = mainEl.querySelector<HTMLElement>('.sec')?.id.slice(4) ?? '';
      if (mainEl.scrollTop + mainEl.clientHeight >= mainEl.scrollHeight - 4) cur = Array.from(mainEl.querySelectorAll<HTMLElement>('.sec')).pop()?.id.slice(4) ?? cur;
      w.querySelectorAll<HTMLElement>('.nav .it').forEach(x => x.classList.toggle('on', x.dataset.va === cur));
    };
    mainEl.scrollTop = vieux; mainEl.addEventListener('scroll', suivre); suivre();
    // 7B : une qualité prédéfinie règle plusieurs options ; en changer une à la main passe en « Personnalisée »
    const preset = () => {
      const k = (Object.keys(QUALITES) as (keyof typeof QUALITES)[]).find(n => Object.entries(QUALITES[n]).every(([c, v]) => R[c] === v));
      r.qualite = k ?? 'perso';
    };
    const PRESET = new Set(['vent', 'eau', 'particules', 'lumieres', 'fps']);
    w.querySelectorAll<HTMLInputElement>('[data-rg]').forEach(e => {
      const k = e.dataset.rg!;
      e.addEventListener('input', () => { R[k] = +e.value / 100; e.style.setProperty('--v', `${(+e.value - +e.min) / (+e.max - +e.min) * 100}%`); w.querySelector(`[data-o="${k}"]`)!.textContent = `${e.value}${k === 'chaleur' ? '' : '%'}`; if (PRESET.has(k)) preset(); apply(); });
      // 8A : aperçu sonore quand on lâche le curseur ; l'échelle de l'interface redessine la fenêtre à sa nouvelle taille
      e.addEventListener('change', () => { if (k === 'volEffets') Son.jouer(MANIFESTE.impacts[0], 'effets'); else if (k === 'volMonstres') { const l = Object.values(MANIFESTE.monstres)[0]?.attaque; Son.jouer(Son.auHasard(l), 'monstres'); } else if (k === 'volInterface' || k === 'volume') Son.jouer(MANIFESTE.ui.ok, 'interface'); else if (k === 'lumieres') this.render(); });
    });
    w.querySelectorAll<HTMLSelectElement>('[data-sel]').forEach(e => e.addEventListener('change', () => {
      const k = e.dataset.sel!;
      if (k === 'pleinEcran') {
        const p = e.value === 'plein' ? document.documentElement.requestFullscreen?.() : document.fullscreenElement ? document.exitFullscreen?.() : undefined;
        Promise.resolve(p).catch(() => {}).finally(() => this.refresh()); return;
      }
      if (k === 'fps') { r.fps = +e.value; preset(); }
      else if (k === 'qualite') { if (e.value !== 'perso') Object.assign(r, QUALITES[e.value as keyof typeof QUALITES]); r.qualite = e.value as Reglages['qualite']; }
      else { R[k] = e.value; if (k === 'resolution') preset(); }
      if (k === 'clavier') Touches.regler(r.clavier);
      if (k === 'controles') reglerControles(r.controles);
      if (k === 'vibrations') reglerVibrations(r.vibrations);
      if (k === 'modeConsole') reglerModeConsole(r.modeConsole);
      if (k === 'telDisposition') window.dispatchEvent(new CustomEvent('diablofus:tactile', { detail: 'disposition' }));
      if (k === 'disposition') { r.boutons = undefined; this.boutonEcoute = null; capturerBouton(null); }
      apply(); this.render();
    }));
    w.querySelectorAll<HTMLInputElement>('[data-ck]').forEach(e => e.addEventListener('change', () => {
      const k = e.dataset.ck!;
      if (k === 'juice') this.juice.set(e.checked); else { R[k] = e.checked; if (PRESET.has(k)) preset(); apply(); }
      e.closest('.row')!.classList.toggle('on', e.checked);
      if (PRESET.has(k)) this.render();
    }));
    // 10A : la petite flèche déplie l'aide de l'option
    w.querySelectorAll<HTMLElement>('[data-aide]').forEach(e => e.addEventListener('click', ev => {
      ev.preventDefault(); ev.stopPropagation();
      const k = e.dataset.aide!; if (this.optAides.has(k)) this.optAides.delete(k); else this.optAides.add(k);
      this.render();
    }));
    const defaut = REGLAGES_DEFAUT as unknown as Record<string, unknown>;
    const copie = (v: unknown) => v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
    const reset = (s: Sec) => { for (const o of s.opts) { if (o.k === 'juice') this.juice.set(true); else if (o.k in defaut) R[o.k] = copie(defaut[o.k]); } s.reset?.(); };
    w.querySelectorAll<HTMLElement>('[data-reset]').forEach(e => e.addEventListener('click', () => {
      const s = GROUPES.flatMap(g => g.secs).find(x => x.id === e.dataset.reset); if (s) reset(s);
      Touches.regler(r.clavier); apply(); this.render();
    }));
    w.querySelector('[data-tout]')!.addEventListener('click', () => { GROUPES.forEach(g => g.secs.forEach(reset)); Touches.regler(r.clavier); apply(); this.render(); });
    w.querySelectorAll<HTMLElement>('[data-va]').forEach(e => e.addEventListener('click', () => {
      const sec = w.querySelector<HTMLElement>(`#opt-${e.dataset.va}`); if (!sec) return;
      mainEl.scrollTo({ top: sec.offsetTop - mainEl.offsetTop - 8, behavior: 'smooth' });
    }));
    w.querySelectorAll<HTMLElement>('[data-obtn]').forEach(e => e.addEventListener('click', () => {
      const b = e.dataset.obtn;
      if (b === 'zoom') { apply(); return; }   // la scène remet le zoom de départ à chaque changement de réglages
      if (b === 'touches') { this.touchesVue = true; this.touchesEcoute = null; this.touchesMsg = ''; }
      if (b === 'rtouches') { r.touches = {}; this.touchesEcoute = null; this.touchesMsg = ''; apply(); }
      if (b === 'modules') { r.modules = {}; apply(); }
      if (b === 'tactile') { this.close(); window.dispatchEvent(new CustomEvent('diablofus:tactile', { detail: 'personnaliser' })); return; }
      this.render();
    }));
    this.brancherCompte(w);
    // « Confort 2 : » 4B : clic sur une action, puis un bouton de la manette
    w.querySelectorAll<HTMLElement>('[data-btnj]').forEach(e => e.addEventListener('click', () => {
      const i = +e.dataset.btnj!;
      if (this.boutonEcoute === i) { this.boutonEcoute = null; capturerBouton(null); this.render(); return; }
      this.boutonEcoute = i;
      capturerBouton(phys => {
        r.boutons = echangerBouton(r.boutons ?? carteDisposition(r.disposition), i, phys);
        this.boutonEcoute = null; sauverReglages(r); this.onReglages(r); this.render();
      });
      this.render();
    }));
    w.querySelector('[data-btnj-reset]')?.addEventListener('click', () => { r.boutons = undefined; this.boutonEcoute = null; capturerBouton(null); sauverReglages(r); this.onReglages(r); this.render(); });
    w.querySelectorAll<HTMLElement>('[data-tfermer]').forEach(e => e.addEventListener('click', () => { this.touchesVue = false; this.touchesEcoute = null; this.touchesMsg = ''; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-tk]').forEach(e => e.addEventListener('click', () => { this.touchesEcoute = e.dataset.tk!; this.touchesMsg = ''; this.render(); }));
    w.querySelector('.tw')?.addEventListener('pointerdown', ev => ev.stopPropagation());
    const ch = w.querySelector<HTMLInputElement>('[data-cherche]')!;
    ch.addEventListener('input', () => { this.optRecherche = ch.value; this.render(); const n = this.win?.querySelector<HTMLInputElement>('[data-cherche]'); n?.focus(); n?.setSelectionRange(n.value.length, n.value.length); });
    ch.addEventListener('keydown', e => e.stopPropagation());
    w.querySelector('[data-accueil]')?.addEventListener('click', () => { this.close(); this.onAccueil?.(); });
  }
  /** « Confort 2 : » 4B : les actions du jeu et le bouton de la manette qui les fait. */
  private boutonsManetteHtml(r: Reglages): string {
    const c = r.boutons ?? carteDisposition(r.disposition);
    const actions: [number, string][] = [[BTN.A, 'Frapper (maintenu : interagir)'], [BTN.X, 'Sort 1'], [BTN.Y, 'Sort 2'], [BTN.B, 'Sort 3'], [BTN.RB, 'Sort 4'], [BTN.LT, 'Sort 5 (couche des invocations)'], [BTN.R3, 'Sort 6'],
      [BTN.RT, 'Case « Clic D »'], [BTN.LB, 'Déplacement'], [BTN.BAS, 'Potion'], [BTN.HAUT, 'Boisson'], [BTN.GAUCHE, 'Coffre'], [BTN.DROITE, 'Carte en surimpression'], [BTN.SELECT, 'Carte du monde'], [BTN.START, 'Menu'], [BTN.L3, 'Marche auto (maintenu : Havre-Sac)']];
    return `<div class="tg btnj"><h4>Boutons en jeu${r.boutons ? ' (changés)' : ''}</h4>${actions.map(([b, nom]) =>
      `<div class="tl"><span>${nom}</span><button class="tk ${this.boutonEcoute === b ? 'ecoute' : ''} ${c[b] !== b ? 'perso' : ''}" data-btnj="${b}">${this.boutonEcoute === b ? 'Appuie sur un bouton…' : NOMS_BOUTONS[c[b]]}</button></div>`).join('')}</div>
      <div class="obtns"><span class="btn" data-btnj-reset>Remettre la disposition</span></div>`;
  }
  /** Fenêtre des touches : la touche pressée devient celle de l'action choisie (écouteur en capture, avant le jeu). */
  private captureTouche = (e: KeyboardEvent) => {
    // Options ouvertes depuis l'écran d'accueil (la partie derrière n'écoute pas le clavier) : Échap les ferme
    if (!this.capteTouches) { if (e.code === 'Escape' && this.root.style.zIndex && this.win) { e.stopPropagation(); this.close(); } return; }
    const id = this.touchesEcoute;
    e.preventDefault(); e.stopPropagation();
    if (e.code === 'Escape') {
      if (id) { this.touchesEcoute = null; this.touchesMsg = ''; } else this.touchesVue = false;
      this.render(); return;
    }
    if (!id || e.repeat) return;
    const r = this.reglages;
    let c: string | null;
    if (e.code === 'Delete' || e.code === 'Backspace') c = '';
    else {
      c = Touches.combo(e); if (c == null) return;   // Maj, Alt ou Ctrl seuls : on attend la touche
      if (Touches.RESERVEES.has(e.code)) { this.touchesMsg = `${Touches.nomCode(e.code)} est gardée par le jeu.`; this.render(); return; }
    }
    if (c === Touches.parDefaut(id)) delete r.touches[id]; else r.touches = { ...r.touches, [id]: c };
    Touches.appliquer(r.touches);
    const autre = c ? Touches.ACTIONS.find(a => a.id !== id && Touches.touche(a.id) === c) : undefined;
    this.touchesMsg = autre ? `${Touches.nom(c)} sert aussi à « ${autre.nom} » : change l'une des deux.` : '';
    this.touchesEcoute = null;
    sauverReglages(r); this.onReglages(r); this.render();
  };

  /** Sort affiché dans la fiche de l'onglet Sorts, et grade montré. */
  private vu: number | null = null;
  private vuGrade = -1;
  /** Menu sorts (2026-11-10) : filtre d'étiquette (5B), rubrique « À venir » dépliée (1C), comparaison avec la variante (6A). */
  private sortsFiltre: string | null = null;
  private aVenirOuvert = false;
  private sortsCmp = false;
  /** Ouvre l'onglet Sorts sur un sort jouable (10D : clic sur une case de la barre). */
  ouvrirSort(id: SkillId) {
    const did = this.world.player.cls.spells[id]?.dofusId;
    if (did) { this.vu = did; this.vuGrade = -1; this.sortsCmp = false; this.sortsCodex = false; }
    if (this.win && this.mode === 'sorts') this.render(); else this.show('sorts');
  }
  /** Onglet Sorts (maquette « Menu sorts », 2026-11-10) : les paires officielles rangées par rôle (1A), celles qui ne sont pas
   *  encore à ta portée repliées dans « À venir » (1C), filtres d'étiquettes (5B) ; fiche avec le texte maison (2A, 3A, 4A),
   *  le schéma de zone (7A), le grade suivant (6B), la comparaison avec la variante (6A), les légendaires qui modifient
   *  le sort (10A) et la jauge de classe (10B). Clic sur l'autre sort d'une paire : on l'échange (un seul des deux). */
  private renderSorts() {
    const w = this.win!, p = this.world.player, pairs = p.pairs, cl = p.cls.sorts;
    const ico = (s: SortOfficiel) => `assets/ui/sorts/sort_${s.icon}.png`;
    const all = pairs.flat();
    const vu = all.find(s => s.id === this.vu) ?? pairs[0]?.[0];
    const txt = (s: SortOfficiel) => texteSort(cl, s.id);
    const ouvert = (s: SortOfficiel) => p.level >= p.requiredLevel(s);
    const montre = (i: number) => pairs[i][p.variants[i] ?? 0];
    const dispo = (i: number) => pairs[i].some(s => ouvert(s) && p.keyOf(s.id));
    // 5B : les étiquettes les plus courantes de la classe deviennent des filtres
    const compte = new Map<string, number>();
    for (const s of all) for (const e of txt(s)?.etiquettes ?? []) compte.set(e, (compte.get(e) ?? 0) + 1);
    const filtres = [...compte.entries()].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([e]) => e);
    if (this.sortsFiltre && !filtres.includes(this.sortsFiltre)) this.sortsFiltre = null;
    const garde = (i: number) => !this.sortsFiltre || pairs[i].some(s => txt(s)?.etiquettes.includes(this.sortsFiltre!));
    const ligne = (i: number) => {
      const s = montre(i), o = pairs[i].find(x => x !== s)!, t = txt(s), lock = !ouvert(s), key = p.keyOf(s.id);
      const drag = !lock && key ? `draggable="true" data-drag="${key}"` : '';
      const sous = lock ? `niveau ${p.requiredLevel(s)}` : !key ? `<span class="soon">bientôt jouable</span>` : escB(t?.accroche ?? '');
      return `<div class="sp ${lock ? 'lock' : ''} ${!lock && key ? 'on' : ''} ${vu?.id === s.id ? 'vu' : ''}" data-s="${s.id}" data-p="${i}" data-v="${pairs[i].indexOf(s)}" ${drag}>
        <img src="${ico(s)}" alt=""><span>${s.name}<small>${sous}</small></span>
        <img class="vv ${vu?.id === o.id ? 'vu' : ''}" src="${ico(o)}" alt="" title="Variante : ${o.name} (niveau ${p.requiredLevel(o)})" data-s="${o.id}" data-p="${i}" data-v="${pairs[i].indexOf(o)}"></div>`;
    };
    const idx = pairs.map((_, i) => i).filter(garde);
    const ici = idx.filter(dispo), plusTard = idx.filter(i => !dispo(i));
    const liste = `<div class="flt">${filtres.map(e => `<span data-f="${escB(e)}" class="${this.sortsFiltre === e ? 'on' : ''}">${escB(e)}</span>`).join('')}</div>`
      + ROLES_SORTS.map(([r, nom]) => { const l = ici.filter(i => (txt(montre(i))?.role ?? 'base') === r); return l.length ? `<div class="gh">${nom}</div>${l.map(ligne).join('')}` : ''; }).join('')
      + (plusTard.length ? `<div class="gh av" data-av>${this.aVenirOuvert ? '▾' : '▸'} À venir · ${plusTard.length}</div>${this.aVenirOuvert ? plusTard.map(ligne).join('') : ''}` : '');
    let fiche = '';
    if (vu) {
      const cur = gradeAuNiveau(vu, p.level), gi = this.vuGrade >= 0 && this.vuGrade < vu.grades.length ? this.vuGrade : vu.grades.indexOf(cur), g = vu.grades[gi];
      const key = p.keyOf(vu.id), mob = key === p.cls.mobility, d = key ? p.cls.spells[key] : null, t = txt(vu);
      const pi = pairs.findIndex(pr => pr.includes(vu)), autre = pairs[pi]?.find(x => x !== vu);
      const elOff = (g.element ?? d?.element ?? 'neutre') as Element;
      const col = '#' + (ELEMENT_COLORS[d?.element ?? elOff] ?? 0xe8e2d4).toString(16).padStart(6, '0');
      const el = (e?: string) => e ? e[0].toUpperCase() + e.slice(1) : '';
      let chips: [string, string][], liste2: string[] = [], jauge = '';
      if (key) {
        const x = spellDetail(p, key, mob ? undefined : g);
        chips = [['Coût', x.cost], ['Recharge', mob ? 'charges de PM' : x.cdS >= 1 ? `${n1(x.cdS)} s` : x.nCh >= 2 ? `${x.nCh} charges` : 'aucune'],
          ['Dommages', x.dmg ? x.dmg.replace(/^Dommages : /, '') : '—']];
        liste2 = [x.zone, ...x.extra.map(e => e.replace(/^(\d+) charges, chacune revient/, '$1 charges, chacune revient'))];
        jauge = x.rage;
      } else {
        chips = [['Coût', `${g.pa} PA`], ['Recharge', g.relance ? `${g.relance * 3} s` : g.parTour ? `${g.parTour} charge${g.parTour > 1 ? 's' : ''}` : 'aucune'],
          ['Dommages', g.dmg ? `<b>${Math.round(p.damage(dmgMoyen(g) * 1.5, g.element ?? 'neutre'))}</b> ${el(g.element)}` : '—']];
        liste2 = [g.po[1] === 0 ? 'Sur toi' : `Portée ${g.po[0] > 1 ? `${g.po[0]} à ` : ''}${g.po[1]} case${g.po[1] > 1 ? 's' : ''}`];
      }
      chips.push(['Niveau', String(p.requiredLevel(vu))]);
      // 6B : ce que le grade suivant apporte
      const nx = vu.grades[gi + 1];
      if (nx) {
        const dif: string[] = [];
        if (nx.dmg && g.dmg) { const k = Math.round((dmgMoyen(nx) / dmgMoyen(g) - 1) * 100); if (k) dif.push(`dommages ${k > 0 ? '+' : ''}${k} %`); }
        if (nx.po[1] !== g.po[1]) dif.push(`portée ${nx.po[1] > g.po[1] ? '+' : ''}${nx.po[1] - g.po[1]} case${Math.abs(nx.po[1] - g.po[1]) > 1 ? 's' : ''}`);
        if (nx.pa !== g.pa) dif.push(`coût ${nx.pa > g.pa ? '+' : '−'}${Math.abs(nx.pa - g.pa)} PA`);
        if (nx.relance !== g.relance) dif.push(`recharge ${nx.relance < g.relance ? '−' : '+'}${Math.abs(nx.relance - g.relance) * 3} s`);
        if (dif.length) liste2.push(`<span class="up">Grade ${gi + 2} au niveau ${nx.niv} : ${dif.join(', ')}</span>`);
      }
      // 10A : pouvoirs légendaires portés qui changent ce sort, et ceux gardés dans le Codex
      const legs: string[] = [];
      if (key) for (const it of Object.values(p.equipment)) for (const l of [it?.legendary, it?.legendary2]) {
        if (!l) continue;
        const vise = POUVOIR_PAR_ID[l.id]?.dofusId === vu.id || PC_PAR_ID[l.id]?.sort === key || (l.id === 'relance' && l.sort === key);
        if (!vise) continue;
        const { nom, texte } = lignePouvoir(l, d?.name, p.zoneSeule(key)), e = p.etatPouvoir(l.id);
        legs.push(`<div class="${e.actif ? '' : 'off'}"><b>${nom}</b> : ${texte}${e.actif ? '' : ` <i>(${e.raison})</i>`}</div>`);
      }
      const auCodex = p.v03 && p.codexOuvert ? p.codex.filter(e => POUVOIR_PAR_ID[e.id]?.dofusId === vu.id || (!!key && (PC_PAR_ID[e.id]?.sort === key || (e.id === 'relance' && e.sort === key)))).length : 0;
      // 6A : comparaison avec la variante
      const cmp = (() => {
        if (!this.sortsCmp || !autre) return '';
        const ga = gradeAuNiveau(vu, p.level), gb = gradeAuNiveau(autre, p.level);
        const lignes: [string, number, number, boolean, (v: number) => string][] = [
          ['Niveau', p.requiredLevel(vu), p.requiredLevel(autre), false, v => String(v)],
          ['Coût', ga.pa, gb.pa, false, v => `${v} PA`],
          ['Portée', ga.po[1], gb.po[1], true, v => v ? `${v} cases` : 'sur toi'],
          ['Dommages de base', dmgMoyen(ga), dmgMoyen(gb), true, v => v ? String(Math.round(v)) : '—'],
          ['Recharge', ga.relance * 3, gb.relance * 3, false, v => v ? `${v} s` : 'aucune'],
        ];
        const c = (a: number, b: number, plus: boolean) => a === b ? '' : (a > b) === plus ? 'up' : 'down';
        const col2 = (s: SortOfficiel, mien: boolean) => `<div><b>${s.name}</b><small>${escB(txt(s)?.accroche ?? '')}</small>${lignes.map(([n, a, b, plus, f]) =>
          `<span>${n} : <i class="${mien ? c(a, b, plus) : c(b, a, plus)}">${f(mien ? a : b)}</i></span>`).join('')}</div>`;
        return `<div class="cmpv">${col2(vu, true)}${col2(autre, false)}</div>`;
      })();
      fiche = `<div class="fh"><img src="${ico(vu)}" alt=""><div><b style="color:${col}">${vu.name}</b>
        ${t?.etiquettes.length ? `<div class="tg">${t.etiquettes.map(e => `<span>${escB(e)}</span>`).join('')}</div>` : ''}
        <div class="gr">${vu.grades.map((x, k) => `<span data-g="${k}" class="${k === gi ? 'on' : ''}">Grade ${k + 1} · niv ${x.niv}</span>`).join('')}</div></div></div>
        <div class="chips">${chips.map(([a, b]) => `<span>${a} <b>${b}</b></span>`).join('')}</div>
        ${p.level < p.requiredLevel(vu) ? `<div class="note">Se débloque au niveau ${p.requiredLevel(vu)}.</div>` : ''}
        ${key ? '' : '<div class="note">Pas encore jouable : il arrivera avec les zones de son niveau. Le texte dit comment il marchera.</div>'}
        ${t ? `<div class="acc">${escB(t.accroche)}</div><div class="txt">${avecMotsCles(t.texte)}</div>` : `<div class="ds">${vu.desc}</div>`}
        <div class="zr">${schemaZone(d, g, col)}<ul class="ef">${liste2.map(e => `<li>${e}</li>`).join('')}</ul></div>
        ${jauge ? `<div class="rg">${jauge}</div>` : ''}
        ${legs.length ? `<div class="lg"><div class="hd">Modifié par ton équipement</div>${legs.join('')}</div>` : ''}
        ${auCodex ? `<div class="hint">${auCodex} pouvoir${auCodex > 1 ? 's' : ''} pour ce sort dans ton Codex.</div>` : ''}
        ${t?.ambiance ? `<div class="amb">${escB(t.ambiance)}</div>` : ''}
        ${autre ? `<div class="var"><img src="${ico(autre)}" alt=""><span>Variante exclusive : <b>${autre.name}</b> · niveau ${p.requiredLevel(autre)}</span>
          <span class="btn" data-cmp>${this.sortsCmp ? 'Fermer' : 'Comparer'}</span>${ouvert(autre) && (p.variants[pi] ?? 0) === pairs[pi].indexOf(vu) ? `<span class="btn" data-prend="${autre.id}">Prendre</span>` : ''}</div>` : ''}
        ${cmp}
        <div class="hint">Glisse un sort débloqué dans la barre, ou clique-le puis clique une case. Petite icône à droite : la variante (un seul des deux, comme dans Dofus). Clic droit sur une case de la barre : la vider.</div>`;
    }
    const KEYS = tactileActif() && !manetteActive() ? ['', '', '', '', '', '', '', 'Bond']   // téléphone : pas de touches du clavier sous les cases
      : [...[1, 2, 3, 4, 5, 6].map(i => Touches.nomAction(`sort${i}`)), this.reglages.deplacement === 'droit' ? 'Clic G' : 'Clic D', Touches.nomAction('deplacement')];
    const slot = (i: number) => {
      const id = p.bar[i], d = id ? p.cls.spells[id] : null;
      return `<div class="bs ${i === 6 || i === 7 ? 'gap' : ''}"><i data-slot="${i}" title="${d?.name ?? 'vide'}" style="${d ? `background-image:url(assets/ui/sorts/sort_${d.icon}.png)` : ''}"></i>${KEYS[i] ?? ""}</div>`;
    };
    // Codex (0.3, 7B) : consultable partout depuis la fenêtre des Sorts
    const codexBtn = p.v03 && p.codexOuvert ? `<span class="btn" data-vcodex>${this.sortsCodex ? 'Retour aux sorts' : `Codex · ${p.codex.length}`}</span>` : '';
    w.innerHTML = `${this.title('Sorts', 'spells')}<div class="sb">
      ${this.sortsCodex && p.v03 && p.codexOuvert ? `<div class="fi" style="grid-column:1/-1;overflow:auto">${codexPageHtml(p)}</div>` : `<div class="ls">${liste}</div>
      <div class="fi">${fiche}</div>`}
      <div class="bb">${p.bar.map((_, i) => slot(i)).join('')}<span class="hint">${p.cls.name} niveau ${p.level} · ${all.filter(s => ouvert(s) && p.keyOf(s.id)).length} sorts débloqués sur ${all.length}</span>${codexBtn}</div>
    </div>`;
    w.querySelector<HTMLElement>('[data-vcodex]')?.addEventListener('click', () => { this.sortsCodex = !this.sortsCodex; this.render(); });
    w.querySelectorAll<HTMLElement>('.flt [data-f]').forEach(e => e.addEventListener('click', () => { this.sortsFiltre = this.sortsFiltre === e.dataset.f ? null : e.dataset.f!; this.render(); }));
    w.querySelector<HTMLElement>('[data-av]')?.addEventListener('click', () => { this.aVenirOuvert = !this.aVenirOuvert; this.render(); });
    w.querySelector<HTMLElement>('[data-cmp]')?.addEventListener('click', () => { this.sortsCmp = !this.sortsCmp; this.render(); });
    w.querySelector<HTMLElement>('[data-prend]')?.addEventListener('click', e => {
      const id = +(e.currentTarget as HTMLElement).dataset.prend!, i = pairs.findIndex(pr => pr.some(s => s.id === id));
      if (i >= 0) { p.setVariant(i, pairs[i].findIndex(s => s.id === id) as 0 | 1); this.vu = id; this.render(); this.onChange(); }
    });
    w.querySelectorAll<HTMLElement>('.sp').forEach(e => e.addEventListener('click', ev => {
      const cible = (ev.target as HTMLElement).closest<HTMLElement>('[data-s]') ?? e;
      const id = +cible.dataset.s!, i = +cible.dataset.p!, v = +cible.dataset.v! as 0 | 1;
      // la petite icône : on regarde la variante ; un second clic dessus la prend (si elle est débloquée)
      if (cible !== e) { if (this.vu === id && p.level >= p.requiredLevel(pairs[i][v])) p.setVariant(i, v); }
      else if ((p.variants[i] ?? 0) !== v && p.level >= p.requiredLevel(pairs[i][v])) p.setVariant(i, v);
      if (this.vu !== id) this.sortsCmp = false;
      this.vu = id; this.vuGrade = -1; this.render(); this.onChange();
    }));
    w.querySelectorAll<HTMLElement>('.gr span').forEach(e => e.addEventListener('click', () => { this.vuGrade = +e.dataset.g!; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-drag]').forEach(e => e.addEventListener('dragstart', ev => ev.dataTransfer?.setData('text/plain', e.dataset.drag!)));
    w.querySelectorAll<HTMLElement>('[data-slot]').forEach(e => {
      const i = +e.dataset.slot!;
      e.addEventListener('dragover', ev => { ev.preventDefault(); e.classList.add('drop'); });
      e.addEventListener('dragleave', () => e.classList.remove('drop'));
      e.addEventListener('drop', ev => { ev.preventDefault(); const id = ev.dataTransfer?.getData('text/plain'); if (id && p.assign(i, id)) { this.render(); this.onChange(); } });
      e.addEventListener('click', () => { const k = vu && p.keyOf(vu.id); if (k && p.assign(i, k)) { this.render(); this.onChange(); } });
      e.addEventListener('contextmenu', ev => { ev.preventDefault(); p.assign(i, null); this.render(); this.onChange(); });
    });
  }

  /** Ouvre le Bestiaire sur un monstre ou un objet (fiche « Où le trouver »). */
  bestiaire(o: { monstre?: string; objet?: string } = {}) {
    if (o.monstre) { this.bestType = o.monstre; this.bestObjet = null; }
    if (o.objet) this.bestObjet = o.objet;
    this.show('bestiaire');
  }
  /** « Familiers : » 6A + 7A + 8A : Ménagerie du Bestiaire : tous les familiers à bonus, rangés par source, obtenus en couleur. */
  private menagerieHtml(va: (n: string) => boolean): { liste: string; fiche: string } {
    const W = this.world, a = new Set(W.menagerie()), F = FAMILIERS.familiers;
    const succesDe = (id: string) => Object.entries(QUETES.succes).find(([, s]) => s.recompense?.objet === id)?.[0];
    const tous = Object.keys(F).filter(id => !F[id].apparat && ITEMS.equipment[id]?.familier);
    const src = (id: string) => sourceFamilier(id, succesDe(id));
    const groupes: [string, (id: string) => boolean][] = [
      ['Monstres de leur famille', id => src(id)?.k === 'famille' && !(src(id) as { monstres: string[] }).monstres.some(m => GAME_DATA.monsters[m]?.boss || m.startsWith('gelee_royale') || m === 'maitre_vampire' || m === 'chef_crocodaille' || m === 'chef_de_guerre_bouftou')],
      ['Boss et boss du monde', id => src(id)?.k === 'famille' && (src(id) as { monstres: string[] }).monstres.some(m => GAME_DATA.monsters[m]?.boss || m.startsWith('gelee_royale') || m === 'maitre_vampire' || m === 'chef_crocodaille' || m === 'chef_de_guerre_bouftou') || src(id)?.k === 'invasion'],
      ['Animalerie du Marché', id => src(id)?.k === 'animalerie'],
      ['Succès', id => src(id)?.k === 'succes'],
      ['Avec une zone à venir', id => !src(id) || src(id)?.k === 'avenir'],
    ];
    if (!this.bestFam || !F[this.bestFam]) this.bestFam = tous.find(id => a.has(id)) ?? tous[0] ?? '';
    const liste = `<div class="sub" style="margin:4px 2px">${tous.filter(id => a.has(id)).length} / ${tous.length} familiers dans ta Ménagerie</div>` + groupes.map(([nom, ok]) => {
      const l = tous.filter(id => ok(id) && va(F[id].nom));
      return l.length ? `<div class="bh">${escB(nom)} · ${l.filter(id => a.has(id)).length} / ${l.length}</div>${l.map(id =>
        `<div class="bm ${a.has(id) ? '' : 'inc'} ${id === this.bestFam ? 'on' : ''}" data-bfam="${id}"><span style="${a.has(id) ? '' : 'filter:grayscale(1) brightness(.6)'}">${iconHtml(F[id].icon)}</span><span>${escB(F[id].nom)}</span><small>${a.has(id) ? '✔' : ''}</small></div>`).join('')}` : '';
    }).join('');
    const id = this.bestFam, f = F[id];
    if (!f) return { liste, fiche: '' };
    const s = src(id), p = W.player, eu = a.has(id);
    const nivM = p === W.players[0] ? W.coffre.familiers?.[id] : undefined;   // niveau le plus haut atteint (Ménagerie du compte)
    const bonus = (f.stats ?? []).map(l => `<div><span>${STAT_NAMES[l[0]] ?? l[0]}</span><b>${nivM ? `+${familierValeur(l, nivM)} · ` : ''}${fourchetteFamilier(l)}</b></div>`).join('') || '<div><span>Aucun bonus : pour le plaisir</span></div>';
    const bonusTitre = `<div class="sub" style="margin:8px 0 4px">${f.stats?.length ? nivM ? `Ses bonus (le tien est niveau ${nivM} ; du niveau 1 au niveau ${FAMILIER_MAX}) :` : `Ses bonus, du niveau 1 au niveau ${FAMILIER_MAX} :` : 'Ses bonus :'}</div>`;
    const monstres = s?.k === 'famille' ? [...new Set(s.monstres.filter(m => !m.startsWith('archi_')))].map(m => `<span class="btn" data-fmon="${m}">${escB(GAME_DATA.monsters[m]?.name ?? m)}</span>`).join(' ') : '';
    const niv = p === W.players[0] ? W.coffre.familiers?.[id] : undefined, ici = p.bag.some(o => o.id === id) || p.equipment.familier?.id === id || W.coffre.onglets.some(l => l.some(o => o.id === id));
    const sortir = eu && niv && !ici ? `<span class="btn" data-fsortir>Le sortir (niveau ${niv})</span>` : '';
    const doubles = p.bag.filter(o => o.id === id && !o.cadenas), amis = W.players.filter(q => q !== p);
    const dons = doubles.length && amis.length ? amis.map(q => `<span class="btn" data-fdon="${doubles[0].uid}|${q.id}">Le donner à ${escB(q.nom || `joueur ${q.id}`)}</span>`).join(' ') : '';
    const fiche = `<div class="tete"><span style="transform:scale(2.4);margin:40px;${eu ? '' : 'filter:grayscale(1) brightness(.55)'}">${iconHtml(f.icon)}</span><div><h3>${escB(f.nom)}</h3>
        <div class="sub">${eu ? 'Dans ta Ménagerie : son apparence se porte sur n\'importe quel familier (Apparence, inventaire).' : 'Pas encore obtenu.'}</div>
        <div class="sub">${escB(ouTrouverFamilier(s, k => GAME_DATA.monsters[k]?.name ?? k, k => QUETES.succes[k]?.nom ?? k))}</div></div></div>
      ${bonusTitre}<div class="kv">${bonus}</div>${monstres ? `<div class="sub" style="margin:8px 0 4px">Monstres qui le lâchent (une chance sur ${REGLAGES_BUTIN.familier.normal}, élite ${REGLAGES_BUTIN.familier.elite}, boss ${REGLAGES_BUTIN.familier.boss}) :</div><div>${monstres}</div>` : ''}
      ${sortir || dons ? `<div style="margin-top:10px">${sortir} ${dons}</div>` : ''}
      ${eu && !sortir && !dons ? '<div class="hint" style="margin-top:10px">Un double ne tombe plus. Acheté en double, il se mange (gros repas) ou se donne à un ami du groupe.</div>' : ''}`;
    return { liste, fiche };
  }
  /** Bestiaire en jeu (maquette « Drops » 1A+1B, 2B+2C, 3A, 4A) : monstres par sous-zone, onglets Sorts / Résistances / Butin ;
   *  la recherche trouve aussi les objets, avec leur fiche « Où le trouver ». */
  private renderBestiaire() {
    const w = this.win!, vus = this.vaincus(), connu = (m: string) => this.toutVoir || (vus[m] ?? 0) > 0 || this.world.player.ames.includes(m);
    const groupes = groupesBestiaire(), q = this.bestRecherche.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const va = (n: string) => !q || n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q);
    if (this.bestVue === 'archis' && !archisParLieu().some(g => g.archis.includes(this.bestType))) { this.bestType = archisParLieu()[0]?.archis[0] ?? ''; this.bestObjet = null; }
    if (!this.bestType || !GAME_DATA.monsters[this.bestType]) this.bestType = groupes.flatMap(g => g.monstres).find(connu) ?? groupes[0]?.monstres[0] ?? '';
    const ligne = (m: string) => {
      const d = GAME_DATA.monsters[m], ok = connu(m), L = LOOKS[d.look];
      return `<div class="bm ${ok ? '' : 'inc'} ${d.boss ? 'boss' : d.elite ? 'elite' : ''} ${!this.bestObjet && m === this.bestType ? 'on' : ''}" data-bm="${m}"><canvas data-atlas="${ok ? L?.atlas ?? '' : ''}" width="68" height="68"></canvas><span>${ok ? escB(d.name) : '???'}</span><small>${vus[m] ?? 0}</small></div>`;
    };
    const liste = groupes.map(g => {
      const ms = g.monstres.filter(m => va(connu(m) ? GAME_DATA.monsters[m].name : ''));
      return ms.length ? `<div class="bh">${escB(g.zone)} · ${escB(g.nom)} · niv. ${g.niveau}</div>${ms.map(ligne).join('')}` : '';
    }).join('');
    // objets (1B) : ceux qui ont au moins une source dans le jeu
    const objets = q.length >= 2 ? [...Object.entries(ITEMS.resources), ...Object.entries(ITEMS.equipment)].filter(([, d]) => va(d.name)).slice(0, 30)
      .map(([id]) => `<div class="bm ${this.bestObjet === id ? 'on' : ''}" data-bo="${id}">${iconeObjet(id)}<span>${escB(nomObjet(id))}</span><small></small></div>`).join('') : '';
    let fiche = '';
    if (this.bestObjet) {
      const id = this.bestObjet, r = ITEMS.resources[id], e = ITEMS.equipment[id];
      fiche = `<div class="tete">${iconeObjet(id)}<div><h3>${escB(nomObjet(id))}</h3><div class="sub">${e ? `Équipement · ${e.slot}` : r?.soin ? 'Consommable' : 'Ressource'} · niveau ${(r ?? e)?.level ?? '?'}</div></div></div>${sourcesHtml(id)}`;
    } else if (this.bestType) {
      const m = this.bestType, d = GAME_DATA.monsters[m], n = vus[m] ?? 0, L = LOOKS[d.look];
      const ameId = d.ame, pris = this.world.player.ames.includes(m), base = d.archiDe ? GAME_DATA.monsters[d.archiDe] : undefined;
      const ou = d.archiDe ? archisParLieu().find(g => g.archis.includes(m)) : undefined;
      const ame = d.boss && ameId ? `<div class="ame">${iconeObjet(ameId)}<div><b>${escB(nomObjet(ameId))}</b><div class="sub">${pris ? 'Capturée : elle est dans ton carnet.' : 'Pas encore capturée. Bats ce boss avec une Petite pierre d\'âme dans le sac : son âme se capture une seule fois.'}</div></div></div>`
        : d.archiDe ? `<div class="ame">${ameId ? iconeObjet(ameId) : ''}<div><b>${escB(ameId ? nomObjet(ameId) : 'Âme')}</b><div class="sub">${pris ? 'Capturée : elle est dans ton carnet.' : `Pas encore capturée. Il remplace parfois un ${escB(base?.name ?? 'monstre')}${ou ? ` (${escB(ou.nom)}, niv. ${ou.niveau})` : ''} : bats-le avec une Petite pierre d'âme dans le sac (Otomaï, Marché couvert du Bastion).`}</div></div></div>` : '';
      if (!connu(m) && d.archiDe) fiche = `<div class="tete"><canvas data-atlas="${L?.atlas ?? ''}" width="220" height="220" style="filter:grayscale(1) brightness(.55)"></canvas><div><h3>${escB(d.name)}</h3><div class="sub">Archimonstre de ${escB(base?.name ?? '?')}</div></div></div>${ame}`;
      else if (!connu(m)) fiche = `<div class="tete"><canvas width="220" height="220"></canvas><div><h3>???</h3><div class="sub">Pas encore croisé. Bats-en un pour remplir sa fiche.</div></div></div>`;
      else {
        const niv = niveauHorsPartie(m, GAME_DATA), ctx = this.world.contexteButin(m, rangDe(d), niv);
        const pal = (k: keyof typeof PALIERS, txt: string) => this.toutVoir || n >= PALIERS[k] ? txt : `<span class="lock">à ${PALIERS[k]} vaincus (${n} pour l'instant)</span>`;
        const res = Object.entries(d.res ?? {}).map(([el, v]) => `<div><span>${el[0].toUpperCase()}${el.slice(1)}</span><b>${v} %</b></div>`).join('');
        const sorts = (d.spells ?? []).map(x => `<div><span>${escB(x.name)}</span><b>${x.po[1] > 1 ? `portée ${x.po[1]}` : 'au contact'}</b></div>`).join('');
        const corps = this.bestOnglet === 'butin' ? butinMonstre(ctx)
          : this.bestOnglet === 'sorts' ? `<div class="kv">${pal('sorts', sorts || '<div><span>Aucun sort</span></div>')}</div>`
          : `<div class="kv">${pal('res', res || '<div><span>Aucune résistance</span></div>')}</div>`;
        fiche = `<div class="tete"><canvas data-atlas="${L?.atlas ?? ''}" width="220" height="220"></canvas><div><h3>${escB(d.name)}</h3>
          <div class="sub">${d.boss ? 'Boss · ' : d.elite ? 'Élite · ' : ''}niveau ${niv} · ${n} vaincu${n > 1 ? 's' : ''}${this.toutVoir ? ' · partie de test : tout est visible' : ''}</div>
          <div class="ongl">${([['sorts', 'Sorts'], ['res', 'Résistances'], ['butin', 'Butin']] as const).map(([k, t]) => `<button type="button" data-bon="${k}" class="${this.bestOnglet === k ? 'on' : ''}">${t}</button>`).join('')}</div></div></div>${ame}${corps}`;
      }
    }
    const tous = groupes.flatMap(g => g.monstres), nb = tous.filter(m => (vus[m] ?? 0) > 0).length;
    let gaucheMen = '';
    // « Archis : » 8A : carnet des archimonstres, capturés en couleur, manquants en gris avec leur monstre et leur sous-zone
    const ames = new Set(this.world.player.ames), archis = this.bestVue === 'archis' ? archisParLieu() : [];
    const carnet = archis.map(g => {
      const ms = g.archis.filter(a => va(GAME_DATA.monsters[a].name) || va(GAME_DATA.monsters[GAME_DATA.monsters[a].archiDe!]?.name ?? ''));
      return ms.length ? `<div class="bh">${escB(g.zone)} · ${escB(g.nom)}${g.niveau ? ` · niv. ${g.niveau}` : ''}</div>${ms.map(a => {
        const d = GAME_DATA.monsters[a], ok = ames.has(a), L = LOOKS[d.look];
        return `<div class="bm ar ${ok ? '' : 'manque'} ${!this.bestObjet && a === this.bestType ? 'on' : ''}" data-bm="${a}"><canvas data-atlas="${L?.atlas ?? ''}" width="68" height="68"></canvas><span>${escB(d.name)}<em>${escB(d.archiDe ? GAME_DATA.monsters[d.archiDe]?.name ?? '' : `Boss · niveau ${d.level ?? '?'}`)}</em></span><small>${ok ? '✔' : ''}</small></div>`;
      }).join('')}` : '';
    }).join('');
    const nbA = archis.reduce((n, g) => n + g.archis.length, 0), prisA = archis.reduce((n, g) => n + g.archis.filter(a => ames.has(a)).length, 0);
    const vue = `<div class="bv"><button type="button" data-bvue="monstres" class="${this.bestVue === 'monstres' ? 'on' : ''}">Monstres</button><button type="button" data-bvue="archis" class="${this.bestVue === 'archis' ? 'on' : ''}">Archimonstres</button><button type="button" data-bvue="menagerie" class="${this.bestVue === 'menagerie' ? 'on' : ''}">Ménagerie</button></div>`;
    if (this.bestVue === 'menagerie') { const m = this.menagerieHtml(va); fiche = m.fiche; gaucheMen = `${vue}<input placeholder="Familier..." value="${escB(this.bestRecherche)}" data-bsearch>${m.liste}`; }
    const gauche = gaucheMen ? gaucheMen : this.bestVue === 'archis'
      ? `${vue}<input placeholder="Archimonstre ou monstre..." value="${escB(this.bestRecherche)}" data-bsearch><div class="sub" style="margin:4px 2px">${prisA} / ${nbA} âmes capturées</div>${carnet || '<div class="sub">Rien de ce nom.</div>'}`
      : `${vue}<input placeholder="Monstre ou objet..." value="${escB(this.bestRecherche)}" data-bsearch><div class="sub" style="margin:4px 2px">${nb} / ${tous.length} monstres croisés</div>
        ${objets ? `<div class="bh">Objets</div>${objets}` : ''}${liste || (objets ? '' : '<div class="sub">Rien de ce nom.</div>')}`;
    w.innerHTML = `${this.title('Bestiaire', 'bestiary')}<div class="bes">
      <div class="bl">${gauche}</div>
      <div class="bd">${fiche}</div></div>`;
    w.querySelectorAll<HTMLElement>('[data-bvue]').forEach(e => e.addEventListener('click', () => { this.bestVue = e.dataset.bvue as 'monstres' | 'archis' | 'menagerie'; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-bfam]').forEach(e => e.addEventListener('click', () => { this.bestFam = e.dataset.bfam!; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-fmon]').forEach(e => e.addEventListener('click', () => { this.bestVue = 'monstres'; this.bestType = e.dataset.fmon!; this.bestObjet = null; this.bestOnglet = 'butin'; this.render(); }));
    w.querySelector<HTMLElement>('[data-fsortir]')?.addEventListener('click', () => { if (this.world.sortirDeLaMenagerie(this.bestFam)) this.changed(); });
    w.querySelectorAll<HTMLElement>('[data-fdon]').forEach(e => e.addEventListener('click', () => { const [uid, j] = e.dataset.fdon!.split('|').map(Number); if (this.world.donnerFamilier(uid, j)) this.changed(); }));
    dessinerPortraits(w);
    const inp = w.querySelector<HTMLInputElement>('[data-bsearch]')!;
    inp.addEventListener('input', () => { this.bestRecherche = inp.value; this.render(); const m = this.win!.querySelector<HTMLInputElement>('[data-bsearch]')!; m.focus(); m.setSelectionRange(m.value.length, m.value.length); });
    inp.addEventListener('keydown', e => e.stopPropagation());
    w.querySelectorAll<HTMLElement>('[data-bm]').forEach(e => e.addEventListener('click', () => { this.bestType = e.dataset.bm!; this.bestObjet = null; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-bo],[data-bobj]').forEach(e => e.addEventListener('click', () => { this.bestObjet = e.dataset.bo ?? e.dataset.bobj!; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-bmon]').forEach(e => e.addEventListener('click', () => { this.bestType = e.dataset.bmon!; this.bestObjet = null; this.bestOnglet = 'butin'; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-bon]').forEach(e => e.addEventListener('click', () => { this.bestOnglet = e.dataset.bon as 'butin' | 'sorts' | 'res'; this.render(); }));
  }

  private changed() { this.hideTip(); this.render(); this.onChange(); }
  /** Bulle d'une ressource : consommable, clé de donjon, Potion de Rappel ou Pépite. */
  /** Équipement fabriqué (0.3) : ses lignes officielles (min à max), Commun ou Rare. */
  private equipFabTip(id: string) {
    const d = ITEMS.equipment[id], lv = Math.max(1, this.world.player.metierLevel(ITEMS.recipes?.find(r => r.result === id)?.metier ?? ''));
    const st = (Object.entries(d.stats) as [Stat, [number, number]][]).map(([k, [a, b]]) => `<div class="${a < 0 ? 'down' : ''}">${a === b ? a : `${a} à ${b}`} ${STAT_NAMES[k]}</div>`).join('');
    return `<h4>${d.name}</h4><div class="sub">${d.slot.replace(/^./, c => c.toUpperCase())} · niveau ${d.level}</div>${st}
      <div class="hint">Fabriqué : Commun, ou Rare (${Math.round(chanceRare(lv) * 100)} % à ton niveau, garanti avec un ingrédient rare). Jamais de pouvoir légendaire.</div>`;
  }
  private resTip(r: ResourceDef, id: string) {
    const sc = sorteConso(id), p = this.world.player;
    const sorte = r.ame ? 'Âme d\'archimonstre' : sc ? NOM_SORTE[sc] : r.soin || r.rappel || r.deguisement ? 'Consommable' : r.renforcee ? 'Clé renforcée' : r.cle ? 'Clé de donjon' : r.pepite ? 'Monnaie du Bastion' : r.monnaie === 'invasion' ? 'Éclat d\'invasion' : r.monnaie ? 'Monnaie de l\'île des Wabbits' : r.rune || r.signature ? 'Rune de forgemagie' : 'Ressource';
    const effet = r.ame ? `<div class="up">${escB(GAME_DATA.monsters[r.ame]?.name ?? '')}</div><div class="hint">Capturée dans une Petite pierre d'âme : elle compte dans le carnet du Bestiaire et se montre à l'Assistante d'Otomaï (quête du Dofus Ocre).</div><div class="hint">Clic droit dans l'arène des âmes (au fond du Marché couvert, Bastion des Douze) : la relâcher pour recombattre son groupe, avec un meilleur butin. L'âme est perdue.</div>`
      : sc ? `<div class="up">${texteConso(id)}</div>${sc === 'parchemin' ? `<div class="hint">Déjà ${p.parchemins[PARCHEMINS[id]] ?? 0} / ${CONSO.parcheminMax} points de parchemin en ${STAT_NAMES[PARCHEMINS[id]]}.</div>` : ''}<div class="hint">${
        sc === 'boisson' ? `Clic droit : boire. La dernière boisson bue va sur la touche ${Touches.nomAction('boisson')} (recharge ${CONSO.boisson.recharge} s).` : sc === 'parchemin' ? 'Clic droit : lire' : sc === 'repas' ? 'Clic droit : manger' : 'Clic droit : boire'}</div>`
      : r.soin ? `<div class="up">+${r.soin} PV</div><div class="hint">Clic droit : manger</div>`
      : r.rappel ? `<div class="up">Retour au dernier Zaap (${this.world.checkpointName})</div><div class="hint">Clic droit : boire</div>`
      : r.deguisement ? `<div class="up">Déguisé en Wabbit pendant ${Math.round(r.deguisement / 60)} min</div><div class="hint">Les Wabbits de l'île ne t'attaquent pas tant que tu ne les tapes pas. Clic droit : boire</div>`
      : r.renforcee ? `<div class="up">Ouvre l'entrée : ${ITEMS.resources[r.renforcee]?.cle ?? ''}</div><div class="ex">${texteRenfort()}</div><div class="hint">Prise en entrant, avant la clé normale</div>`
      : r.cle ? `<div class="up">Ouvre l'entrée : ${r.cle}</div><div class="hint">Prise en entrant dans le donjon</div>`
      : r.monnaie === 'invasion' ? '<div class="hint">Lâché par les envahisseurs de la sous-zone envahie. Ouvre le coffre d\'invasion quand la jauge est pleine. Se dissipe à la fin de l\'heure.</div>'
      : r.monnaie ? '<div class="hint">Gagnée en défendant les champs de l\'île des Wabbits (guerre des Cawottes) ; se dépense chez Tiwa Cawoteuw, sur l\'île de la Cawotte.</div>'
      : r.pepite ? '<div class="hint">Les Pépites se gagnent avec les contrats, l\'Almanax, les quêtes, les succès et les donjons ; elles se dépensent chez les marchands du Bastion des Douze.</div>'
      : r.signature ? '<div class="up">Grave ton nom sur un objet</div><div class="hint">Case Signature de la fenêtre du forgemage, au Bastion des Douze ; Malek en vend aussi.</div>'
      : r.rune && RUNES[id] ? `<div class="up">+${RUNES[id].val} ${STAT_NAMES[RUNES[id].stat]} · poids ${String(RUNES[id].poids).replace('.', ',')}</div><div class="hint">Se pose chez le forgemage du Bastion des Douze ; s'obtient en brisant des objets chez lui.</div>` : '';
    const sert = recettesAvec(ITEMS, id).map(x => produit(x.result)?.name).filter(Boolean);
    const sertA = sert.length ? `<div class="ou"><div class="hd">Sert à</div><div>${sert.slice(0, 5).join(', ')}${sert.length > 5 ? '…' : ''}</div></div>${!r.soin && !r.rappel && !r.deguisement && !sc ? '<div class="hint">Clic droit : recettes qui l\'utilisent</div>' : ''}` : '';
    return `<h4>${r.name}</h4><div class="sub">${sorte} · niveau ${r.level}</div>${effet}${sertA}${sourcesHtml(id, 3)}`;   // 1B : où le trouver
  }

  /** Emp, le Méryde du Recyclage (maquette 0.2, 7A 8A+8B+8C 9A+9B) : recyclage contre des Pépites, en lot ou objet par objet,
   *  cadenas, et sa boutique payée en Pépites. S'ouvre par la réponse « service » de son dialogue. */
  /** Onglet du coffre affiché, et sorte de coffre (Hardcore : le sien, 12D). */
  /** Dernier message des préréglages (sous les boutons). */
  private prerMsg = '';
  coffreOnglet = 0;
  coffreHardcore = false;
  /** Coffre partagé (0.3, 12A+12B+12D) : 5 onglets d'objets, partagés par les persos du compte. Clic : ranger ou reprendre. */
  private renderCoffre() {
    const w = this.win!, p = this.world.player, c = this.world.coffre, o = Math.min(this.coffreOnglet, c.onglets.length - 1), l = c.onglets[o] ?? [];
    const cell = (it: Item, attr: string) => { const d = ITEMS.equipment[it.id];
      return `<div class="cell" ${attr}>${iconHtml(d?.icon ?? 0)}<i class="r" style="background:${RARITY_COLORS[it.rarity]}"></i>${pastillesFM(it)}</div>`; };
    const onglets = c.onglets.map((x, i) => `<span class="eo ${i === o ? 'on' : ''}" data-co="${i}">${c.noms?.[i] || `Onglet ${i + 1}`} · ${x.length}</span>`).join('');
    const coffre = Array.from({ length: COFFRE.places }, (_, i) => l[i] ? cell(l[i], `data-cr="${i}"`) : '<div class="cell empty"></div>').join('');
    const sac = p.bag.filter(it => ITEMS.equipment[it.id]).map(it => cell(it, `data-cd="${it.uid}"`)).join('');
    const loin = !this.world.presCoffre ? '<div class="lack">Tu t\'es éloigné du coffre : reviens devant pour ranger ou reprendre.</div>' : '';
    w.innerHTML = `${this.title(this.coffreHardcore ? 'Coffre Hardcore' : 'Coffre partagé', 'inventory')}<div class="in emp">
      <div class="eh"><div class="eos">${onglets}</div><span class="hint">${l.length} / ${COFFRE.places}</span></div>
      <div class="hint">${this.coffreHardcore ? 'Partagé par tes persos Hardcore seulement.' : 'Partagé par tous tes persos (sauf Hardcore), au Havre-Sac et à la Banque d\'Astrub.'} Clic : reprendre l'objet.</div>${loin}
      <div class="grid eg">${coffre}</div>
      <div class="sub2">Sac (clic : ranger dans l'onglet ${o + 1})</div><div class="grid eg">${sac || '<div class="hint">Aucun équipement dans ton sac.</div>'}</div></div>`;
    const tip = (e: HTMLElement, it: Item) => {
      e.addEventListener('mouseenter', ev => this.showTip(it, ev, false));
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
    };
    w.querySelectorAll<HTMLElement>('[data-co]').forEach(e => e.addEventListener('click', () => { this.coffreOnglet = +e.dataset.co!; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-cr]').forEach(e => {
      tip(e, l[+e.dataset.cr!]);
      e.addEventListener('click', () => { this.hideTip(); if (this.world.retirer(o, +e.dataset.cr!)) this.changed(); });
    });
    w.querySelectorAll<HTMLElement>('[data-cd]').forEach(e => {
      tip(e, p.bag.find(b => b.uid === +e.dataset.cd!)!);
      e.addEventListener('click', () => { this.hideTip(); if (this.world.deposer(+e.dataset.cd!, o)) this.changed(); });
    });
  }

  /** Almanax (0.3, 15C) : le jour du calendrier officiel, son offrande et son bonus. */
  /** Rangée de 6 Dofus et Dofus du sac : survol, glisser-déposer (inventaire et fenêtre Dofus). */
  /** « Montures : » 6B : ce que la monture équipée ajoute (déjà compté dans les « Objets » ci-dessus), en ligne à part. */
  private montureCaracHtml() {
    const p = this.world.player, m = p.v07 ? montureActive(p) : undefined;
    if (!m) return '';
    const st = Object.entries(statsMonture(m)).filter(([, v]) => v).map(([k, v]) => `${STAT_NAMES[k as Stat] ?? k} +${v}`);
    return `<div class="cmont" title="Bonus de ta monture équipée : déjà comptés dans les Objets des caractéristiques">Monture <b>${escB(m.nom)}</b> niv. ${m.niveau}${m.expedition ? ' (en expédition : aucun bonus)' : ` · ${st.join(' · ') || 'aucun bonus pour l\'instant'} · +${Math.round((0.4 + 0.1 * m.fougue / 100) * 100)} % de vitesse montée`}</div>`;
  }
  /** « Montures : » 2A + 2B : emplacement Capture (Filet de capture ou pierre d'âme), avec le nombre qu'il en reste. */
  private captureHtml() {
    const p = this.world.player, id = p.ecurie.capture, r = id ? ITEMS.resources[id] : undefined, n = id ? p.resources[id] ?? 0 : 0;
    const tip = r ? `${r.name} : ${n} dans le sac${FILETS[id] ? ` · ${Math.round(FILETS[id].chance * 100)} % de capture${FILETS[id].famille ? ` (${FILETS[id].famille === 'muldo' ? 'Muldos' : 'Dragodindes'} seulement)` : ''}` : " · capture l'âme d'un archimonstre vaincu"}. Clic droit : retirer`
      : "Capture : clic droit sur un Filet de capture ou une Petite pierre d'âme du sac pour l'y mettre. Elle part toute seule vers le bon objet devant une bête sauvage ou un archimonstre.";
    return `<div class="capt"><span title="${escB(tip)}">Capture</span><div class="slot ${r ? 'plein' : ''} ${r && !n ? 'vide' : ''}" data-capt title="${escB(tip)}" style="${r ? '' : `background-image:url(${D3}/tx_slot_pet.png);opacity:.6`}">${r ? iconHtml(r.icon) + `<b class="nb">${n}</b>` : ''}</div></div>`;
  }
  private lierCapture(w: HTMLElement) {
    const e = w.querySelector<HTMLElement>('[data-capt]');
    if (!e) return;
    const vider = () => { this.world.elevage({ k: 'capture', id: '' }); this.changed(); };
    e.addEventListener('contextmenu', vider); e.addEventListener('dblclick', vider);
    e.addEventListener('click', () => { this.tab = 'ressource'; this.search = 'filet'; this.render(); });
  }
  private lierDofus(w: HTMLElement) {
    const p = this.world.player;
    // Dofus (0.3, 5A) : survol = fiche ; clic sur une case vide = porter un Dofus du perso ; clic droit = retirer
    w.querySelectorAll<HTMLElement>('[data-dofus]').forEach(e => {
      const i = +e.dataset.dofus!, id = p.dofusPortes[i];
      if (id && p.v03) {
        e.addEventListener('mouseenter', ev => { this.tip.innerHTML = dofusTip(id, true); this.tip.style.display = 'block'; this.moveTip(ev); });
        e.addEventListener('mousemove', ev => this.moveTip(ev));
        e.addEventListener('mouseleave', () => this.hideTip());
        e.draggable = true;   // 6B : glisser la case vers le sac = retirer
        e.addEventListener('dragstart', ev => { this.hideTip(); ev.dataTransfer?.setData('text/dofus-case', String(i)); });
      }
      if (!p.v03) return;
      e.addEventListener('dragover', ev => ev.preventDefault());
      e.addEventListener('drop', ev => {
        ev.preventDefault();
        const id = ev.dataTransfer?.getData('text/dofus'), de = ev.dataTransfer?.getData('text/dofus-case');
        if (id) { if (p.dofusPortes[i]) p.retirerDofus(i); if (p.porterDofus(id, i)) this.changed(); }
        else if (de && +de !== i) { const a = p.dofusPortes[+de]; p.retirerDofus(+de); if (p.dofusPortes[i]) { const b = p.dofusPortes[i]!; p.retirerDofus(i); p.porterDofus(b, +de); } if (a) p.porterDofus(a, i); this.changed(); }
      });
    });
    // Dofus du sac (possédés, pas portés) : à glisser sur une case (Onglet Dofus 6B) ; la grille du sac reçoit une case qu'on retire
    w.querySelectorAll<HTMLElement>('[data-dsac]').forEach(e => {
      const id = e.dataset.dsac!;
      e.addEventListener('dragstart', ev => { this.hideTip(); ev.dataTransfer?.setData('text/dofus', id); });
      e.addEventListener('mouseenter', ev => { this.tip.innerHTML = dofusTip(id) .replace(DOFUS[id]?.source ?? (TROPHEES[id] ? sourceTrophee(id) : '§'), 'Glisse-le sur une case de Dofus'); this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
    });
    const grille = w.querySelector<HTMLElement>('[data-dof-g]') ?? w.querySelector<HTMLElement>('.right .grid, .grid');
    if (p.v03 && grille) {
      grille.addEventListener('dragover', ev => { if (ev.dataTransfer?.types.includes('text/dofus-case')) ev.preventDefault(); });
      grille.addEventListener('drop', ev => { const de = ev.dataTransfer?.getData('text/dofus-case'); if (de) { ev.preventDefault(); if (p.retirerDofus(+de)) this.changed(); } });
    }
  }

  /** Quête « œuf à reconstituer » du Dofus : fragments repris (4A), ou null si elle n'est pas en cours. */
  private oeufEnCours(id: string): { quete: string; fragments: number; coquille: boolean } | null {
    const Q = this.world.quetes; if (!Q) return null;
    const qid = Object.keys(Q.data.quetes).find(k => Q.data.quetes[k].recompense?.dofus === id); if (!qid) return null;
    const c = Q.enCours.find(x => x.id === qid); if (!c) return null;
    const fragments = c.etape >= 2 || c.aRendre ? 3 : c.etape === 1 ? c.compte.filter(n => n >= 1).length : 0;
    return { quete: Q.data.quetes[qid].nom, fragments, coquille: c.etape >= 2 || c.aRendre };
  }

  private renderDofus() {
    const w = this.win!, p = this.world.player, tro = this.dofusOnglet === 'trophees' && p.v04, eu = new Set(tro ? p.trophees : p.dofus);
    const L: Record<string, { nom: string; niveau: number; icon: number }> = tro ? TROPHEES : DOFUS;
    const ids = Object.keys(L).sort((a, b) => L[a].niveau - L[b].niveau || L[a].nom.localeCompare(L[b].nom, 'fr'));
    if (!L[this.dofusSel]) this.dofusSel = ids.find(i => eu.has(i)) ?? ids[0];
    const onglet = (k: string, n: string, ok: boolean) => `<span class="eo ${this.dofusOnglet === k ? 'on' : ''} ${ok ? '' : 'off'}" ${ok ? `data-dof-o="${k}"` : `title="Avec Amakna : rien n'est portable avant le niveau 50"`}>${n}</span>`;
    const rangee = `<div class="dof-row">${p.dofusPortes.map((id, i) => { const d = id ? PORTABLE(id) : null;
      return `<div class="slot ${d ? 'plein' : ''}" data-dofus="${i}" style="${d ? '' : `background-image:url(${D3}/tx_slot_dofus.png)`}">${d ? iconHtml(d.icon) : ''}</div>`; }).join('')}</div>`;
    const grille = ids.map(id => { const d = L[id], a = eu.has(id), oe = a || tro ? null : this.oeufEnCours(id);
      return `<div class="dof-c ${a ? '' : 'non'} ${p.dofusPortes.includes(id) ? 'porte' : ''} ${id === this.dofusSel ? 'on' : ''}" data-dof="${id}" ${a ? 'data-dsac="' + id + '" draggable="true"' : ''}>${iconHtml(d.icon)}<small>${d.niveau}</small>${oe ? `<span class="fr">${oe.fragments}/3</span>` : ''}</div>`; }).join('');
    const sel = this.dofusSel, a = eu.has(sel);
    const detail = tro ? `<div class="dof-d">${dofusTip(sel).replace('<div class="sub">', `<div class="sub">${a ? (p.dofusPortes.includes(sel) ? 'porté · ' : 'dans ton sac · ') : 'pas encore trouvé · '}`)}</div>` : (() => {
    const d = DOFUS[sel], oe = a ? null : this.oeufEnCours(sel);
    const st = Object.entries(d.stats).map(([k, v]) => `+${v} ${STAT_NAMES[k as Stat] ?? k}`).join(' · ');
    const suivi = oe ? `<div class="dof-s" style="margin-top:6px"><b>${oe.quete}</b>${[1, 2, 3].map(i => `<span class="${oe.fragments >= i ? 'ok' : ''}">Fragment ${i}</span>`).join('')}<span class="${oe.coquille ? 'ok' : ''}">Coquille</span></div>` : '';
    return `<div class="dof-d"><h4>${d.nom}</h4><div class="sub">Dofus · niveau ${d.niveau} · ${a ? (p.dofusPortes.includes(this.dofusSel) ? 'porté' : 'dans ton sac') : 'pas encore trouvé'}</div>
      <div>${st}</div>${d.passif ? `<div style="margin-top:4px"><b style="color:#e8c76b">${d.passif.nom}</b> : ${d.passif.texte}${d.jeu ? '' : ' <i class="hint">(passif à venir)</i>'}</div>` : ''}
      ${a ? '' : `<div class="hint" style="margin-top:4px">${d.source}</div>`}${suivi}</div>`;
    })();
    const paliers = [2, 6, 12, 31], prochain = paliers.find(n => n > p.dofus.length);
    const corps = this.dofusOnglet === 'dofus' || tro ? `${rangee}<div class="hint" style="text-align:center">${tro ? `Les trophées se portent dans les mêmes cases que les Dofus, à partir du niveau 50.${p.level < 50 ? ' <b>Tu es niveau ' + p.level + '.</b>' : ''}` : 'Glisse un Dofus de la grille ou du sac sur une case pour le porter, et d\'une case vers la grille pour le retirer.'}</div>
      <div class="dof-g" data-dof-g>${grille}</div>${detail}` : '<div class="hint">Avec Amakna.</div>';
    w.innerHTML = `${this.title('Dofus', 'success')}<div class="in dof">
      <div class="dof-t">${onglet('dofus', 'Dofus', true)}${onglet('trophees', 'Trophées', p.v04)}${onglet('prysma', 'Prysmaradites', false)}
        <span class="k" title="${tro ? 'Trophées trouvés' : prochain ? `Prochain succès à ${prochain} Dofus` : 'Tous les Dofus !'}">${eu.size} / ${ids.length}</span></div>${corps}</div>`;
    w.querySelectorAll<HTMLElement>('[data-dof-o]').forEach(e => e.addEventListener('click', () => { this.dofusOnglet = e.dataset.dofO as 'dofus'; this.dofusSel = ''; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-dof]').forEach(e => e.addEventListener('click', () => { this.dofusSel = e.dataset.dof!; this.render(); }));
    this.lierDofus(w);
  }

  private renderAlmanax() {
    const w = this.win!, p = this.world.player, j = this.world.almanaxDuJour, fait = !!this.world.almanax;
    const date = new Date(`${this.world.opts.aujourdhui ?? ''}T12:00`);
    const titre = isNaN(+date) ? '' : date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    if (!j) { w.innerHTML = `${this.title('Almanax', 'calendar')}<div class="in alm"><div class="hint">Pas d'Almanax aujourd'hui.</div></div>`; return; }
    const r = ITEMS.resources[j.offrande], a = p.resources[j.offrande] ?? 0, ok = a >= j.n;
    const pep = ALMANAX.pepites * (j.effet === 'pepites' ? 2 : 1);
    w.innerHTML = `${this.title('Almanax', 'calendar')}<div class="in alm">
      <div class="alm-d">${titre}</div>
      <div class="alm-b"><b>${j.bonus}</b><p>${j.texte}</p></div>
      <div class="sub2">Dans le jeu</div><div class="alm-e">${effetTexte(j.effet)}${j.effet === 'pepites' ? '' : ` · jusqu'à minuit`}</div>
      <div class="sub2">Offrande</div>
      <div class="alm-o"><div class="cell" title="${r?.name ?? ''}">${iconHtml(r?.icon ?? 0)}</div><div><b>${j.n} × ${r?.name ?? 'objet inconnu'}</b>
        <small style="color:${ok ? '#b9e54b' : '#ff8a7a'}">tu en as ${a}</small>${j.officielle === false ? '<small class="hint">(remplace une offrande pas encore dans le jeu)</small>' : ''}</div></div>
      <div class="alm-r">Récompense : ${pep} ${iconHtml(ITEMS.resources[PEPITE].icon)} + le bonus du jour</div>
      ${fait ? '<div class="alm-f">Offrande faite. Le bonus est actif jusqu\'à minuit, reviens demain.</div>'
        : `<span class="btn ${ok ? '' : 'off'}" data-offrir>Faire l'offrande</span>`}</div>`;
    w.querySelector('[data-offrir]')?.addEventListener('click', () => { if (this.world.offrirAlmanax()) this.changed(); });
  }

  private renderEmp() {
    const w = this.win!, p = this.world.player, W = this.world;
    // Marché du Bastion (Magasin 2A, 13A-13D) : Otomaï, Mère Bouillotte, Goultard et Tissebelle ouvrent la même fenêtre, chacun sur son onglet.
    // Les autres (Kerubim : Défaire ; Lily, Tiwa Cawoteuw : leur boutique) gardent leurs onglets.
    const def = QUETES.pnj[this.empPnj], sv = new Set((def?.services ?? []).map(x => x.service)), marche = MARCHE.includes(this.empPnj);
    const vis = (a: Article) => (!a.v03 || p.v03) && (!a.v04 || p.v04) && (!a.v06 || p.v06) && (!a.v07 || p.v07);
    const boutique = (BOUTIQUES[this.empPnj] ?? []).filter(vis);
    const onglets: [OngletEmp, string][] = marche ? [['etal', 'Étal du jour'], ['conso', 'Consommables'], ['cles', 'Clés'], ['animalerie', 'Animalerie'], ['apparat', 'Apparences'], ['style', 'Style'], ['havresac', 'Havre-Sac'], ['confort', 'Confort']]
      : ([['recycler', 'Défaire'], ['boutique', 'Boutique'], ['apparat', 'Apparats']] as [OngletEmp, string][]).filter(([k]) => sv.has(k));
    if (!onglets.some(([k]) => k === this.empOnglet)) this.empOnglet = marche ? (this.empPnj === 'goultard' ? 'cles' : this.empPnj === 'tissebelle' ? 'apparat' : this.empPnj === 'responsable' ? 'confort' : 'conso') : onglets[0]?.[0] ?? 'boutique';
    const icM = (m: string) => m === 'kamas' ? `<img src="${INV}/kamas.png" alt="" style="width:18px;vertical-align:middle">` : iconHtml(ITEMS.resources[m]?.icon ?? 0);
    const nomM = (m: string) => m === 'kamas' ? 'kamas' : m === PEPITE ? 'Pépites' : ITEMS.resources[m]?.name ?? '';
    // 2C : le prix en rouge quand il manque, et combien
    const prix = (n: number, m: string, attr: string) => { const s = W.solde(m), ok = s >= n;
      return `<span class="px"><span class="btn ${ok ? '' : 'off'}" ${attr}>${n.toLocaleString('fr-FR')} ${icM(m)}</span>${ok ? '' : `<i>il manque ${(n - s).toLocaleString('fr-FR')} ${nomM(m)}</i>`}</span>`; };
    const solde = (m: string) => `<span class="k" title="${nomM(m)}">${W.solde(m).toLocaleString('fr-FR')} ${icM(m)}</span>`;
    const monnaies = marche ? ['kamas', PEPITE] : this.empOnglet === 'recycler' ? ['kamas'] : [boutique.find(a => a.monnaie)?.monnaie ?? PEPITE];
    const tete = `<div class="eh"><div class="eos">${onglets.map(([k, n]) => `<span class="eo ${this.empOnglet === k ? 'on' : ''}" data-eo="${k}">${n}</span>`).join('')}${sv.has('garde-robe') ? '<span class="eo" data-garde>Garde-robe</span>' : ''}${this.empPnj === 'responsable' ? '<span class="eo" data-bkouvrir>Boutique Ogrines</span>' : ''}</div>
      <span class="ks">${monnaies.map(solde).join('')}</span></div>`;
    const essai = this.essaiApparat && APPARATS.objets[this.essaiApparat];
    const apercu = () => { const objets = objetsPortes(p.equipment, { ...p.apparat, ...(essai ? { [essai.slot]: this.essaiApparat! } : {}) });
      return `<div class="apercu">${this.perso ? this.canevas('', objets) : ''}<div class="hint" style="text-align:center">${essai ? essai.name : 'Survole une apparence pour l\'essayer'}</div></div>`; };
    const ligneApparat = (id: string, fin: string, note = '') => { const d = APPARATS.objets[id];
      return `<div class="rec" data-essai="${id}">${apparatHtml(id)}<div><b>${d.name}</b> <span class="hint">${d.slot === 'chapeau' ? 'Coiffe' : d.slot === 'cape' ? 'Cape' : 'Familier'} d'apparat</span>${note}${porteur(id)}</div>${p.apparats.includes(id) ? '<span class="hint">Déjà à toi</span>' : fin}</div>`; };
    const ligneObjet = (id: string, fin: string, note = '') => { const r = ITEMS.resources[id]; if (!r) return '';
      const effet = r.soin ? `+${r.soin} PV` : r.rappel ? 'Retour au dernier Zaap' : r.cle ? `Entrée : ${r.cle}` : r.pierreAme ? 'Capture un archimonstre vaincu (une pierre par capture)' : '';
      return `<div class="rec" data-rid="${id}">${iconHtml(r.icon)}<div><b>${r.name}</b> <span class="hint">niveau ${r.level}${(p.resources[id] ?? 0) ? ` · tu en as ${p.resources[id]}` : ''}</span>${note}<div style="font-size:12px;color:#c9c4ab">${effet}</div></div>${fin}</div>`; };
    const ligneArticle = (b: string, a: Article) => a.apparat ? ligneApparat(a.id, prix(a.prix, a.monnaie ?? PEPITE, `data-achat="${b}|${a.id}"`))
      : ligneObjet(a.id, a.apres && !((W.quetes?.donjons[a.apres]?.v ?? 0) > 0) ? `<span class="hint">Après le ${a.apres}</span>` : prix(a.prix, a.monnaie ?? PEPITE, `data-achat="${b}|${a.id}"`));
    let corps = '';
    if (this.empOnglet === 'recycler') {
      corps = defaireHtml(W, this.forge);
    } else if (this.empOnglet === 'etal') {
      // 3A étal du jour, 4C sac du jour ; tout change à minuit (heure du PC). Plus d'apparats au Marché (maquette « Apparats : »).
      const pris = W.achatsDuJour();
      const offres = W.etalDuJour().map((o, i) => {
        const note = o.remise ? ` <span class="remise">-30 %</span> <s class="hint">${(o.avant ?? o.prix).toLocaleString('fr-FR')}</s>` : '', fin = pris.etal.includes(i) ? '<span class="hint">Pris aujourd\'hui</span>' : prix(o.prix, o.monnaie, `data-etal="${i}"`);
        return ligneObjet(o.id, fin, note); }).join('');
      const sac = pris.sac ? '<span class="hint">Pris aujourd\'hui, reviens demain</span>'
        : (['rare', 'epique'] as const).map(r => prix(MAGASIN.sac[r], PEPITE, `data-sac="${r}"`).replace(/^<span class="px">/, `<span class="px"><b style="color:${RARITY_COLORS[r]}">${RARITY_NAMES[r]}</b> `)).join('');
      corps = `<div class="cata">${apercu()}<div class="shop">
          <div class="ent">Étal du jour <span class="hint">· change à minuit</span></div>${offres}
          <div class="ent">Sac du jour <span class="hint">· un par jour, un équipement de ton niveau à rareté garantie</span></div>
          <div class="rec sacj">${iconHtml(ITEMS.resources[PEPITE]?.icon ?? 0)}<div><b>Sac garanti</b><div style="font-size:12px;color:#c9c4ab">Jamais Légendaire.</div></div><span class="sacs">${sac}</span></div>
        </div></div>`;
    } else if (this.empOnglet === 'confort') {
      // 6C confort, 6D bénédictions de 30 minutes (une à la fois)
      const ps = W.prixSacEnPlus(), pp = W.prixPrereglage(), b = p.benediction;
      const ligne = (ic: string, nom: string, texte: string, fin: string) => `<div class="rec">${ic}<div><b>${nom}</b><div style="font-size:12px;color:#c9c4ab">${texte}</div></div>${fin}</div>`;
      const icS = `${iconHtml(ITEMS.resources[PEPITE]?.icon ?? 0)}`;
      corps = `<div class="shop">
          <div class="ent">Confort</div>
          ${ligne(icS, `+${CONFORT.sac.pas} places de sac`, `Ton sac : ${p.tailleSac} places.`, ps == null ? '<span class="hint">Maximum atteint</span>' : prix(ps, PEPITE, 'data-conf="sac"'))}
          ${(() => { const po = W.prixOngletCoffre(), pe = W.prixEmplacement();
            return ligne(icS, `Onglet ${W.coffre.onglets.length + 1} du coffre`, 'Pour tout le compte : 60 places de plus dans le coffre partagé.', po == null ? '<span class="hint">Maximum atteint</span>' : prix(po, PEPITE, 'data-conf="onglet"'))
              + ligne(icS, `Emplacement de perso ${3 + (W.coffre.emplacementsEnPlus ?? 0) + 1}`, 'Pour tout le compte : un héros de plus à l\'accueil.', pe == null ? '<span class="hint">Maximum atteint</span>' : prix(pe, PEPITE, 'data-conf="emplacement"')); })()}
          ${p.v03 ? ligne(icS, `Préréglage ${p.prereglages.length + 1}`, 'Un préréglage d\'équipement de plus (fenêtre du perso).', pp == null ? '<span class="hint">Maximum atteint</span>' : prix(pp, PEPITE, 'data-conf="prer"')) : ''}
          <div class="ent">Bénédictions <span class="hint">· 30 minutes de jeu, une à la fois (une nouvelle remplace l'autre)</span></div>
          ${(Object.keys(BENEDICTIONS) as Benediction[]).map(k => ligne(icS, BENEDICTIONS[k].nom, BENEDICTIONS[k].texte + (b?.k === k ? ` · <b style="color:#b9e54b">active, encore ${Math.ceil(b.reste / 60)} min</b>` : ''), prix(BENEDICTION.prix, PEPITE, `data-beni="${k}"`))).join('')}
        </div><div class="hint">Les Pépites se gagnent avec les contrats, l'Almanax, les quêtes, les succès et les donjons (premier passage, défis).</div>`;
    } else if (this.empOnglet === 'style') {
      // « Apparats : » 5B : auréoles, effets de Zaap et ornements de nom, pour tout le compte ; chaque perso porte les siens
      const ic = iconHtml(ITEMS.resources[PEPITE]?.icon ?? 0), nomP = p.nom || 'Ton nom';
      const pastille = (d: StyleDef, sorte: SorteStyle) => sorte === 'ornements' ? `<span style="color:${d.couleur};font-weight:700;min-width:48px">${escB(nomOrne('', d.id).trim())}</span>`
        : `<span style="display:inline-block;width:44px;height:22px;border-radius:50%;background:radial-gradient(${d.c2}, ${d.c} 55%, transparent 72%);box-shadow:0 0 10px ${d.c}"></span>`;
      const section = (sorte: SorteStyle, titre: string, aide: string) => `<div class="ent">${titre} <span class="hint">· ${aide}</span></div>${STYLE[sorte].filter(d => (!d.ogrines && !d.abo && !d.idlus) || W.aLeStyle(sorte, d.id)).map(d => {
        const a = W.aLeStyle(sorte, d.id), porte = p.style[sorte] === d.id;
        const fin = porte ? `<span class="btn" data-sret="${sorte}">Retirer</span>` : a ? `<span class="btn" data-sporte="${sorte}|${d.id}">Porter</span>` : prix(d.prix, PEPITE, `data-sachat="${sorte}|${d.id}"`);
        const texte = sorte === 'ornements' ? `<span style="color:${d.couleur}">${escB(nomOrne(nomP, d.id))}</span>` : escB(d.texte ?? '');
        return `<div class="rec">${pastille(d, sorte)}<div><b>${escB(d.nom)}</b>${porte ? ' <span class="hint">· porté</span>' : ''}<div style="font-size:12px;color:#c9c4ab">${texte}</div></div>${fin}</div>`; }).join('')}`;
      corps = `<div class="shop">
          ${section('aureoles', 'Auréoles', 'un cercle de lumière sous tes pieds')}
          ${section('zaaps', 'Effets de Zaap', 'ton départ et ton arrivée en Zaap')}
          ${section('ornements', 'Ornements de nom', 'autour de ton nom, dans ton cadre')}
        </div><div class="hint">Pour tout le compte : chaque perso choisit ce qu'il porte. Les tenues se gardent au miroir (garde-robe). ${ic}</div>`;
    } else if (this.empOnglet === 'animalerie') {
      // « Familiers : » 1B + 4A : les familiers domestiques, toujours en vente, en kamas ; 4C : un familier offert au niveau 10
      const S = FAMILIERS_SOURCES, deja = new Set(W.menagerie());
      const ligneF = (id: string, fin: string) => { const d = ITEMS.equipment[id], f = d?.familier; if (!f) return '';
        const bonus = (f.stats ?? []).map(l => `${STAT_NAMES[l[0]] ?? l[0]} ${fourchetteFamilier(l)}`).join(' · ');
        return `<div class="rec" data-essai="${id}">${iconHtml(f.icon)}<div><b>${escB(f.nom)}</b> <span class="hint">familier${deja.has(id) ? ' · déjà dans ta Ménagerie' : ''}</span>${porteur(id)}<div style="font-size:12px;color:#c9c4ab">${bonus ? `${bonus} (du niveau 1 au niveau ${FAMILIER_MAX})` : 'Aucun bonus : pour le plaisir'}</div></div>${fin}</div>`; };
      const depart = W.familierDeDepartPossible() ? `<div class="ent">Familier offert <span class="hint">· un seul, au choix, pour fêter ton niveau ${S.depart.niveau}</span></div>${S.depart.familiers.map(id => ligneF(id, `<span class="btn" data-fdep="${id}">Le prendre</span>`)).join('')}` : '';
      corps = `<div class="cata">${apercu()}<div class="shop">${depart}
          <div class="ent">Familiers domestiques <span class="hint">· les autres se trouvent sur les monstres de leur famille (Ménagerie du Bestiaire)</span></div>
          ${Object.entries(S.animalerie).map(([id, px]) => ligneF(id, prix(px, 'kamas', `data-fachat="${id}"`))).join('')}
        </div></div><div class="hint">Un double se donne à manger à son familier (+${S.repasDouble} niveaux) ou à un ami de ton groupe.</div>`;
    } else if (this.empOnglet === 'havresac') {
      // 6B : les thèmes officiels du Havre-Sac, pour tout le compte ; un clic sur un thème possédé le pose
      const T = THEMES_HAVRESAC, a = themesPossedes(T, W.coffre), pose = themeChoisi(T, W.coffre).id;
      corps = `<div class="themes">${themesEnJeu(T).map(t => `<div class="theme${t.id === pose ? ' on' : ''}">
          <img src="assets/ui/havresac/${t.id}.webp" alt="" loading="lazy"><b>${t.nom}</b>
          ${t.id === pose ? '<span class="hint">Posé</span>' : a.includes(t.id) ? `<span class="btn" data-tpose="${t.id}">Poser</span>` : prix(T.prix, PEPITE, `data-tachat="${t.id}"`)}</div>`).join('')}</div>
        <div class="hint">Pour tout le compte. Un thème acheté se pose aussitôt ; si tu es dans ton Havre-Sac, tu y reviens avec le nouveau décor.</div>`;
    } else if (this.empOnglet === 'apparat') {
      // Collection des apparats (maquette « Apparats : » 4A) : rien ne s'achète ; ceux qu'on a s'essaient, les autres en silhouette avec leur source.
      // Tissebelle garde les teintures (8A).
      const q = this.apparatRecherche.toLowerCase();
      const nomMonstre = (k: string) => GAME_DATA.monsters[k]?.name ?? k, nomClasse = (k: string) => (GAME_DATA.classes as Record<string, { name?: string }>)[k]?.name ?? k[0].toUpperCase() + k.slice(1);
      const tous = Object.entries(APPARATS.objets).filter(([, d]) => !d.collection);
      const l = tous.filter(([, d]) => (!this.apparatSlot || d.slot === this.apparatSlot) && (!q || d.name.toLowerCase().includes(q)))
        .sort((a, b) => (+p.apparats.includes(b[0]) - +p.apparats.includes(a[0])) || a[1].name.localeCompare(b[1].name, 'fr'));
      const ligneCol = (id: string) => { const d = APPARATS.objets[id], a = p.apparats.includes(id), r = rareteApparat(id);
        return `<div class="rec"${a ? ` data-essai="${id}"` : ''} style="box-shadow:inset 3px 0 0 ${RARITY_COLORS[r]}">${a ? apparatHtml(id) : `<span style="filter:brightness(0) opacity(.45)">${apparatHtml(id)}</span>`}<div><b style="color:${a ? RARITY_COLORS[r] : '#8d8a7c'}">${d.name}</b> <span class="hint">${RARITY_NAMES[r]} · ${d.slot === 'chapeau' ? 'Coiffe' : d.slot === 'cape' ? 'Cape' : 'Familier'} d'apparat</span>${porteur(id)}<div style="font-size:12px;color:#c9c4ab">${ouTrouver(id, nomMonstre, nomClasse)}</div></div>${a ? '<span class="hint">À toi</span>' : ''}</div>`; };
      corps = `<div class="filtre"><input placeholder="Rechercher une apparence..." value="${this.apparatRecherche.replace(/"/g, '&quot;')}" data-arech>
          <select data-aslot style="width:auto">${[['', 'Toutes'], ['chapeau', 'Coiffes'], ['cape', 'Capes'], ['familier', 'Familiers']].map(([k, n]) => `<option value="${k}" ${this.apparatSlot === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <span class="hint">${tous.filter(([id]) => p.apparats.includes(id)).length} / ${tous.length} dans ta collection</span></div>
        <div class="cata">${apercu()}<div class="shop">${this.apparatRecherche || this.apparatSlot ? '' : teinturesHtml(W, prix)}
          <div class="hint">Les apparats ne s'achètent plus : ils tombent des boss de donjon, des fêtes et des boss du monde, ou récompensent les succès de classe.</div>
          ${l.slice(0, 120).map(([id]) => ligneCol(id)).join('')}
          ${l.length > 120 ? `<div class="hint">… et ${l.length - 120} autres : affine la recherche.</div>` : ''}</div></div>`;
    } else {
      const liste: [string, Article][] = this.empOnglet === 'conso' ? ['otomai', 'bouillotte'].flatMap(b => (BOUTIQUES[b] ?? []).filter(vis).map(a => [b, a] as [string, Article]))
        : this.empOnglet === 'cles' ? (BOUTIQUES.goultard ?? []).filter(vis).map(a => ['goultard', a] as [string, Article])
        : boutique.map(a => [this.empPnj, a] as [string, Article]);
      const mon = liste.find(([, a]) => a.monnaie)?.[1].monnaie ?? PEPITE;
      corps = `<div class="shop">${liste.map(([b, a]) => ligneArticle(b, a)).join('')}</div>
        <div class="hint">${this.empOnglet === 'conso' ? 'Maj + clic : en acheter 10. ' : ''}${mon === 'kamas' ? 'Les kamas tombent des monstres et des contrats, et s\'obtiennent en défaisant des objets chez Kerubim Crépin.' : mon === PEPITE ? 'Les Pépites se gagnent avec les contrats, l\'Almanax, les quêtes, les succès et les donjons (premier passage, défis).' : 'Les Cawottes se gagnent en défendant les champs de l\'île contre les Wabbits (clic sur l\'épouvantail d\'un champ).'}</div>`;
    }
    const titre = marche ? 'Marché du Bastion' : `${def?.nom ?? 'Marchand'}${def?.titre ? ` · ${def.titre}` : ''}`;
    w.innerHTML = `${this.title(titre, 'inventory')}<div class="in emp${this.empOnglet === 'recycler' ? ' fm' : ''}">${tete}${corps}</div>`;
    w.querySelectorAll<HTMLElement>('[data-eo]').forEach(e => e.addEventListener('click', () => { this.empOnglet = e.dataset.eo as OngletEmp; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-etal]').forEach(e => e.addEventListener('click', () => { W.acheterEtal(+e.dataset.etal!); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-conf]').forEach(e => e.addEventListener('click', () => { const c = e.dataset.conf; if (c === 'sac') W.acheterPlacesSac(); else if (c === 'onglet') W.acheterOngletCoffre(); else if (c === 'emplacement') W.acheterEmplacement(); else W.acheterPrereglage(); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-beni]').forEach(e => e.addEventListener('click', () => { W.acheterBenediction(e.dataset.beni as Benediction); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-sachat]').forEach(e => e.addEventListener('click', () => { const [k, id] = e.dataset.sachat!.split('|'); W.acheterStyle(k as SorteStyle, id); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-sporte]').forEach(e => e.addEventListener('click', () => { const [k, id] = e.dataset.sporte!.split('|'); W.porterStyle(k as SorteStyle, id); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-sret]').forEach(e => e.addEventListener('click', () => { W.porterStyle(e.dataset.sret as SorteStyle, null); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-fachat]').forEach(e => e.addEventListener('click', () => { W.acheterFamilier(e.dataset.fachat!); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-fdep]').forEach(e => e.addEventListener('click', () => { W.prendreFamilierDeDepart(e.dataset.fdep!); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-sac]').forEach(e => e.addEventListener('click', () => { W.acheterSacDuJour(e.dataset.sac as 'rare' | 'epique'); this.changed(); }));
    w.querySelector<HTMLElement>('[data-garde]')?.addEventListener('click', () => this.show('garde'));
    w.querySelector<HTMLElement>('[data-bkouvrir]')?.addEventListener('click', () => this.show('boutique'));   // « Boutique : » 9B
    w.querySelectorAll<HTMLElement>('[data-tachat]').forEach(e => e.addEventListener('click', () => { W.acheterTheme(+e.dataset.tachat!); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-tpose]').forEach(e => e.addEventListener('click', () => { W.poserTheme(+e.dataset.tpose!); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-teint]').forEach(e => e.addEventListener('click', () => { W.acheterTeinture(e.dataset.teint!); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-palachat]').forEach(e => e.addEventListener('click', () => { W.acheterPalette(e.dataset.palachat!); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-essai]').forEach(e => e.addEventListener('mouseenter', () => {
      this.essaiApparat = e.dataset.essai!;
      const d = APPARATS.objets[this.essaiApparat], p2 = this.world.player, cv = w.querySelector<HTMLCanvasElement>('.apercu canvas');
      if (cv) cv.dataset.objets = objetsPortes(p2.equipment, { ...p2.apparat, [d.slot]: this.essaiApparat }).join(',');
      const t = w.querySelector('.apercu .hint'); if (t) t.textContent = d.name;
    }));
    const ar = w.querySelector<HTMLInputElement>('[data-arech]');
    if (ar) {
      ar.addEventListener('input', () => { this.apparatRecherche = ar.value; this.render(); const m = this.win!.querySelector<HTMLInputElement>('[data-arech]')!; m.focus(); m.setSelectionRange(m.value.length, m.value.length); });
      ar.addEventListener('keydown', e => e.stopPropagation());
    }
    w.querySelector<HTMLSelectElement>('[data-aslot]')?.addEventListener('change', e => { this.apparatSlot = (e.target as HTMLSelectElement).value as '' | 'chapeau' | 'cape' | 'familier'; this.render(); });
    w.querySelectorAll<HTMLElement>('[data-achat]').forEach(e => e.addEventListener('click', ev => {
      const [b, id] = e.dataset.achat!.split('|');
      this.world.acheter(b, id, ev.shiftKey && this.empOnglet === 'conso' ? MAGASIN.lot : 1); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-rid]').forEach(e => {
      const r = ITEMS.resources[e.dataset.rid!];
      e.addEventListener('mouseenter', ev => { this.tip.innerHTML = this.resTip(r, e.dataset.rid!); this.tip.style.display = 'block'; this.moveTip(ev); });
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
    });
    this.lierDefaire(w);
  }
  /** « Défaire » chez Kerubim (Magasin 7A-10D) : lots, choix des objets, cadenas, bouton Défaire. */
  private lierDefaire(w: HTMLElement) {
    const f = this.forge, p = this.world.player;
    const tip = (e: HTMLElement, it: Item) => {
      e.addEventListener('mouseenter', ev => this.showTip(it, ev, false));
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
    };
    w.querySelectorAll<HTMLElement>('[data-blot]').forEach(e => e.addEventListener('click', () => { lotConcasseur(this.world, f, e.dataset.blot as Rarity); this.render(); }));
    w.querySelector<HTMLElement>('[data-briser]')?.addEventListener('click', () => { if (f.brise.length && this.world.briserChoix(f.brise)) { f.brise = []; this.changed(); } });
    w.querySelectorAll<HTMLElement>('[data-buid],[data-bout]').forEach(e => {
      const uid = +(e.dataset.buid ?? e.dataset.bout!), it = p.bag.find(b => b.uid === uid)!;
      const cad = (ev: Event) => { ev.preventDefault(); this.world.cadenas(uid); this.changed(); };
      tip(e, it);
      e.addEventListener('contextmenu', cad);
      e.addEventListener('click', ev => {
        if (ev.ctrlKey || ev.metaKey) return cad(ev);
        if (it.cadenas) return;
        f.brise = f.brise.includes(uid) ? f.brise.filter(x => x !== uid) : [...f.brise, uid]; this.hideTip(); this.render();
      });
    });
  }
  /** Forgemage (maquettes « Forgemagie » et « Forgemagie UI ») : forgemagie, commande à Malek, Concasseur et fusion ; la partie de test l'ouvre aussi (F1). */
  /** Fenêtre des Sorts : page du Codex affichée à la place des sorts (0.3). */
  private sortsCodex = false;
  ouvrirForge(uid?: number) { if (uid != null) this.forge.uid = uid; this.forge.onglet = this.world.player.commandeFM?.prete ? 'malek' : 'forge'; this.show('forge'); }
  /** Nom du perso (Rune de Signature, Forgemagie UI 6A) : donné par la scène. */
  nomPerso: () => string = () => '';
  /** Résultats renvoyés par la partie (forge, brisage, fusion, commande) : l'historique de la fenêtre (5A). */
  noteForge(l: LigneLog) { this.forge.log = [l, ...this.forge.log].slice(0, 40); if (this.mode === 'forge' && this.win) this.render(); }
  noteForgeEvt(e: Parameters<typeof texteForge>[0] & { over?: boolean }) {
    // Forgemagie v2 9A+9B+9C : éclat de l'issue, chiffres flottants, ligne qui brille sur un exo ou un over réussi
    const f = this.forge, t = performance.now();
    f.eclat = { c: ECLAT[e.issue] ?? '#ffffff', at: t };
    f.flot = f.flot.filter(x => t - x.at < 1100);
    if (e.issue !== 'echec') f.flot.push({ s: e.stat, t: `+${e.gain}`, c: 'p', at: t });
    for (const [s, n] of e.pertes) f.flot.push({ s, t: `−${n}`, c: 'm', at: t });
    if (e.issue !== 'echec' && (e.exo || e.over)) f.brille = { s: e.stat, at: t };
    this.noteForge(texteForge(e));
  }
  /** Forgemagie v2 : Orbe, relance de ligne, potion (historique de la fenêtre). */
  noteRetouche(e: Extract<SimEvent, { k: 'fmOrbe' | 'fmRelance' | 'fmPotion' }>) {
    const R = ITEMS.resources;
    if (e.k === 'fmOrbe') this.noteForge({ t: `Orbe régénérant : tous les jets de ${e.objet} relancés`, c: 'pu' });
    else if (e.k === 'fmRelance') this.noteForge({ t: `Malek relance ${STAT_NAMES[e.stat as Stat]} : jets ${e.jets[0]} et ${e.jets[1]}, ${e.apres > e.avant ? `${e.avant} → ${e.apres}` : `on garde ${e.avant}`} (${e.kamas} kamas)`, c: e.apres > e.avant ? 'ok' : 'ne' });
    else this.noteForge({ t: `${R[e.potion]?.name ?? 'Potion'} : dommages neutres en ${e.element}`, c: 'xo', ic: e.potion });
  }
  /** Forgemagie v2 3B : rafale en cours (maintenir le clic). */
  private rafaleT: number | null = null;
  private rafale() {
    if (this.rafaleT != null) return;
    const f = this.forge, stop = () => { if (this.rafaleT != null) { clearInterval(this.rafaleT); this.rafaleT = null; } removeEventListener('pointerup', stop); removeEventListener('blur', stop); if (this.mode === 'forge' && this.win) this.render(); };
    const pas = () => {
      const it = f.uid != null ? this.world.objetForgeable(f.uid) : null, r = f.rune && RUNES[f.rune];
      if (!it || !r || this.mode !== 'forge' || !this.win) { stop(); return; }
      if ((it.stats[r.stat] ?? 0) >= (f.vise ?? Infinity)) { this.noteForge({ t: `Arrêt : ${STAT_NAMES[r.stat]} à ${it.stats[r.stat] ?? 0}, valeur visée atteinte`, c: 'pu' }); stop(); return; }
      if (!this.world.forgemager(f.uid!, f.rune!)) { this.noteForge({ t: 'Arrêt : la rune ne passe plus (plafond, runes ou kamas)', c: 'ko' }); stop(); return; }
      this.changed();
    };
    addEventListener('pointerup', stop); addEventListener('blur', stop);
    pas();
    if (this.rafaleT == null && this.mode === 'forge') this.rafaleT = window.setInterval(pas, REGLES_V2.rafale.intervalle * 1000);
  }
  /** Commande de Malek qui avance : l'onglet se met à jour (compte à rebours). */
  majForge() {
    if (this.mode !== 'forge' || !this.win) return;
    if (this.forge.onglet === 'malek') { this.render(); return; }
    const c = this.world.player.commandeFM, t = this.win.querySelector<HTMLElement>('[data-fo="malek"]');
    if (t) t.textContent = c ? (c.prete ? 'Malek ✓' : `Malek · ${mmss(c.reste)}`) : 'Commande à Malek';
  }
  private renderForge() {
    const w = this.win!, f = this.forge;
    // garder la saisie en cours (objectif, plancher, budget) quand la fenêtre se redessine
    const actif = document.activeElement as HTMLInputElement | null, cle = actif && w.contains(actif) ? Array.from(actif.attributes).find(a => a.name.startsWith('data-'))?.name : null;
    const champ = cle ? actif!.getAttribute(cle) : null;
    w.innerHTML = `${this.title('Forgemage', 'job')}<div class="in emp fm">${forgeHtml(this.world, f)}</div>`;
    if (cle) { const el = w.querySelector<HTMLInputElement>(champ ? `[${cle}="${champ}"]` : `[${cle}]`); if (el) { el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch { /* champ nombre */ } } }
    const tip = (e: HTMLElement, it: Item) => {
      e.addEventListener('mouseenter', ev => this.showTip(it, ev, false));
      e.addEventListener('mousemove', ev => this.moveTip(ev));
      e.addEventListener('mouseleave', () => this.hideTip());
    };
    w.querySelectorAll<HTMLElement>('[data-fo]').forEach(e => e.addEventListener('click', () => { f.onglet = e.dataset.fo as typeof f.onglet; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-fuid]').forEach(e => {
      const it = this.world.objetForgeable(+e.dataset.fuid!)!;
      e.addEventListener('click', () => { f.uid = it.uid; f.rune = null; f.vise = null; f.orbe = null; this.render(); }); tip(e, it);
    });
    w.querySelectorAll<HTMLElement>('[data-frune]').forEach(e => e.addEventListener('click', () => {
      const id = e.dataset.frune!;
      if (e.classList.contains('off') || f.uid == null) return;
      if (f.avance) { if (this.world.forgemager(f.uid, id)) this.changed(); }
      else { f.rune = id; f.vise = null; this.render(); }
    }));
    // Forgemagie v2 3B : rafale (maintenir le clic ou Espace), valeur visée
    const raf = w.querySelector<HTMLElement>('[data-rafale]');
    raf?.addEventListener('pointerdown', ev => { ev.preventDefault(); if (!raf.classList.contains('off') || f.avance) this.rafale(); });
    raf?.addEventListener('keydown', ev => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) { ev.preventDefault(); ev.stopPropagation(); this.rafale(); } });
    raf?.addEventListener('keyup', ev => { if (ev.key === ' ' || ev.key === 'Enter') dispatchEvent(new Event('pointerup')); });
    w.querySelector<HTMLInputElement>('[data-vise]')?.addEventListener('input', ev => { const n = Math.floor(+(ev.target as HTMLInputElement).value); f.vise = n > 0 ? n : null; });
    w.querySelector<HTMLInputElement>('[data-vise]')?.addEventListener('keydown', ev => ev.stopPropagation());
    // Forgemagie v2 7A, 7B, 6A : onglet « Orbes et potions »
    w.querySelectorAll<HTMLElement>('[data-orbe]').forEach(e => e.addEventListener('click', () => {
      if (e.classList.contains('off') || f.uid == null) return;
      const id = e.dataset.orbe!;
      if (f.orbe !== id) { f.orbe = id; this.render(); return; }
      f.orbe = null;
      if (this.world.utiliserOrbe(f.uid, id)) this.changed(); else this.render();
    }));
    w.querySelectorAll<HTMLElement>('[data-relance]').forEach(e => e.addEventListener('click', () => {
      if (!e.classList.contains('off') && f.uid != null && this.world.relancerLigneFM(f.uid, e.dataset.relance as Stat)) this.changed();
    }));
    w.querySelectorAll<HTMLElement>('[data-potion]').forEach(e => e.addEventListener('click', () => {
      if (!e.classList.contains('off') && f.uid != null && this.world.poserPotionFM(f.uid, e.dataset.potion!)) this.changed();
    }));
    w.querySelector<HTMLElement>('[data-fusionner]')?.addEventListener('click', ev => {
      if ((ev.currentTarget as HTMLElement).classList.contains('off') || f.uid == null || !f.rune) return;
      if (this.world.forgemager(f.uid, f.rune)) this.changed();
    });
    w.querySelector<HTMLInputElement>('[data-avance]')?.addEventListener('change', ev => { f.avance = (ev.target as HTMLInputElement).checked; f.rune = null; this.render(); });
    w.querySelectorAll<HTMLElement>('[data-oeil]').forEach(e => e.addEventListener('click', () => {
      const s = e.dataset.oeil as Stat; f.caches = f.caches.includes(s) ? f.caches.filter(x => x !== s) : [...f.caches, s]; this.render();
    }));
    w.querySelector<HTMLElement>('[data-fsigne]')?.addEventListener('click', () => {
      if (f.uid != null && this.world.signer(f.uid, this.nomPerso())) this.changed();
    });
    // Codex (0.3) : objet Rare ou Épique, pouvoir du Codex, impression
    w.querySelectorAll<HTMLElement>('[data-cuid]').forEach(e => {
      const it = this.world.objetForgeable(+e.dataset.cuid!)!;
      e.addEventListener('click', () => { f.codex.uid = it.uid; f.codex.entree = null; this.render(); }); tip(e, it);
    });
    w.querySelectorAll<HTMLElement>('[data-centree]').forEach(e => e.addEventListener('click', () => { f.codex.entree = e.dataset.centree!; this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-cimp]').forEach(e => e.addEventListener('click', () => {
      if (e.classList.contains('off') || f.codex.uid == null || !f.codex.entree) return;
      if (this.world.imprimerCodex(f.codex.uid, f.codex.entree, e.dataset.cimp as 'kamas' | 'pepites')) { f.codex.entree = null; this.changed(); }
    }));
    // commande à Malek (9A-9E)
    w.querySelectorAll<HTMLElement>('[data-muid]').forEach(e => {
      const it = this.world.objetForgeable(+e.dataset.muid!)!;
      e.addEventListener('click', () => { f.cmdUid = it.uid; f.estim = null; this.render(); }); tip(e, it);
    });
    const nombre = (el: HTMLInputElement) => { const n = Math.floor(+el.value); return el.value === '' || !(n > 0) ? undefined : n; };
    w.querySelectorAll<HTMLInputElement>('[data-obj],[data-plancher],[data-budget]').forEach(el => {
      el.addEventListener('keydown', ev => ev.stopPropagation());
      el.addEventListener('input', () => {
        const n = nombre(el);
        if (el.dataset.budget != null) f.cmd.budget = n ?? 0;
        else { const o = el.dataset.obj != null ? f.cmd.objectifs : f.cmd.planchers, s = (el.dataset.obj ?? el.dataset.plancher) as Stat; if (n == null) delete o[s]; else o[s] = n; }
        f.estim = null;
      });
    });
    w.querySelector<HTMLElement>('[data-estimer]')?.addEventListener('click', () => { if (f.cmdUid != null) { f.estim = this.world.estimerCommande(f.cmdUid, f.cmd); this.render(); } });
    w.querySelector<HTMLElement>('[data-confier]')?.addEventListener('click', ev => {
      if (f.cmdUid == null) return;
      if (this.world.confierCommande(f.cmdUid, f.cmd)) { f.estim = null; this.changed(); } else this.flash(ev.currentTarget as HTMLElement);
    });
    w.querySelector<HTMLElement>('[data-reprendre]')?.addEventListener('click', () => { if (this.world.retirerCommande()) this.changed(); });
    w.querySelectorAll<HTMLElement>('[data-fus]').forEach(e => e.addEventListener('click', () => { this.world.fusionner(e.dataset.fus!); this.changed(); }));
    w.querySelectorAll<HTMLElement>('[data-fust]').forEach(e => e.addEventListener('click', () => { this.world.fusionner(e.dataset.fust!, true); this.changed(); }));
  }
  private flash(e: HTMLElement) { e.style.borderColor = '#e0625a'; }

  /** Zaap du Havre-Sac (maquette Hub 2C) ou du Bastion (Ville 7A+7B) : ressortir là où l'on était, le Bastion des Douze en tête,
   *  ou un Zaap déjà découvert. */
  /** Zaap (maquette « Zaap : » 5A+5D, 6A, 8A) : la même fenêtre au Havre-Sac, au Bastion et devant un Zaap du monde. Colonnes de la
   *  vraie fenêtre de Dofus 3, groupée par zone (le Bastion en tête), niveau coloré selon le tien, Zaaps pas encore découverts grisés. */
  private renderZaap() {
    const w = this.win!, wo = this.world, p = wo.player, r = wo.retour, bastion = wo.dansBastion, refuge = wo.dansRefuge;
    const ici = refuge ? null : wo.zaapProche();
    const zone = (z: string) => GAME_DATA.zones[z]?.name ?? z;
    const couleur = (niv: number) => { const d = niv - p.level; return d <= 0 ? 'n1' : d <= 5 ? 'n2' : d <= 15 ? 'n3' : 'n4'; };
    const ICO = `<img src="${v('assets/ui/reperes/410.webp')}" alt="">`;
    // idée 2 (2026-11-08) : étoile sur le Zaap découvert le plus proche du but de la quête suivie
    const Q = wo.quetes, conseil = this.reglages.flecheQuete ? Q?.zaapConseille() ?? null : null, quete = Q?.suivie ? Q.def(Q.suivie).nom : '';
    // 0.5 (2D) : le Zaap découvert le plus près du boss du monde annoncé ou présent
    const bm = bossAnnonce(wo), cb = bm && wo.opts.zone === 'astrub' ? /^(-?\d+)_(-?\d+)$/.exec(bm.carte) : null;
    const conseilBoss = cb && Q ? Q.zaapPres('astrub', [+cb[1], +cb[2]]) : null;
    const ligne = (o: { i?: number; nom: string; region: string; co: string; niv: string; nc: string; cls?: string; titre?: string; marque?: string }) =>
      `<div class="zl ${o.cls ?? ''}" ${o.i != null ? `data-zaap="${o.i}"` : ''} data-q="${escB(`${o.nom} ${o.region}`.toLowerCase())}" title="${escB(o.titre ?? '')}">`
      + `<span class="t">${ICO}<b>${escB(o.nom)}</b>${o.marque ? `<span class="ici-m">${o.marque}</span>` : ''}</span><span>${escB(o.region)}</span><span>${o.co}</span><span class="${o.nc}">${o.niv}</span></div>`;
    const html: string[] = [];
    if (refuge) html.push(ligne(r ? { i: -1, nom: 'Là où j\'étais', region: zone(r.zone), co: '', niv: '', nc: '', titre: `Près de ${r.point.name}` }
      : { i: -1, nom: 'Ressortir', region: 'Dernier Zaap visité', co: '', niv: '', nc: '' }));
    if (!bastion && GAME_DATA.zones.bastion) html.push('<div class="zg">Ville</div>', ligne({ i: World.ZAAP_BASTION, nom: zone('bastion'), region: 'Notre ville', co: '', niv: 'Ville', nc: 'n1' }));
    for (const [id, z] of Object.entries(GAME_DATA.zones)) {
      const cps = z.open?.checkpoints ?? [];
      if (!cps.length) continue;
      const lignes = cps.map(c => {
        const sub = c.sub != null ? z.open!.subareas[String(c.sub)] : undefined, niv = sub?.level ?? z.level ?? 1;
        const i = p.zaaps.findIndex(o => o.zone === id && o.name === c.name), lui = !!ici && wo.opts.zone === id && ici.name === c.name;
        const terr = sub?.name ?? c.name, co = c.map.join(','), bon = !!conseil && conseil.zone === id && conseil.name === c.name;
        const boss = !!conseilBoss && conseilBoss.zone === id && conseilBoss.name === c.name;
        const l = lui ? ligne({ nom: terr, region: z.name, co, niv: String(niv), nc: couleur(niv), cls: 'ici', marque: bon ? 'Tu es ici · ★ le plus près de ta quête' : 'Tu es ici' })
          : i >= 0 ? ligne({ i, nom: terr, region: z.name, co, niv: String(niv), nc: couleur(niv), cls: bon || boss ? 'cons' : '', marque: boss ? `☠ ${bm!.nom}` : bon ? '★ le plus près de ta quête' : undefined,
            titre: boss ? `Voyager (gratuit) · le Zaap le plus proche de ${bm!.nom}` : bon ? `Voyager (gratuit) · le Zaap le plus proche de « ${quete} »` : 'Voyager (gratuit)' })
          : ligne({ nom: '???', region: z.name, co, niv: String(niv), nc: couleur(niv), cls: 'nd', titre: `À découvrir : passe sur la carte [${co}] (${terr})` });
        return { niv, l };
      }).sort((a, b) => a.niv - b.niv);
      html.push(`<div class="zg">${escB(z.name)}</div>`, ...lignes.map(o => o.l));
    }
    const titre = bastion ? 'Zaap du Bastion' : refuge ? 'Zaap du Havre-Sac' : 'Zaap';
    w.innerHTML = `${this.title(titre, 'home')}<div class="in zaap">
      <input placeholder="Rechercher une destination" value="${escB(this.rechercheZaap)}" data-rz>
      <div class="zt"><span>Territoire</span><span>Région</span><span>Coordonnées</span><span>Niveau</span></div>
      <div class="zls">${html.join('')}
        <div class="zp">Voyage gratuit · un Zaap grisé s'allume quand tu passes sur sa carte${refuge ? '' : ' · le Bastion te ramène ensuite ici'}</div></div></div>`;
    const filtrer = () => {
      const q = this.rechercheZaap.trim().toLowerCase();
      w.querySelectorAll<HTMLElement>('.zl').forEach(e => { e.style.display = !q || e.dataset.q!.includes(q) ? '' : 'none'; });
    };
    const champ = w.querySelector<HTMLInputElement>('[data-rz]')!;
    champ.addEventListener('input', () => { this.rechercheZaap = champ.value; filtrer(); });
    filtrer();
    w.querySelectorAll<HTMLElement>('[data-zaap]').forEach(e => e.addEventListener('click', () => { this.onZaap(+e.dataset.zaap!); this.close(); }));
  }

  /** Dofus trouvés par les persos du compte (posé par la scène : persos du même coffre), pour ouvrir les palettes Dofus. */
  dofusDuCompte: () => string[] = () => [];
  /** Panneau des palettes de la garde-robe (« Palettes : »), sur le coffre du compte ; les teintures achetées vont avec les Classiques. */
  private ctxPalettes(g: Apparence): CtxPalettes {
    const W = this.world, f = this.fiche;
    return {
      couleurs: () => g.couleurs,
      poser: c => { g.couleurs = [...c]; this.render(); },
      coffre: () => W.coffre,
      dofus: () => [...this.dofusDuCompte(), ...W.players.flatMap(p => p.dofus)],
      garder: c => W.garderMaPalette(c),
      retirer: i => { W.retirerMaPalette(i); },
      enPlus: TEINTURES.teintures.filter(t => W.coffre.teintures?.includes(t.id)).map(t => `<button type="button" data-gteint="${t.id}" title="Teinture">${t.c.slice(0, 3).map(x => `<i style="background:${hexa(x)}"></i>`).join('')}${t.nom}</button>`).join('')
        + (f ? '<button type="button" data-gofficiel>Couleurs officielles</button>' : ''),
    };
  }
  /** Garde-robe (Apparence 6B, gratuite, en ville) : tête de création, 6 couleurs, palettes, avec l'aperçu en direct. */
  private renderGarde() {
    const w = this.win!, p = this.world.player, f = this.fiche, g = this.garde;
    const [cls, sx] = (this.perso?.cle ?? 'iop_m').split('_');
    const corps = !f || !g ? '<div class="hint">Chargement…</div>' : `<div>
      <h5>Tête</h5>
      <div class="tetes">${f.tetes.map((_, i) => `<button type="button" data-gtete="${i}" class="${g.tete === i ? 'on' : ''}" title="Tête ${i + 1}"
        style="background-image:url(${v(`${DOSSIER}/tetes_${cls}_${sx}.webp`)});background-size:${f.tetes.length * 100}% 100%;background-position:${f.tetes.length > 1 ? (i / (f.tetes.length - 1)) * 100 : 0}% 0"></button>`).join('')}</div>
      <h5>Couleurs</h5>
      <div class="coul">${g.couleurs.map((c, i) => `<label><input type="color" data-gcoul="${i}" value="${hexa(c)}">${ZONES[i]}</label>`).join('')}</div>
      <h5>Palettes</h5>
      ${htmlPalettes(this.ctxPalettes(g))}
      ${(this.world.coffre.teintures?.length ?? 0) < TEINTURES.teintures.length ? '<div class="hint">D\'autres teintures (couleurs officielles des classes) et les palettes fermées chez Tissebelle, au Marché.</div>' : ''}
      <div style="display:flex;gap:10px;margin-top:14px;align-items:center"><span class="btn" data-genr>Enregistrer</span><span class="hint">Gratuit, à chaque garde-robe des villes.</span></div>
      <h5>Tenues enregistrées</h5>
      ${Array.from({ length: placesTenues(p.placesTenue) }, (_, i) => { const t = p.tenues[i];
        return `<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><b style="min-width:110px">${t ? escB(t.nom) : `<span class="hint">Place ${i + 1} libre</span>`}</b>
          ${t ? `<span class="btn" data-tmettre="${i}">Mettre</span>` : ''}${i <= p.tenues.length ? `<span class="btn" data-tenr="${i}">${t ? 'Remplacer' : 'Garder la tenue du moment'}</span>` : ''}${t ? `<span class="btn" data-tsup="${i}">×</span>` : ''}</div>`; }).join('')}
      ${(() => { const px = prixPlaceTenue(p.placesTenue); return px == null ? '' : `<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><span class="btn ${this.world.solde(PEPITE) >= px ? '' : 'off'}" data-tplace>Une place de plus : ${px} Pépites</span></div>`; })()}
      <div class="hint">Une tenue garde tes apparats posés et tes couleurs.</div></div>`;
    w.innerHTML = `${this.title('Garde-robe', 'inventory')}<div class="in garde"><div class="apercu">${g ? this.canevas('', objetsPortes(p.equipment, p.apparat), g) : ''}</div>${corps}</div>`;
    if (!f || !g) return;
    const apercu = () => { const cv = w.querySelector<HTMLCanvasElement>('.apercu canvas'); if (cv) cv.dataset.app = JSON.stringify(g); };
    w.querySelectorAll<HTMLElement>('[data-gtete]').forEach(e => e.addEventListener('click', () => { g.tete = +e.dataset.gtete!; this.render(); }));
    w.querySelectorAll<HTMLInputElement>('[data-gcoul]').forEach(e => e.addEventListener('input', () => { g.couleurs[+e.dataset.gcoul!] = parseInt(e.value.slice(1), 16); apercu(); }));
    brancherPalettes(w, this.ctxPalettes(g));
    w.querySelectorAll<HTMLElement>('[data-gteint]').forEach(e => e.addEventListener('click', () => { const t = TEINTURES.teintures.find(x => x.id === e.dataset.gteint); if (t) { g.couleurs = [g.couleurs[0], ...t.c]; this.render(); } }));
    w.querySelector('[data-gofficiel]')?.addEventListener('click', () => { g.couleurs = [...f.couleurs]; this.render(); });
    w.querySelectorAll<HTMLElement>('[data-tenr]').forEach(e => e.addEventListener('click', () => { const i = +e.dataset.tenr!;
      this.world.enregistrerTenue(i, p.tenues[i]?.nom ?? `Tenue ${i + 1}`, [...g.couleurs]); this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-tmettre]').forEach(e => e.addEventListener('click', () => {
      const r = this.world.mettreTenue(+e.dataset.tmettre!); if (!r) return;
      if (r.couleurs) { g.couleurs = [...r.couleurs]; const a = apparenceValide(f, g); if (this.perso) this.perso.app = a; this.onApparence(a); }
      this.render(); }));
    w.querySelectorAll<HTMLElement>('[data-tsup]').forEach(e => e.addEventListener('click', () => { this.world.supprimerTenue(+e.dataset.tsup!); this.render(); }));
    w.querySelector('[data-tplace]')?.addEventListener('click', () => { this.world.acheterPlaceTenue(); this.render(); });
    w.querySelector('[data-genr]')?.addEventListener('click', () => {
      const a = apparenceValide(f, g);
      if (this.perso) this.perso.app = a;
      this.onApparence(a); this.close();
    });
  }

  /** Canevas du perso dessiné en direct (classe `k`), avec ces objets visibles ; redessiné par majPerso(). */
  private canevas(k: string, objets: string[], app?: Apparence) {
    return `<canvas class="vivant ${k}" data-objets="${objets.join(',')}"${app ? ` data-app='${JSON.stringify(app)}'` : ''}></canvas>`;
  }
  private vivants = new Map<string, Assemblage | null>();
  private imageVivant = 0;
  /** Dernier perso dessiné par sorte de canevas : gardé à l'écran le temps que la nouvelle tenue se charge (rien de vide). */
  private dernierVivant = new Map<string, Assemblage>();
  private tVivant = 0;
  private prepare = '';
  private prepareT = 0;
  /** Assemblage du perso pour ces objets (lancé au premier appel, null tant qu'il se charge). */
  private vivant(app: Apparence, objets: string[]) {
    const k = `${app.tete}|${objets}`, a = this.vivants.get(k);
    if (a === undefined) { this.vivants.set(k, null); assemblagePour(this.perso!.cle, app, objets).then(x => this.vivants.set(k, x), () => this.vivants.delete(k)); }
    return a ?? null;
  }
  /** Fenêtres fermées : prépare d'avance le perso dans sa tenue du moment (planches chargées, couleurs posées sur un petit canevas)
   *  et les icônes du sac et de l'équipement, pour que l'inventaire s'ouvre tout de suite. Vérifié deux fois par seconde. */
  private preparer(t: number) {
    if (t - this.prepareT < 500) return; this.prepareT = t;
    const p = this.world.player, objets = objetsPortes(p.equipment, p.apparat), app = this.perso!.app;
    const k = `${app.tete}|${app.couleurs}|${objets}|${p.bag.length}|${Object.keys(p.resources).length}`;
    if (k === this.prepare) return;
    const a = this.vivant(app, objets);
    prechargerIcones([...Object.values(p.equipment).map(it => it && ITEMS.equipment[it.id]?.icon), ...p.bag.map(it => ITEMS.equipment[it.id]?.icon),
      ...Object.keys(p.resources).map(id => ITEMS.resources[id]?.icon)].filter((x): x is number => x != null));
    if (!a) return;   // pas encore chargé : on repassera
    a.recolorer(app.couleurs);
    const anim = 'AnimStatiqueExplo0_1';
    if (a.compte[anim]) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; a.dessiner(cv.getContext('2d')!, anim, 0, 32, 60, 64 / 330); }   // teintes faites d'avance
    this.prepare = k;
  }
  /** À appeler à chaque image du jeu : anime les persos dessinés en direct des fenêtres ouvertes (25 images par seconde). */
  majPerso(t: number) {
    if (!this.perso) return;
    this.tVivant = t;
    if (!this.win) { this.preparer(t); return; }
    const f = Math.floor(t / 40); if (f === this.imageVivant) return; this.imageVivant = f;
    this.win.querySelectorAll<HTMLCanvasElement>('canvas.vivant').forEach(cv => {
      const app = cv.dataset.app ? JSON.parse(cv.dataset.app) as Apparence : this.perso!.app, objets = cv.dataset.objets ? cv.dataset.objets.split(',') : [];
      const a = this.vivant(app, objets) ?? this.dernierVivant.get(cv.className);
      if (!a) return;
      this.dernierVivant.set(cv.className, a);
      a.recolorer(app.couleurs);
      const dpr = (devicePixelRatio || 1) * 2, W = Math.round(cv.offsetWidth * dpr), H = Math.round(cv.offsetHeight * dpr);   // 2x puis réduit : bords lisses
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const anim = 'AnimStatiqueExplo0_1', n = a.compte[anim] ?? 0; if (!n) return;
      const ctx = cv.getContext('2d')!;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      a.dessiner(ctx, anim, Math.floor(f * 0.8) % n, W / 2, H * 0.93, H / 330);
    });
  }

  /** Contenu du sac selon l'onglet, la catégorie, le tri et la recherche ; les ressources s'empilent.
   *  La grille est complétée de cases vides, comme dans Dofus. */
  private cells(): { html: string; n: number } {
    const p = this.world.player, q = this.search.toLowerCase();
    const cells: string[] = [];
    if (this.tab === 'tout' || this.tab === 'equip') {
      const items = p.bag.filter(it => {
        const d = ITEMS.equipment[it.id];
        return d && (!this.kind || d.slot === this.kind) && (!q || d.name.toLowerCase().includes(q));
      });
      const D = (it: Item) => ITEMS.equipment[it.id];
      if (this.sort === 'niveau') items.sort((x, y) => D(y).level - D(x).level);
      if (this.sort === 'rarete') items.sort((x, y) => RARITY_ORDER[y.rarity] - RARITY_ORDER[x.rarity]);
      if (this.sort === 'nom') items.sort((x, y) => D(x).name.localeCompare(D(y).name));
      if (this.sort.startsWith('stat:')) { const k = this.sort.slice(5) as Stat; items.sort((x, y) => (y.stats[k] ?? 0) - (x.stats[k] ?? 0) || noteObjet(y) - noteObjet(x)); }
      // Interfaces Thor 3A : « meilleur d'abord » = ce qui t'améliore en tête, puis la note de l'objet (tri par défaut à la manette)
      if (this.sort === 'meilleur' || (!this.sort && manetteActive())) {
        const gain = (it: Item) => { const s = p.slotFor(it), c = s ? p.equipment[s] : undefined; return D(it).level <= p.level && (!c || noteObjet(it) > noteObjet(c)) ? 1 : 0; };
        items.sort((x, y) => gain(y) - gain(x) || noteObjet(y) - noteObjet(x));
      }
      for (const it of items) {
        const d = D(it), slot = p.slotFor(it), cur = slot ? p.equipment[slot] : undefined;
        const up = d.level <= p.level && (!cur || noteObjet(it) > noteObjet(cur));
        cells.push(`<div class="cell ${up ? 'up' : ''} ${d.level > p.level ? 'low' : ''}" data-uid="${it.uid}">${iconHtml(d.icon)}<i class="r" style="background:${RARITY_COLORS[it.rarity]}"></i>${pastillesFM(it)}${it.cadenas ? CADENAS : ''}</div>`);
      }
    }
    if ((this.tab === 'tout' || this.tab === 'ressource' || this.tab === 'conso') && !this.kind) for (const [id, n] of Object.entries(p.resources)) {
      const r = ITEMS.resources[id];
      if (!r || (q && !r.name.toLowerCase().includes(q))) continue;
      if (this.tab === 'conso' && !r.soin && !r.rappel && !sorteConso(id)) continue;
      cells.push(`<div class="cell" data-res="${id}">${iconHtml(r.icon)}<span class="n">${n}</span></div>`);
    }
    // Dofus possédés mais pas portés (6B : on les glisse du sac vers la rangée de 6 cases)
    if (this.tab === 'tout' && !this.kind && p.v03) for (const id of [...p.dofus, ...p.trophees]) {
      if (p.dofusPortes.includes(id)) continue;
      const d = PORTABLE(id); if (!d || (q && !d.nom.toLowerCase().includes(q))) continue;
      cells.push(`<div class="cell" data-dsac="${id}" draggable="true">${iconHtml(d.icon)}<i class="r" style="background:#e9c46a"></i></div>`);
    }
    // Objets de quête (pages, Sac de Bijoux...) : onglet « Objets de quête » ; ils partent à la fin de la quête
    if ((this.tab === 'tout' || this.tab === 'quete') && !this.kind) for (const [nom, k] of Object.entries(this.world.quetes?.objets ?? {})) {
      if (q && !nom.toLowerCase().includes(q)) continue;
      cells.push(`<div class="cell" title="${nom} (objet de quête)"><img src="${INV}/tab_key.png" alt="" style="width:34px;height:34px;opacity:.9"><span class="n">${k}</span></div>`);
    }
    // Apparats possédés (5A) : achetés chez Emp ; celui qui est porté est entouré
    if (this.tab === 'apparat') for (const id of p.apparats) {
      const d = APPARATS.objets[id];
      if (!d || (this.kind && d.slot !== this.kind) || (q && !d.name.toLowerCase().includes(q))) continue;
      cells.push(`<div class="cell ${p.apparat[d.slot] === id ? 'porte' : ''}" data-app="${id}">${apparatHtml(id)}</div>`);
    }
    if (this.tab === 'apparat') {   // collection d'apparences (1C) : coiffes, capes et boucliers brisés ou recyclés
      const tous = Object.values(APPARATS.objets).filter(d => d.collection), eu = p.apparats.filter(id => APPARATS.objets[id]?.collection).length;
      cells.push(`<div class="hint" style="grid-column:1/-1">${p.apparats.length ? '' : 'Les apparats tombent des boss de donjon et des fêtes, ou récompensent les succès de classe. '}Collection : <b>${eu} / ${tous.length}</b> apparences. Défais une coiffe, une cape ou un bouclier chez Kerubim pour garder son apparence.</div>`);
    }
    const n = cells.length;
    for (let i = n; i < Math.max(35, Math.ceil(n / 5) * 5); i++) cells.push('<div class="cell empty"></div>');
    return { html: cells.join(''), n };
  }
  // --- Panoplies (« Panoplies : 1A…7A ») : bouton au coin du socle, fiche au survol, fenêtre au clic, éclat au nouveau palier ---
  private panoOuvert = false;
  private panoAvant: Record<string, number> | null = null;
  private panoMsg: { txt: string; t: number } | null = null;
  private panoEclat = 0;
  private portesIds(): Set<string> {
    return new Set(Object.values(this.world.player.equipment).filter(Boolean).map(it => String(it!.id)));
  }
  /** 7A : compare les panoplies portées à celles du dernier affichage (pas d'éclat à l'ouverture de la fenêtre). */
  private suivrePaliers() {
    const p = this.world.player, maintenant = { ...p.setCount };
    if (this.panoAvant) {
      const g = paliersGagnes(this.panoAvant, maintenant, ITEMS);
      if (g.length) {
        const [id, n] = g[0], nom = ITEMS.sets[id].name.replace(/^Panoplie (du |de la |de l'|des |de )?/i, '');
        this.panoMsg = { txt: `${nom.charAt(0).toUpperCase() + nom.slice(1)} : ${n} pièces, nouveaux bonus`, t: performance.now() };
        this.panoEclat = performance.now();
      }
    }
    this.panoAvant = maintenant;
  }
  private panoBtnHtml(): string {
    this.suivrePaliers();
    const p = this.world.player;
    if (!panosPortees(p.setCount, ITEMS).length) { this.panoOuvert = false; return ''; }
    const n = nbActives(p.setCount), now = performance.now();
    const msg = this.panoMsg && now - this.panoMsg.t < 4000 ? `<div class="pano-msg">${this.panoMsg.txt}</div>` : '';
    return `<div class="pano-btn ${this.panoOuvert ? 'on' : ''} ${now - this.panoEclat < 2500 ? 'eclat' : ''}" data-pano><span class="pico"></span>${n ? `<em>${n}</em>` : ''}</div>${msg}`;
  }
  private panoFenHtml(): string {
    if (!this.panoOuvert) return '';
    const p = this.world.player;
    return `<div class="pano-fen"><div class="pano-hd"><span class="pico"></span><span>Panoplies</span><b data-panox title="Fermer">×</b></div><div class="pfc">${fichesPortees(p.setCount, this.portesIds(), ITEMS)}</div></div>`;
  }
  private brancherPano(w: HTMLElement) {
    const b = w.querySelector<HTMLElement>('[data-pano]');
    if (b) {
      b.addEventListener('mouseenter', ev => {
        if (this.panoOuvert) return;
        const p = this.world.player;
        this.tip.innerHTML = `<div class="pfs">${fichesPortees(p.setCount, this.portesIds(), ITEMS)}</div><div class="hint">Clic : garder la fenêtre Panoplies ouverte</div>`;
        this.tip.style.display = 'block'; this.moveTip(ev);
      });
      b.addEventListener('mousemove', ev => this.moveTip(ev));
      b.addEventListener('mouseleave', () => this.hideTip());
      b.addEventListener('click', () => { this.hideTip(); this.panoOuvert = !this.panoOuvert; this.changed(); });
    }
    w.querySelector<HTMLElement>('[data-panox]')?.addEventListener('click', () => { this.panoOuvert = false; this.changed(); });
  }

  // --- Fiche d'objet au survol : jets, rareté, panoplie, comparaison avec l'objet porté ---
  private showTip(it: Item, ev: MouseEvent, worn: boolean) {
    this.tipItem = it;
    const html = this.ficheObjet(it, worn);
    if (!html) return;
    this.tip.innerHTML = html;
    this.tip.style.display = 'block'; this.moveTip(ev);
  }
  /** Fiche d'un objet (infobulle du sac) en HTML ; aussi montrée sur l'écran du bas (onglet Sac). */
  ficheObjet(it: Item, worn: boolean): string {
    const p = this.world.player, d = ITEMS.equipment[it.id];
    if (!d) return '';
    const slot = p.slotFor(it), cur = !worn && slot ? p.equipment[slot] : undefined;
    // Forgemagie v2 (1A+1B) : exo et over marqués, jet officiel au bout de la ligne
    const fm = d.familier ? null : etatFM(d, it);
    const line = (k: Stat, v: number) => {
      const exo = it.exo === k, over = !!fm?.over.includes(k), off = d.stats[k], m = !d.familier && v > 0 ? ligneMax(d, it, k) : 0;
      const jet = d.familier || v < 0 ? '' : exo ? `exo · max ${m}` : off && off[1] > 0 ? `${off[0]} à ${off[1]}` : m ? `1 à ${m}` : '';
      const etq = exo ? '<span class="etq x">EXO</span>' : over ? `<span class="etq o">OVER</span> <span class="jm">(max ${m})</span>` : '';
      return `<div class="tl ${exo ? 'exo' : over ? 'over' : it.extra.includes(k) ? 'ex' : v < 0 ? 'down' : ''}"><span>${v > 0 ? '+' : ''}${v} ${STAT_NAMES[k]}${etq}</span>${jet ? `<span class="jt">${jet}</span>` : ''}</div>`;
    };
    const stats = d.familier ? '' : STATS.filter(k => it.stats[k] !== undefined).map(k => line(k, it.stats[k]!)).join('');   // familier : bonusFamilierHtml
    const potion = it.potion ? ITEMS.resources[it.potion] : undefined;
    const weapon = (d.weapon ? `<div>${dmgArme(d, it).map(x => `${x.min}–${x.max} dommages ${x.element}`).join(' · ')}</div>` : '')
      + (potion ? `<div class="potfm">${potion.name} : dommages neutres en ${potion.potionFM}</div>` : '')
      + (d.chasse ? '<div class="ex">Arme de chasse</div>' : '');
    // « Métiers : » 2A + 2C : chef-d'œuvre et châsse
    const pierre = bonusPierre(it.pierre, d.level);
    const travail = (it.oeuvre ? `<div class="ex">Chef-d'œuvre ${it.oeuvre} / ${OEUVRE.paliers} : jets +${Math.round(it.oeuvre * OEUVRE.parPalier * 100)} % une fois porté</div>` : '')
      + (it.perce ? `<div class="ex">${pierre ? `Châsse : ${ITEMS.resources[it.pierre!]?.name}, +${pierre[1]} ${STAT_NAMES[pierre[0]]}` : 'Châsse vide (le Bijoutier y sertit une pierre)'}</div>` : '');
    const fmPied = it.puits || it.fm ? `<div class="pfm">${it.puits ? `Puits : ${String(it.puits).replace('.', ',')}` : ''}${it.puits && it.fm ? ' · ' : ''}${it.fm ? `<span>forgemagé ${it.fm} fois</span>` : ''}</div>` : '';
    const leg = [it.legendary, it.legendary2].map(l => {
      if (!l) return '';
      // Pouvoir officiel (0.3) : grisé s'il ne sert pas encore (sort à venir, autre classe)
      const o = POUVOIR_PAR_ID[l.id], k = o && Object.keys(p.cls.spells).find(x => p.cls.spells[x].dofusId === o.dofusId);
      const { nom, texte } = lignePouvoir(l, l.sort && p.cls.spells[l.sort]?.name, !!k && p.zoneSeule(k));
      const e = p.etatPouvoir(l.id);
      const pc = PC_PAR_ID[l.id] ? '<span style="color:#ff9a3c;font-size:11px">Pouvoir de classe</span><br>' : '';
      return e.actif ? `<div class="leg">${pc}<b>${nom}</b> : ${texte}</div>`
        : `<div class="leg off">${pc}<b>${nom}</b> : ${texte} <i>(${e.raison})</i></div>`;
    }).join('');
    // 14D : sceau « Nouveau pour le Codex » (0.3) sur un pouvoir pas encore enregistré
    const neuf = p.v03 && [it.legendary, it.legendary2].some(l => l && nouveauPourCodex(p.codex, p.cls.sorts, l)) ? '<div class="leg">✦ Nouveau pour le Codex : brise-le chez Malek pour le garder</div>' : '';
    const set = d.set && ITEMS.sets[d.set] ? ficheHtml(String(d.set), p.setCount[d.set] ?? 0, this.portesIds(), ITEMS) : '';   // « Panoplies : » 5A
    let cmp = '';
    if (cur) {
      const ks = STATS.filter(k => (it.stats[k] ?? 0) !== (cur.stats[k] ?? 0));
      cmp = `<div class="cmp">Par rapport à ${ITEMS.equipment[cur.id]?.name ?? 'l\'objet porté'} :<br>${ks.map(k => {
        const dv = (it.stats[k] ?? 0) - (cur.stats[k] ?? 0);
        return `<span class="${dv > 0 ? 'up' : 'down'}">${p.v03 ? (dv > 0 ? '▲ ' : '▼ ') : ''}${dv > 0 ? '+' : ''}${dv} ${STAT_NAMES[k]}</span>`;
      }).join('<br>') || 'identique'}${p.v03 ? [cur.legendary, cur.legendary2].map(l => {   // 14A : le pouvoir de l'objet porté, rappelé
        if (!l) return '';
        const { nom } = lignePouvoir(l, l.sort && p.cls.spells[l.sort]?.name, false);
        return `<br><span class="leg">Tu perds : ${nom}</span>`;
      }).join('') : ''}</div>`;
    }
    const lvl = d.level > p.level ? `<div class="down">Niveau ${d.level} requis</div>` : '';
    let fam = '';
    if (d.familier) {   // familier : son niveau, son XP, et ses bonus au niveau 100
      const n = it.niv ?? 1, c = FAMILIERS.xp, a = c[n - 1] ?? 0, b = c[n] ?? a, x = it.xpF ?? 0;
      fam = `<div class="ex">Familier niveau ${n} / ${FAMILIER_MAX}</div>${porteur(it.id)}${n < FAMILIER_MAX ? `<div class="xpf"><i style="width:${Math.round(100 * Math.min(1, (x - a) / Math.max(1, b - a)))}%"></i></div>` : ''}
        ${bonusFamilierHtml(d.familier, n)}
        <div class="hint">Il gagne de l'XP quand tu chasses, et quand tu le nourris (Alt + clic sur un objet ou une ressource du sac).</div>`;
    } else if (p.equipment.familier && !worn) fam = `<div class="hint">Alt + clic : le donner à manger au familier (+${FAMILIER_XP.objet(d.level, it.rarity)} XP)</div>`;
    return `<h4 style="color:${RARITY_COLORS[it.rarity]}">${d.name}</h4>
      <div class="sub">${d.familier ? 'Familier' : `${RARITY_NAMES[it.rarity]} · ${d.weapon?.type ?? SLOT_NAMES[(slot ?? 'amulette') as EquipSlot]}`} · niveau ${d.level}</div>
      ${weapon}${stats}${travail}${fmPied}${fam}${leg}${neuf}${set}${it.signe ? `<div class="sig">Signé par ${it.signe.replace(/[&<>"]/g, '')}</div>` : ''}${lvl}${cmp}${sourcesHtml(it.id, 3)}
      <div class="hint">${worn ? 'Clic droit : retirer' : it.cadenas ? 'Sous cadenas : jamais défait · Ctrl + clic : l\'ôter' : `Clic droit : équiper · Ctrl + clic : cadenas (défait chez Kerubim : runes${this.world.opts.hdv ? '' : ` + ${kamasDefaire(d, it).toLocaleString('fr-FR')} kamas`})`}</div>`;
  }
  private moveTip(ev: MouseEvent) {
    const t = this.tip, w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = `${Math.min(innerWidth - w - 8, ev.clientX + 16)}px`;
    t.style.top = `${Math.min(innerHeight - h - 8, ev.clientY + 12)}px`;
  }
  hideTip() { this.tip.style.display = 'none'; this.ancreTip = null; this.tipItem = null; }
  /** Infobulle libre (sorts de la barre), au-dessus du point (x, y) de l'écran. */
  showHtmlTip(html: string, x: number, y: number) {
    const t = this.tip; t.innerHTML = html; t.style.display = 'block';
    this.ancreTip = [x, y]; this.placerTip();
  }
  private ancreTip: [number, number] | null = null;
  private placerTip() {
    const t = this.tip, a = this.ancreTip; if (!a || t.style.display === 'none') return;
    const w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, a[0] - w / 2))}px`;
    t.style.top = `${Math.max(8, a[1] - h - 12)}px`;
  }
  /** Menu sorts 8A : Maj maintenu = infobulle des sorts détaillée (le bas reste collé à la barre). */
  private majTip = (e: Event) => {
    const on = e instanceof KeyboardEvent ? e.shiftKey : false;
    if (this.root.classList.contains('maj-tip') === on) return;
    this.root.classList.toggle('maj-tip', on);
    this.placerTip();
  };

}
