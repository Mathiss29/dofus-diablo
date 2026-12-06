import { noterMemoire } from './diagGpu';
import { RACES, horloge } from '../sim/montures';
import * as Masques from './masques';
import { PORTABLE, TROPHEES } from '../sim/dofus';
import { infoAutel } from '../sim/autels';
import { regions } from '../sim/renommee';
import { BENEDICTIONS } from '../sim/magasin';
import { apercuSort } from '../sim/apercu';
import { dossier, v } from './assetUrl';
import Phaser from 'phaser';
import { calerCamera, densite, modeDensite, reglerDensite, reculCamera } from './pixel';
import { rareteApparat } from '../sim/apparats';
import { FAMILIERS_SOURCES } from '../sim/menagerie';
import { styleDef } from '../sim/style';
import { APPARATS, BOUTIQUES, FAMILIERS, GAME_DATA, ITEMS, QUETES, RECOLTES, TEINTURES, THEMES_HAVRESAC } from '../sim/data';
import { themeChoisi, zoneAvecTheme } from '../sim/havresac';
import type { Compte } from '../sim/quests';
import { QuestView } from './questView';
import { PassantsView } from './passantsView';
import { PublicArene } from './publicArene';
import { RecolteView } from './recolteView';
import { AtelierView } from './atelierView';
import { estPalier, recettesAuNiveau } from '../sim/metiers';
import { HavreSacView } from './havreSacView';
import { DecoPanneau, MeublesVue } from './decoVue';
import { MEUBLES, type SacVu } from '../sim/meubles';
import { AreneView } from './areneView';
import { BrumeNuit } from './brume';
import { GuerreView } from './guerreView';
import { SiegeView } from './siegeView';
import { GUERRE } from '../sim/guerre';
import { SCEAUX } from '../sim/campagne';
import { chrono } from '../sim/quests';
import type { PointDeRetour, RetourHavreSac, SimEvent } from '../sim/events';
import { DialogueView } from './dialogueView';
import { GridMap, WorldGrid, type MapData, type WorldData } from '../sim/gridmap';
import { ISO } from '../sim/iso';
import { NO_INPUT, type PlayerInput } from '../sim/input';
import { entreesAllies } from '../sim/allie';
import { ajouterOrdre, demarrerPilote, entreesPilote, restaurerPilote } from '../sim/idle/pilote';
import { MODE_ORDRES } from './idle/mode';
import { PanneauOrdres, attenteHorsLigne } from './idle/panneauOrdres';
import { EcranOrdres, ecranTelephoneOrdres } from './idle/telephone';
import { Tactile, anneauVie, tactileActif, verbeInteraction } from './tactile';
import { CSS_TEL, MenusTel } from './menusTel';
import { ORDRES_SCENE, absence, coachFil, garderRapport, horsLigneFil, prendreRapport, sauverOrdres } from './idle/horsLigne';
import type { SkillId } from '../sim/defs';
import type { Entity } from '../sim/entity';
import { ARCHI, World } from '../sim/world';
import { DANGER } from '../sim/danger';
import { EntityView } from './entityView';
import * as Touches from './touches';
import { Attente, PersoVivant } from './persoVivant';
import { textureAffichee } from './texturesSures';

/** Zone dont les planches de PNJ, d'habitants et de coffres sont en mémoire. */
let zonePlanches: string | null = null;
/** Changement de zone : les planches des PNJ, habitants et coffres de l'ancienne zone sont rendues à la carte graphique.
 *  Elles restaient pour toujours (Incarnam puis le Bastion : 230 Mo de trop, la Thor fermait la page en arrivant par le Zaap).
 *  Celles de la nouvelle zone sont rechargées juste après par preload() ; les coffres se rechargent à la demande. */
function oublierPlanchesZone(scene: Phaser.Scene, zone: string) {
  if (zonePlanches !== null && zonePlanches !== zone) {
    // le décor du monde quitté (sols, planches, calques « <monde>_… ») restait aussi : Incarnam gardait 267 Mo au Bastion (2026-11-17)
    const avant = GAME_DATA.zones[zonePlanches]?.open?.world, apres = GAME_DATA.zones[zone]?.open?.world;
    const monde = avant && avant !== apres ? `${avant}_` : null;
    for (const k of scene.textures.getTextureKeys()) {
      const decor = !!monde && k.startsWith(monde);
      if (!decor && !/^(pnj_|hab_|coffre_)/.test(k)) continue;
      if (textureAffichee(scene.game, k)) continue;
      scene.textures.remove(k);
      if (decor) Masques.oublier(k);
    }
  }
  zonePlanches = zone;
}
import { Assemblage, LANCE_EN_MAIN, apparenceValide, fiches, objetsPortes, type Apparence } from './squelette';
import { SpellFx } from './spellFx';
import { FX } from './fx';
import { FamilierView } from './familierView';
import { MontureView, type Cavalier } from './montureView';
import { EnclosVue } from './enclosVue';
import { montrerResume, resumeAbsence } from './resumeEnclos';
import { Hud } from './hud';
import { LOOKS, type Look } from './looks';
import { BETES, Bete } from '../sim/bete';
import { Player } from '../sim/player';
import { drawMap } from './mapView';
import { Transparence, type Cache } from './transparence';
import { SOL, WorldView } from './worldView';
import { Particules, type SysData } from './particles';
import { ambiance, chargerReglages, matriceSaturation, sauverReglages, type Reglages } from './ambiance';
import { ICON_SHEET, iconFrame } from './icons';
import { CarteMonde, COULEURS_GROUPE, centreCarte, type GesteCarte } from './carteMonde';
import { bossAnnonce } from '../sim/mondeVivant';
import { SuiviCombat, elementDominant, nomElement, recapMort } from './chatCombat';
import { SIGNAL_DUREE } from '../sim/carte';
import { Windows } from './windows';
import { mmss } from './forgeVue';
import { Chargement, type Arrivee } from './chargement';
import VOYAGE from '../data/voyage.json';
import { inviterDiscord } from './inviteDiscord';
import { Parcours } from './parcours';
import { MesureFluidite } from './fluidite';
import { spellTipHtml } from './spellTip';
import { LEGENDARY, RARITIES, RARITY_COLORS, RARITY_NAMES, STAT_NAMES, rollItem, type Item, type Stat } from '../sim/items';
import { POUVOIR_PAR_ID, V03_PUBLIC, V04_PUBLIC } from '../sim/pouvoirs';
import { lieuxDeZone } from '../sim/passants';
import { PC_PAR_ID } from '../sim/pouvoirsClasse';
import { exporterJoueur, restaurerJoueur } from '../sim/sauvegarde';
import { lireBestiaire, noter, nouvelleSession, sauverBestiaire, statsVides } from './carnet';
import { dernier, enterrer, persosEnLigne, lireCoffre, lirePersos, sauverCoffre, sauverPerso, supprimerPerso, type Perso, type SorteCoffre } from './persos';
import { SonView, synthe } from './sonView';
import { MANIFESTE, Son } from './son';
import { retouchesPlacement } from './placementVue';
import { etatsPrets, jourDuPC, PanneauTest, lireTest, modeTest, sauverTest, type EtatTest } from './panneauTest';
import { heureParis } from './heure';
import { VivantView } from './vivantView';
import { CalquesTest } from './calquesTest';
import { REGLAGES_TEST, type CommandeTest } from '../sim/outilsTest';
import { Coop, essaiEnLigne, jouerSurServeur, MONDES_SERVEUR } from './coop';
import { brancherOrdres } from './ordres';
import { appliquerInstantane, lisserMiroir } from '../sim/miroir';
import { EnLigne, type MessageChat } from './presence';
import { Compte as CompteEnLigne } from './compte';
import { PassantsEnLigne } from './passantsEnLigne';
import { ChatVue, ligne as ligneTchat } from './chat';
import { COULEUR_INFO, lienObjet, type SorteInfo } from './chatOutils';
import { BullesChat } from './bullesChat';
import { demandesEnAttente, menuJoueur, montrerInvitation } from './social';
import { annonceBas, bilanBas, brancherCompagnon, compagnonRelie, ongletBas, tickCompagnon } from './compagnon';
import { carteBas, combatBas, depuisPlan, enCombat, etatBas, groupeBas, quetesBas, raccourcisBas, sacBas } from './compagnonEtat';
import { rangAbo } from '../sim/boutiqueOgrines';
import type { EquipSlot } from '../sim/items';
import { BTN, brancherJeu, brancheActuelle, elementManette, focusManette, manetteActive, reglerControles, reglerVibrations, reglerSticks, reglerBoutons, appliNative, vibrer, type BrancheJeu, type ImageManette } from './manette';
import { reglerAllegements } from './allege';
import { Mesure } from './mesureImages';
import { MODE_IDLE } from './idle/mode';
import { apparatsIdle } from './idle/etat';
import { IdleHud } from './idle/hud';
import { IdleMenus } from './idle/menus';
import { lireEtatIdle } from './idle/etat';
import { lirePersos as lirePersosIdle } from './persos';
import { bossMondeDe, noterRapport, comptabiliser, compagnonsDe, majBonus, preparerGroupe, rangerCompagnons, sauverCompagnons } from './idle/scene';
import { entreesCompagnons } from '../sim/idle/partie';
import { modeConsole, petitEcranConsole, reglerModeConsole, suivreModeConsole, REGLAGE_THOR, REGLAGE_THOR_V2, REGLAGE_THOR_V3, REGLAGE_THOR_V4, echelleInterface, echelleEcranTel, garderEcranAllume, noterReprise } from './console';
import { BOUTONS_JEU, COUCHE_LT, MenuStart, cibleAuto, dirMonde, interactionProche, paquetDense, type Interaction } from './manetteJeu';
import { comparerAuSol, A_LONG, cibleDansDirection, decrireInteraction, Pichenette, RoueConso } from './confortManette';
/** Archimonstres du jeu (carnet des âmes, « Archis : » 8A). */
const NB_ARCHIS = Object.values(GAME_DATA.monsters).filter(d => d.archiDe).length;

const ASSETS = 'assets';
const mapDir = ([x, y]: [number, number]) => `${ASSETS}/cartes/${x}_${y}`;
const worldDir = (w: string) => `${ASSETS}/mondes/${w}`;
const hex = (c: string) => parseInt(c.replace('#', ''), 16);
/** Case du dieu sur ui/dieux.webp (symbol_1 à 12 de class_assets : ordre des classes du jeu). */
const DOUZE = ['Féca', 'Osamodas', 'Enutrof', 'Sram', 'Xélor', 'Écaflip', 'Eniripsa', 'Iop', 'Crâ', 'Sadida', 'Sacrieur', 'Pandawa'];
const symboleDieu = (d: string) => Math.max(0, DOUZE.indexOf(d));
/** Curseur au survol d'une porte ou d'une sortie (maquette Entrées 17A) : la maison officielle de Dofus 3 (uidarkstone « house »). */
const CURSEUR_PORTE = `url("${v(`${ASSETS}/ui/curseur_porte.png`)}") 1 1, pointer`;

/** Scène d'une zone : charge la carte et les planches de la zone, fait tourner la simulation
 *  à pas fixe, et dessine son état. Toute la logique de jeu est dans World (src/sim). */
/** 0.6 (25B) : ornement du succès « Maître de la tranche » : le porter allume son aura dorée.
 *  0.7 (16B) : « Maître de la tranche 90-120 », aura bleu glacier. Couleurs : fond, anneaux, étincelles. */
const AURAS_MAITRE: Record<number, [number, number, number]> = { 900: [0xffd36b, 0xffe08a, 0xfff0b0], 901: [0x6bc8ff, 0x8ad8ff, 0xd0f0ff] };

/** « Idées Thor : » 5B : Select maintenu + croix. */
const AIDE_VISEE = { faible: 0.6, normale: 1, forte: 1.4 } as const;
const SIGNAUX: Record<number, string> = { [BTN.HAUT]: 'Ici !', [BTN.DROITE]: 'On y va !', [BTN.BAS]: 'Aide !', [BTN.GAUCHE]: 'Attends !' };

/** Diablofus Idle : emplacement du héros que la caméra suit, gardé quand la scène repart (Zaap, changement de zone). */
let suiviIdle: number | null = null;

export class ZoneScene extends Phaser.Scene {
  private zoneId = 'incarnam';
  /** Classe jouée (#cra dans l'adresse, ou touche K pour changer). */
  private classId = 'iop';
  /** Personnage joué (écran « Mes personnages ») et son emplacement ; absent en mode dév (#cra, #astrub, #jeu). */
  private perso: Perso | null = null;
  private slot = -1;
  /** Vitrine : la partie tourne derrière l'écran d'accueil, sans joueur ni interface ; la caméra se promène. */
  private vitrine = false;
  /** « Diablofus en ordres » : panneau de l'ordre en cours (page ordres.html seulement). */
  private ordres: PanneauOrdres | EcranOrdres | null = null;
  private ordresT = 0;
  /** Diablofus Idle : emplacement de chaque héros du groupe (players[i]), et boss du monde vus depuis le dernier compte. */
  private groupeIdle: number[] | null = null;
  private bossIdle = 0;
  /** Diablofus Idle : l'interface en jeu (« Idle interface : »), à la place de celle de Diablofus. */
  private idleHud: IdleHud | null = null;
  private idleMenus: IdleMenus | null = null;
  /** Hors ligne en cours de calcul (ou fini, la scène va repartir) : la sauvegarde ne doit plus écrire le monde affiché. */
  private horsLigne = false;
  /** « Idle en jeu : » 4A : la partie est figée le temps que le groupe se reforme (les fiches viennent d'être changées
   *  hors de la scène : plus aucune sauvegarde ne doit les écraser, même à la fermeture de la scène). */
  private figee = false;
  private vitrineT = 0;
  /** Accueil 8B : essai d'une classe, 60 s dans les Champs d'Astrub, sans perso ni sauvegarde (sexe choisi, temps écoulé). */
  private essai: { sexe: 'm' | 'f'; t: number; averti: boolean } | null = null;
  static readonly ESSAI = 60;
  private sauveT = 0;
  /** Partie de test (#test, maquette « Test : ») : le perso de test, son panneau (F1) et les ordres à passer à la simulation. */
  private test: EtatTest | null = null;
  private panneau: PanneauTest | null = null;
  private cmdTest: CommandeTest[] = [];
  private mortDefinitive = false;
  private world!: World;
  private worldView: WorldView | null = null;
  /** Le joueur vient de passer une porte : la caméra le rejoint d'un coup (pas de glissade à travers le monde). */
  private snapCam = false;
  /** Rideau des arrivées (choix 1A + 5A) : 'sortie' = fondu au noir devant une porte ; 'attente' = noir tant que la carte
   *  d'arrivée et ses voisines ne sont pas posées (la partie est en pause). Au-delà de RIDEAU_ECRAN s, l'écran de chargement s'affiche. */
  private rideau: { etat: 'sortie' | 'attente'; t: number; ecran: boolean; arrivee?: boolean; /** écran de voyage montré au moins ce temps (s) */ min?: number } | null = null;
  /** Changement de zone en cours (Entrées 14A) : fondu au noir de 0,2 s, la partie s'arrête, puis la scène repart. */
  private depart = false;
  /** Comment on arrive dans cette zone : écran de voyage (15A), noir de porte (Havre-Sac, 14A) ou logo. */
  private arriveePar: Arrivee = null;
  static readonly RIDEAU_ECRAN = 0.6;
  /** Première arrivée en jeu depuis l'ouverture de la page (Arrivée 4A : tourbillon du Zaap à la connexion). */
  static connexion = true;
  /** Moment du clic sur « Jouer » (Arrivée 7A) : le temps jusqu'au monde affiché part dans les stats de parcours. */
  static clicJouer: number | null = null;
  static readonly RIDEAU_MAX = 10;
  private views = new Map<number, EntityView>();
  private transparence: Transparence | null = null;
  private fx!: FX;
  /** Aura de la jauge de classe pleine (ligne Rage 27B), sous le perso. */
  private rageAura?: Phaser.GameObjects.Graphics;
  /** « Apparats : » 5B : auréole portée, par joueur. */
  private aureoles = new Map<number, Phaser.GameObjects.Graphics>();
  private hud!: Hud;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private pressed: SkillId | null = null;
  /** Manette (maquette « Console : ») : sticks, A maintenu, cible gardée (R3), boutons tenus -> action, menu Start. */
  private manG = { x: 0, y: 0 };
  private manD = { x: 0, y: 0 };
  private manAttaque = false;
  private manRecolte = false;
  private manGardee: number | null = null;
  private manTenues = new Map<number, string>();
  private manAim: { x: number; y: number } | null = null;
  /** « Jeu au doigt : » commandes tactiles (render/tactile.ts) ; visée glissée depuis un sort (5A) ; objet à porter dès qu'il est ramassé (13A). */
  private tactile: Tactile | null = null;
  private toucheVisee: { x: number; y: number } | null = null;
  private tactileEquiper: { uid: number; jusque: number } | null = null;
  private suiviFenetre: (() => void) | null = null;
  private chatEnLigne = false;
  /** Confort Thor (2026-11-16) : A court = frapper, maintenu = interagir (1D) avec sa bulle (1B) ; cercle de la cible (3A),
   *  pichenette du stick droit (3B), roue des consommables sur ↓ maintenue (7A), marche auto au clic de L3 (6A). */
  private aAppui: { t: number; fait: boolean } | null = null;
  private bulleA: Phaser.GameObjects.Text | null = null;
  private marquesManette: Phaser.GameObjects.Graphics | null = null;
  private pich = new Pichenette();
  private roue = new RoueConso();
  private basAppui: number | null = null;
  private l3Appui: number | null = null;
  private marcheAuto = false;
  // « Idées Thor : » 3C bilan du donjon ; 5A allié visé depuis l'écran du bas ; 4A Zaap choisi de loin ; 5B Select maintenu = signaux
  private bilan: { objets: Item[]; kamas: number; kills: number; envoye: boolean } | null = null;
  private allieVise: { id: number; jusque: number } | null = null;
  private zaapApres: { i: number; jusque: number } | null = null;
  private selAppui: { signal: boolean } | null = null;
  private manCible: number | null = null;
  private ramasseT = new Map<number, number>();
  private vibreT = 0;
  private menuStart: MenuStart | null = null;
  private potion = false;
  private boisson = false;
  /** 0.7 (17A) : monter sur sa monture ou en descendre à la prochaine image. */
  private montureT = false;
  /** « Montures : » 6C Galop, 10A-B course automatique (carte M, quête suivie). */
  private galopT = false; private courseVoulue: { x: number; y: number } | 'quete' | null = null;
  private hitstop = 0;
  private windows: Windows | null = null;
  /** Carte du monde (touche M, 0.2 18A). */
  private carte: CarteMonde | null = null;
  /** Butin au sol : icône + nom de l'objet, couleur de sa rareté. */
  private dropViews = new Map<number, { icon: Phaser.GameObjects.Image; label?: Phaser.GameObjects.Text; glow: Phaser.GameObjects.Ellipse; beam?: Phaser.GameObjects.Image; core?: Phaser.GameObjects.Image;
    /** Kamas (choix Kamas A+B+D) : pièces de la gerbe, reflet, taille du tas, chute déjà sonnée. */
    coins?: Phaser.GameObjects.Image[]; shine?: Phaser.GameObjects.Image; tier?: number; sonne?: boolean }>();
  /** Objet au sol cliqué (à ramasser). */
  private pickClick: number | null = null;
  /** Métiers de récolte (0.2b) : ressources du monde, et celle cliquée. */
  private recolteView: RecolteView | null = null;
  private havreSacView: HavreSacView | null = null;
  /** 0.6 Havre-Sac complet : meubles posés et mode déco (touche N). */
  private meublesVue: MeublesVue | null = null;
  private decoPanneau: DecoPanneau | null = null;
  private areneView: AreneView | null = null;
  private vivantView: VivantView | null = null;
  private brume: BrumeNuit | null = null;
  private guerreView: GuerreView | null = null;
  private siegeView: SiegeView | null = null;
  /** Boss enfui dans son trou (« Wabbits : 8B »), pour la bannière de fin qui suit. */
  private fuite: { suite: string; premier: boolean; name: string } | null = null;
  /** « Wabbits : 10D » : le Wa Wabbit est sorti du Wobot cassé (bandeau de fin) ; aides du Wa Wobot déjà montrées. */
  private epilogue: string | null = null;
  private aidesWobot = new Set<string>();
  /** Havre-Sac : touche H ou bouton du HUD (2A), choix dans la fenêtre du Zaap du Havre-Sac (2C), pour le prochain pas. */
  private havreSacDemande = false;
  /** Enutrof : touche du coffre au trésor. */
  private coffreDemande = false;
  private zaapChoix: number | null = null;
  /** Clic sur un Zaap du monde (maquette « Zaap : » 1A) et Zaap tout juste découvert (3A : un seul bandeau). */
  private zaapClick: string | null = null;
  /** Clic sur un portail dessiné (bassin d'Incarnam, arche de la tour d'Astrub) : son nom ; le perso y va et passe. */
  private portailClick: string | null = null;
  private zaapAnnonce: string | null = null;
  private zaapLabel: Phaser.GameObjects.Text | null = null;
  private recolteClick: number | null = null;
  /** « Métiers : » 6D : le clic sur une ressource est encore maintenu (le perso enchaîne les suivantes). */
  private recolteMaintenu = false;
  private atelierView: AtelierView | null = null;
  private posteClick: number | null = null;
  /** PNJ cliqué (quêtes) et leur affichage. */
  private talkClick: string | null = null;
  private questView: QuestView | null = null;
  private passantsView: PassantsView | null = null;
  /** « Arène : » 11B : le public des gradins de l'arène des âmes. */
  private publicArene: PublicArene | null = null;
  private dialogueView: DialogueView | null = null;
  private acc = 0;
  /** Le clic en cours a commencé sur l'interface : maintenir le bouton ne fait pas attaquer. */
  private uiClick = false;
  /** Bouton gauche enfoncé depuis un clic DANS le jeu (Phaser voit aussi les clics sur les fenêtres HTML). */
  private holding = false;
  /** Sort en cours de visée (aperçu affiché), la touche qui le tient, et le sort survolé dans la barre (6A). */
  private aimId: SkillId | null = null; private aimKey: string | null = null; private hoverId: SkillId | null = null;
  /** Clic gauche en cours : sur le sol, sur un monstre, ou attaque sur place (Maj). */
  private clickMode: 'ground' | 'target' | 'place' | null = null;
  /** Fluidité 5B : mesure gardée d'une scène à l'autre (voyages, Zaaps). */
  static readonly mesure = new MesureFluidite();
  private clickTarget: number | null = null;
  /** Touche « Attaquer vers la souris » tenue (Fluidité 6A). */
  private attaqueSouris = false;
  private clickDest = false;
  /** Zoom voulu (molette) ; la caméra le rejoint en douceur. */
  private zoom = 1;
  static readonly ZOOM: [number, number] = [0.55, 1.2];   // dézoom limité (Mathis, 2026-11-06 : à 0,45 on voyait trop loin) ; au-delà de 1,2 les planches (SCALE 0,7) sont agrandies donc floues
  /** Réglages du joueur (fenêtre Réglages, touche O) et dernière mise à jour de l'ambiance. */
  private reglages: Reglages = chargerReglages();
  private presetThorNeuf = false;
  /** 9A : applique le réglage « Thor » s'il n'a jamais été appliqué et qu'on joue sur un petit écran tenu à la main. */
  private reglageThor(): boolean {
    const r = this.reglages;
    if ((r.presetThor && r.presetThor2 && r.presetThor3 && r.presetThor4) || r.modeConsole === 'non' || !petitEcranConsole()) return false;
    if (!(r.presetThor && r.presetThor2)) Object.assign(r, r.presetThor ? REGLAGE_THOR_V2 : REGLAGE_THOR);
    Object.assign(r, REGLAGE_THOR_V3, REGLAGE_THOR_V4, { presetThor: true, presetThor2: true, presetThor3: true, presetThor4: true }); sauverReglages(r); return true;
  }
  private ambT = 0;
  private sat?: Phaser.FX.ColorMatrix;
  /** Musique et sons (maquette Son). */
  private son!: SonView;
  private static readonly STEP = 1 / 60;

  /** Monstres vaincus par le compte (Bestiaire, Accueil 1A). */
  private bestiaire: Record<string, number> = {};
  constructor() { super('zone'); }

  /** Arrivée par un portail d'une autre zone (Incarnam <-> Astrub), ou par le Havre-Sac (entrée, sortie, son Zaap). */
  private arrivee?: [string, number];
  private transit: Transit = {};
  init(data: { zone?: string; classe?: string; slot?: number; vitrine?: boolean; arrivee?: [string, number]; essai?: 'm' | 'f'; apparence?: Apparence; par?: Arrivee } & Transit) {
    this.repriseVue = false; this.debutScene = performance.now();
    this.attaqueSouris = false;   // touche tenue pendant un voyage : son relâchement n'arrive plus à cette scène
    this.depart = false; this.rideau = null; this.arriveePar = data?.par ?? null;
    this.essai = data?.essai ? { sexe: data.essai, t: 0, averti: false } : null;
    this.apparenceEssai = data?.apparence;
    this.vitrine = !!data?.vitrine; this.vitrineT = 0; this.sauveT = 0; this.mortDefinitive = false; this.figee = false;
    this.slot = data?.slot ?? -1;
    this.perso = this.slot >= 0 ? lirePersos()[this.slot] : null;
    // Accueil 4A/4C : résumé du perso et nouvelle « dernière partie » ; Bestiaire du compte (1A)
    if (this.perso) { this.perso.stats ??= statsVides(); this.perso.session = nouvelleSession(this.perso.etat?.level ?? 1); }
    this.bestiaire = lireBestiaire();
    this.test = !this.perso && !this.vitrine && !this.essai && modeTest() ? lireTest() : null; this.cmdTest = [];
    this.classId = this.perso?.classe ?? data?.classe ?? this.test?.classe ?? (location.hash.includes('cra') ? 'cra' : 'iop');
    // #astrub dans l'adresse : l'ancienne zone à vagues des Champs d'Astrub
    // #astrub2 : Astrub en monde ouvert, sans perso (mode dév) ; un perso reprend dans sa zone
    this.arrivee = data?.arrivee;
    this.transit = { position: data?.position, point: data?.point, zaap: data?.zaap, retour: data?.retour, vues: data?.vues, sacHote: data?.sacHote };
    if (data?.zone) this.zoneId = data.zone;
    else if (this.perso?.etat?.zone && GAME_DATA.zones[this.perso.etat.zone]) this.zoneId = this.perso.etat.zone;
    else if (this.test) { const z = this.test.zone ?? this.test.etat?.zone; this.zoneId = z && GAME_DATA.zones[z] ? z : 'incarnam'; }
    else if (location.hash === '#astrub') this.zoneId = 'champs-astrub';
    else if (location.hash.includes('astrub2')) this.zoneId = 'astrub';
    else this.zoneId = 'incarnam';
    // dessins gardés d'une partie à l'autre : ils appartenaient à la scène d'avant (détruits avec elle), on les refait
    // (avant : Sacrieur qui change de zone ou rejoint une coop -> goutte de souffrance d'une scène détruite, jeu figé)
    this.rageAura = undefined; this.goutteSouffrance = undefined; this.sangG = undefined; this.laisseG = undefined; this.signalG = undefined; this.lanceG = undefined; this.lancesVues = new Map(); this.gouttesSol = [];
    // alliés dessinés de la partie d'avant : leurs pages ont été détruites avec elle (les reprendre = texture morte à l'écran)
    for (const vv of this.vivantsAllies.values()) vv?.destroy();
    this.vivantsAllies = new Map(); this.vivant = null;
    this.views = new Map(); this.dropViews = new Map(); this.worldView = null; this.questView = null; this.passantsView = null; this.dialogueView = null; this.talkClick = null; this.zaapClick = null; this.zaapAnnonce = null; this.pressed = null; this.aimId = null; this.aimKey = null; this.hoverId = null; this.potion = false; this.hitstop = 0; this.acc = 0;
  }

  preload() {
    Chargement.voir07(() => this.world?.v07Ouvert);   // astuces de la 0.7 seulement là où la 0.7 se voit
    Chargement.montrer(this.arriveePar);
    oublierPlanchesZone(this, this.zoneId);
    noterMemoire(`zone ${this.zoneId}`);
    this.load.off('progress', Chargement.progres).off('progress', Chargement.fichiers).on('progress', Chargement.fichiers);   // le chargeur survit aux relances de la scène
    Hud.preload(this);
    // Icônes des objets officiels : une seule planche
    // kamas au sol (Kamas A) : le tas de pièces officiel (figs_/kamastack) et une pièce seule, prise sur le dessus du tas
    if (!this.textures.exists('sadi_infecte')) this.load.image('sadi_infecte', v(`${ASSETS}/ui/sadida/infecte.png`));   // Sadida 13A : icône officielle Infecté
    if (!this.textures.exists('kamas_tas')) this.load.image('kamas_tas', v(`${ASSETS}/ui/kamas_tas.png`));
    if (!this.textures.exists('fleche_arme')) this.load.image('fleche_arme', v(`${ASSETS}/fx/fleche_arme.webp`));   // Armes 4B
    if (!this.textures.exists('kamas_piece')) this.load.image('kamas_piece', v(`${ASSETS}/ui/kamas_piece.png`));
    // paillasson posé à chaque sortie d'intérieur, comme Sanstour (Mathis, 2026-11-08) : dalle, soleil vert, étincelles
    for (const n of ['paillasson', 'paillasson_soleil', 'paillasson_etincelle'])
      if (!this.textures.exists(n)) this.load.image(n, v(`${ASSETS}/ui/${n}.png`));
    // Sacrieur : goutte de Souffrance officielle (états SacriNice 1 à 10), au-dessus du perso
    if (GAME_DATA.classes[this.classId].souffrance) for (let i = 1; i <= 10; i++)
      if (!this.textures.exists(`souffrance_${i}`)) this.load.image(`souffrance_${i}`, v(`${ASSETS}/ui/souffrance/s${i}.png`));
    if (!this.textures.exists(ICON_SHEET.key)) this.load.spritesheet(ICON_SHEET.key, v(`${ASSETS}/${ICON_SHEET.url}`), { frameWidth: ICON_SHEET.cell, frameHeight: ICON_SHEET.cell });
    // « Apparats : » 1B 1D : un apparat peut tomber au sol (planche des coiffes et capes d'apparat)
    if (!this.textures.exists('apparats')) this.load.spritesheet('apparats', v(`${ASSETS}/ui/apparat.webp`), { frameWidth: APPARATS.cell, frameHeight: APPARATS.cell });
    // 0.6 (20A, 21A) : symboles officiels des Douze (class_assets, symbol_1 à 12) au-dessus des autels et des sanctuaires
    if (!this.textures.exists('dieux')) this.load.spritesheet('dieux', v(`${ASSETS}/ui/dieux.webp`), { frameWidth: 64, frameHeight: 64 });
    const zone = this.zoneVue();
    // On ne charge que les planches utiles à cette zone
    const types = new Set<string>();
    if (zone.open) for (const s of Object.values(zone.open.subareas)) s.monsters.forEach(m => types.add(m));
    // élites des quêtes (Milimilou, Caporale Mynerve...) : absents des sous-zones
    if (zone.open) {
      for (const q of Object.values(QUETES.quetes)) for (const e of Array.isArray(q.etapes) ? q.etapes : Object.values(q.etapes).flat())
        for (const o of e.objectifs) if (o.t === 'elite' && GAME_DATA.monsters[o.monstre]) types.add(o.monstre);
      QuestView.preload(this, QUETES, V03_PUBLIC || !!this.test, this.zoneId, V04_PUBLIC || !!this.test);
      if (zone.open.bastion) PassantsView.preload(this);
      else for (const l of lieuxDeZone(this.zoneId, V04_PUBLIC || !!this.test)) PassantsView.preload(this, l.habitants);
    }
    else {
      const w = zone.waves!;
      [...w.pack.map(p => p.monster), w.boss, ...w.escort.monsters, ...w.archimonstres.monsters].forEach(m => types.add(m));
    }
    // invocations (ex. Kardorib) : monstres appelés par un sort, absents des listes de sous-zones
    for (const t of [...types]) for (const s of GAME_DATA.monsters[t].spells ?? []) for (const e of s.effects) if (e.k === 'invoque') types.add(e.monster);
    // Effets officiels des sorts : ceux de la classe et des monstres de la zone
    // Osamodas : effets officiels des sorts de ses 4 bêtes de base (b<id du sort>) ; ceux des rangs éveillés arrivent à la demande
    const sortsBetes = GAME_DATA.classes[this.classId].rage.mode === 'eveil' ? Object.values(BETES).filter(b => b.rang === 1).flatMap(b => b.sorts.map(s => `b${s.id}`)) : [];
    SpellFx.preload(this, [...Object.keys(GAME_DATA.classes[this.classId].spells), ...sortsBetes,
      ...[...types].flatMap(t => (GAME_DATA.monsters[t].spells ?? []).map(s => `m${s.id}`))]);
    // monde ouvert : les planches des monstres arrivent à la demande (planche()), quand un monstre est près de l'écran
    // (Astrub : 38 monstres, 70 Mo de planches) ; les zones à vagues les chargent toutes d'avance
    // Perso du joueur dessiné en direct depuis son squelette (Apparence 3A) ; l'ancienne planche ne sert plus qu'en secours
    const looks = [...(zone.open ? [] : [...types].map(t => LOOKS[GAME_DATA.monsters[t].look]))];
    this.assemblage = null;
    // coiffe, cape et bouclier portés (et leur apparat) dessinés dès le départ, d'après la sauvegarde (Apparence 4A+4B+5A)
    const e0 = this.perso?.etat, obj0 = [...objetsPortes(e0?.equipment, e0?.apparat), ...(GAME_DATA.classes[this.classId]?.lance ? [LANCE_EN_MAIN] : [])];
    this.apparenceCle = this.cleApparence(obj0);
    // un objet porté dont le dessin ne vient pas ne doit pas faire tomber tout le perso : second essai sans les objets
    const app0 = this.perso?.apparence ?? this.apparenceEssai;
    const pret = Assemblage.creer(this.clePerso, app0, obj0).catch(e => { console.error('[perso] assemblage raté, essai sans les objets portés :', String(e)); this.apparenceCle = this.cleApparence([]); return Assemblage.creer(this.clePerso, app0, []); }).then(a => { this.assemblage = a; }, e => {
      console.error('[perso] assemblage impossible, planche de secours :', String(e));
      const L = this.look;
      if (!this.textures.exists(L.atlas)) this.load.multiatlas(L.atlas, v(`${ASSETS}/sprites/${L.atlas}.json`), dossier(`${ASSETS}/sprites/`));
    });
    this.load.addFile(new Attente(this.load, `vivant_${this.clePerso}`, pret));
    const seen = new Set<string>();
    for (const L of looks) {
      const a = L.atlas;
      if (this.textures.exists(a) || seen.has(a)) continue;
      seen.add(a);
      if (L.multi) this.load.multiatlas(a, v(`${ASSETS}/sprites/${a}.json`), dossier(`${ASSETS}/sprites/`));
      else this.load.atlas(a, v(`${ASSETS}/sprites/${a}.avif`), v(`${ASSETS}/sprites/${a}.json`));
    }
    if (zone.open) {
      // Monde ouvert : monde.json décrit les cartes ; on ne charge d'abord que le ciel et les cartes autour du départ,
      // les autres se chargent en jeu quand le joueur approche (WorldView)
      const open = zone.open, dir = worldDir(open.world);
      this.load.json(WorldView.key(open.world, 'monde'), v(`${dir}/monde.json`));
      this.load.once(`filecomplete-json-${WorldView.key(open.world, 'monde')}`, (_: string, __: string, data: WorldData) =>
        WorldView.preload(this, data, dir, open.world, open.start));
      if (!open.havreSac) Particules.preload(this, dir, open.world, v);   // le Havre-Sac n'a pas de particules
      return;
    }
    const dir = mapDir(zone.map!.coords), key = dir.replace(/\W/g, '_');
    this.load.json(`${key}_carte`, v(`${dir}/carte.json`));
    this.load.image(`${key}_sol`, v(`${dir}/sol.webp`));
    this.load.atlas(`${key}_decor`, v(`${dir}/decor.webp`), v(`${dir}/decor.json`));
  }

  create() {
    const zone = this.zoneVue(), seed = (Math.random() * 2 ** 32) >>> 0;
    this.input.mouse?.disableContextMenu();
    // Deux caméras : celle du jeu (zoom à la molette) et celle de l'interface (jamais zoomée).
    // Tout objet ajouté à la scène est ignoré par la caméra d'interface, sauf l'interface elle-même (Hud).
    const ui = this.cameras.add(0, 0, this.scale.width, this.scale.height).setName('ui');
    this.scale.on('resize', (sz: Phaser.Structs.Size) => {
      ui.setSize(sz.width, sz.height);
      if (this.tactile) {   // téléphone plié / déplié : l'interface suit la taille de l'écran
        const k = echelleInterface(this.reglages); ui.setZoom(k * densite());
        document.documentElement.style.setProperty('--echelle', String(k));
        document.documentElement.style.setProperty('--tt', String(((this.reglages.telTexte ?? 1.1) * echelleEcranTel()).toFixed(3)));
      }
    });
    const onAdd = (o: Phaser.GameObjects.GameObject) => ui.ignore(o);
    this.sys.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, onAdd);
    this.events.once('shutdown', () => this.sys.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, onAdd));
    this.reglages = chargerReglages(); this.ambT = 0; this.sat = undefined;
    // Interfaces Thor 9A : au premier lancement sur un petit écran tenu à la main, réglage « Thor » tout fait (une seule fois)
    if (this.reglageThor()) this.presetThorNeuf = true;
    this.zoom = Phaser.Math.Clamp(this.reglages.zoom, ZoneScene.ZOOM[0], ZoneScene.ZOOM[1]); this.cameras.main.setZoom(this.zoom * densite() * reculCamera());
    // Phaser arrondit chaque coin d'image séparément : avec un défilement entre deux pixels, une image agrandie gagnait ou
    // perdait un pixel et « tremblait » (2026-11-06), puis tout « bavait » en course (2026-11-08). Le défilement dessiné est
    // donc calé sur un pixel entier de l'écran (pixel.ts) ; l'arrondi des coins (remis par startFollow) devient alors sans effet de bord.
    this.cameras.main.setRoundPixels(false);
    calerCamera(this.cameras.main);
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      if (!this.reglages.zoomMolette) return;   // Réglages 5A
      this.zoom = Phaser.Math.Clamp(this.zoom * (dy > 0 ? 0.9 : 1.1), ZoneScene.ZOOM[0], ZoneScene.ZOOM[1]);
    });
    if (zone.open) {
      const open = zone.open;
      const wg = new WorldGrid(this.cache.json.get(WorldView.key(open.world, 'monde')) as WorldData);
      this.world = new World({ data: GAME_DATA, zone: this.zoneId, map: wg, seed, classId: this.classId, items: ITEMS, quetes: QUETES, boutiques: BOUTIQUES, apparats: APPARATS, themesHavreSac: THEMES_HAVRESAC, sacHote: this.zoneId === 'havresac' ? this.transit.sacHote : undefined, teintures: TEINTURES, familierXp: FAMILIERS.xp, recoltes: RECOLTES, compte: chargerCompte(), coffre: lireCoffre(this.sorteCoffre), hdv: essaiEnLigne() || !!this.test, aujourdhui: this.test?.jour ?? jourDuPC(), nuit: () => this.nuitDehors(), horloge: heureParis, tuto: this.test ? false : this.perso?.tuto, test: this.test?.reglages,
        placements: this.test ? retouchesPlacement(open.world) : undefined,   // éditeur F1 › Placement : retouches pas encore envoyées
        // vitrine : les PNJ sont là, mais aucune quête ne démarre
        arrivee: this.arrivee, position: this.transit.position, point: this.transit.point, zaap: this.transit.zaap, retour: this.transit.retour,
        zonesVues: [...new Set([...(this.perso?.etat?.zonesVues ?? this.test?.etat?.zonesVues ?? []), ...(this.transit.vues ?? [])])],
        reprise: this.vitrine ? { enCours: [], finies: [], etapesFinies: [], suivie: null, decouvertes: [], vaincus: [], objets: {} } : this.perso?.etat?.quetes ?? this.test?.etat?.quetes });
      this.cameras.main.setBackgroundColor('#0d2b36');   // sous le ciel, au cas où il manque
      this.worldView = new WorldView(this, wg, worldDir(open.world), open.world);
      // bouts de portes : où chacun mène (préchargement 2A) et sorties des intérieurs (repère 8A)
      const dedans = (tag: string) => !!wg.mapByTag(tag)?.inside;
      // (arrivée dans l'arène d'un donjon : pas de repère, on en sort par le portail de la fin)
      this.worldView.portes = this.world.portes.flatMap(p => p.ends.flatMap((e, i) => {
        const to = p.ends[1 - i], marche = !p.vers && !(i === 1 && p.sens);
        if (i === 1 && p.sens && open.donjons?.some(d => d.arene?.tag === e.tag)) return [];
        if (p.vers) return i === 0 && p.marque ? [{ ...e, vers: undefined as string | undefined, sortie: true }] : [];   // « Enclos : 1A » : porte vers une autre zone, avec paillasson
        return [{ ...e, vers: marche ? to.tag : undefined, sortie: marche && (!!p.marque || dedans(e.tag) && !dedans(to.tag)) }];
      }));
      const parts = this.cache.json.get(`${open.world}_particules`) as Record<string, SysData[]> | undefined;
      if (parts) this.worldView.parts = new Particules(this, wg, parts, `${open.world}_particules_img`);
      const tr = this.transparence = new Transparence(this);
      this.worldView.transparence = tr;
      this.events.once('shutdown', () => { tr.destroy(); if (this.transparence === tr) this.transparence = null; });
      this.worldView.create();
      if (this.world.zone.open) { const hv = this.havreSacView = new HavreSacView(this, this.world); this.events.once('shutdown', () => { hv.destroy(); if (this.havreSacView === hv) this.havreSacView = null; }); }
      if (this.world.deco) {   // 0.6 (10A-E) : meubles du Havre-Sac et mode déco
        const mv = this.meublesVue = new MeublesVue(this, this.world);
        const dp = this.decoPanneau = new DecoPanneau(this.world, t => this.hud.toast(t), () => mv.finApercu());
        this.events.once('shutdown', () => { mv.destroy(); dp.destroy(); if (this.meublesVue === mv) this.meublesVue = null; if (this.decoPanneau === dp) this.decoPanneau = null; });
      }
      if (this.world.zone.open?.donjons?.some(d => d.arene)) { const av = this.areneView = new AreneView(this, this.world); this.events.once('shutdown', () => { av.destroy(); if (this.areneView === av) this.areneView = null; }); }
      if (this.world.zone.open?.subareas['163']) { const b = this.brume = new BrumeNuit(this, this.world); this.events.once('shutdown', () => { b.destroy(); if (this.brume === b) this.brume = null; }); }
      if (this.world.vivant) { const vv = this.vivantView = new VivantView(this, this.world); this.events.once('shutdown', () => { vv.destroy(); if (this.vivantView === vv) this.vivantView = null; }); }
      if (this.world.siege) { const sv = this.siegeView = new SiegeView(this, this.world); this.events.once('shutdown', () => { sv.destroy(); if (this.siegeView === sv) this.siegeView = null; }); }
      if (this.world.guerre) { const gv = this.guerreView = new GuerreView(this, this.world); this.events.once('shutdown', () => { gv.destroy(); if (this.guerreView === gv) this.guerreView = null; }); }
      if (this.world.postes.length) { const av = this.atelierView = new AtelierView(this, this.world, `${ASSETS}/ui/reperes`); this.events.once('shutdown', () => { av.destroy(); if (this.atelierView === av) this.atelierView = null; }); }
      if (this.world.recoltes.length) { const rv = this.recolteView = new RecolteView(this, this.world); this.events.once('shutdown', () => { rv.destroy(); if (this.recolteView === rv) this.recolteView = null; }); }
      if (this.world.quetes) {
        this.questView = new QuestView(this, this.world, this.worldView);
        if (this.world.passants) this.passantsView = new PassantsView(this, this.world.passants);
        if (GAME_DATA.zones[this.zoneId]?.open?.bastion) { const pa = this.publicArene = new PublicArene(this, this.world); this.events.once('shutdown', () => { pa.destroy(); if (this.publicArene === pa) this.publicArene = null; }); }
        const dv = this.dialogueView = new DialogueView(this, this.world, this.questView);
        this.events.once('shutdown', () => dv.destroy());
      }
    } else {
      const key = mapDir(zone.map!.coords).replace(/\W/g, '_');
      const map = new GridMap(this.cache.json.get(`${key}_carte`) as MapData);
      this.world = new World({ data: GAME_DATA, zone: this.zoneId, map, seed, classId: this.classId, items: ITEMS, familierXp: FAMILIERS.xp, test: this.test?.reglages });
      this.cameras.main.setBackgroundColor('#12141b');
      drawMap(this, map, `${key}_sol`, `${key}_decor`);
    }
    this.fx = new FX(this, t => hex(GAME_DATA.monsters[t].color));
    const fv = this.familierView = new FamilierView(this, a => this.planche({ atlas: a, multi: true } as Look), () => this.assemblage?.couleursPerso);
    this.events.once('shutdown', () => { fv.destroy(); if (this.familierView === fv) this.familierView = null; });
    const mv = this.montureView = new MontureView(this, a => this.planche({ atlas: a, multi: true } as Look));
    this.events.once('shutdown', () => { mv.destroy(); if (this.montureView === mv) this.montureView = null; });
    // « Enclos : 1A » : l'annexe d'enclos du Havre-Sac, où se promènent les montures de l'enclos
    if (zone.open?.havreSac?.annexe && this.world.worldGrid && !this.vitrine) {
      const ev = this.enclosVue = new EnclosVue(this, this.world);
      this.events.once('shutdown', () => { ev.destroy(); if (this.enclosVue === ev) this.enclosVue = null; });
    }
    if (this.perso?.etat) restaurerJoueur(this.world, this.perso.etat);
    else if (this.test?.etat) restaurerJoueur(this.world, this.test.etat);
    // Diablofus Idle (6B) : les apparats gagnés là-bas vont à tous les persos de Diablofus
    if (!MODE_ORDRES && this.perso) for (const id of apparatsIdle()) if (!this.world.player.apparats.includes(id)) this.world.player.apparats.push(id);
    // « Enclos : 5A » : au premier lancement de la session, le résumé de l'élevage une fois le temps passé rattrapé
    if (!ZoneScene.resumeEnclosVu && !this.vitrine && this.world.player.v07) {
      this.resumeEnclos = 'attente';
      this.time.delayedCall(3500, () => this.resumerEnclos());
    } else this.resumeEnclos = null;
    // « Apparats : » 9 + 16-17 : achats Ogrines et abonnement du compte en ligne (le perso joué en profite)
    const compte = () => { const w = this.world, b = CompteEnLigne.boutique; if (!w || this.test) return; w.reglerAbo(w.players[0], CompteEnLigne.palier); if (CompteEnLigne.enLigne && b) w.recevoirAchats(b.achats, b.apparats); const v = CompteEnLigne.idlus; if (CompteEnLigne.enLigne && v) w.recevoirIdlus(v.palier, v.adieu); };
    compte();
    const finCompte = CompteEnLigne.ecouter(compte);
    this.events.once('shutdown', () => { finCompte(); });
    if (this.test?.apres) { this.cmdTest = this.test.apres; this.test.apres = undefined; }
    this.hud = new Hud(this, this.world, this.perso ?? undefined);
    // Accès de test (?test dans l'adresse) : le robot de test lit la partie et téléporte le perso. Le jeu normal n'en a pas.
    if (/[?&]test\b/.test(location.search)) (window as unknown as { __df: unknown }).__df = {
      scene: this, world: this.world,
      /** Téléporte le joueur sur une case libre de la carte « x_y » (noir puis cartes chargées, comme un portail). */
      aller: (tag: string) => {
        if (this.world.allerArene(tag)) { this.attendreCartes(); this.snapCam = true; return true; }   // arène d'un donjon : comme par le gardien
        const wg = this.world.worldGrid, libres = wg?.freeByMap.get(tag);
        if (!wg || !libres?.length) return false;
        const q = wg.cellToWorld(libres[Math.floor(libres.length / 2)]);
        this.world.player.x = q.x; this.world.player.y = q.y; this.attendreCartes(); this.snapCam = true; return true;
      },
      cartes: () => this.world.worldGrid?.world.maps.map(m => m.tag) ?? [],
      transp: () => this.transparence, iso: ISO,
      /** Position à l'écran (pixels du canvas) d'un point du monde, pour cliquer dessus. */
      ecran: (x: number, y: number) => { const q = ISO.toScreen(x, y), c = this.cameras.main, r = c.worldView; return { x: (q.x - r.x) * c.zoom, y: (q.y - r.y) * c.zoom }; },
    };
    this.son = new SonView(this.world, this.look, this.classId, this.vitrine,
      zone.open ? this.cache.json.get(`${zone.open.world}_particules`) as Record<string, SysData[]> | undefined : undefined, this.world.worldGrid ?? undefined);
    this.appliquerSon();
    if (this.questView) { const qv = this.questView; this.hud.portraitPnj = id => qv.portrait(id); }
    this.hud.vivant = () => this.vivant;   // portrait vivant du cadre (Interface 4A)
    const mini = this.cameras.getCamera('mini');
    if (mini && this.worldView?.sky) mini.ignore(this.worldView.sky);
    if (mini && this.transparence) mini.ignore(this.transparence.calque);
    this.windows?.destroy();
    this.windows = new Windows(this.world);
    this.windows.dofusDuCompte = () => { const hc = this.sorteCoffre === 'hardcore'; return this.test ? [] : lirePersos().flatMap(p => p && !!p.hardcore === hc ? p.etat?.dofus ?? [] : []); };
    this.windows.socialSlot = this.perso && persosEnLigne() ? this.slot : -1; this.windows.socialTest = !!this.test;
    // « HDV : » 6B : sauver avant et après un geste de l'Hôtel de Vente ; kamas des ventes reçus peu après l'arrivée puis toutes les 2 minutes
    this.windows.hdvSauver = async () => { this.sauver(); await CompteEnLigne.toutEnvoyer(); };
    if (this.windows.socialSlot >= 0 && !this.test && this.world.opts.hdv) {
      const w = this.windows;
      this.time.addEvent({ delay: 120_000, loop: true, startAt: 110_000, callback: () => { if (this.windows === w) void w.hdv.encaisser().then(n => { if (n) w.refresh(); }); } });
    }
    // Bestiaire (maquette « Drops » 1A) : les monstres vaincus du compte ; la partie de test voit tout
    this.windows.vaincus = () => this.bestiaire; this.windows.toutVoir = !!this.test;
    this.windows.onZaap = i => { this.zaapChoix = i; };
    this.windows.onDire = t => this.hud.toast(t);
    this.windows.toastFn = t => this.hud.toast(t, 2600);
    this.windows.onOuvrirTresor = () => { this.coffreDemande = true; };   // Enutrof (interface du coffre 2C)
    this.windows.onCarteQuete = () => { if (this.carte?.dispo) this.carte.montrerQuete(); };   // Carnet des Fêlures : voir le chapitre sur la carte
    this.windows.onCarte = m => { if (this.carte?.dispo) this.carte.montrer(m); };   // Métiers UI 8B, 11B : où trouver une ressource
    this.windows.portrait = v(`${ASSETS}/ui/perso_${this.classId}${this.perso?.sexe === 'f' ? '_f' : ''}.png`);
    // perso dessiné en direct dans l'inventaire, l'aperçu des apparats et la garde-robe (Apparence 5A, 6B)
    this.fichePerso();
    this.windows.onApparence = a => {
      if (this.perso) { this.perso.apparence = a; this.sauver(); } else this.apparenceEssai = a;   // majApparence() réassemble le perso
    };
    if (this.perso) this.windows.onAccueil = () => this.versAccueil();
    this.windows.onMenu = c => this.versAccueil(c === 'persos' ? 'persos' : undefined);   // menu principal (Échap)   // rendu en grand (perso_planche : render.cjs échelle 2,2)
    this.windows.reglages = this.reglages;
    this.appliquerReglages();
    if (this.presetThorNeuf) { this.presetThorNeuf = false; this.time.delayedCall(5000, () => this.hud.toast('Réglage « Thor » appliqué : résolution Équilibrée, images au rythme de l\'écran, particules coupées (Options › Graphismes)')); }
    this.hud.onModules = () => { sauverReglages(this.reglages); this.windows?.refresh(); };
    // idée 1 (2026-11-08) : losange au-dessus des monstres qui comptent pour une quête en cours
    EntityView.deQuete = m => { const Q = this.world.quetes; return !!Q && this.hud.flecheQuete && (Q.estEliteDeQuete(m.id) || Q.pourQuete(m.type, m.x, m.y)); };
    this.windows.onReglages = r => { this.zoom = Phaser.Math.Clamp(r.zoom, ZoneScene.ZOOM[0], ZoneScene.ZOOM[1]); this.appliquerReglages(); this.chat?.appliquer(); this.updateAmbiance(true); this.appliquerSon(); };
    this.windows.juice = { get: () => this.fx.juice, set: on => { this.fx.juice = on; } };
    this.windows.nomPerso = () => this.perso?.nom ?? 'Aventurier';
    this.windows.heureNom = () => ambiance(this.reglages, new Date(), !!this.world.worldGrid?.mapAt(this.world.player.x, this.world.player.y)?.inside).nom;
    this.panneau?.destroy(); this.panneau = null;
    this.calques = null;   // ses dessins sont partis avec l'ancienne scène
    this.anims.globalTimeScale = 1; this.tweens.timeScale = 1;   // Panneau test 5B : le ralenti ne survit pas à la partie
    if (this.test) { const pt = this.panneau = new PanneauTest(this.world, this.actionsTest(), this.zoneId); this.events.once('shutdown', () => { pt.destroy(); if (this.panneau === pt) this.panneau = null; }); }
    // Coop (maquette « Multi : » 3A) : l'hôte repose ses invités ici ; chez l'invité, ce monde n'est qu'un miroir de celui de l'hôte
    this.miroir = Coop.miroir;
    const wc = this.world;
    Coop.attacher({ world: wc, annonce: t => this.hud.toast(t), nom: this.perso?.nom ?? '', sauver: () => this.sauver(),
      allerA: (zone, position, arrivee, sacHote, transit) => { if (this.world === wc) this.scene.restart(zone ? { slot: this.slot, zone, position, arrivee, sacHote, ...transit } : { slot: this.slot }); } });
    this.events.once('shutdown', () => Coop.detacher(wc));
    // « En ligne : » 4B : chez l'invité, les gestes de fenêtre partent aussi vers celui qui fait la partie
    if (this.miroir) { const off = brancherOrdres(wc, o => Coop.ordre(o)); this.events.once('shutdown', off); }
    // Présence en ligne (Bastion partagé) : seulement avec un perso du compte, hors partie de test et hors vitrine
    if (this.perso && persosEnLigne() && !this.test && !this.vitrine && !this.essai && this.slot >= 0) {
      const p = this.world.player;
      { const Qd = this.world.quetes; EnLigne.annoncer(this.slot, Coop.miroir ? '__groupe' : this.zoneId, p.x, p.y, objetsPortes(p.equipment, p.apparat), { titre: Qd?.titre ?? '', ornement: Qd?.ornement ? Qd.ornement.icone + 1 : 0 }); }
      // invitation dans un groupe : on le rejoint sans bouger ; donjon lancé par le chef : on le rejoint (on y part)
      EnLigne.onInvitation = (de, g) => montrerInvitation(de, 't\'invite dans son groupe', () => EnLigne.repondreGroupe(g, true), () => EnLigne.repondreGroupe(g, false));
      EnLigne.onDonjon = (de, code, lieu) => montrerInvitation(de, lieu === 'Incarnam' ? 'te propose de jouer ensemble à Incarnam' : `part en donjon${lieu ? ` (${lieu})` : ''}`, () => {
        const j = CompteEnLigne.jeton; if (!j) return;
        if (Coop.etat !== 'hors' && !Coop.zoneMonde) { this.hud.toast('Quitte d\'abord ton donjon (Social › Groupe)'); return; }
        Coop.rejoindre(code, { jeton: j, emplacement: this.slot });
      });
      EnLigne.onInfo = t => this.hud.toast(t);
      // « En ligne : » 1A : en groupe, le monde ouvert se joue sur le serveur (celui du groupe) ; quitter le groupe = retour seul sur son PC
      const versGroupe = () => { if (this.world === wc) this.versMondeGroupe(); };
      const off = EnLigne.ecouter(versGroupe);
      this.events.once('shutdown', () => off());
      versGroupe();
      this.hud.pastilleSocial = demandesEnAttente;
      // bulles au-dessus des têtes (Social 4B)
      const bu = this.bullesChat = new BullesChat(this);
      this.events.once('shutdown', () => { bu.destroy(); if (this.bullesChat === bu) this.bullesChat = null; });
    } else EnLigne.arreter();
    // tchat (« Tchat : » 1B) : aussi hors ligne, où il ne montre que le journal de la partie
    if (!this.vitrine) {
      const enLigne = this.chatEnLigne = !!this.perso && persosEnLigne() && !this.test && !this.essai && this.slot >= 0;
      const ch = this.chat = new ChatVue({ reglages: this.reglages, enLigne, auBastion: () => !!this.world.dansBastion,
        // canaux 4B : « Y aller » = drapeau suivi par la flèche
        allerVers: (x, y, nom) => { void this.carte?.suivrePoint(x, y, nom).then(ok => this.hud.toast(ok ? `La flèche te guide : ${nom}` : 'Pas de carte du monde ici')); } });
      this.windows.lienObjet = (it, nom) => ch.insererObjet(it, nom);
      this.events.once('shutdown', () => { ch.destroy(); if (this.chat === ch) this.chat = null; });
    }
    const pel = this.passantsEnLigne = new PassantsEnLigne(this);
    this.events.once('shutdown', () => { pel.destroy(); if (this.passantsEnLigne === pel) this.passantsEnLigne = null; });
    this.carte?.destroy();
    this.carte = zone.open ? new CarteMonde(this.world, worldDir, `${ASSETS}/ui/reperes`, `${this.slot}_${this.world.player.nom}`) : null;
    // drapeaux et signal posés depuis la carte (9A, 14B) : partent dans l'entrée du joueur
    if (this.carte) this.carte.onGeste = g => { if (g.course) { this.courseVoulue = g.course; return; } this.carteGeste = { ...this.carteGeste, ...g }; };   // « Montures : » 10A
    this.events.once('shutdown', () => { this.windows?.destroy(); this.windows = null; this.carte?.destroy(); this.carte = null; });
    this.hud.onSlotHover = (id, x, y) => {
      this.hoverId = id;
      if (!id) { this.windows?.hideTip(); return; }
      const r = this.game.canvas.getBoundingClientRect();
      const k = echelleInterface(this.reglages);   // l'interface est à l'échelle choisie (Réglages 7A ; « Confort 2 : » 5A en mode console)
      this.windows?.showHtmlTip(spellTipHtml(this.world.player, id), r.left + x * k, r.top + y * k);
    };
    this.hud.onSlotClick = id => { this.windows?.hideTip(); if (this.world.player.cls.spells[id]) this.windows?.ouvrirSort(id); };
    this.hud.onMenu = name => {
      if (name === 'Inventaire') this.windows!.toggle('inv');
      else if (name === 'Caractéristiques') this.windows!.toggle('car');
      else if (name === 'Métiers') this.windows!.toggle('job');
      else if (name === 'Réglages') this.windows!.toggle('opt');
      else if (name === 'Boutique') this.windows!.toggle('boutique');
      else if (name === 'Hôtel de Vente' && this.world.opts.hdv) this.windows!.toggle('hdv');
      else if (name === 'Guide') this.windows!.toggle('guide');
      else if (name === 'Social') this.windows!.toggle('social');
      else if (name === 'Classement') this.windows!.toggle('ladder');
      else if (name === 'Havre-Sac') this.havreSacDemande = true;
      else if (name === 'Sorts') this.windows!.toggle('sorts');
      else if (name === 'Quêtes' && this.world.quetes) this.windows!.toggle('quetes');
      else if (name === 'Succès' && this.world.quetes) this.windows!.toggle('succes');
      else if (name === 'Carnet des Fêlures' && this.world.quetes?.campagneOuverte) this.windows!.toggle('campagne');
      else if (name === 'Carte du monde') this.basculerCarte();
      else if (name === 'Bestiaire') this.windows!.toggle('bestiaire');
      else if (name === 'Montures' && this.world.player.v07) this.windows!.toggle('elevage');   // « Montures : » 7A
      else this.hud.toast(`${name} : arrive dans une prochaine version`);
    };
    this.hud.onPasser = id => this.world.quetes?.passer(id);
    this.hud.onMonture = () => { this.montureT = true; };   // « Montures : » 4A
    this.hud.onSucces = id => this.windows?.ouvrirSucces(id);
    this.hud.onCarteQuete = () => { if (this.carte?.dispo) this.carte.montrerQuete(); };
    this.hud.onMini = () => this.basculerCarte();   // 11A : clic sur la mini-carte
    if (this.vitrine) this.initVitrine();
    else {
      this.cameras.main.startFollow(this.viewOf(this.world.player).sprite, true, 0.12, 0.12, 0, 30);
      // Arrivée 2A : la caméra est posée sur le perso dès la première image (avant : elle glissait depuis le coin de la carte)
      const s = ISO.toScreen(this.world.player.x, this.world.player.y);
      this.cameras.main.centerOn(s.x, s.y - 30); this.snapCam = true;
      this.bindInput();
      this.brancherManette();
      this.brancherEcranDuBas();
      if (!MODE_ORDRES && !this.vitrine && tactileActif()) this.brancherTactile();
      if (ZoneScene.DIAG) (window as unknown as { __jeu: unknown }).__jeu = this;   // #diag : la page de test lit la partie
      this.hud.versBas = (t, c, uid) => annonceBas(t, c, uid);   // « Interfaces Thor : » 8A
      // Confort Thor 5B : console fermée ou appli quittée, le perso est sauvé tout de suite
      const cache = () => {
        if (!document.hidden || this.vitrine || !this.sys.isActive()) return;
        this.sauver();
        if (this.perso && this.slot >= 0 && !this.test && (modeConsole() || appliNative() || this.tactile)) noterReprise(this.slot);   // + « Jeu au doigt : » 21B   // « Confort 2 : » 8A
      };
      document.addEventListener('visibilitychange', cache);
      this.events.once('shutdown', () => { document.removeEventListener('visibilitychange', cache); this.roue.fermer(); garderEcranAllume(false); });
      // « Diablofus en ordres » : le pilote joue le perso dès l'arrivée (« Chasser ici »), le clavier ne le conduit plus
      if (MODE_ORDRES && this.perso && !this.essai) {
        const moi = this.world.player, perso = this.perso;
        moi.pilote = restaurerPilote(moi, perso.ordres);
        demarrerPilote(this.world, moi);
        this.horsLigne = false;
        this.groupeIdle = MODE_IDLE ? preparerGroupe(this.world, this.slot) : null;   // Diablofus Idle 2A : le groupe joue ensemble
        const oo = { rapport: prendreRapport(), sauver: () => this.sauver(), coach: (d: string) => coachFil(this.world, this.classId, d) };
        if (MODE_IDLE) {
          // « Idle interface : » 1A : l'interface de Diablofus et la mini-carte s'effacent, celle d'Idle prend la place (11A : au téléphone aussi)
          this.cameras.cameras.find(c => c.name === 'ui')?.setVisible(false);
          this.cameras.getCamera('mini')?.setVisible(false);
          this.hud.enVignette = true;
          const panneau = new PanneauOrdres(this.world, oo);
          this.ordres = panneau;
          const persos = lirePersosIdle(), slots = this.groupeIdle ?? [this.slot];
          const noms = slots.map(s => persos[s]?.nom ?? '');
          let menus: IdleMenus | null = null;
          const ih = this.idleHud = new IdleHud(this.world, {
            slots, noms, sexes: slots.map(s => persos[s]?.sexe ?? 'm'),
            suivre: i => { const q = this.world.players[i]; if (q) this.cameras.main.startFollow(this.viewOf(q).sprite, true, 0.12, 0.12, 0, 30); suiviIdle = slots[i] ?? null; menus?.suivre(i); },
            menu: onglet => { menus?.fermer(); this.windows?.close(); this.game.events.emit('idle-fenetre', onglet); },
            fenetre: f => { menus?.fermer(); this.windows?.toggle(f); },
            idle: f => menus?.basculer(f),
            carte: () => { menus?.fermer(); this.windows?.close(); this.carte?.basculer(); },
            ordres: () => panneau.basculer(),
          });
          // « Idle menus : » : fenêtres du héros suivi (2A+2C), fenêtres d'Idle, « Envoyer le groupe ici » sur la carte (11A)
          if (this.windows) {
            menus = this.idleMenus = new IdleMenus(this.world, { windows: this.windows, noms, slots, suivi: () => ih.suiviIndex, suivre: i => ih.suivre(i),
              sauver: () => this.sauver(), dire: t => ih.dire(t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)), encaisser: id => ih.encaisser(id) });
            menus.onMajBonus = () => majBonus(this.world, slots);
            const m = menus;
            this.events.once('shutdown', () => { m.detruire(); if (this.idleMenus === m) this.idleMenus = null; });
          }
          // après un Zaap la scène repart : la caméra reprend le héros suivi avant le voyage, pas le perso de l'écran
          // (retour Discord du 2026-12-01 : caméra pas centrée sur les héros après un Zaap)
          ih.suivre(Math.max(0, suiviIdle == null ? 0 : slots.indexOf(suiviIdle)));
          if (this.carte) this.carte.envoyer = (zone, sub, nom) => {
            const ok = ajouterOrdre(this.world, this.world.players[0], { k: 'chasser', zone, sub, cartes: [], nom, fin: {} }, true);
            ih.dire(ok ? `Le groupe part chasser à ${nom}` : 'La file est pleine');
          };
          if (lireEtatIdle().reglages.ecranDepart) ih.basculerEcran(true);
          const toast = this.hud.toast.bind(this.hud);
          this.hud.toast = (t: string, d?: number) => { ih.dire(t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)); toast(t, d); };
          this.events.once('shutdown', () => { ih.detruire(); if (this.idleHud === ih) this.idleHud = null; });
        } else if (ecranTelephoneOrdres()) {
          // « Ordres téléphone : » : écran entier pour le doigt, le monde en vignette sans l'interface du jeu (1A),
          // et plus dessiné du tout quand la vignette est repliée ou l'appli cachée (17B)
          this.cameras.cameras.find(c => c.name === 'ui')?.setVisible(false);
          this.hud.enVignette = true;
          this.ordres = new EcranOrdres(this.world, { ...oo, nom: perso.nom, game: this.game, veille: oui => this.sys.setVisible(!oui) });
        } else this.ordres = new PanneauOrdres(this.world, oo);
        this.events.once('shutdown', () => { this.ordres?.detruire(); this.ordres = null; });
        // retour après une absence : le fil à part rejoue la file (idée 33), puis la scène repart avec le perso mis à jour
        const s = absence(perso);
        if (s >= ORDRES_SCENE.absenceMin && !moi.pilote.pause && moi.pilote.file.length) {
          this.horsLigne = true; moi.pilote.pause = true;
          const ecran = attenteHorsLigne(s);
          const groupe = this.groupeIdle;
          horsLigneFil(this.world, this.classId, s, ecran.avance, groupe && groupe.length > 1 ? compagnonsDe(this.world) : undefined).then(r => {
            if (groupe) rangerCompagnons(groupe, r.compagnons, r.zone);
            perso.etat = { ...r.etat, zone: r.zone }; perso.ordres = r.pilote; perso.ordresQuitte = Date.now(); perso.maj = Date.now();
            sauverPerso(this.slot, perso); garderRapport(r.rapport);
            if (MODE_IDLE) noterRapport(r.rapport, perso.nom);
            if (r.coffre) sauverCoffre(this.sorteCoffre, r.coffre);   // « Ordres téléphone : » 20A : rangé au coffre pendant l'absence
            ecran.fin(); this.scene.restart({ slot: this.slot });
          }, err => {
            console.warn('hors ligne :', err);
            ecran.fin(); this.horsLigne = false; if (moi.pilote) moi.pilote.pause = false;
          });
        }
      }
    }
    if (this.perso || this.test) {
      const quitter = () => this.sauver(), cache = () => { if (document.hidden) this.sauver(); };
      window.addEventListener('beforeunload', quitter); document.addEventListener('visibilitychange', cache);
      this.events.once('shutdown', () => { this.sauver(); window.removeEventListener('beforeunload', quitter); document.removeEventListener('visibilitychange', cache); });
    }
    // Toute arrivée (premier lancement compris, maquette « Arrivée : » 1A ; avant : seulement Zaap, Havre-Sac, porte d'une
    // autre zone) : l'écran de chargement reste jusqu'à ce que la carte du joueur et ses voisines soient posées, au lieu de
    // montrer un fond vide qui se remplit. Interface (5A) et musique (6A) attendent aussi le lever du rideau.
    const wv = this.worldView;
    if (wv && !this.vitrine && !wv.pret(this.world.player.x, this.world.player.y).ok) {
      this.cameras.main.fadeEffect.start(true, 0, 0, 0, 0, true);
      this.cameras.getCamera('ui')?.fadeEffect.start(true, 0, 0, 0, 0, true);
      this.rideau = { etat: 'attente', t: 0, ecran: true, arrivee: true }; wv.presse = true; this.snapCam = true;
      Son.voiler();
    } else { Chargement.cacher(); if (!this.vitrine) this.arriver(); }
    // Accès console / tests automatisés (captures) : la partie et le tirage d'objets
    (window as unknown as { diablofus: unknown }).diablofus = { scene: this, world: this.world, rollItem, ITEMS };
  }

  /** Apparence du joueur : planche de la classe, version femme si le perso en est une. */
  /** Clé du perso dans assets/sprites/squelette/persos.json (iop_m, cra_f...). */
  private get clePerso() { return `${this.classId}_${(this.perso?.sexe ?? this.essai?.sexe) === 'f' ? 'f' : 'm'}`; }
  private assemblage: Assemblage | null = null;
  /** Essai d'une classe (Accueil 8B) : apparence choisie sur l'écran de création. */
  private apparenceEssai?: Apparence;
  private vivant: PersoVivant | null = null;
  private familierView: FamilierView | null = null;
  private montureView: MontureView | null = null;
  private enclosVue: EnclosVue | null = null;
  /** « Enclos : 5A » : le résumé « Pendant ton absence » attend que l'élevage ait rattrapé le temps passé (une fois par lancement). */
  private resumeEnclos: 'attente' | 'fait' | null = null;
  private static resumeEnclosVu = false;
  /** Tête, couleurs et objets visibles du perso dessiné : quand ils changent (objet porté, apparat, garde-robe), le perso est réassemblé. */
  private apparenceCle = '';
  private cleApparence(objets: string[]) { const a = this.perso?.apparence ?? this.apparenceEssai; return JSON.stringify([a?.tete, a?.couleurs, objets]); }
  /** Classe, sexe et apparence complète (tête et couleurs validées) donnés aux fenêtres. */
  private fichePerso() {
    fiches().then(f => { const fi = f[this.clePerso]; if (fi && this.windows) this.windows.perso = { cle: this.clePerso, app: apparenceValide(fi, this.perso?.apparence ?? this.apparenceEssai) }; }, () => {});
  }
  /** Alliés (multi, étape 0) : chaque autre joueur est assemblé comme le perso (classe, tête par défaut, objets portés). */
  private vivantsAllies = new Map<number, PersoVivant | null>();
  private vivantAllie(q: Player): boolean {
    const vv = this.vivantsAllies.get(q.id);
    if (vv !== undefined) return vv !== null;
    this.vivantsAllies.set(q.id, null);
    const cle = Object.keys(GAME_DATA.classes).find(c => GAME_DATA.classes[c] === q.cls) ?? 'iop';
    Assemblage.creer(`${cle}_m`, null, this.objetsDe(q)).then(a => {
      if (!this.sys.isActive() || !this.world.players.includes(q)) return;
      this.vivantsAllies.set(q.id, this.nouveauVivant(a));
    }, () => { /* hors ligne : l'allié reste invisible */ });
    return false;
  }
  private nouveauVivant(a: Assemblage) {
    const vv = new PersoVivant(this, a);
    this.events.once('shutdown', () => { vv.destroy(); if (this.vivant === vv) this.vivant = null; });
    return vv;
  }
  /** Objets dessinés sur un joueur : coiffe, cape, bouclier, apparats, et la Lance en main du Forgelance Armé. */
  private objetsDe(p: Player) { return [...objetsPortes(p.equipment, p.apparat), ...(p.arme ? [LANCE_EN_MAIN] : [])]; }
  /** Réassemble le perso quand son apparence change ; l'ancien reste affiché jusqu'à ce que le nouveau soit prêt. */
  private majApparence() {
    if (!this.assemblage) return;   // perso en planche (secours hors ligne)
    const p = this.world.player, objets = this.objetsDe(p), k = this.cleApparence(objets);
    if (k === this.apparenceCle) return;
    this.apparenceCle = k;
    Assemblage.creer(this.clePerso, this.perso?.apparence ?? this.apparenceEssai, objets).then(a => {
      if (this.apparenceCle !== k || !this.sys.isActive()) return;
      const old = this.vivant;
      this.assemblage = a; this.vivant = this.nouveauVivant(a);
      this.views.get(p.id)?.changerVivant(this.vivant);
      this.time.delayedCall(250, () => old?.destroy());   // le sprite a pris une image du nouveau entre-temps
    }, () => { /* hors ligne : on garde l'ancien */ });
  }
  private get look() { return ((this.perso?.sexe ?? this.essai?.sexe) === 'f' && LOOKS[`${this.classId}_f`]) || LOOKS[this.classId]; }
  /** Coffre partagé (0.3, 12D) : celui des Hardcore est à part, la partie de test a le sien. */
  /** La zone telle qu'on la charge : le Havre-Sac prend le monde et les cases du thème choisi par le compte (Magasin 6B). */
  private zoneVue() {
    const h = this.transit.sacHote, t = h && THEMES_HAVRESAC.themes.find(x => x.id === h.theme);   // 10E : le thème de l'hôte en coop
    return zoneAvecTheme(GAME_DATA.zones[this.zoneId], t || themeChoisi(THEMES_HAVRESAC, lireCoffre(this.sorteCoffre)));
  }
  private get sorteCoffre(): SorteCoffre { return this.test ? 'test' : this.perso?.hardcore ? 'hardcore' : 'normal'; }
  /** Sauvegarde automatique du perso (toutes les 5 s, en quittant la page, en revenant à l'accueil). */
  /** « Arène : » 9B : bouton « Encore ! » pendant les 10 s avant le retour devant la Gardienne. */
  private boutonEncore: HTMLButtonElement | null = null;
  private encoreArene(montrer: boolean) {
    this.boutonEncore?.remove(); this.boutonEncore = null;
    if (!montrer) return;
    const b = document.createElement('button');
    b.textContent = 'Encore !';
    b.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);z-index:30;padding:10px 26px;border-radius:8px;border:1px solid #c08a3e;background:linear-gradient(#a8722e,#7a4f1c);color:#fff3dc;font:800 16px Lexend,sans-serif;cursor:pointer;box-shadow:0 4px 18px #000a';
    b.addEventListener('click', () => { this.world.encoreAmes(); this.encoreArene(false); });
    document.body.appendChild(b); this.boutonEncore = b;
    window.setTimeout(() => { if (this.boutonEncore === b) this.encoreArene(false); }, 9500);
  }
  private consoleAvant?: boolean;
  private repriseVue = false;
  private debutScene = 0;
  private sauver = () => {
    if (this.miroir) return;   // coop, chez l'invité : le monde est celui de l'hôte, rien à garder
    if (this.test && this.world) {
      const t = this.test;
      t.etat = exporterJoueur(this.world); t.zone = this.zoneId; t.reglages = { ...REGLAGES_TEST, ...this.world.test };
      const j = this.world.opts.aujourdhui; t.jour = j && j !== jourDuPC() ? j : undefined;   // Outil test 5A
      sauverTest(t); return;
    }
    if (!this.perso || this.slot < 0 || this.mortDefinitive || !this.world || this.horsLigne || this.figee) return;
    const p = this.perso;
    p.etat = exporterJoueur(this.world); p.maj = Date.now();
    if (this.ordres) sauverOrdres(this.world, p, this.slot, document.hidden || this.depart);
    if (this.groupeIdle && this.groupeIdle.length > 1) sauverCompagnons(this.world, this.groupeIdle);
    p.lieu = this.world.area?.name ?? (this.world.dansHavreSac ? 'Havre-Sac' : this.world.dansBastion ? this.world.zone.name : p.lieu);
    sauverPerso(this.slot, p); sauverBestiaire(this.bestiaire);
  };
  /** « En ligne : » 1C : lieu partagé où l'on voit passer les autres joueurs hors du Bastion : la Cité d'Astrub, ou les abords
   *  d'un Zaap du monde ouvert. null ailleurs (on y est seul, ou avec son groupe). */
  private lieuPartage(): string | null {
    const w = this.world, p = w?.player;
    if (!p || !essaiEnLigne() || !w.zone.open || w.dansBastion || w.dansHavreSac || w.arene) return null;
    if (this.zoneId === 'astrub' && w.worldGrid?.mapAt(p.x, p.y)?.sub === ZoneScene.CITE_ASTRUB) return 'cite';
    const z = w.zaapsIci().find(q => Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < ZoneScene.ABORDS_ZAAP);
    return z ? `zaap:${z.name}` : null;
  }
  /** Sous-zone de la Cité d'Astrub (données de Dofus 3) et rayon (px, en losange) des abords d'un Zaap. */
  static readonly CITE_ASTRUB = 95;
  static readonly ABORDS_ZAAP = 700;
  /** Dernier essai d'entrer dans le monde du groupe (performance.now) : pas plus d'un toutes les 10 s après un refus. */
  private essaiMonde = -1e9;
  /** « En ligne : » 1A + 5A : membre d'un groupe dans une zone du monde ouvert tenue par le serveur : on passe dans le monde du groupe.
   *  Plus de groupe alors qu'on y joue : retour seul, sur son PC, là où le serveur a sauvé le perso. */
  private versMondeGroupe() {
    if (!essaiEnLigne() || this.test || this.vitrine || this.essai || this.slot < 0 || !this.perso) return;
    const g = EnLigne.groupe, enGroupe = !!g && g.membres.length >= 2, seul = !enGroupe && jouerSurServeur();
    if (Coop.miroir && Coop.zoneMonde) {
      if (!enGroupe && !Coop.seul && Coop.etat === 'salon') { this.hud.toast('Tu n’es plus en groupe : tu continues seul'); Coop.quitter(); }
      else if (Coop.seul && (enGroupe || !jouerSurServeur()) && Coop.etat === 'salon') Coop.quitter();   // groupé, ou réglage décoché : on change de monde
      return;
    }
    const j = CompteEnLigne.jeton, t = performance.now();
    if (!j || (!enGroupe && !seul) || Coop.etat !== 'hors' || this.perso.hardcore || !MONDES_SERVEUR.has(this.zoneId) || this.world.arene || t - this.essaiMonde < 10_000) return;
    this.essaiMonde = t;
    this.hud.toast(seul ? 'Ta partie passe sur le serveur' : 'Tu rejoins le monde de ton groupe');
    Coop.mondeGroupe(this.zoneId, { jeton: j, emplacement: this.slot }, seul);
  }
  /** « Idle en jeu : » : enregistre tout de suite (avant qu'une fenêtre d'Idle change les fiches des héros). */
  sauverMaintenant() { this.sauver(); }
  /** Recalcule les bonus d'Idle (rôles, règles, Recherche) sans relancer la partie. */
  majBonusIdle() { if (this.groupeIdle && this.world) majBonus(this.world, this.groupeIdle); }
  /** Une partie avec un héros tourne (pas la vitrine de l'accueil). */
  get enPartie() { return !!this.perso && !this.vitrine && this.slot >= 0; }
  /** « Idle en jeu : » 4A+4B : le groupe se reforme sur place après un changement des fiches (chef, membres, renaissance,
   *  expédition) : plus de sauvegarde, lumière sur le héros qui renaît, fondu court, et la scène repart avec ce chef. */
  reformer(slot: number, renait?: number) {
    if (this.figee) return;
    this.figee = true;
    const i = renait != null ? (this.groupeIdle ?? [this.slot]).indexOf(renait) : -1, q = i >= 0 ? this.world.players[i] : null;
    const partir = () => this.cameras.main.fadeOut(350, 0, 0, 0, (_c: unknown, t: number) => { if (t >= 1) this.scene.restart({ slot }); });
    if (!q) { this.idleHud?.dire('Le groupe se reforme…'); partir(); return; }
    this.idleHud?.dire('Renaissance !');
    const sp = this.viewOf(q).sprite, x = sp.x, y = sp.y;
    const g = this.add.graphics().setDepth(sp.depth + 1).setBlendMode(Phaser.BlendModes.ADD);
    g.fillStyle(0xffe9a8, 0.55); g.fillRect(-26, -900, 52, 900);
    g.fillStyle(0xfff6d6, 0.9); g.fillEllipse(0, 0, 150, 56);
    g.setPosition(x, y).setScale(0.2, 1).setAlpha(0);
    this.tweens.add({ targets: g, alpha: 1, scaleX: 1, duration: 450, ease: 'Sine.easeOut', yoyo: true, hold: 350, onComplete: () => { g.destroy(); partir(); } });
    this.cameras.main.flash(500, 255, 240, 200);
  }
  /** Retour à l'écran d'accueil (main.ts relance la partie en vitrine). */
  private versAccueil(page?: 'persos') { noterReprise(null); this.sauver(); this.game.events.emit('accueil', page); }

  /** Partie de test : relance la partie depuis un perso de test écrit d'avance (classe, zone ou état tout prêt). */
  /** Coop, chez l'invité : la partie est celle de l'hôte (ou du serveur), les outils de test n'y ont pas prise. */
  private bloqueEnGroupe() {
    if (!this.miroir) return false;
    this.hud.toast('Pas pendant une partie à plusieurs : quitte d’abord le groupe (F1 › Multi)');
    return true;
  }
  private relancerTest(t: EtatTest) {
    if (this.bloqueEnGroupe()) return;
    sauverTest(t);
    this.test = null;   // la sauvegarde de fin de scène ne doit pas écraser ce qu'on vient d'écrire
    this.scene.restart({});
  }
  /** Menus que l'onglet Perso de l'écran du bas peut ouvrir (ceux de la colonne du haut, selon le perso). */
  private menusBas(): [string, string][] {
    const p = this.world.player, q = this.world.quetes;
    const l: [string, string][] = [['bestiaire', 'Bestiaire']];
    if (p.v07) l.push(['elevage', 'Montures']);
    if (p.v03) l.push(['dofus', 'Dofus']);
    if (q?.campagneOuverte) l.push(['campagne', 'Carnet']);
    if (p.v06) l.push(['idoles', 'Idoles']);
    l.push(['social', 'Social'], ['ladder', 'Classement'], ['boutique', 'Boutique']);
    if (this.world.opts.hdv) l.push(['hdv', 'Hôtel de Vente']);
    l.push(['guide', 'Guide'], ['opt', 'Options'], ['menu', 'Quitter']);
    return l;
  }

  private actionsTest() {
    const reglages = () => ({ ...REGLAGES_TEST, ...this.world.test });
    return {
      envoyer: (c: CommandeTest) => { if (!this.bloqueEnGroupe()) this.cmdTest.push(c); },
      forge: () => this.windows?.ouvrirForge(),
      // 4B : même perso, autre classe (les sorts, la barre et les variantes sont ceux de la nouvelle classe)
      classe: (id: string) => {
        if (!this.test) return;
        this.relancerTest({ ...this.test, classe: id, zone: this.zoneId, reglages: reglages(), apres: undefined,
          etat: { ...exporterJoueur(this.world), variants: [], bar: [], learned: [] } });
      },
      zone: (id: string, apres?: CommandeTest[]) => {
        if (!this.test) return;
        const j = this.world.opts.aujourdhui;
        this.relancerTest({ ...this.test, zone: id, reglages: reglages(), etat: exporterJoueur(this.world), jour: j && j !== jourDuPC() ? j : undefined, apres });
      },
      // 9A : un perso tout neuf, monté au niveau, habillé, puis sur la bonne carte
      pret: (i: number) => {
        const e = etatsPrets()[i]; if (!e || !this.test) return;
        const apres: CommandeTest[] = [{ k: 'niveau', n: e.niveau, auto: true }, { k: 'tenue', rarete: e.tenue }, ...e.apres ?? []];
        if (e.carte) apres.push({ k: 'aller', tag: e.carte[0], nom: e.carte[1] });
        this.relancerTest({ classe: e.classe, sexe: this.test.sexe, zone: e.zone, reglages: reglages(), apres, zones: [] });
      },
      poser: () => {},
      // Panneau test 8A, 8B : le perso tel qu'il est (gardé dans « Mes états » ou en code), et le recharger
      instantane: (): EtatTest | null => {
        if (!this.test) return null;
        const j = this.world.opts.aujourdhui;
        return { classe: this.classId, sexe: this.test.sexe, zone: this.zoneId, reglages: reglages(), etat: exporterJoueur(this.world), jour: j && j !== jourDuPC() ? j : undefined, zones: this.test.zones };
      },
      charger: (t: EtatTest) => this.relancerTest({ ...t, reglages: { ...REGLAGES_TEST, ...t.reglages }, apres: undefined }),
      nouveau: () => { if (this.test) this.relancerTest({ classe: this.classId, sexe: this.test.sexe, reglages: reglages(), zones: [] }); },
    };
  }

  private bindInput() {
    const K = Phaser.Input.Keyboard.KeyCodes, kb = this.input.keyboard!;
    // Déplacement à la souris (clic gauche) ; le clavier sert aux sorts, à la potion et aux menus
    // Touches fixes (Maj, Alt, Échap, Entrée, K) ; les autres se changent dans Options › Touches (maquette Réglages 3A, render/touches.ts)
    this.keys = kb.addKeys({ SHIFT: K.SHIFT, ALT: K.ALT, ESC: K.ESC, ENTER: K.ENTER, K: K.K }) as Record<string, Phaser.Input.Keyboard.Key>;
    // Façon Diablo (demande de Mathis, 2026-11-05) : clic gauche sur le sol = y aller (maintenu : suivre le curseur),
    // sur un monstre = s'approcher et l'attaquer (maintenu : continuer), Maj + clic gauche = attaquer sur place ;
    // clic droit = sort favori, Espace = déplacement, 1 à 6 (& é " ' ( - en AZERTY) = barre de sorts.
    // Un clic sur l'interface (barre, mini-carte, menus, fiches) ne fait rien en jeu.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => {
      this.dialogueView?.fermerMenu();
      // Eniripsa 3D : un sort armé (façon Dofus) se lance sur l'allié dont on clique le portrait
      if (this.aimId && this.world.player.cls.eniripsa && this.hud.joueurPortrait(p.x, p.y) != null) { this.pressed = this.aimId; this.aimId = null; this.aimKey = null; this.uiClick = true; return; }
      if (this.world.player.cls.coffre && p.leftButtonDown() && this.hud.surMedaillon(p.x, p.y)) { this.windows?.toggle('tresor'); this.uiClick = true; return; }   // Enutrof 1A
      if (over.length || this.hud.blocks(p.x, p.y)) { this.uiClick = true; return; }
      this.uiClick = false;
      // Panneau test 4E : Ctrl + clic droit copie la carte et la case sous la souris
      if (this.panneau?.calques.coords && p.rightButtonDown() && (p.event as MouseEvent).ctrlKey) {
        const t = this.caseSouris(); this.uiClick = true;
        if (t) navigator.clipboard?.writeText(t).then(() => this.hud.toast(`Copié : ${t}`), () => this.hud.toast(t));
        return;
      }
      // 0.6 (10A) : mode déco du Havre-Sac : le clic pose ou range un meuble, le clic droit tourne
      if (this.decoPanneau?.actif) {
        this.uiClick = true;
        this.decoPanneau.clic(this.caseDeco(p), p.rightButtonDown()); return;
      }
      // partie de test, onglet Placement (maquette « Monstres » 2A) : clic = poser un point, clic droit = le retirer
      if (this.panneau?.editionPlacement) {
        this.uiClick = true;
        const wp = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, q = ISO.toWorld(wp.x, wp.y);
        this.panneau.editeur.clic(q.x, q.y, p.rightButtonDown()); return;
      }
      // partie de test (7A, 7D) : ce clic pose les monstres choisis dans le panneau (clic droit : annuler)
      const pose = this.panneau?.pose;
      if (pose) {
        this.uiClick = true;
        if (!p.rightButtonDown()) { const wp = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, q = ISO.toWorld(wp.x, wp.y); this.cmdTest.push({ k: 'monstre', ...pose, x: q.x, y: q.y }); }
        this.panneau!.posee(); return;
      }
      // clic droit sur un joueur du Bastion : son menu (Social 6A)
      if (p.rightButtonDown() && this.passantsEnLigne) {
        const wp = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, j = this.passantsEnLigne.sous(wp.x, wp.y);
        if (j) { const e = p.event as MouseEvent; menuJoueur(e.clientX, e.clientY, j); this.uiClick = true; return; }
      }
      // clic droit sur un PNJ : son petit menu d'actions (Dialogues 1C)
      if (p.rightButtonDown()) { const n = this.questView?.pnjUnder(p, this.cameras.main); if (n && this.dialogueView) { this.dialogueView.ouvrirMenu(n, p); return; } }
      // Réglages 5B : le bouton de déplacement peut être le clic droit ; l'autre bouton lance le sort de la case « clic »
      if (this.boutonSort(p.button)) {
        if (this.aimId) { this.aimId = null; this.aimKey = null; return; }   // clic droit pendant la visée : annuler le sort (Mathis, 2026-11-06)
        this.down('CLICD', this.world.player.bar[6]); return;
      }
      if (this.reglages.lancer === 'dofus' && this.aimId) { this.pressed = this.aimId; this.aimId = null; this.aimKey = null; this.uiClick = true; return; }
      // Alt + clic sur un monstre (Osamodas 7C) : la meute l'attaque
      if (this.keys.ALT.isDown && this.world.betes.length) { const m = this.monsterUnder(p); if (m && !m.dead) { this.ordreMeute = m.id; this.uiClick = true; return; } }
      // Alt + clic au sol (carte « suite » 14B) : un signal qui pulse chez tout le groupe
      if (this.keys.ALT.isDown && this.world.zone.open) {
        const wp = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, q = ISO.toWorld(wp.x, wp.y);
        this.carteGeste = { ...this.carteGeste, signal: { x: q.x, y: q.y } }; this.uiClick = true; return;
      }
      // « Enclos : 2C + 9B » : clic sur une monture de l'enclos (sa fiche) ou sur la Mangeoire (nourrir la rangée)
      if (this.enclosVue && p.leftButtonDown()) {
        const wp = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, q = ISO.toWorld(wp.x, wp.y), su = this.enclosVue.sous(q.x, q.y);
        if (su) { this.windows?.ouvrirElevage(su.uid); this.uiClick = true; return; }
      }
      this.holding = true;
      if (this.keys.SHIFT.isDown) { this.pressed = 'attaque'; this.clickMode = 'place'; return; }
      const n = this.questView?.pnjUnder(p, this.cameras.main);
      if (n) { this.talkClick = n; this.clickMode = null; this.holding = false; return; }
      const zp = this.zaapSous(p);
      if (zp) { this.zaapClick = zp.name; this.clickMode = null; this.holding = false; return; }
      const pt = this.portailSous(p);
      if (pt) { this.portailClick = pt.nom; this.clickMode = null; this.holding = false; this.moveMarker(p); return; }
      const d = this.dropUnder(p);
      if (d != null) { this.pickClick = d; this.clickMode = null; this.holding = false; return; }
      // un monstre passe avant les ressources et les ateliers derrière lui : sinon impossible de viser un mob près d'un arbre
      const m = this.monsterUnder(p);
      if (!m) {
        const at = this.atelierView?.sous(p, this.cameras.main);
        if (at != null) { this.posteClick = at; this.clickMode = null; this.holding = false; return; }
        const rc = this.recolteView?.sous(p, this.cameras.main);
        if (rc != null) { this.recolteClick = rc; this.recolteMaintenu = true; this.clickMode = null; this.holding = false; return; }
      }
      this.clickMode = m ? 'target' : 'ground';
      this.clickTarget = m?.id ?? null;
      if (!m) this.moveMarker(p);
    });
    const release = (e: PointerEvent) => { if (this.boutonSort(e.button)) this.up('CLICD'); else this.holding = false; };
    window.addEventListener('pointerup', release);
    this.events.once('shutdown', () => window.removeEventListener('pointerup', release));
    // Maj (14B) : fil de laisse et barre de vie de chaque bête
    this.keys.SHIFT.on('down', () => { EntityView.barresAllies = true; });
    this.keys.SHIFT.on('up', () => { EntityView.barresAllies = false; });
    // Touches qu'on peut changer : un seul écouteur, l'action vient de render/touches.ts (la touche tenue est retenue pour son relâchement)
    const tenues = new Map<string, string>();
    const bas = (e: KeyboardEvent) => {
      Touches.observer(e);
      if (!this.sys.isActive() || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (this.windows?.capteTouches) return;   // fenêtre des touches : la touche sert à la choisir
      const a = Touches.actionDe(e); if (!a) return;
      e.preventDefault();
      if (e.repeat) return;
      tenues.set(e.code, a);
      this.action(a, true);
    };
    const haut = (e: KeyboardEvent) => { const a = tenues.get(e.code); if (a) { tenues.delete(e.code); this.action(a, false); } };
    const perdu = () => { for (const a of tenues.values()) this.action(a, false); tenues.clear(); };
    window.addEventListener('keydown', bas); window.addEventListener('keyup', haut); window.addEventListener('blur', perdu);
    this.events.once('shutdown', () => { window.removeEventListener('keydown', bas); window.removeEventListener('keyup', haut); window.removeEventListener('blur', perdu); });
    this.keys.ESC.on('down', () => { if (this.panneau?.pose) { this.panneau.posee(); return; } if (this.essai) { this.essai = null; this.game.events.emit('accueil', 'creation'); return; } if (this.dialogueView?.ouvert) { this.dialogueView.touche(-1); return; } this.aimId = null; this.aimKey = null;
      // Échap ferme d'abord ce qui est ouvert (fenêtre, carte, menu d'un PNJ, outils F1) ; sinon, ouvre ou ferme le menu principal
      if (this.fermerOuvert()) return;
      if (!this.vitrine) this.windows?.toggle('menu');
    });
    // K : changer de classe, seulement sans perso (mode dév #cra / #jeu, partie de test) ; sinon la classe se choisit à la création
    if (!this.perso) this.keys.K.on('down', () => { const cl = Object.keys(GAME_DATA.classes), c = cl[(cl.indexOf(this.classId) + 1) % cl.length]; if (this.test) this.actionsTest().classe(c); else this.scene.restart({ zone: this.zoneId, classe: c }); });
    // F1 : outils de la partie de test (3A) ; la touche n'ouvre plus l'aide du navigateur
    if (this.test) kb.addKey(K.F1).on('down', () => this.panneau?.basculer());
    // Panneau test 5A : F2 = pause, F3 = image suivante
    if (this.test) { kb.addKey(K.F2).on('down', () => this.panneau?.basculerPause()); kb.addKey(K.F3).on('down', () => this.panneau?.avancerImage()); }
    this.keys.ENTER.on('down', () => {
      if (!this.world.over) return;
      if (this.mortDefinitive) this.game.events.emit('accueil');
      else if (this.world.zone.open) this.world.respawnPlayer();
      else this.scene.restart({ zone: this.zoneId });
    });
  }

  /** Objet au sol (Rare et plus, affiché) sous le curseur. */
  private dropUnder(ptr: Phaser.Input.Pointer): number | null {
    const wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    for (const [uid, v] of this.dropViews) {
      if (!v.icon.visible || !v.label) continue;
      if (v.icon.getBounds().contains(wp.x, wp.y) || (v.label.visible && v.label.getBounds().contains(wp.x, wp.y))) return uid;
    }
    return null;
  }
  /** Petit carillon (synthétisé, pas de fichier) quand un objet Rare ou Légendaire tombe (choix 3D). */
  /** Jauge pleine : halo qui pulse aux pieds du perso, couleur de la jauge (ligne Rage 27B). */
  private drawAureoles() {
    const vus = new Set<number>();
    for (const p of this.world.players) {
      const d = styleDef('aureoles', p.style.aureoles);
      if (!d || p.dead) continue;
      vus.add(p.id);
      const v = this.viewOf(p), s = ISO.toScreen(p.x, p.y), t = this.world.time, k = 0.5 + 0.5 * Math.sin(t * 2.5 + p.id);
      let g = this.aureoles.get(p.id);
      if (!g) { g = this.add.graphics(); this.cameras.getCamera('mini')?.ignore(g); this.aureoles.set(p.id, g); }
      const c = parseInt(d.c!.slice(1), 16), c2 = parseInt(d.c2!.slice(1), 16);
      g.clear().setDepth(v.sprite.depth - 0.6).setBlendMode(Phaser.BlendModes.ADD).setVisible(v.sprite.visible);
      g.fillStyle(c, 0.12 + 0.06 * k); g.fillEllipse(s.x, s.y, 74, 32);
      g.lineStyle(2, c2, 0.35 + 0.25 * k); g.strokeEllipse(s.x, s.y, 64 + 6 * k, 27 + 3 * k);
      for (let i = 0; i < 6; i++) { const a = t * 0.8 + i / 6 * Math.PI * 2; g.fillStyle(c2, 0.5 + 0.4 * Math.sin(t * 3 + i)); g.fillCircle(s.x + Math.cos(a) * 34, s.y + Math.sin(a) * 14, 1.6); }
    }
    for (const [id, g] of this.aureoles) if (!vus.has(id)) { g.destroy(); this.aureoles.delete(id); }
  }
  private drawRageAura() {
    const p = this.world.player, g = this.rageAura ??= this.add.graphics();
    g.clear();
    const aura = AURAS_MAITRE[this.world.quetes?.ornement?.id ?? -1];
    if (aura && !p.dead && !p.rageFull) {   // 0.6 (25B), 0.7 (16B) : aura du « Maître de la tranche », portée avec son ornement
      const v = this.viewOf(p), s = ISO.toScreen(p.x, p.y), t = this.world.time, [c0, c1, c2] = aura;
      g.setDepth(v.sprite.depth - 0.5).setBlendMode(Phaser.BlendModes.ADD);
      g.fillStyle(c0, 0.1 + 0.05 * Math.sin(t * 2)); g.fillEllipse(s.x, s.y, 110, 48);
      for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; g.lineStyle(2, c1, 0.5 * (1 - k)); g.strokeEllipse(s.x, s.y, 50 + 80 * k, 22 + 34 * k); }
      for (let i = 0; i < 6; i++) { const a = t * 1.3 + i * Math.PI / 3, y = s.y - 20 - ((t * 30 + i * 17) % 70); g.fillStyle(c2, 0.6).fillCircle(s.x + Math.cos(a) * 30, y, 2); }
    }
    if (!p.rageFull || p.dead) return;
    const v = this.viewOf(p), s = ISO.toScreen(p.x, p.y), k = 0.5 + 0.5 * Math.sin(this.world.time * 6);
    g.setDepth(v.sprite.depth - 0.5).setBlendMode(Phaser.BlendModes.ADD);
    g.fillStyle(0xf08a2c, 0.16 + 0.12 * k); g.fillEllipse(s.x, s.y, 92 + 14 * k, 40 + 6 * k);
    g.lineStyle(2, 0xffc04d, 0.45 + 0.35 * k); g.strokeEllipse(s.x, s.y, 80 + 10 * k, 34 + 4 * k);
  }
  /** Son court quand la jauge se remplit (ligne Rage 27B), synthétisé comme le carillon du butin. */
  /** Maquette Recharges 9C : petit tintement discret quand une grosse recharge revient. */
  private rechargeSound() {
    synthe((A, out) => {
      const t0 = A.currentTime;
      for (const [f, d] of [[1320, 0], [1980, 0.05]] as const) {
        const o = A.createOscillator(), g = A.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, t0 + d);
        g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(0.045, t0 + d + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + d + 0.25);
        o.connect(g).connect(out); o.start(t0 + d); o.stop(t0 + d + 0.3);
      }
    });
  }
  private rageSound() {
    synthe((A, out) => {
      const o = A.createOscillator(), g = A.createGain(), t0 = A.currentTime;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t0); o.frequency.exponentialRampToValueAtTime(420, t0 + 0.18);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.1, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
      o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.4);
    });
  }

  /** Son d'un beau butin. 0.3 (14C) : le Mythique a le sien, plus grave et plus fort que le Légendaire (un gong puis l'arpège). */
  private chime(rarete: 'epique' | 'legendaire' | 'mythique') {
    synthe((A, out) => {
      const mythe = rarete === 'mythique';
      if (mythe) {
        for (const [f, v] of [[196, 0.22], [294, 0.14]] as const) {
          const o = A.createOscillator(), g = A.createGain(), t0 = A.currentTime;
          o.type = 'sine'; o.frequency.value = f;
          g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.6);
          o.connect(g).connect(out); o.start(t0); o.stop(t0 + 1.7);
        }
      }
      const notes = mythe ? [587, 880, 1175, 1480, 1760] : rarete === 'legendaire' ? [784, 988, 1319, 1568] : [880, 1175];
      notes.forEach((f, i) => {
        const o = A.createOscillator(), g = A.createGain(), t0 = A.currentTime + (mythe ? 0.18 : 0) + i * 0.09;
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(mythe ? 0.2 : 0.15, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + (mythe ? 0.9 : 0.6));
        o.connect(g).connect(out); o.start(t0); o.stop(t0 + (mythe ? 0.95 : 0.65));
      });
    });
  }

  /** Volumes des Réglages vers le son (8A), et l'icône du son sur le HUD (8B). */
  private appliquerSon() {
    const r = this.reglages;
    Son.volumes({ general: r.volume, musique: r.volMusique, effets: r.volEffets, monstres: r.volMonstres, ambiance: r.volAmbiance, interface: r.volInterface, muet: r.muet, musiqueBoss: r.musiqueBoss !== false });
    this.hud.muet = r.muet;
  }
  /** M : carte du monde (0.2 18A). */
  private basculerCarte() {
    if (this.carte?.dispo) { this.windows?.close(); this.carte.basculer(); }
    else this.hud.toast('Pas de carte du monde ici');
  }
  private basculerMuet() {
    this.reglages.muet = !this.reglages.muet; sauverReglages(this.reglages); this.appliquerSon();
    this.hud.toast(this.reglages.muet ? 'Son coupé (Ctrl+M pour le remettre)' : 'Son remis');
    this.windows?.refresh();
  }

  /** Survol d'une porte (maquette Entrées 3A, 8A) : son nom au-dessus, « Sortie · … » pour la sortie d'un intérieur.
   *  Le bout survolé fait aussi précharger ce qu'il y a derrière (2A, voir WorldView.prefetch). */
  private porteLabel: Phaser.GameObjects.Text | null = null;
  private porteSurvol(aim: { x: number; y: number }): boolean {
    const po = this.vitrine || this.world.passage ? null : this.world.porteSous(aim.x, aim.y);
    if (!po) { this.porteLabel?.setVisible(false); return false; }   // le contour s'efface plus loin (sauf sur un portail dessiné)
    if (!this.porteLabel) {
      this.porteLabel = this.add.text(0, 0, '', { fontFamily: 'Lexend, sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#f3e3bf', backgroundColor: '#0b0910e0',
        padding: { x: 9, y: 5 }, align: 'center' }).setOrigin(0.5, 1).setDepth(1e6);
      this.cameras.getCamera('mini')?.ignore(this.porteLabel);
      const lab = this.porteLabel;
      this.events.once('shutdown', () => { lab.destroy(); if (this.porteLabel === lab) this.porteLabel = null; });
    }
    const c = ISO.toScreen(po.x, po.y);
    // contour du dessin de la porte (façon Sanstour)
    // une sortie d'intérieur : c'est le paillasson posé sur la case qui s'entoure
    this.worldView?.contour(c.x, po.sortie ? c.y + 50 : c.y);
    this.porteLabel.setText(po.sortie ? `Sortie · ${po.nom}` : po.nom).setColor(po.sortie ? '#ffe08a' : '#f3e3bf')
      // une sortie est un repère au sol, souvent sous le perso : son nom va dessous ; une porte dans un mur, au-dessus
      .setOrigin(0.5, po.sortie ? 0 : 1).setPosition(c.x, po.sortie ? c.y + 34 : c.y - 96).setScale(densite() / this.cameras.main.zoom).setVisible(true);
    return true;
  }

  /** Zaap du monde sous le curseur (1A) : l'arche dessinée autour de sa particule officielle. */
  private zaapSous(ptr: Phaser.Input.Pointer) {
    if (this.vitrine || !this.world.zone.open) return null;
    const wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const r = this.world.zaapRefuge(), l = r ? [...this.world.zaapsIci(), r] : this.world.zaapsIci();
    return l.find(z => {
      const c = ISO.toScreen(z.x, z.y);
      if (Math.abs(wp.x - c.x) > 400 || Math.abs(wp.y - c.y) > 400) return false;
      // seulement sur le dessin de l'arche, au pixel près (Mathis, 2026-11-12 : on entrait en cliquant à côté) ; la particule
      // officielle n'est pas au milieu de l'arche (souvent à son pied, d'un côté), l'ancien ovale autour d'elle débordait sur le sol
      const arche = this.transparence?.dessinAutour(c.x, c.y, 40) ?? [];
      if (arche.length) return arche.some(im => this.transparence!.pixelOpaque(im, wp.x, wp.y));
      return ((wp.x - c.x) / 60) ** 2 + ((wp.y - c.y) / 70) ** 2 <= 1;   // dessin pas encore posé
    }) ?? null;
  }
  /** Nom d'un Zaap comme dans la fenêtre (Territoire : sa sous-zone). */
  private nomZaap(name: string) {
    const o = this.world.zone.open, c = o?.checkpoints.find(k => k.name === name);
    if (name === this.world.zaapRefuge()?.name) return o?.havreSac ? 'Havre-Sac' : this.world.zone.name;
    return (c?.sub != null ? o!.subareas[String(c.sub)]?.name : null) ?? name;
  }
  /** Survol d'un Zaap (1A) : son nom au-dessus de l'arche. */
  private zaapSurvol(ptr: Phaser.Input.Pointer): boolean {
    const z = this.world.passage || this.world.zaapDepart ? null : this.zaapSous(ptr);
    if (!z) { this.zaapLabel?.setVisible(false); return false; }
    if (!this.zaapLabel) {
      this.zaapLabel = this.add.text(0, 0, '', { fontFamily: 'Lexend, sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#dbeeff', backgroundColor: '#0b0910e0',
        padding: { x: 9, y: 5 }, align: 'center' }).setOrigin(0.5, 1).setDepth(1e6);
      this.cameras.getCamera('mini')?.ignore(this.zaapLabel);
      const lab = this.zaapLabel;
      this.events.once('shutdown', () => { lab.destroy(); if (this.zaapLabel === lab) this.zaapLabel = null; });
    }
    const c = ISO.toScreen(z.x, z.y);
    this.zaapLabel.setText(`Zaap · ${this.nomZaap(z.name)}\nClic : voyager`).setPosition(c.x, c.y - 110).setScale(densite() / this.cameras.main.zoom).setVisible(true);
    return true;
  }
  /** Portail dessiné sous le curseur (bassin d'Incarnam, arche de la tour d'Astrub) : l'ovale de son dessin à l'écran. */
  private portailSous(ptr: Phaser.Input.Pointer) {
    if (this.vitrine || this.world.passage || !this.world.zone.open) return null;
    const wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    return this.world.portes.find(po => {
      const d = po.dessin; if (!d) return false;
      const c = ISO.toScreen(d.x, d.y);
      return ((wp.x - c.x) / d.rx) ** 2 + ((wp.y - c.y) / d.ry) ** 2 <= 1;
    }) ?? null;
  }
  /** Survol d'un portail dessiné : son contour officiel, et où il mène au-dessus. */
  private portailLabel: Phaser.GameObjects.Text | null = null;
  private portailSurvol(ptr: Phaser.Input.Pointer): boolean {
    const po = this.portailSous(ptr);
    if (!po) { this.portailLabel?.setVisible(false); return false; }
    if (!this.portailLabel) {
      this.portailLabel = this.add.text(0, 0, '', { fontFamily: 'Lexend, sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#c9fff4', backgroundColor: '#0b0910e0',
        padding: { x: 9, y: 5 }, align: 'center' }).setOrigin(0.5, 1).setDepth(1e6);
      this.cameras.getCamera('mini')?.ignore(this.portailLabel);
      const lab = this.portailLabel;
      this.events.once('shutdown', () => { lab.destroy(); if (this.portailLabel === lab) this.portailLabel = null; });
    }
    const d = po.dessin!, c = ISO.toScreen(d.x, d.y);
    this.worldView?.contour(c.x, c.y + 50);   // le contour officiel du portail (survols de la carte), comme les portes
    this.portailLabel.setText(`Portail · ${po.nom}\nClic : y aller`).setPosition(c.x, c.y - d.ry - 6).setScale(densite() / this.cameras.main.zoom).setVisible(true);
    return true;
  }
  /** Tourbillon du Zaap (9A) : des éclats bleus happés vers le perso (départ) ou qui s'en échappent (arrivée). */
  private tourbillon(x: number, y: number, arrivee: boolean) {
    const c = ISO.toScreen(x, y), g = this.add.graphics().setDepth(c.y + 5), o = { k: 0 };
    this.cameras.getCamera('mini')?.ignore(g);
    const N = 22, depart = Math.random() * Math.PI * 2, st = styleDef('zaaps', this.world.player.style.zaaps);   // « Apparats : » 5B : effet de Zaap porté
    const c1 = st ? parseInt(st.c!.slice(1), 16) : 0x7cc7ff, c2 = st ? parseInt(st.c2!.slice(1), 16) : 0xe8f6ff, c0 = st ? c1 : 0x9fd8ff;
    this.tweens.add({ targets: o, k: 1, duration: arrivee ? 450 : World.ZAAP_DEPART * 1000, ease: arrivee ? 'Sine.easeOut' : 'Sine.easeIn',
      onUpdate: () => {
        const k = arrivee ? 1 - o.k : o.k;   // k : 0 = loin, 1 = sur le perso
        g.clear();
        g.fillStyle(c0, 0.25 * (1 - Math.abs(0.6 - k))).fillEllipse(c.x, c.y - 40, 70 * (1.2 - k * 0.5), 110 * (1.2 - k * 0.5));
        for (let i = 0; i < N; i++) {
          const a = depart + i / N * Math.PI * 2 + k * 5, r = 90 * (1 - k) + 6, h = 20 + (i % 5) * 18;
          g.fillStyle(i % 3 ? c1 : c2, arrivee ? o.k < 0.9 ? 1 - o.k : 0 : 0.4 + k * 0.6);
          g.fillCircle(c.x + Math.cos(a) * r, c.y - h + Math.sin(a) * r * 0.5, 2.5 + (i % 2));
        }
      },
      onComplete: () => g.destroy() });
    this.fx.ring(x, y, arrivee ? 10 : 90, arrivee ? 90 : 10, c1, arrivee ? 0.45 : World.ZAAP_DEPART, 4);
  }

  /** Monstre sous le curseur : on vise le corps dessiné (rectangle rogné de la frame), ou à défaut ses pieds ;
   *  s'il y en a plusieurs, le plus proche du curseur. */
  private monsterUnder(ptr: Phaser.Input.Pointer) {
    const wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    let best: Entity | null = null, bd = Infinity;
    for (const m of this.world.monsters) {
      if (m.dead) continue;
      const v = this.views.get(m.id); if (!v) continue;
      const s = ISO.toScreen(m.x, m.y), feet = Math.hypot((s.x - wp.x) / 1.6, s.y - wp.y);
      const body = v.hit(wp.x, wp.y);
      const d = body >= 0 ? body : feet < m.radius + 10 ? feet : -1;
      if (d >= 0 && d < bd) { bd = d; best = m; }
    }
    return best;
  }
  /** Nom du sort officiel au-dessus du monstre qui le lance. */
  private castName(id: number, name: string) {
    const v = this.views.get(id); if (!v) return;
    const b = v.sprite, top = b.y - v.look.height * v.look.scale - 14;
    const t = this.add.text(b.x, top, name, { fontFamily: 'Lexend, Verdana, sans-serif', fontSize: modeConsole() ? '17px' : '13px', fontStyle: 'bold',
      color: '#ffd9a0', stroke: '#1a0f0a', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(1e6);
    this.tweens.add({ targets: t, y: top - 18, alpha: 0, delay: 500, duration: 500, onComplete: () => t.destroy() });
  }
  /** Petit cercle vert là où l'on a cliqué pour aller. */
  private moveMarker(ptr: Phaser.Input.Pointer) {
    const wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const c = this.add.ellipse(wp.x, wp.y, 34, 16).setStrokeStyle(2, 0x9ad15a, 0.9).setDepth(wp.y - 1);
    this.tweens.add({ targets: c, scale: 0.3, alpha: 0, duration: 450, onComplete: () => c.destroy() });
  }

  /** Options ouvertes depuis l'écran d'accueil (Réglages 11A). */
  ouvrirOptions() { this.windows?.show('opt'); this.windows?.devant(); }
  /** Réglages (maquette « Réglages ») qui ne passent pas par l'ambiance ni le son : touches, interface, chiffres, images par seconde. */
  private static hzDemande = -1;
  private appliquerReglages() {
    const r = this.reglages;
    Touches.appliquer(r.touches); Touches.regler(r.clavier); reglerControles(r.controles); reglerVibrations(r.vibrations !== false); reglerModeConsole(r.modeConsole);
    reglerAllegements(r);   // « Fluidité Thor : » 1B
    // 5B+5D : l'appli Thor règle la fréquence de l'écran du haut (0 = la plus haute)
    const hz = r.hzEcran === '60' ? 60 : 0;
    if (hz !== ZoneScene.hzDemande) { ZoneScene.hzDemande = hz; try { appliNative()?.frequence?.(hz); } catch { /* vieille appli */ } }
    this.hud.reglages = r; this.hud.flecheQuete = r.flecheQuete;
    this.fx.chiffres = r.chiffres; this.fx.tailleChiffres = (r.tailleChiffres === 'petite' ? 0.8 : r.tailleChiffres === 'grande' ? 1.3 : 1) * (modeConsole() ? 1.3 : 1);   // Interfaces Thor 5A
    EntityView.barresVie = r.barresVie;
    EntityView.nomsElites = !!this.tactile;
    // 7A : échelle de l'interface (caméra de l'interface zoomée depuis le coin haut gauche ; les fenêtres en CSS)
    // Fluidité 3A : résolution du rendu (le canevas est redimensionné, les caméras suivent à l'image suivante)
    if (!this.telEco.allege && !this.telEco.batterie && modeDensite() !== r.resolution) { reglerDensite(r.resolution); this.game.scale.refresh(); this.time.delayedCall(400, () => this.game.scale.refresh()); }   // (2e passe : à la création de la scène, la première ne prenait pas)
    const k = echelleInterface(r), ui = this.cameras.getCamera('ui');
    garderEcranAllume(!this.vitrine && r.toujoursAllume !== false);   // « Confort 2 : » 2A
    reglerSticks(r.zoneMorte, r.vitesseCurseur); reglerBoutons(r.disposition, r.boutons);   // 4A + 4B
    ui?.setOrigin(0, 0).setZoom(k * densite());   // × vrais pixels de l'écran (pixel.ts)
    document.documentElement.style.setProperty('--echelle', String(k));
    // 7C : images par seconde (0 = sans limite)
    const loop = this.game.loop, fps = r.fps > 0 ? r.fps : 0;
    if (!this.tactile && loop.fpsLimit !== fps) {
      loop.fpsLimit = fps; loop.hasFpsLimit = fps > 0; (loop as unknown as { _limitRate: number })._limitRate = fps > 0 ? 1000 / fps : 0;
      loop.sleep(); loop.wake();
    }
  }
  /** Ferme ce qui est ouvert (fenêtre, carte, menu d'un PNJ, outils F1, menu Start) ; faux s'il n'y avait rien. */
  /** « Jeu au doigt : » commandes tactiles. Les touches du canevas passent par elles (le moteur n'écoute plus le tactile). */
  private brancherTactile() {
    this.input.manager.touch?.stopListeners();
    this.hud.tactile = true;
    // 14C : au premier lancement au doigt, les Communs se défont au ramassage (réglable dans le sac)
    const cleC = `diablofus.tactile.communs.${this.slot}`;
    try { if (this.perso && !localStorage.getItem(cleC)) { localStorage.setItem(cleC, '1'); this.world.player.autoDefaire ??= 'commun'; } } catch { /* rien */ }
    const r = () => this.reglages, p = () => this.world.player, ecran = this;
    const t = this.tactile = new Tactile({
      get world() { return ecran.world; },
      canvas: this.game.canvas,
      versEcran: (x, y) => {
        const s = ISO.toScreen(x, y), cam = this.cameras.main, rc = this.game.canvas.getBoundingClientRect(), wv = cam.worldView;
        return { x: rc.left + (s.x - wv.x) / wv.width * rc.width, y: rc.top + (s.y - wv.y) / wv.height * rc.height };
      },
      reglages: () => ({ taille: r().telTaille, opacite: r().telOpacite, potionAuto: r().telPotionAuto, vibrer: r().telVibrer, bondBouton: r().telBondBouton, attaqueAuto: r().telAttaqueAuto, disposition: r().telDisposition }),
      joy: d => { this.manG = d; },
      verrou: () => {
        const m = this.monsterUnder(this.input.activePointer);
        if (m && !m.dead) { this.manGardee = m.id; return true; }
        this.manGardee = null; return false;
      },
      attaque: on => {
        if (on) { this.manAttaque = true; this.pressed = 'attaque'; return; }
        this.manAttaque = false;
        if (this.manRecolte) { this.manRecolte = false; this.recolteMaintenu = false; }
      },
      interaction: () => { const i = this.interactionA(); return i ? { verbe: verbeInteraction(i.k), faire: () => this.interagir(i) } : null; },
      ficheSort: c => { const id = this.world.player.bar[c]; return id ? spellTipHtml(this.world.player, id) : ''; },
      sort: (c, phase) => {
        const id = p().bar[c];
        if (phase === 'debut') { if (id) { this.aimId = id; this.aimKey = 'tactile'; } return; }
        if (phase === 'fin' && this.aimId && this.aimKey === 'tactile') this.pressed = this.aimId;
        if (this.aimKey === 'tactile') { this.aimId = null; this.aimKey = null; }
      },
      visee: d => { this.toucheVisee = d; },
      bond: () => { const id = p().bar[7]; if (id) this.pressed = id; },
      potion: () => { this.potion = true; },
      roue: (ph, d) => {
        if (ph === 'ouvrir') this.roue.ouvrir(p());
        else if (ph === 'viser') { if (d && (d.x || d.y)) this.roue.viser(d); else this.roue.fermer(); }
        else { const c = this.roue.fermer(); if (c) this.consommer(c.id); }
      },
      menu: id => {
        if (id === 'cote') {   // 19B : le sac reste ouvert à droite pendant qu'on joue (Honor déplié)
          const on = document.documentElement.classList.contains('tel-cote');
          if (on) this.windows?.show('inv'); else this.windows?.close(false);
          for (const ms of [50, 400]) setTimeout(() => this.game.scale.refresh(), ms);
          return;
        }
        if (id.startsWith('n:')) { if (this.carte?.ouverte) this.carte.fermer(); this.windows?.close(false); this.hud.onMenu?.(id.slice(2)); return; }   // « Menus suite » 12A : grille « ⋯ »
        if (id === 'carte') { this.windows?.close(false); this.basculerCarte(); } else { if (this.carte?.ouverte) this.carte.fermer(); this.windows?.toggle(id as Parameters<Windows['toggle']>[0]); } },
      equiper: uid => {
        const d = this.world.drops.find(x => x.uid === uid); if (!d?.item) return;
        this.pickClick = uid; this.tactileEquiper = { uid: d.item.uid, jusque: this.world.time + 8 };
      },
      enCombat: () => enCombat(this.world),
      ui: () => !!(this.windows?.open || this.carte?.ouverte || this.dialogueView?.ouvert || this.dialogueView?.menuOuvert || this.menuStart?.ouvert || this.world.over),
      cibleVerrouillee: () => this.manGardee,
      pause: oui => { if (oui) this.scene.pause(); else this.scene.resume(); },
      enGroupe: () => this.world.players.length > 1,
      defaite: () => {
        const w = this.world, m = this.derniereMort, a = w.arene as unknown as { vague?: number } | null;
        const titre = a ? `Tombé${a.vague ? ` à la vague ${a.vague}` : ''}` : 'Vaincu';
        const texte = m ? `${m.tueur} t'a eu. ${m.conseil}` : '';
        return { titre, texte, bouton: w.zone.open && !a ? `Retour à ${w.checkpointName}` : 'Réessayer' };
      },
      recommencer: () => {
        if (!this.world.over) return;
        if (this.mortDefinitive) this.game.events.emit('accueil');
        else if (this.world.zone.open) this.world.respawnPlayer();
        else this.scene.restart({ zone: this.zoneId });
      },
      quitter: c => {
        this.sauver();
        if (c === 'seul') location.href = 'idle#action=ici';
        else this.game.events.emit('accueil');
      },
    });
    // « Menus téléphone : » fenêtres plein écran et gestes du doigt (render/menusTel.ts)
    const st = document.createElement('style'); st.textContent = CSS_TEL; document.head.appendChild(st);
    const w = this.windows;
    if (w) {
      const m = new MenusTel({ world: this.world, change: () => w.changeTel(), fiche: (it, porte) => w.ficheObjet(it, porte), filtrerSac: k => w.filtrerSac(k), fermer: () => w.close(), dire: tx => this.hud.toast(tx) });
      w.apresRendu = (mode, el) => m.apres(mode, el);
    }
    // 1C : le geste retour d'Android ferme la fenêtre ouverte (une entrée d'historique par fenêtre)
    let ouverte = false, retourNous = false;
    const retour = () => { if (retourNous) { retourNous = false; return; } if (ouverte) { ouverte = false; this.fermerOuvert(); } };
    window.addEventListener('popstate', retour);
    this.suiviFenetre = () => {
      const o = !!(this.windows?.open || this.carte?.ouverte || this.dialogueView?.menuOuvert);
      if (o && !ouverte) { ouverte = true; history.pushState({ telFenetre: 1 }, ''); }
      else if (!o && ouverte) { ouverte = false; if ((history.state as { telFenetre?: number } | null)?.telFenetre) { retourNous = true; history.back(); } }
    };
    this.events.once('shutdown', () => { t.detruire(); if (this.tactile === t) this.tactile = null; st.remove(); window.removeEventListener('popstate', retour); if (this.windows) this.windows.apresRendu = null; });
  }
  /** Chaque image : les commandes tactiles suivent la partie ; l'objet choisi dans la bulle (13A) se porte dès qu'il est dans le sac. */
  private suivreTactile() {
    if (!this.tactile) return;
    this.tactile.maj(); this.suiviFenetre?.(); EntityView.nomsElites = true;
    document.documentElement.style.setProperty('--tt', String(((this.reglages.telTexte ?? 1.1) * echelleEcranTel()).toFixed(3)));   // 22A + 22B, à la taille de l'écran
    this.batterieTel();
    const e = this.tactileEquiper, p = this.world.player;
    if (e && p.bag.some(it => it.uid === e.uid)) { this.tactileEquiper = null; if (!p.equip(e.uid)) this.hud.toast('Impossible d\'équiper cet objet'); }
    else if (e && this.world.time > e.jusque) this.tactileEquiper = null;
  }
  // « Menus suite » 16A-16C : 30 images/s par défaut, économie sous 20 % de batterie, décors allégés si le téléphone rame
  /** « Menus suite » 14B : de quoi expliquer la défaite au téléphone. */
  private derniereMort: { tueur: string; conseil: string } | null = null;
  private telEco = { batterie: false, refuse: false, allege: false, garde: false, lent: 0, bon: 0, lue: false };
  private telBandeau: HTMLDivElement | null = null;
  private batterieTel() {
    const E = this.telEco, loop = this.game.loop;
    if (!E.lue) {
      E.lue = true;
      const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean; addEventListener(t: string, f: () => void): void }> };
      nav.getBattery?.().then(b => {
        const voir = () => {
          const eco = b.level < 0.2 && !b.charging;
          if (eco && !E.batterie && !E.refuse) this.bandeauTel(`🔋 ${Math.round(b.level * 100)} % · Mode économie`, '30 images/s · moins d\'effets · décors allégés', 'Désactiver', () => { E.refuse = true; E.batterie = false; this.allegerTel(E.allege); });
          E.batterie = eco && !E.refuse; this.allegerTel(E.allege);
        };
        b.addEventListener('levelchange', voir); b.addEventListener('chargingchange', voir); voir();
      }).catch(() => { /* pas d'API batterie */ });
    }
    const voulu = E.batterie ? 30 : Number(this.reglages.telFps ?? 30) === 60 ? 60 : 30;
    if (loop.fpsLimit !== voulu) { loop.fpsLimit = voulu; loop.hasFpsLimit = true; (loop as unknown as { _limitRate: number })._limitRate = 1000 / voulu; loop.sleep(); loop.wake(); }
    // 16C : sous 22 images/s pendant 8 s, les décors s'allègent ; remis après une minute à plein régime
    const dt = loop.delta / 1000, f = loop.actualFps;
    if (!E.garde && !E.allege && this.time.now > 15000) { E.lent = f < Math.min(22, voulu - 6) ? E.lent + dt : 0; if (E.lent > 8) { E.allege = true; E.bon = 0; this.allegerTel(true);
      this.bandeauTel('🌡 Ton téléphone rame · décors allégés', 'Le jeu reste fluide. Remis comme avant quand ça va mieux.', 'Garder les décors', () => { E.garde = true; E.allege = false; this.allegerTel(false); }); } }
    else if (E.allege) { E.bon = f >= voulu - 2 ? E.bon + dt : 0; if (E.bon > 60) { E.allege = false; this.allegerTel(false); } }
  }
  private allegerTel(allege: boolean) {
    const voulu = allege || this.telEco.batterie ? 'normale' : this.reglages.resolution;
    if (modeDensite() !== voulu) { reglerDensite(voulu); this.game.scale.refresh(); }
  }
  private bandeauTel(titre: string, texte: string, bouton: string, action: () => void) {
    this.telBandeau?.remove();
    const d = this.telBandeau = document.createElement('div'); d.className = 'tel-bandeau';
    d.innerHTML = `<div><b>${titre}</b><small>${texte}</small></div><button type="button">${bouton}</button>`;
    d.querySelector('button')!.addEventListener('click', () => { d.remove(); action(); });
    d.addEventListener('pointerdown', ev => ev.stopPropagation());
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 9000);
  }
  /** Écran du bas de l'AYN Thor (« Console : » 9A) : la page diablofus.com/#compagnon lit le perso et ouvre les fenêtres. */
  private brancherEcranDuBas() {
    const neufs = new Map<number, number>();   // butin récent (4C) : objets apparus depuis que l'écran du bas regarde, 3 min
    let connus: Set<number> | null = null;
    const jeu = () => !this.vitrine && this.sys.isActive();
    brancherCompagnon({
      etat: () => {
        if (!jeu()) return null;
        const i = interactionProche(this.world, this.world.player), d = i ? decrireInteraction(this.world, i) : null;   // 1E : bouton en bas
        return { ...etatBas(this.world, this.perso?.nom ?? this.world.player.cls.name, this.perso?.sexe ?? 'm'), inter: d?.texte ?? null,
          combat: combatBas(this.world, this.manCible ?? this.hud.cibleId), raccourcis: raccourcisBas(this.world), groupe: groupeBas(this.world), fps: Math.round(this.game.loop.actualFps),
          son: { musique: this.reglages.volMusique, effets: this.reglages.volEffets, muet: this.reglages.muet }, menus: this.menusBas() };
      },
      carte: () => jeu() ? carteBas(this.world, k => interactionProche(this.world, this.world.player)?.k === k) : null,
      sac: () => {
        if (!jeu()) return null;
        const t = this.world.time, uids = this.world.player.bag.map(it => it.uid);
        if (connus) for (const u of uids) if (!connus.has(u)) neufs.set(u, t);
        connus = new Set(uids);
        for (const [u, t0] of neufs) if (t - t0 > 180) neufs.delete(u);
        return sacBas(this.world, new Set(neufs.keys()));
      },
      quetes: () => jeu() ? quetesBas(this.world) : null,
      infos: () => {
        const c = this.game.canvas, r = this.reglages, l = this.game.loop;
        return [`Image du jeu : ${c.width}×${c.height} px (résolution ${r.resolution}), limite ${r.fps || 'aucune'}, écran demandé à ${r.hzEcran === '60' ? '60 Hz' : 'sa fréquence la plus haute'}, zone ${this.world.area?.name ?? this.world.zone.name}`,
          `Monstres : ${this.world.monsters.length} dans la zone, ${this.views.size} affichés · perso : ${this.vivant?.reste ?? 0} images à préparer · ${Math.round(l.actualFps)} images/s (compteur du jeu)`];
      },
      // « Interfaces Thor : » 4C+4D : le tchat et le journal de la partie (butin, combats, quêtes)
      tchat: () => jeu() ? { enLigne: this.chatEnLigne, l: EnLigne.messages.slice(-60).map(m => ({ h: ligneTchat(m), j: m.canal === 'infos', c: m.canal === 'infos' ? COULEUR_INFO[m.sorte ?? 'serveur'] : undefined })) } : null,
      fiche: (uid, porte) => {
        const p = this.world.player, it = porte ? Object.values(p.equipment).find(x => x?.uid === uid) : p.bag.find(x => x.uid === uid);
        return it && this.windows ? this.windows.ficheObjet(it, porte) : '';
      },
      // fenêtres montrées en bas : toutes, sauf celles qui ont leur onglet (sac, quêtes) et celles qui restent en haut
      fenetre: () => {
        const w = this.windows, m = w?.ouverte;
        return w?.fenetre && m && !['inv', 'quetes', 'menu', 'opt', 'guide'].includes(m) ? { el: w.fenetre, mode: m } : null;
      },
      action: a => {
        if (a === 'recharger') { if (!this.vitrine) this.sauver(); location.reload(); return; }
        if (!jeu()) return;
        if (a === 'potion') this.action('potion', true);
        else if (a === 'carte') ongletBas('carte');
        else if (a === 'inv') ongletBas('sac');
        else if (a === 'quetes') ongletBas('quetes');
        else if (a === 'fermer') this.fermerOuvert();
        else if (a === 'opt' || a === 'menu' || a === 'guide') { if (this.carte?.ouverte) this.carte.fermer(); this.windows?.toggle(a); if (this.windows?.ouverte === a) this.hud.toast(`${a === 'opt' ? 'Options' : a === 'guide' ? 'Guide' : 'Menu'} : sur l'écran du haut`); }
        else if (a === 'sorts' || a === 'car' || a === 'job' || a === 'succes' || this.menusBas().some(m => m[0] === a)) { if (this.carte?.ouverte) this.carte.fermer(); this.windows?.toggle(a); }
      },
      ordre: o => {
        if (!jeu()) return;
        const p = this.world.player;
        if (o.k === 'equiper') { if (!p.equip(o.uid)) this.hud.toast('Impossible d\'équiper cet objet'); }
        else if (o.k === 'retirer') p.unequip(o.slot as EquipSlot);
        else if (o.k === 'cadenas') this.world.cadenas(o.uid);
        else if (o.k === 'defaire') { if (!rangAbo(p.abo) || !this.world.briserObjet(o.uid)) this.hud.toast('Impossible de défaire cet objet'); }
        else if (o.k === 'fleche') {
          const q = depuisPlan(this.world, o.x, o.y);
          if (q) void this.carte?.suivrePoint(q.x, q.y, 'Écran du bas').then(ok => this.hud.toast(ok ? 'La flèche te guide' : 'Pas de carte du monde ici'));
        } else if (o.k === 'zaap') this.allerAuZaap(o.i);   // 4A : de loin, on marche jusqu'au Zaap le plus proche, puis le voyage
        else if (o.k === 'raccourci') {   // 2A
          if (o.id === 'havresac') this.havreSacDemande = true;
          else if (o.id === 'zaap') this.allerAuZaap(-1);
          else if (o.id === p.ceinture) this.boisson = true;
          else this.consommer(o.id);
        } else if (o.k === 'allie') {   // 5A : les sorts de l'Eniripsa partent sur ce joueur pendant 6 s
          const q = this.world.players.find(x => x.id === o.id);
          if (q && p.cls.eniripsa) { this.allieVise = { id: o.id, jusque: this.world.time + 6 }; this.hud.toast(`Tes sorts visent ${q.nom ?? 'ton allié'}`); }
          else if (q) this.hud.toast(`${q.nom ?? 'Allié'} : ${Math.ceil(q.hp)} / ${q.maxHp} PV`);
        }
        else if (o.k === 'dire') this.chat?.dire(o.texte.slice(0, 200));
        else if (o.k === 'volume') {   // « Confort 2 : » 7A
          const r = this.reglages, k = (x: number) => Math.max(0, Math.min(1, x));
          if (typeof o.musique === 'number') r.volMusique = k(o.musique);
          if (typeof o.effets === 'number') { r.volEffets = k(o.effets); r.volMonstres = k(o.effets * 0.7); }
          if (typeof o.muet === 'boolean') r.muet = o.muet;
          sauverReglages(r); this.appliquerSon();
        }
        else if (o.k === 'interagir') { const i = interactionProche(this.world, p); if (i) this.interagir(i); }
        this.windows?.refresh();
      },
      annonce: t => this.hud.toast(t),
    });
  }
  /** Confort Thor : chaque image, A maintenu, sa bulle, le cercle de la cible, le ramassage en marchant, la roue, L3 maintenu. */
  private confortManette() {
    const actif = (manetteActive() || !!this.tactile) && !this.vitrine && this.sys.isActive(), t = performance.now() / 1000, p = this.world.player;
    const ui = !!(this.windows?.open || this.carte?.ouverte || this.dialogueView?.ouvert || this.dialogueView?.menuOuvert || this.menuStart?.ouvert);
    const i = actif && !ui ? this.interactionA() : null;
    const a = this.aAppui, prog = a && !a.fait ? Math.min(1, (t - a.t) / A_LONG) : 0;
    if (a && !a.fait && prog >= 1) { a.fait = true; if (i) { this.manAttaque = false; this.pressed = null; this.interagir(i); } }
    const g = this.marquesManette ??= (() => { const o = this.add.graphics().setDepth(1e6); this.cameras.getCamera('mini')?.ignore(o); this.events.once('shutdown', () => { o.destroy(); this.marquesManette = null; }); return o; })();
    g.clear();
    // 1B : bulle au-dessus de ce que A maintenu va prendre (rien en combat : A frappe)
    const d = i && !this.tactile ? decrireInteraction(this.world, i) : null, k = densite() / this.cameras.main.zoom;   // au doigt : le bouton Attaque dit ce qu'il fait (15A)
    if (this.tactile && actif) anneauVie(g, p);   // « Jeu au doigt : » 9A
    if (d) {
      const b = this.bulleA ??= (() => { const o = this.add.text(0, 0, '', { fontFamily: 'Lexend, sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#f4efe0', backgroundColor: '#0b0910e6', padding: { x: 9, y: 5 }, align: 'center' })
        .setOrigin(0.5, 1).setDepth(1e6 + 1); this.cameras.getCamera('mini')?.ignore(o); this.events.once('shutdown', () => { o.destroy(); this.bulleA = null; }); return o; })();
      const s = ISO.toScreen(d.x, d.y);
      const cmp = i?.k === 'drop' ? comparerAuSol(this.world, i.id) : null;   // « Idées Thor : » 3A
      b.setText(cmp ? `Maintiens A · ${d.texte}\n${cmp}` : `Maintiens A · ${d.texte}`).setPosition(s.x, s.y - 90).setScale(k).setVisible(true);
      if (prog > 0) { g.fillStyle(0xd3f46f, 1); g.fillRect(b.x - b.displayWidth / 2, b.y + 1 * k, b.displayWidth * prog, 4 * k); }
    } else this.bulleA?.setVisible(false);
    // 3A : cercle rouge sous la cible de l'auto-visée
    const m = actif && this.manCible != null ? this.world.monsters.find(x => x.id === this.manCible && !x.dead) : null;
    if (m) { const s = ISO.toScreen(m.x, m.y), r = 34 * (m.def.boss ? 1.8 : m.def.elite ? 1.3 : 1); g.lineStyle(3, 0xff3b30, 0.9); g.strokeEllipse(s.x, s.y, r * 2, r); }
    // 2A : le butin au-dessus du filtre se ramasse en marchant dessus
    if (actif && !ui) for (const dr of this.world.drops) {
      if (dr.t < 0 || !dr.item || !this.world.shown(dr) || Math.hypot(dr.x - p.x, dr.y - p.y) > 48 * 0.9 || t - (this.ramasseT.get(dr.uid) ?? -9) < 2) continue;
      this.ramasseT.set(dr.uid, t); this.pickClick = dr.uid; break;
    }
    // 7A : ↓ maintenue = roue des consommables ; 6A : L3 maintenu = Havre-Sac
    if (this.basAppui != null && !this.roue.ouverte && t - this.basAppui >= 0.35 && actif) this.roue.ouvrir(p);
    if (this.roue.ouverte) { if (!actif) this.roue.fermer(); else this.roue.viser(this.manG); }
    if (this.l3Appui != null && this.l3Appui >= 0 && t - this.l3Appui >= 0.6) { this.l3Appui = -1; this.marcheAuto = false; this.havreSacDemande = true; }
  }
  /** « Idées Thor : » 4A : Zaap touché sur la carte du bas. Près d'un Zaap : le voyage ; sinon on marche jusqu'au plus proche,
   *  puis on part vers celui choisi (i = -1 : seulement ouvrir la liste en arrivant). */
  private allerAuZaap(i: number) {
    const w = this.world, p = w.player;
    if (w.zaapProche() || this.windows?.ouverte === 'zaap') { if (i >= 0) this.zaapChoix = i; else this.zaapClick = w.zaapProche()?.name ?? null; return; }
    const l = w.zaapsIci(); if (!l.length) { this.hud.toast('Pas de Zaap dans cette zone'); return; }
    const z = l.reduce((a, b) => Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a);
    this.zaapClick = z.name; this.zaapApres = i >= 0 ? { i, jusque: w.time + 90 } : null;
    this.hud.toast(`En route vers le Zaap ${z.name}${i >= 0 ? ', puis le voyage' : ''}`);
  }
  /** Chaque image : le voyage qui attend l'arrivée au Zaap (4A), le bilan du donjon (3C). */
  private suivreIdeesThor() {
    const w = this.world, za = this.zaapApres;
    if (za && (w.zaapProche() || this.windows?.ouverte === 'zaap')) { this.zaapChoix = za.i; this.zaapApres = null; }
    else if (za && w.time > za.jusque) this.zaapApres = null;
    if (this.allieVise && w.time > this.allieVise.jusque) this.allieVise = null;
    const ar = w.arene;
    if (!ar) { this.bilan = null; return; }
    if (ar.demarre && !ar.fini && !this.bilan) this.bilan = { objets: [], kamas: 0, kills: w.kills, envoye: false };
    const b = this.bilan;
    if (b && ar.fini && !b.envoye) {
      b.envoye = true;
      const meilleur = b.objets.slice().sort((x, y) => RARITIES.indexOf(y.rarity) - RARITIES.indexOf(x.rarity))[0], dm = meilleur && ITEMS.equipment[meilleur.id];
      const lignes = [`Temps : ${chrono(ar.chrono)}`, `Monstres vaincus : ${w.kills - b.kills}`, `Objets : ${b.objets.length}${b.kamas ? ` · ${b.kamas.toLocaleString('fr-FR')} kamas` : ''}`,
        ...(dm ? [`Meilleur : ${dm.name} (${RARITY_NAMES[meilleur.rarity]})`] : [])];
      bilanBas(`${w.lieu ?? w.zone.name} : terminé`, lignes);
      this.tactile?.recap(`${w.lieu ?? w.zone.name} terminé`, [...lignes, 'Le coffre et le portail t\'attendent à l\'estrade.']);   // « Menus suite » 14A
    }
  }
  /** 7A : boire, manger, lire ce que la roue a choisi (comme le clic droit du sac). */
  private consommer(id: string) {
    if (id === 'potion') { this.potion = true; return; }
    const r = ITEMS.resources[id]; if (!r) return;
    const ok = r.rappel ? this.world.rappel(id) : r.deguisement ? this.world.boire(id) : this.world.utiliser(id);
    if (!ok) this.hud.toast(`${r.name} : pas maintenant`);
    this.windows?.refresh();
  }
  private basculerMarcheAuto() {
    if (this.marcheAuto) { this.marcheAuto = false; this.hud.toast('Marche auto coupée'); return; }
    if (!this.butMarcheAuto()) { this.hud.toast('Aucune flèche à suivre (suis une quête ou pose un drapeau sur la carte)'); return; }
    this.marcheAuto = true; this.hud.toast('Marche auto : bouge le stick pour reprendre la main');
  }
  /** But de la marche auto : le drapeau suivi, sinon le prochain point du trajet de la quête suivie (fin : c'est le but). */
  private butMarcheAuto(): { x: number; y: number; fin: boolean } | null {
    const ds = this.hud.drapeauSuivi; if (ds) return { x: ds.x, y: ds.y, fin: true };
    const it = this.world.quetes?.itineraire(); if (!it) return null;
    const fin = it.pts[it.pts.length - 1];
    return { x: it.x, y: it.y, fin: !fin || (Math.abs(fin.x - it.x) < 1 && Math.abs(fin.y - it.y) < 1) };
  }
  /** 4A : vibrer aux moments forts (gros coup reçu, boss, butin Légendaire ou mieux, coup critique). */
  private vibrerSur(e: SimEvent) {
    if (e.k === 'grosCoup') {   // « Idées Thor : » 8A : le moteur du côté du coup (gauche = fort, droite = léger) vibre plus
      const sx = ISO.toScreen(e.dx ?? 0, e.dy ?? 0).x;
      if (sx < -20) vibrer(1, 0.25, 220); else if (sx > 20) vibrer(0.3, 1, 220); else vibrer(0.9, 0.5, 220);
    }
    else if (e.k === 'bossIntro') vibrer(1, 1, 600);
    else if (e.k === 'loot' && (e.item.rarity === 'legendaire' || e.item.rarity === 'mythique')) vibrer(0.6, 1, 400);
    else if (e.k === 'hit' && e.target === 'monster' && e.crit) { const t = performance.now(); if (t - this.vibreT > 250) { this.vibreT = t; vibrer(0.15, 0.45, 70); } }
  }
  /** Personne d'autre dans la partie (pas de coop ni de monde tenu par le serveur) : le menu Start peut la mettre en pause. */
  private seulEnPartie() { return Coop.etat === 'hors' && !this.miroir && this.world.players.length === 1; }
  /** Écran du bas relié : le sac, les quêtes et la carte s'ouvrent en bas (leur onglet), le haut s'allège (6B). */
  private basRelieAvant = false;
  private suivreEcranDuBas() {
    const relie = compagnonRelie() && !this.vitrine;
    this.hud.basRelie = relie;
    if (relie !== this.basRelieAvant) { this.basRelieAvant = relie; document.documentElement.classList.toggle('bas-relie', relie); }
    if (!relie || this.menuStart?.ouvert) return;   // menu Start : ses onglets restent en haut (sinon le sac partait en bas et le menu se fermait)
    const m = this.windows?.ouverte;
    if (m === 'inv' || m === 'quetes') { this.windows!.close(false); ongletBas(m === 'inv' ? 'sac' : 'quetes'); }
    if (this.carte?.ouverte) { this.carte.fermer(true); ongletBas('carte'); }
  }

  private fermerOuvert(): boolean {
    this.menuStart?.fermer(false);
    if (!(this.windows?.open || this.carte?.ouverte || this.dialogueView?.menuOuvert || this.panneau?.ouvert)) return false;
    this.dialogueView?.fermerMenu(); this.windows?.close(); this.carte?.fermer(); if (this.panneau?.ouvert) this.panneau.basculer();
    return true;
  }

  /** Manette (maquette « Console : ») : la boucle de render/manette.ts envoie ici les boutons et les sticks quand aucune interface n'est ouverte. */
  private brancherManette() {
    this.menuStart = new MenuStart(o => {
      if (o === 'carte') { this.windows?.close(false); if (!this.carte?.ouverte) this.basculerCarte(); return; }
      if (this.carte?.ouverte) this.carte.fermer();
      if (this.windows?.ouverte !== o) this.windows?.toggle(o);
    }, () => { this.windows?.close(); this.carte?.fermer(); }, o => o !== 'carte' || !!this.carte?.dispo);
    const b: BrancheJeu = {
      interface: () => {
        if (!this.sys.isActive() || this.vitrine) return this.windows?.fenetre ?? document.body;
        const ui = (this.dialogueView?.ouvert || this.dialogueView?.menuOuvert ? this.dialogueView.element : null)
          ?? this.windows?.fenetre ?? this.carte?.element ?? null;
        if (!ui && this.menuStart?.ouvert) this.menuStart.fermer(false);   // fenêtre fermée autrement (souris, touche)
        return ui;
      },
      boutonUi: bt => {
        const m = this.menuStart, dv = this.dialogueView;
        // Interfaces Thor 6A : A X Y B choisissent la réponse qui porte leur nom (la croix + A reste possible pour les autres)
        if (dv?.ouvert && !dv.menuOuvert && !this.windows?.open && (bt === BTN.A || bt === BTN.X || bt === BTN.Y || bt === BTN.B) && !focusManette()) {
          if (dv.boutonManette(bt)) return true;
          return bt !== BTN.B;
        }
        // Interfaces Thor 3A : dans le sac, Y = cadenas et LT = défaire sur l'objet visé à la croix
        if ((bt === BTN.Y || bt === BTN.LT) && focusManette()) {
          const uid = elementManette()?.closest<HTMLElement>('[data-uid]')?.dataset.uid;
          if (uid && this.windows?.objetManette(+uid, bt === BTN.Y ? 'cadenas' : 'defaire')) return true;
        }
        if (m?.ouvert && (bt === BTN.LB || bt === BTN.RB)) { m.tourner(bt === BTN.RB ? 1 : -1); return true; }
        if (bt === BTN.START) { if (m?.ouvert) m.fermer(); else this.fermerOuvert(); return true; }
        if (bt === BTN.SELECT) { if (compagnonRelie()) { ongletBas('suivant'); return true; } this.windows?.close(false); this.basculerCarte(); return true; }   // 8A : Select = onglet du bas
        return false;
      },
      retour: () => {
        if (this.dialogueView?.ouvert) { this.dialogueView.touche(-1); return; }
        this.fermerOuvert();
      },
      image: m => this.imageManette(m),
    };
    brancherJeu(b);
    this.events.once('shutdown', () => { this.menuStart?.fermer(false); if (brancheActuelle() === b) brancherJeu(null); });
  }
  private imageManette(m: ImageManette) {
    this.manG = m.gauche; this.manD = m.droite;
    const p = this.world.player, osa = p.bar[Player.INVOC] != null;
    for (const bt of m.appuyes) {
      if (bt === BTN.START) { this.menuStart?.montrer(); continue; }
      if (bt === BTN.RT) { this.manTenues.set(bt, 'CLICD'); this.down('CLICD', p.bar[6]); continue; }   // case « Clic D » de la barre (sort favori)
      if (osa && m.tenu(BTN.LT) && COUCHE_LT[bt]) { this.manTenues.set(bt, COUCHE_LT[bt]); this.action(COUCHE_LT[bt], true); continue; }
      if (bt === BTN.LT && osa) continue;   // Osamodas : LT ne sert que de couche
      if (bt === BTN.A) { this.aAppui = { t: performance.now() / 1000, fait: false }; this.manAttaque = true; this.pressed = 'attaque'; continue; }   // 1D : frappe tout de suite
      if (bt === BTN.BAS) { this.basAppui = performance.now() / 1000; continue; }   // 7A : court = potion, maintenu = roue
      if (bt === BTN.L3) { this.l3Appui = performance.now() / 1000; continue; }   // 6A : court = marche auto, maintenu = Havre-Sac
      if (bt === BTN.SELECT) { this.selAppui = { signal: false }; continue; }   // court : onglet du bas ou carte ; tenu + croix : signal (5B)
      if (this.selAppui && m.tenu(BTN.SELECT) && SIGNAUX[bt]) { this.selAppui.signal = true; this.signal(SIGNAUX[bt]); continue; }
      const a = BOUTONS_JEU[bt];
      if (a) { this.manTenues.set(bt, a); this.action(a, true); }
    }
    for (const bt of m.relaches) {
      if (bt === BTN.SELECT && this.selAppui) {
        const s = this.selAppui; this.selAppui = null;
        if (!s.signal) { if (compagnonRelie()) ongletBas('suivant'); else { this.action('carte', true); this.action('carte', false); } }   // « Écran du bas : » 8A
        continue;
      }
      if (bt === BTN.A) { this.aAppui = null; this.manAttaque = false; if (this.manRecolte) { this.manRecolte = false; this.recolteMaintenu = false; } }
      if (bt === BTN.BAS && this.basAppui != null) {
        this.basAppui = null;
        if (this.roue.ouverte) { const c = this.roue.fermer(); if (c) this.consommer(c.id); } else this.potion = true;
      }
      if (bt === BTN.L3 && this.l3Appui != null) { if (this.l3Appui >= 0) this.basculerMarcheAuto(); this.l3Appui = null; }
      const a = this.manTenues.get(bt);
      if (a) { this.manTenues.delete(bt); if (a === 'CLICD') this.up('CLICD'); else this.action(a, false); }
    }
  }
  /** « Idées Thor : » 5B : signal au groupe (Select maintenu + croix) : bulle au-dessus du perso, et ligne au canal Groupe en ligne. */
  private signal(texte: string) {
    vibrer(0.2, 0.3, 60);
    if (this.chatEnLigne && this.chat) this.chat.dire(`/g ${texte}`);
    else this.hud.toast(`Signal : ${texte}`);
    const p = this.world.player, s = ISO.toScreen(p.x, p.y), k = densite() / this.cameras.main.zoom;
    const t = this.add.text(s.x, s.y - 120, texte, { fontFamily: 'Lexend, sans-serif', fontSize: '17px', fontStyle: 'bold', color: '#ffe27a', backgroundColor: '#0b0910e6', padding: { x: 9, y: 5 } })
      .setOrigin(0.5, 1).setDepth(1e6 + 2).setScale(k);
    this.cameras.getCamera('mini')?.ignore(t);
    this.tweens.add({ targets: t, y: s.y - 150, alpha: 0, delay: 1400, duration: 600, onComplete: () => t.destroy() });
  }
  /** A maintenu (1D) : ce qu'il prendrait. Rien tant qu'un monstre est à 4 cases : en combat, A ne fait que frapper. */
  private interactionA(): Interaction | null {
    const p = this.world.player;
    if (this.world.monsters.some(m => !m.dead && Math.hypot(m.x - p.x, m.y - p.y) < 48 * 4)) return null;
    return interactionProche(this.world, p);
  }
  /** Parler, ramasser, prendre un Zaap ou un portail, utiliser un atelier, récolter (A maintenu, bouton de l'écran du bas). */
  private interagir(i: Interaction) {
    if (i.k === 'pnj') this.talkClick = i.id;
    else if (i.k === 'drop') this.pickClick = i.id;
    else if (i.k === 'zaap') this.zaapClick = i.id;
    else if (i.k === 'portail') this.portailClick = i.id;
    else if (i.k === 'poste') this.posteClick = i.id;
    else { this.recolteClick = i.id; this.recolteMaintenu = true; this.manRecolte = true; }
  }
  /** Entrées de la manette par-dessus celles de la souris : marche au stick, visée au stick droit ou auto-visée, A maintenu. */
  private appliquerManette(input: PlayerInput) {
    const p = this.world.player, g = this.roue.ouverte ? { x: 0, y: 0 } : this.manG, r = this.manD, bouge = !!(g.x || g.y), t = performance.now() / 1000;
    if (bouge) { input.move = dirMonde(g); input.dest = null; input.target = null; }
    // 6A : marche auto vers la flèche (drapeau suivi, sinon prochain point du trajet de la quête) ; le stick reprend la main
    if (this.marcheAuto) {
      const but = bouge ? null : this.butMarcheAuto();
      if (!but) { this.marcheAuto = false; this.hud.toast(bouge ? 'Marche auto coupée' : 'Plus de flèche à suivre'); }
      else if (Math.hypot(but.x - p.x, but.y - p.y) < 48 * 1.2 && but.fin) { this.marcheAuto = false; this.hud.toast('Arrivé !'); }
      else input.dest = { x: but.x, y: but.y };
    }
    // 3B : pichenette du stick droit = cible suivante dans cette direction ; stick tenu = visée libre
    const fl = this.pich.lire(r, t);
    if (fl) { const m = cibleDansDirection(this.world, p, dirMonde(fl), this.manCible); if (m) this.manGardee = m.id; }
    let cible = null;
    if ((r.x || r.y) && this.pich.tenu(t)) { const d = dirMonde(r); input.aim = { x: p.x + d.x * 240, y: p.y + d.y * 240 }; input.castOn = null; this.manCible = null; }
    else {
      cible = cibleAuto(this.world, p, this.manGardee, bouge ? input.move : null, AIDE_VISEE[this.reglages.aideVisee ?? 'normale']);
      this.manCible = cible?.id ?? null;
      if (this.manGardee != null && cible?.id !== this.manGardee) this.manGardee = null;
      if (cible) { input.aim = { x: cible.x, y: cible.y }; input.castOn = input.pressed && input.pressed !== 'attaque' ? cible.id : null; }
      // Interfaces Thor 10A : un sort de zone vise le paquet le plus dense devant soi
      const sid = input.pressed && input.pressed !== 'attaque' ? input.pressed : this.aimId, h = sid ? p.spell(sid)?.hit : undefined;
      const zone = h?.shape === 'point' && h.radius >= 60 ? { portee: h.range, rayon: h.radius } : h?.shape === 'projectile' && (h.explode ?? 0) >= 60 ? { portee: h.range, rayon: h.explode ?? 0 } : null;
      const paquet = cible && zone ? paquetDense(this.world, p, zone.portee, zone.rayon, bouge ? input.move : null) : null;
      if (paquet) { input.aim = paquet; input.castOn = null; }
      else if (cible) { /* cible gardée */ }
      else { const f = bouge ? input.move : { x: Math.cos(p.facing), y: Math.sin(p.facing) }; input.aim = { x: p.x + f.x * 150, y: p.y + f.y * 150 }; }
    }
    // « Jeu au doigt : » 5A : la zone du sort suit le pouce ; 7A : le Bond part dans la direction du joystick
    const tv = this.toucheVisee, vid = this.aimId ?? (input.pressed && input.pressed !== 'attaque' ? input.pressed : null);
    if (this.tactile && tv && vid) {
      const d = dirMonde(tv), n = Math.min(1, Math.hypot(tv.x, tv.y)), h = p.spell(vid)?.hit, portee = h && 'range' in h ? h.range : h && 'length' in h ? h.length : 200;
      input.aim = { x: p.x + d.x * Math.max(48, portee * n), y: p.y + d.y * Math.max(48, portee * n) }; input.castOn = null;
    }
    if (this.tactile && input.pressed && input.pressed === p.bar[7]) {
      const f = bouge ? input.move : { x: Math.cos(p.facing), y: Math.sin(p.facing) };
      input.aim = { x: p.x + f.x * 200, y: p.y + f.y * 200 }; input.castOn = null;
    }
    // 4D (réglage) : attaque auto du monstre à portée quand le pouce ne fait rien
    const auto = this.tactile && this.reglages.telAttaqueAuto && !bouge && !this.manAttaque && cible && Math.hypot(cible.x - p.x, cible.y - p.y) <= p.attackReach() + 24;
    if (this.manAttaque || auto) {
      if (cible && !bouge) input.target = cible.id;
      else input.holdAttack = true;
    }
    this.manAim = input.aim;
  }
  /** Fluidité 8A : au premier monstre tué, une seule fois, l'astuce de l'attaque sur place vers la souris. */
  private astuceAttaque() {
    const CLE = 'diablofus.astuceAttaque';
    try { if (localStorage.getItem(CLE)) return; localStorage.setItem(CLE, '1'); } catch { return; }
    const q = Touches.nomAction('attaqueSouris'), clic = this.reglages.deplacement === 'droit' ? 'clic droit' : 'clic';
    this.hud.toast(`Astuce : ${q ? `${q} maintenue ou ` : ''}Maj + ${clic} = attaquer sur place, vers la souris`, 6000);
  }
  /** Bouton de la souris qui lance le sort de la case « clic » : le droit, ou le gauche si l'on se déplace au clic droit (Réglages 5B). */
  private boutonSort(b: number) { return this.reglages.deplacement === 'droit' ? b === 0 : b === 2; }
  /** Action d'une touche (render/touches.ts) enfoncée ou relâchée. */
  private action(a: string, enfonce: boolean) {
    const p = this.world.player, w = this.windows;
    const sort = /^sort(\d)$/.exec(a), invoc = /^invoc(\d)$/.exec(a);
    if (a === 'attaqueSouris') { this.attaqueSouris = enfonce; if (enfonce) this.pressed = 'attaque'; return; }   // Fluidité 6A
    if (!enfonce) { if (sort || invoc || a === 'deplacement') this.up(a); return; }
    if (sort) {
      const i = +sort[1] - 1;
      // pendant un dialogue, les touches des sorts 1 à 4 choisissent la réponse (Dialogues 3B)
      if (this.dialogueView?.ouvert && i < 4) this.dialogueView.touche(i); else this.down(a, p.bar[i]);
      return;
    }
    // Osamodas (maquette 2A) : les 4 invocations (cases 8 à 11 de la barre) ; touche de la bête déjà sortie et Éveil plein = l'éveiller (5A)
    if (invoc) { this.down(a, p.bar[Player.INVOC + +invoc[1] - 1]); return; }
    switch (a) {
      case 'deplacement': this.down(a, p.bar[7]); break;
      case 'potion': this.potion = true; break;
      case 'boisson': this.boisson = true; break;
      case 'monture': this.montureT = true; break;
      case 'galop': this.galopT = true; break;
      case 'courseQuete': this.courseVoulue = 'quete'; break;
      case 'elevage': w?.toggle('elevage'); break;
      case 'inventaire': w?.toggle('inv'); break;
      case 'caracs': w?.toggle('car'); break;
      case 'sorts': w?.toggle('sorts'); break;
      case 'metiers': w?.toggle('job'); break;
      case 'bestiaire': w?.toggle('bestiaire'); break;
      case 'succes': if (this.world.quetes) w?.toggle('succes'); break;
      case 'campagne': if (this.world.quetes?.campagneOuverte) w?.toggle('campagne'); break;
      case 'dofus': if (p.v03) w?.toggle('dofus'); break;
      case 'guide': w?.toggle('guide'); break;
      case 'social': w?.toggle('social'); break;
      case 'ladder': w?.toggle('ladder'); break;
      case 'idoles': if (p.v06) w?.toggle('idoles'); break;   // 0.6 (17-18)
      case 'chat': this.chat?.ouvrir(); break;
      case 'options': w?.toggle('opt'); break;
      case 'boutique': w?.toggle('boutique'); break;   // « Boutique : » 9A
      case 'hdv': if (this.world.opts.hdv) w?.toggle('hdv'); break;   // « HDV : » 1D
      case 'carte': this.basculerCarte(); break;   // M, comme dans Dofus (maquette 0.2, 18A)
      case 'carteTab': if (this.carte?.dispo && !this.carte.ouverte) this.carte.basculerSurimpression(); break;   // 11B : carte en surimpression
      case 'havresac': this.havreSacDemande = true; break;
      case 'deco': if (this.decoPanneau) this.decoPanneau.basculer(); else if (this.world.dansHavreSac) this.hud.toast('La déco du Havre-Sac arrive avec la 0.6'); break;
      case 'coffre': if (p.cls.coffre) w?.toggle('tresor'); else if (p.cls.poker || p.cls.sadida || p.cls.sram) this.coffreDemande = true; break;   // Enutrof (interface du coffre 2C) : la fenêtre du coffre ; Écaflip : Joue la Main
      case 'muet': this.basculerMuet(); break;
      case 'impact':
        this.fx.juice = !this.fx.juice;
        this.hud.toast(this.fx.juice ? 'Effets d\'impact : ACTIVÉS' : 'Effets d\'impact : DÉSACTIVÉS (compare !)');
        break;
      case 'fps': this.reglages.compteurFps = !this.reglages.compteurFps; sauverReglages(this.reglages); break;
    }
  }

  /** Touche de sort enfoncée (maquette Aperçu, 1A/1B/1C selon les Réglages) : maintenir pour voir l'aperçu, relâcher pour lancer ;
   *  ou lancer tout de suite (Alt maintenu : aperçu) ; ou viser comme Dofus (la touche arme le sort, clic gauche pour lancer). */
  private down(key: string, id: SkillId | null) {
    if (!id) return;
    const mode = this.reglages.lancer;
    if (this.keys.ALT.isDown && this.world.player.cls.eniripsa) { this.pressed = id; this.aimId = null; this.aimKey = null; return; }   // Eniripsa 3C : Alt + touche = sur soi
    if (mode === 'immediat' && !this.keys.ALT.isDown) { this.pressed = id; return; }
    if (mode === 'dofus' && key !== 'deplacement') { if (this.aimId === id) { this.pressed = id; this.aimId = null; } else { this.aimId = id; this.aimKey = null; } return; }
    this.aimId = id; this.aimKey = key;
  }
  private up(key: string) {
    if (this.aimKey !== key || !this.aimId) return;
    this.pressed = this.aimId; this.aimId = null; this.aimKey = null;
  }

  private readInput(): PlayerInput {
    const ptr = this.input.activePointer, wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const aim = ISO.toWorld(wp.x, wp.y), held = this.holding && (this.reglages.deplacement === 'droit' ? ptr.rightButtonDown() : ptr.leftButtonDown()) && !this.uiClick;
    const input: PlayerInput = { move: { x: 0, y: 0 }, aim, pressed: this.pressed, potion: this.potion, boisson: this.boisson, monture: this.montureT, galop: this.galopT, course: this.courseVoulue,
      holdAttack: (held && this.clickMode === 'place') || this.attaqueSouris, pickup: this.pickClick, approach: this.reglages.approche,
      castOn: null };
    // un sort lancé sur un monstre vise le monstre (comme l'aperçu), pas le sol derrière son sprite
    const vise = this.pressed ? this.monsterUnder(ptr) : null;
    if (vise && !vise.dead) { input.castOn = vise.id; input.aim = { x: vise.x, y: vise.y }; }
    // Eniripsa : Alt maintenu = le Mot part sur soi (3C) ; curseur sur le portrait d'un allié = sur lui (3D)
    const moi = this.world.player;
    if (this.pressed && moi.cls.eniripsa) {
      const id = this.keys.ALT.isDown ? moi.id : this.hud.joueurPortrait(ptr.x, ptr.y), q = id == null ? null : this.world.players.find(o => o.id === id);
      if (q) { input.castOn = null; input.aim = { x: q.x, y: q.y }; }
    }
    this.pickClick = null;
    if (this.ordreMeute != null) { input.meute = this.ordreMeute; this.ordreMeute = null; }
    if (this.carteGeste) { input.carte = this.carteGeste; this.carteGeste = null; }
    if (this.havreSacDemande) { input.havreSac = true; this.havreSacDemande = false; }
    if (this.coffreDemande) { input.coffre = true; this.coffreDemande = false; }
    if (this.zaapChoix != null) { input.zaap = this.zaapChoix; this.zaapChoix = null; }
    if (this.cmdTest.length) { input.test = this.cmdTest; this.cmdTest = []; }
    const dv = this.dialogueView;
    if (dv) { input.reponse = dv.reponse; dv.reponse = null; if (dv.menuTalk) { this.talkClick = dv.menuTalk; dv.menuTalk = null; } }
    const np = this.talkClick && this.world.quetes?.pnj(this.talkClick);
    if (np) { input.talk = this.talkClick; input.dest = { x: np.x, y: np.y }; this.clickMode = null; }
    this.talkClick = null;
    // Zaap du Bastion ou arche du Havre-Sac : on marche vers son dessin, la fenêtre s'ouvre devant (World.updateArche)
    const zr = this.world.zaapRefuge(), refuge = !!zr && this.zaapClick === zr.name;
    const zq = this.zaapClick ? refuge ? { x: zr!.x, y: zr!.y } : this.world.devantZaap(this.zaapClick) : null;
    if (zq) { if (!refuge) input.versZaap = this.zaapClick; input.dest = zq; this.clickMode = null; }
    this.zaapClick = null;
    // portail dessiné : on marche jusqu'à sa case ; World le passe en y arrivant (fondu, puis l'autre zone)
    const pc = this.portailClick && this.world.portes.find(o => o.dessin && o.nom === this.portailClick);
    if (pc) { input.dest = { x: pc.ends[0].x, y: pc.ends[0].y }; input.versPortail = pc.nom; this.clickMode = null; }
    this.portailClick = null;
    if (this.recolteMaintenu && !this.input.activePointer.leftButtonDown() && !this.manRecolte) this.recolteMaintenu = false;
    input.recolteTenue = this.recolteMaintenu;
    const ar = this.recolteClick != null ? this.world.approcheRecolte(this.recolteClick) : null;
    if (ar) { input.recolte = this.recolteClick; input.dest = ar; this.clickMode = null; }
    this.recolteClick = null;
    const ap = this.posteClick != null ? this.world.approchePoste(this.posteClick) : null;
    if (ap) { input.atelier = this.posteClick; input.dest = ap; this.clickMode = null; }
    this.posteClick = null;
    if (held && this.clickMode === 'ground') input.dest = aim;
    if (held && this.clickMode === 'target' && this.clickTarget != null) input.target = this.clickTarget;
    // clic bref sur un monstre : on garde la cible jusqu'au premier coup (le perso continue de s'approcher)
    if (!held && this.clickMode === 'target' && this.clickTarget != null) { input.target = this.clickTarget; this.clickTarget = null; }
    // clic bref sur le sol : une seule destination
    if (!held && this.clickMode === 'ground' && this.clickDest) { input.dest = aim; }
    this.clickDest = held && this.clickMode === 'ground';
    if (manetteActive() || this.tactile) this.appliquerManette(input); else this.manAim = null;
    // « Idées Thor : » 5A : allié touché sur l'écran du bas, les sorts de l'Eniripsa partent sur lui
    const av = this.allieVise && input.pressed && input.pressed !== 'attaque' && moi.cls.eniripsa ? this.world.players.find(o => o.id === this.allieVise!.id && !o.dead) : null;
    if (av) { input.castOn = null; input.aim = { x: av.x, y: av.y }; }
    this.pressed = null; this.potion = false; this.boisson = false; this.montureT = false; this.galopT = false; this.courseVoulue = null;
    // curseur : une épée sur un monstre
    const surPnj = this.questView?.pnjUnder(ptr, this.cameras.main) ?? null;
    if (this.questView) this.questView.survole = surPnj;
    this.dialogueView?.survol(surPnj, ptr);
    const monstre = this.monsterUnder(ptr), porte = !monstre && !surPnj ? this.porteSurvol(aim) : false;
    const zaap = !monstre && !surPnj && !porte && this.zaapSurvol(ptr);
    const portail = !monstre && !surPnj && !porte && !zaap && this.portailSurvol(ptr);
    if (!porte) this.porteLabel?.setVisible(false);
    if (!porte && !portail) this.worldView?.contour(null);
    this.game.canvas.style.cursor = monstre ? 'crosshair' : surPnj || zaap ? 'pointer' : porte || portail ? CURSEUR_PORTE : this.atelierView?.curseur() ?? this.recolteView?.curseur() ?? 'default';
    return input;
  }

  private secCommande = -1;
  /** Coop, chez l'invité : la partie tourne chez l'hôte, cette scène recopie ses instantanés et lui envoie les entrées. */
  private miroir = false;
  private passantsEnLigne: PassantsEnLigne | null = null;
  private chat: ChatVue | null = null;
  private bullesChat: BullesChat | null = null;
  private updateMiroir(dt: number) {
    this.acc += dt;
    if (this.acc >= ZoneScene.STEP) { this.acc %= ZoneScene.STEP; Coop.entree(this.readInput(), performance.now()); }
    // une erreur ne doit pas figer l'invité : on la note et on redemande tout à l'hôte (le miroir repart de zéro)
    try {
      for (const s of Coop.prendre()) this.world.rejouer(appliquerInstantane(this.world, s, true));
      lisserMiroir(this.world, dt);   // les autres joueurs et les monstres glissent entre deux instantanés
      this.consumeEvents();
      this.hitstop = 0;
      this.render();
    } catch (e) {
      console.error('coop (invité)', e);
      Coop.toutRedemander();
    }
  }
  private static readonly DIAG = typeof location !== 'undefined' && location.hash.includes('diag');
  update(_: number, deltaMs: number) {
    const t0 = performance.now();
    Mesure.actif = compagnonRelie() || ZoneScene.DIAG;   // « Fluidité Thor : » 1A : la mesure tourne quand quelqu'un la lit
    Mesure.debut('bas');
    tickCompagnon(); this.suivreEcranDuBas(); this.confortManette(); this.suivreIdeesThor(); this.suivreTactile();
    Mesure.fin('bas');
    if (!this.vitrine && !this.repriseVue && performance.now() - this.debutScene > 20_000 && !document.hidden) { this.repriseVue = true; noterReprise(null); }   // 8A : la partie a bien repris
    const enConsole = suivreModeConsole();
    if (enConsole !== this.consoleAvant) { const premier = this.consoleAvant === undefined; this.consoleAvant = enConsole; if (!premier) this.appliquerReglages(); }   // 5A : l'échelle console suit
    if (enConsole && !(this.reglages.presetThor && this.reglages.presetThor2) && this.reglageThor()) {   // manette branchée après le lancement
      this.appliquerReglages(); this.updateAmbiance(true); this.windows?.refresh();
      this.hud.toast('Réglage « Thor » appliqué : résolution Équilibrée, images au rythme de l\'écran, particules coupées (Options › Graphismes)', 3500);
    }
    this.updateJeu(deltaMs);
    // Fluidité 5B : images et saccades par zone (pas en vitrine ni sous le rideau d'un voyage)
    if (!this.vitrine && !this.worldView?.presse) ZoneScene.mesure.noter(this.world.area?.name ?? this.world.zone.name, deltaMs);
    // Panneau test 4D, 4E : compteur de fluidité et case sous la souris
    const pt = this.panneau;
    if (pt) {
      this.msMoyen += (performance.now() - t0 - this.msMoyen) * 0.05;
      this.calques ??= new CalquesTest(this);
      this.calques.dessiner(this.world, pt.calques);
      pt.majPerf(pt.calques.perf || pt.calques.coords ? this.texteDebug(pt) : null);
    }
  }
  /** « Archis : » 2A : un archimonstre en vie sur la carte où l'on est, pas encore annoncé : son et petit bandeau (une fois par archimonstre). */
  private archisAnnonces = new Set<number>();
  private guetteArchi = 0;
  private guetterArchis(dt: number) {
    if ((this.guetteArchi -= dt) > 0 || this.vitrine) return;
    this.guetteArchi = 0.4;
    const w = this.world, wg = w.worldGrid, p = w.player, ici = wg?.mapAt(p.x, p.y)?.tag;
    for (const m of w.monsters) {
      if (m.dead || !m.def.archiDe || this.archisAnnonces.has(m.id)) continue;
      if (wg ? wg.mapAt(m.x, m.y)?.tag !== ici : Math.hypot(m.x - p.x, m.y - p.y) > 900) continue;
      this.archisAnnonces.add(m.id);
      const deja = p.ames.includes(m.type);
      this.hud.plaque(`Archimonstre : ${m.def.name}\n${deja ? 'Âme déjà capturée' : p.resources[ARCHI.pierre] > 0 ? 'Bats-le pour capturer son âme' : 'Il te faut une Petite pierre d\'âme'}`);
      Son.jouer(MANIFESTE.ui.checkpoint, 'interface', { vol: 0.8, vitesse: 0.8, cle: 'archi', ecart: 2 });
      const cri = MANIFESTE.monstres[m.type]?.attaque;
      if (cri?.length) Son.jouer(Son.auHasard(cri), 'effets', { vol: 0.7, cle: 'archiCri', ecart: 2, monstre: true, type: m.type });
    }
  }
  /** Temps de calcul moyen d'une image (ms), pour le compteur de fluidité de la partie de test. */
  private msMoyen = 0;
  private calques: CalquesTest | null = null;
  private texteDebug(pt: PanneauTest): string {
    const w = this.world, l: string[] = [];
    if (pt.calques.perf) {
      const vivants = w.monsters.filter(m => !m.dead), dort = vivants.filter(m => w.zone.open && m.state === 'idle' && w.players.every(q => Math.abs(m.x - q.x) + Math.abs(m.y - q.y) > World.SOMMEIL)).length;
      l.push(`${Math.round(this.game.loop.actualFps)} FPS · ${this.msMoyen.toFixed(1).replace('.', ',')} ms de calcul par image`);
      l.push(`${vivants.length} monstres (${vivants.length - dort} actifs, ${dort} endormis) · ${w.projectiles.length} projectiles · ${w.betes.filter(b => !b.dead).length} bêtes`);
      if (pt.pause || pt.vitesse !== 1) l.push(pt.pause ? 'EN PAUSE (F2 : reprendre, F3 : image suivante)' : `Vitesse ×${String(pt.vitesse).replace('.', ',')}`);
    }
    if (pt.calques.coords) l.push(this.caseSouris() ?? 'Souris hors de la carte');
    return l.join('\n');
  }
  /** Carte et case sous la souris (4E). */
  /** Case de la carte du Havre-Sac sous ce pointeur (mode déco), -1 hors carte. */
  private caseDeco(ptr: Phaser.Input.Pointer): number {
    const wg = this.world.worldGrid, wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, q = ISO.toWorld(wp.x, wp.y);
    const c = wg?.caseLocale(wg.cellAtWorld(q.x, q.y));
    return c && c.tag === this.world.deco?.tag ? c.c : -1;
  }
  private caseSouris(): string | null {
    const wg = this.world.worldGrid, ptr = this.input.activePointer, wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, q = ISO.toWorld(wp.x, wp.y);
    const c = wg?.caseLocale(wg.cellAtWorld(q.x, q.y));
    if (!c) return null;
    return `Carte [${c.x},${c.y}] · ${c.tag} · case ${c.c}${wg!.walkable(q.x, q.y) ? '' : ' (bloquée)'}`;
  }
  private updateJeu(deltaMs: number) {
    // Panneau test 5A-5C : pause (le jeu attend, sauf une image demandée), ralenti, accéléré
    // Confort Thor 5A : le menu Start met la partie en pause quand on joue seul
    const pt = this.panneau, pauseStart = !!this.menuStart?.ouvert && this.seulEnPartie(), echelle = pauseStart ? 0 : pt ? (pt.pause ? 0 : pt.vitesse) : 1;
    if (this.anims.globalTimeScale !== echelle || this.tweens.timeScale !== echelle) { this.anims.globalTimeScale = echelle; this.tweens.timeScale = echelle; }
    if (pt?.pause && (pt.pasDemande || this.cmdTest.length)) { pt.pasDemande = false; this.acc += ZoneScene.STEP; }   // une image (ou un ordre du panneau)
    const dt = Math.min(deltaMs / 1000, 0.1) * echelle;
    this.fx.update(dt);
    this.carte?.update();
    this.majMarquesCarte();
    this.guetterArchis(dt);
    // fenêtre d'un Zaap du monde : elle se ferme si l'on s'en éloigne
    if (this.windows?.ouverte === 'zaap' && !this.world.dansRefuge && !this.world.zaapProche() && !this.world.zaapDepart) this.windows.close(false);
    // commande chez Malek (Forgemagie UI 9E) : compte à rebours de la fenêtre, une fois par seconde
    const cmd = this.world.player.commandeFM;
    if (cmd && !cmd.prete && Math.ceil(cmd.reste) !== this.secCommande) { this.secCommande = Math.ceil(cmd.reste); this.windows?.majForge(); }
    if (this.vitrine) this.updateVitrine(dt);
    else if (this.essai) {
      const e = this.essai; e.t += dt;
      if (e.t - dt <= 3 && e.t > 3) this.hud.banner(`Essai : ${ZoneScene.ESSAI} secondes\nÉchap pour revenir à la création`, 2500);
      if (!e.averti && e.t >= ZoneScene.ESSAI - 10) { e.averti = true; this.hud.toast('Plus que 10 secondes d\'essai'); }
      if (e.t >= ZoneScene.ESSAI) { this.essai = null; this.game.events.emit('accueil', 'creation'); return; }
    }
    else if (this.perso || this.test) {
      if (this.perso) this.perso.temps += dt;
      if ((this.sauveT += dt) >= 5) { this.sauveT = 0; this.sauver(); }
    }
    // GEL D'IMAGE : la simulation s'arrête, l'affichage continue (tremblement, chiffres)
    if (this.depart) { this.render(); return; }   // fondu vers une autre zone : plus rien ne bouge
    if (this.miroir) { this.updateMiroir(dt); return; }
    if (this.hitstop > 0) { this.hitstop -= dt; this.render(); return; }
    // ARRIVÉE : écran noir tant que les cartes ne sont pas posées, la partie attend (pas de coup reçu dans le noir)
    if (this.rideau?.etat === 'attente') { this.acc = 0; this.render(); return; }
    // « Menus téléphone : » 2B : au doigt, en solo, un menu ouvert met la partie en pause (en groupe, elle continue)
    if (this.tactile && this.world.players.length === 1 && Coop.nbJoueurs <= 1 && !Coop.invite && (this.windows?.open || this.carte?.ouverte || this.chat?.ecrit || document.activeElement instanceof HTMLInputElement)) { this.acc = 0; this.render(); return; }
    // Pas fixe : même résultat quelle que soit la fréquence de l'écran (indispensable pour la coop)
    this.acc += dt;
    if (this.acc < ZoneScene.STEP) { this.render(); return; }   // écran > 60 Hz : on garde la touche pour le prochain pas
    let input = this.vitrine ? { move: { x: 0, y: 0 }, aim: { x: 0, y: 0 }, pressed: null } as PlayerInput : this.readInput();
    Mesure.debut('sim');
    while (this.acc >= ZoneScene.STEP && this.hitstop <= 0) {
      this.acc -= ZoneScene.STEP;
      // alliés de test (F1) conduits par le jeu, invités de la coop par leurs propres entrées
      const autres = this.world.players.length > 1 ? { ...entreesAllies(this.world), ...(this.groupeIdle ? entreesCompagnons(this.world, ZoneScene.STEP) : {}), ...Coop.entrees() } : undefined;
      const moi = this.world.players[0];   // « Diablofus en ordres » : le pilote joue à la place du clavier
      const libre = { ...NO_INPUT, aim: { x: moi.x, y: moi.y }, test: input.test };   // en ordres et en pause : le perso attend
      this.world.step(ZoneScene.STEP, moi.pilote ? { ...entreesPilote(this.world, moi, ZoneScene.STEP), test: input.test } : this.ordres ? libre : input, autres);
      input = { ...input, pressed: null, potion: false, boisson: false, reponse: null, test: null, havreSac: false, coffre: false, zaap: null };
      this.consumeEvents();
      Coop.apresPas(this.world, ZoneScene.STEP);
      if (this.ordres && (this.ordresT += ZoneScene.STEP) >= 0.5) {
        this.ordresT = 0; this.ordres.maj(); this.idleHud?.maj(); this.idleMenus?.maj();
        // Diablofus Idle : contrats, défis, objectifs et succès du groupe
        if (this.groupeIdle && !this.horsLigne) { for (const n of comptabiliser(this.world, this.groupeIdle, this.bossIdle)) this.hud.toast(`Succès de groupe : ${n}`); this.bossIdle = 0; }
      }
    }
    Mesure.fin('sim');
    if (this.hitstop > 0) this.acc = 0;
    this.render();
  }

  /** Canaux du tchat 3B + 3C : dégâts et XP du combat en cours, coups reçus par le joueur de cet écran. */
  private suiviCombat = new SuiviCombat();
  private noterCombat(e: SimEvent) {
    const t = this.world.time;
    if (e.k === 'hit' && e.target === 'monster') this.suiviCombat.coupDonne(t, e.id, e.amount, () => this.world.monsters.find(m => m.id === e.id)?.type);
    else if (e.k === 'xp') this.suiviCombat.xp(t, e.n);
    else if (e.k === 'hit' && e.target === 'player' && Math.hypot(e.x - this.world.player.x, e.y - this.world.player.y) < 8)
      this.suiviCombat.coupRecu({ t, n: e.amount, el: e.element ?? 'neutre', de: e.de, sort: e.nomSort });
  }
  /** « Tchat : » 1A : ce que le tchat garde de la partie (la bulle au centre, elle, s'efface). Canaux (2026-11-15) : butin et journal
   *  vont dans Combat (3A), avec un résumé par combat (3B) et le récap de mort (3C) ; boss du monde, invasions, cawottes dans Événements (4A),
   *  avec « Y aller » (4B). */
  private journalDe(e: SimEvent): [string, SorteInfo?, Pick<MessageChat, 'aller' | 'recap'>?] | null {
    const pl = (n: number, m: string) => `${n} ${m}${n > 1 ? 's' : ''}`;
    switch (e.k) {
      case 'loot': return e.item.rarity === 'commun' ? null : [`Tu as obtenu ${lienObjet(e.item)} (${RARITY_NAMES[e.item.rarity]})${e.item.cadenas ? ' · cadenas posé tout seul' : ''}`, 'butin'];
      case 'dofusGagne': return [`${PORTABLE(e.id)?.nom ?? 'Dofus'} obtenu !`, 'butin'];
      case 'sacQuete': { const it = ITEMS.equipment[e.id]; return it ? [`Sac de quête : ${it.name} (${RARITY_NAMES[e.rarity]})`, 'butin'] : null; }
      case 'capture': return [`${GAME_DATA.monsters[e.monster]?.name ?? 'Archimonstre'} capturé : ${e.ame ? ITEMS.resources[e.ame]?.name ?? 'âme' : 'pierre pleine'}${e.neuf ? ' (nouveau dans le carnet)' : ''}`, 'butin'];
      case 'levelUp': return [`Niveau ${e.level} atteint : +5 points de caractéristiques${e.level === 100 ? ', +1 PA' : ''}${e.level === FAMILIERS_SOURCES.depart.niveau && this.world.familierDeDepartPossible() ? '. L\'Animalerie du Marché (Bastion des Douze) t\'offre un familier : viens le choisir' : ''}`];
      case 'newSpell': return [`Nouveau sort : ${this.world.player.cls.spells[e.id]?.name ?? e.id}`];
      case 'queteDebut': { const q = this.world.quetes?.def(e.id); return q && q.type !== 'tutoriel' ? [`Nouvelle quête : ${q.nom}`] : null; }
      case 'queteFin': { const q = this.world.quetes?.def(e.id); return q && !e.sautee ? [`Quête terminée : ${q.nom}`] : null; }
      case 'queteInfo': return [e.texte];
      case 'succes': { const s = QUETES.succes[e.id]; return s ? [`Succès : ${s.nom} (+${pl(s.points, 'point')})`] : null; }
      case 'zaapDecouvert': return [`Zaap découvert : ${this.nomZaap(e.name)}`];
      case 'lieuDecouvert': return [`Lieu découvert : ${e.nom} (+${e.xp} XP)`];
      case 'metierLevel': return [`${ITEMS.metiers?.[e.metier]?.name ?? 'Métier'} niveau ${e.level}`];
      case 'commande': return e.etat === 'prete' ? ['Malek le Forgemage a fini ta commande : ton objet t\'attend au Bastion des Douze'] : null;
      case 'codex': { const o = POUVOIR_PAR_ID[e.id], c = PC_PAR_ID[e.id]; return [`Codex : ${o ? o.sort : c ? c.nom : LEGENDARY[e.id as keyof typeof LEGENDARY]?.name ?? e.id} enregistré`]; }
      case 'apparence': return [`Apparence débloquée : ${APPARATS.objets[e.id]?.name ?? ITEMS.equipment[e.id]?.name ?? 'objet'}`];
      case 'menagerie': return [`Ménagerie : ${e.nom} (${e.n} familier${e.n > 1 ? 's' : ''})`];
      case 'almanax': return [`Almanax : offrande faite, +${e.pepites} Pépites et « ${e.bonus} » jusqu'à minuit`];
      case 'bagFull': return ['Sac plein : défais des objets chez Kerubim Crépin, au Bastion des Douze'];
      case 'bossDown': return [this.suiviCombat.boss(e.monster, GAME_DATA.monsters[e.monster]?.name ?? 'Boss'), 'combat'];
      case 'forge': return e.issue !== 'echec' && (e.exo || e.over) ? [`Forgemagie : ${e.exo ? 'exo' : 'over'} ${STAT_NAMES[e.stat as Stat] ?? e.stat} passé sur ${e.objet}`] : null;
      case 'massacreFin': return [this.suiviCombat.massacre(e.n), 'combat'];
      case 'playerDeath': {
        const p = this.world.player; if (!p.dead) return null;
        const l = this.suiviCombat.mort(this.world.time), el = elementDominant(l);
        const r = recapMort(l, t => GAME_DATA.monsters[t]?.name ?? 'Monstre', p.stat(`res${nomElement(el)}` as Stat));
        this.derniereMort = { tueur: r.tueur, conseil: r.conseil };
        return [`Tué par ${r.tueur}`, 'combat', { recap: r.html }];
      }
      case 'guerreDebut': return [`Guerre des cawottes : ${e.champ} est attaqué (${e.vagues} vagues)`, 'evenement'];
      case 'siegeDebut': return [`${e.nom} : défends la Pierre du village pendant ${Math.round(e.duree / 60)} min`, 'evenement'];
      case 'siegeFin': return [e.coffre ? `${e.nom} : le village a tenu (${e.pierre} / 100), coffre en ${e.coffre}` : `${e.nom} : le village est tombé`];
      case 'guerreFin': return [e.coffre ? `${e.champ} défendu : ${e.sauvees} / ${e.total} cawottes, +${e.gain} Cawottes` : `${e.champ} ravagé : toutes les cawottes ont été volées`];
      case 'bossMondeAnnonce': { const bm = bossAnnonce(this.world), c = bm && this.world.worldGrid?.mapByTag(bm.carte) ? centreCarte(this.world, bm.carte) : null; return [`Boss du monde : ${e.nom} à ${e.heure}, ${e.lieu}`, 'evenement', c ? { aller: { x: c[0], y: c[1], nom: e.nom } } : undefined]; }
      case 'bossMondeArrive': return [`Boss du monde : ${e.nom} est arrivé, ${e.lieu}`, 'evenement', { aller: { x: e.x, y: e.y, nom: e.nom } }];
      case 'bossMondeVaincu': return [`${e.nom} vaincu : coffre et ${e.pepites} Pépites${e.premier ? `, titre « ${e.titre} »` : ''}`, 'evenement'];
      case 'invasionDebut': { const c = this.world.vivant?.centreSousZone(e.sub); return [`Invasion : ${e.nom}, pendant une heure`, 'evenement', c ? { aller: { x: c.x, y: c.y, nom: `Invasion : ${e.nom}` } } : undefined]; }
      case 'invasionPleine': return [`Invasion de ${e.nom} repoussée : +${e.pepites} Pépites`, 'evenement'];
      default: return null;
    }
  }

  private consumeEvents() {
    for (const e of this.world.drainEvents()) {
      Coop.noter(e);
      if (this.groupeIdle) this.bossIdle += bossMondeDe(e);
      this.idleHud?.evenement(e);
      this.publicArene?.evenement(e);
      if (this.perso?.stats && this.perso.session) noter(e, this.perso.stats, this.perso.session, this.bestiaire, GAME_DATA.monsters, ITEMS.equipment);
      this.fx.handle(e);
      this.hud.handle(e);
      if (this.chat) { this.noterCombat(e); const jn = this.journalDe(e); if (jn) EnLigne.journal(jn[0], jn[1], jn[2]); }
      // Forgemagie v2 9C : le groupe l'apprend
      if (e.k === 'forge' && e.issue !== 'echec' && (e.exo || e.over) && EnLigne.groupe) EnLigne.dire('groupe', `✦ vient de passer un ${e.exo ? 'exo' : 'over'} ${STAT_NAMES[e.stat as Stat] ?? e.stat} sur ${e.objet} !`);
      this.havreSacView?.handle(e);
      if (this.panneau && e.k === 'hit' && e.target === 'monster') this.panneau.noterCoup(e);   // DPS sort par sort, journal (Panneau test 6A, 6B)
      if (this.panneau && e.k === 'hit' && e.target === 'player' && Math.hypot(e.x - this.world.player.x, e.y - this.world.player.y) < 8) this.panneau.noterRecu(e);   // Outil test 8C
      if (this.panneau && (e.k === 'test' || e.k === 'queteDebut' || e.k === 'queteEtape' || e.k === 'queteFin' || e.k === 'lootResource')) this.panneau.rafraichir();
      if (this.panneau && e.k === 'heal' && Math.hypot(e.x - this.world.player.x, e.y - this.world.player.y) < 8) this.panneau.noterSoin(e.amount);
      this.son.handle(e);
      if (e.k === 'kill' && !this.vitrine) this.astuceAttaque();
      if (manetteActive() && !this.vitrine) this.vibrerSur(e);
      const M = GAME_DATA.monsters;
      switch (e.k) {
        case 'impact':
          if (!this.fx.juice) break;
          if (e.hitstop > 0) this.hitstop = Math.max(this.hitstop, e.hitstop);
          if (e.shake > 0) this.cameras.main.shake(e.big ? 220 : 110, e.shake, true);
          break;
        case 'playerHurt': this.hud.hurtFlash(this.fx.juice); break;
        case 'grosCoup': if (this.fx.juice) this.hud.grosCoup(); break;
        // Enutrof (interface du coffre 7D) : le coffre s'ouvre ; au palier Trésor et en surcharge, la caméra tremble et l'écran s'illumine
        case 'tresorOuvert':
          this.chime(e.palier >= 3 ? 'legendaire' : 'epique');
          if (this.fx.juice && e.palier >= 2) { this.cameras.main.shake(e.palier >= 3 ? 320 : 180, e.palier >= 3 ? 0.006 : 0.003, true); if (e.palier >= 3) this.cameras.main.flash(260, 255, 210, 120, true); }
          break;
        // Maquette « Danger » : entrée du boss (7A) et phase Furieux (5A)
        case 'bossIntro': if (!this.world.arene) this.hud.banner(`${M[e.monster].name}\n${this.world.area?.name ?? this.world.zone.name}`, 2200); break;
        case 'furieux': this.hud.banner(`${e.name}\nFurieux !`, 1300, true); break;
        case 'wave':
          this.hud.banner(e.boss ? `Vague ${e.n}\n${M[e.boss].name}` : e.archi ? `Vague ${e.n}\nArchimonstre : ${M[e.archi].name} !` : `Vague ${e.n}`);
          break;
        case 'noResource': this.hud.noResource(e.res); break;
        case 'rechargePrete': this.rechargeSound(); break;
        case 'rageFull': this.rageSound(); this.hud.toast(`${this.world.player.cls.rage.name} au maximum : ton prochain sort est renforcé !`); break;
        case 'bossDown': if (!this.world.arene) this.hud.banner(`${M[e.monster].name} vaincu !`); break;
        // Arène d'un donjon (maquette « Donjons en vagues ») : carte-titre (11A), vagues, paliers du boss (8C), fin (12A, 13A)
        case 'areneDebut': {
          const cle = e.cle ? ITEMS.resources[e.cle]?.name : null;
          this.hud.banner(`${e.nom}\n${e.boss ? `${M[e.boss].name} · ` : ''}${e.vagues} vagues + le boss${e.reprise ? ` · reprise à la vague ${Math.min(e.reprise, e.vagues)}` : cle ? ` · ${cle}` : ''}`, 1500);
          break;
        }
        case 'areneVague':
          if (e.boss) this.hud.banner(`${M[e.boss].name}\narrive !`, 1600, true);
          else this.hud.banner(e.nom ? `Vague ${e.n} / ${e.total}\n${e.nom} en nombre !` : `Vague ${e.n} / ${e.total}`, 900);
          break;
        case 'areneEtage':   // 0.7 (5A) : Koulosse, on descend d'un étage (fondu au noir comme une porte)
          this.cameras.main.fadeIn(600, 0, 0, 0);
          this.hud.banner(`Étage ${e.n} / ${e.total}\nOn descend dans la caverne`, 1100);
          break;
        case 'arenePalier':
          // « Wabbits : 8A » : paliers propres au boss (Cawottes Woyales à casser, Awmuwe Woyale)
          if (e.renforts) this.hud.banner(`${e.name}\nIl plante des ${M[e.renforts]?.name ?? 'renforts'}s : casse-les !`, 1600, true);
          else if (e.awmuwe) this.hud.banner(`${e.name}\nAwmuwe Woyale : abats ses renforts, gare à son rayon !`, 1600, true);
          else this.hud.banner(`${e.name}\nIntouchable : abats ses renforts !`, 1500, true);
          break;
        // « Wabbits : 7C » : le Kiafin court prévenir la garde (n = 0), ou l'a prévenue
        case 'areneAlarme':
          if (e.n) this.hud.banner(`Alarme !\n${e.n} gardes accourent`, 1200, true);
          else this.hud.toast('Un Tiwabbit Kiafin court donner l\'alarme : rattrape-le !');
          break;
        // « Wabbits : 10A-D » : le Wa Wobot (une aide par mécanique, la première fois)
        case 'wobot': {
          const aide = { tampon: 'Un Wobot Tamponneur ! Casse-le avant sa Twansmutation', carapace: 'Mékawapace : tape fort pour briser sa carapace !',
            durcie: 'Carapace pas brisée à temps : ses résistances montent', substitution: 'Reste loin et il prend la place d\'un Tamponneur !', twansmute: '', brisee: '' }[e.quoi];
          if (e.quoi === 'brisee') this.hud.banner('Carapace brisée !\nIl chancelle : frappe !', 1000);
          else if (aide && !this.aidesWobot.has(e.quoi)) { this.aidesWobot.add(e.quoi); this.hud.toast(aide); }
          break;
        }
        case 'bossEpilogue': this.epilogue = e.name; break;
        case 'bossFuite': this.fuite = { suite: e.suite, premier: e.premiers.includes(this.world.player.id), name: e.name }; break;
        case 'areneFin': {
          // « Wabbits : 8B + 9A » : le boss s'est enfui ; la première fois, son trou mène au donjon suivant
          const f = this.fuite, ep = this.epilogue; this.fuite = null; this.epilogue = null; this.aidesWobot.clear();
          if (ep) this.hud.banner(`Le Wobot est cassé !\nLe ${ep} en sort et s'enfuit… on le reverra · ${chrono(e.temps)}${e.record ? ' · record !' : ''}`, 3400);
          else if (f) this.hud.banner(`Le ${f.name} s'enfuit dans son trou !\n${f.premier ? `Saute dedans pour le suivre : ${f.suite}` : 'Le trou se referme derrière lui'} · ${chrono(e.temps)}${e.record ? ' · record !' : ''}`, 3200);
          else this.hud.banner(`${e.nom} terminé !\n${chrono(e.temps)}${e.record ? ' · nouveau record !' : ''} · portail et coffre à l'estrade`, 2600);
          break;
        }
        // Guerre des Cawottes (maquette « Guerre : » 6C, 10A, 10D) : annonce aux joueurs de l'île, vagues, vols, bilan
        case 'guerreDebut': this.hud.banner(`${e.spontanee ? 'Les Wabbits attaquent !' : 'L\'attaque commence !'}\n${e.champ} · ${e.vagues} vagues · ${e.cawottes} cawottes à défendre${e.spontanee ? ' · +50 % de Cawottes' : ''}`, 2200, e.spontanee); break;
        case 'guerreVague': this.hud.banner(`Vague ${e.n} / ${e.total}`, 800); break;
        case 'guerreVol': this.hud.toast(e.fuite ? `Le Kiafin s'est enfui avec une cawotte (${e.reste} restantes)` : `Une cawotte arrachée ! (${e.reste} restantes)`); break;
        case 'guerreFuite': this.hud.toast('Un Tiwabbit Kiafin s\'enfuit avec une cawotte : rattrape-le !'); break;
        // 0.5 « monde vivant » : boss du monde (2D : annoncé 10 min avant), invasions, petits événements
        case 'bossMondeAnnonce': this.hud.banner(`${e.nom}\narrive à ${e.heure} · ${e.lieu}`, 2600); Son.jouer(MANIFESTE.ui.objectif, 'interface', { vol: 0.7 }); break;
        case 'bossMondeArrive': this.hud.banner(`${e.nom}\nest apparu · ${e.lieu}`, 2400, true); Son.jouer(MANIFESTE.ui.objectif, 'interface', { vol: 0.8 }); break;
        case 'bossMondeCombat': this.hud.toast(`${Math.round(e.minuterie / 60)} minutes pour vaincre ${e.nom} !`, 2400); break;
        case 'bossMondePalier': this.hud.banner(`${e.nom}\nappelle sa garde !`, 1600, true); break;
        case 'bossMondeFin': if (e.fin !== 'vaincu') this.hud.toast(e.fin === 'enfui' ? `${e.nom} s'est échappé : le temps est écoulé` : `${e.nom} est reparti : personne n'est venu`, 2600); break;
        case 'bossMondeVaincu':
          this.chime('legendaire'); this.hud.loot(`Coffre de ${e.nom} : +${e.pepites} Pépites`, '#ffd27a');
          if (e.premier) this.hud.banner(`Titre obtenu\n« ${e.titre} »`, 2600);
          this.sauver(); this.windows?.refresh(); break;
        case 'invasionDebut': this.hud.toast(`Invasion : ${e.nom} est envahie pendant ${Math.max(1, Math.round(e.fin / 60))} min`, 2600); break;
        case 'invasionPleine': this.hud.banner(`Invasion repoussée !\n+${e.pepites} Pépites · le coffre d'invasion est apparu`, 2400); Son.jouer(MANIFESTE.ui.objectif, 'interface', { vol: 0.8 }); this.sauver(); break;
        case 'invasionCoffre': this.chime('epique'); this.hud.loot('Coffre d\'invasion ouvert', '#b9a3e8'); this.sauver(); this.windows?.refresh(); break;
        case 'evenementDebut': this.hud.banner(`${e.nom}\n${e.lieu}`, 2000, e.sorte === 'defense'); Son.jouer(MANIFESTE.ui.checkpoint, 'interface', { vol: 0.7 }); break;
        case 'evenementFin': if (e.reussi) { this.hud.banner(e.nom, 1600); this.sauver(); this.windows?.refresh(); } else this.hud.toast(e.nom, 2200); break;
        // Siège des Zoths (0.7, 6A)
        case 'siegeDebut': this.hud.banner(`Les Zoths attaquent !\nTiens la Pierre du village pendant ${Math.round(e.duree / 60)} min`, 2400, true); Son.jouer(MANIFESTE.ui.objectif, 'interface', { vol: 0.8 }); break;
        case 'siegeVague': if (e.n > 1) this.hud.banner(`Vague ${e.n} / ${e.total}`, 800); break;
        case 'siegePierre': if (e.reste <= 30) this.hud.toast(`La Pierre du village faiblit : ${e.reste} / 100`); break;
        case 'siegeFin': {
          const C = { or: 'Coffre en or', argent: 'Coffre en argent', bronze: 'Coffre en bronze' };
          this.hud.banner(e.coffre ? `Le village a tenu !\nPierre ${e.pierre} / 100 · ${C[e.coffre]}` : 'Le village est tombé\nLes Zoths ont brisé la Pierre', 3000, !e.coffre);
          if (e.coffre === 'or') this.chime('epique');
          this.sauver(); this.windows?.refresh();
          break;
        }
        case 'guerreReplantee': this.hud.toast('Kiafin rattrapé : la cawotte est replantée'); break;
        case 'guerreFin': {
          const C = { or: 'Coffre en or', argent: 'Coffre en argent', bronze: 'Coffre en bronze' };
          this.hud.banner(e.coffre ? `${e.champ} défendu !\n${e.sauvees} / ${e.total} cawottes · ${C[e.coffre]} : +${e.gain} Cawottes · ${chrono(e.temps)}${e.record ? ' · record !' : ''}`
            : `${e.champ} ravagé\nToutes les cawottes ont été volées`, 3200, !e.coffre);
          this.windows?.refresh();
          break;
        }
        case 'playerDeath':
          if (this.essai) { this.hud.banner('Essai terminé', 1500); this.time.delayedCall(1500, () => { if (this.essai) { this.essai = null; this.game.events.emit('accueil', 'creation'); } }); }
          else if (this.perso?.hardcore) {
            // Hardcore (choix 10D) : la mort efface le personnage
            this.mortDefinitive = true;
            // Cimetière des héros (Accueil 11A) : une stèle avec le monstre le plus proche au moment de la mort
            const p = this.world.player, pr = this.perso;
            const tueur = this.world.monsters.filter(m => !m.dead).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
            const stele = { cree: pr.cree, nom: pr.nom, classe: pr.classe, sexe: pr.sexe, niveau: p.level, temps: Math.round(pr.temps), lieu: this.world.area?.name ?? pr.lieu, tueur: tueur?.def.name ?? 'Inconnu', date: Date.now() };
            enterrer(stele);
            // Ladder 3B : en ligne, le classement garde sa ligne dans « Tombés en Hardcore »
            CompteEnLigne.tomber(this.slot, { niveau: stele.niveau, lieu: stele.lieu, tueur: stele.tueur });
            supprimerPerso(this.slot);
            this.hud.banner(`${this.perso.nom} est mort\nMode Hardcore : Entrée pour revenir à l'accueil`, 0, true);
          } else if (this.world.guerre?.attaque && !this.world.guerre.attaque.fini && this.world.guerre.surIle().includes(this.world.player)) {
            this.hud.banner(`Vaincu\nRetour au bord du champ dans ${GUERRE.retour} s`, GUERRE.retour * 1000, true);
            this.time.delayedCall(GUERRE.retour * 1000, () => { if (this.world.player.dead && this.world.over) this.world.respawnPlayer(); });
          } else if (this.world.siege?.releve(this.world.player)) {
            this.hud.banner(`Vaincu\nRetour sur la place dans ${GUERRE.retour} s`, GUERRE.retour * 1000, true);
            this.time.delayedCall(GUERRE.retour * 1000, () => { if (this.world.player.dead && this.world.over) this.world.respawnPlayer(); });
          } else if (this.world.zone.open) this.hud.banner(`Vaincu\nEntrée : retour à ${this.world.checkpointName}`, 0, true);
          else this.hud.banner(`Vaincu à la vague ${e.wave}\nEntrée pour recommencer`, 0, true);
          break;
        case 'loot': {
          const d = ITEMS.equipment[e.item.id];
          this.hud.loot(`${d?.name ?? 'Objet'}  ·  ${RARITY_NAMES[e.item.rarity]}`, RARITY_COLORS[e.item.rarity], e.item.uid);
          this.bilan?.objets.push(e.item);   // « Idées Thor : » 3C
          this.windows?.refresh();
          break;
        }
        case 'lootKamas': this.hud.loot(`+${e.n} kamas`, '#f2d36b'); if (this.bilan) this.bilan.kamas += e.n; this.windows?.refresh(); break;
        case 'bagFull': this.hud.toast('Sac plein : défais des objets chez Kerubim Crépin, au Bastion des Douze'); break;
        case 'monsterCast': this.castName(e.id, e.name); break;
        case 'itemDrop': if (this.reglages.alerteButin !== false && (e.rarity === 'epique' || e.rarity === 'legendaire' || e.rarity === 'mythique')) this.chime(e.rarity === 'mythique' && !this.world.player.v03 ? 'legendaire' : e.rarity); break;   // 14C : son du Mythique en 0.3
        // Métiers UI 10C : bannière aux paliers (10, 20, 30…) avec les recettes débloquées, une ligne dans le fil sinon
        case 'metierLevel': {
          const nom = ITEMS.metiers?.[e.metier]?.name ?? 'Métier', neuves = recettesAuNiveau(ITEMS, e.metier, e.level).map(r => ITEMS.resources[r.result]?.name).filter(Boolean);
          if (estPalier(e.level)) this.hud.banner(`${nom} niveau ${e.level} !${neuves.length ? `\n${neuves.length > 1 ? `${neuves.length} nouvelles recettes` : 'Nouvelle recette'} : ${neuves.slice(0, 3).join(', ')}` : ''}`, 2200);
          else this.hud.loot(`${nom} niveau ${e.level}${neuves.length ? ` · nouvelle recette : ${neuves.join(', ')}` : ''}`, '#b9e54b');
          this.windows?.refresh(); break;
        }
        case 'atelier': this.windows?.artisanat(e.metier, this.world.postes.find(po => po.id === e.poste)?.metiers); break;
        case 'fabricationDebut': Son.jouer(MANIFESTE.ui.ok, 'interface', { cle: 'clic', ecart: 0.05 }); this.windows?.refresh(); break;
        case 'fabricationStop': this.hud.toast('Fabrication interrompue'); this.windows?.refresh(); break;
        case 'craft': this.hud.loot(`${(ITEMS.resources[e.id] ?? ITEMS.equipment[e.id])?.name ?? 'Objet'} x${e.n}${e.rares ? ` (${e.rares} Rare${e.rares > 1 ? 's' : ''})` : ''}`, e.rares ? '#6fb2e8' : '#9ad15a'); this.windows?.refresh(); break;
        case 'eat': case 'consommer': case 'travail': this.windows?.refresh(); break;
        // PNJ du Havre-Sac (maquette Hub 4A) : la réponse « service » de son dialogue ouvre sa fenêtre (recycler, boutique, apparats, miroir)
        case 'service': if (this.windows && (e.service === 'recycler' || e.service === 'boutique' || e.service === 'apparat' || e.service === 'confort' || e.service === 'havresac')) { this.windows.empPnj = e.pnj; this.windows.empOnglet = e.service; this.windows.show('emp'); }
          else if (this.windows && e.service === 'forgemagie') this.windows.ouvrirForge();
          else if (this.windows && e.service === 'garde-robe') this.windows.show('garde');
          else if (this.windows && e.service === 'almanax') this.windows.show('almanax');
          else if (this.windows && e.service === 'arene') this.windows.show('arene');
          else if (this.windows && e.service === 'elevage') this.windows.show('elevage');   // « Élevage : » Éleveur de dragodindes (PNJ 5950) d'Amakna   // « Arène : » 1A-3D
          break;
        case 'incantation': this.hud.toast('Havre-Sac : incantation…'); break;
        case 'arche': this.windows?.show('zaap'); break;
        case 'emmenage': this.hud.toast(`${e.noms.join(', ')} ${e.noms.length > 1 ? 'ont emménagé' : 'a emménagé'} au Bastion des Douze (Zaap ou Potion de Rappel)`); break;
        case 'forge': this.windows?.noteForgeEvt(e); break;
        case 'fmOrbe': case 'fmRelance': case 'fmPotion': this.windows?.noteRetouche(e); break;
        case 'brisage': { const n = Object.values(e.runes).reduce((a, b) => a + b, 0);
          const k = e.kamas ? ` · +${e.kamas.toLocaleString('fr-FR')} kamas` : '';
          if (e.auto) { this.hud.loot(`${ITEMS.equipment[e.auto]?.name ?? 'Objet'} défait : ${n} rune${n > 1 ? 's' : ''}${k}`, '#b77cf0'); this.windows?.refresh(); break; }
          this.hud.loot(`${n} rune${n > 1 ? 's' : ''}${k} (${e.n} objet${e.n > 1 ? 's' : ''} défait${e.n > 1 ? 's' : ''})`, '#b77cf0');
          this.windows?.refresh(); break; }
        case 'codex': { const o = POUVOIR_PAR_ID[e.id], c = PC_PAR_ID[e.id]; this.hud.loot(`Codex : ${o ? o.sort : c ? c.nom : LEGENDARY[e.id as keyof typeof LEGENDARY]?.name ?? e.id} enregistré`, '#f08a2c');
          this.windows?.noteForge({ t: `Pouvoir enregistré dans le Codex : ${o ? o.officiel : c ? c.nom : LEGENDARY[e.id as keyof typeof LEGENDARY]?.name ?? e.id}`, c: 'ok' }); break; }
        case 'ameRelachee': this.hud.banner(`${GAME_DATA.monsters[e.monster]?.name ?? 'Archimonstre'}\nrevient se venger !`, 1600, true); break;
        // Arène des âmes (« Arène : ») : défi annoncé, vagues, défi raté, fin (record, enchaînement, « Encore ! »)
        case 'areneAmesDebut': this.encoreArene(false); this.hud.toast(`Défi : ${e.defi}. ${e.texte}`, 3600); break;
        case 'areneAmesVague': this.hud.banner(`${e.total > 1 ? `Âme ${e.n} / ${e.total}\n` : ''}${GAME_DATA.monsters[e.monster]?.name ?? 'Une âme'}${e.corrompue ? ' corrompue !' : ' revient se venger !'}`, 1600, true); break;
        case 'areneAmesDefi': this.hud.toast(`Défi raté : ${e.nom}`, 2200); break;
        case 'areneAmesFin':
          if (!e.victoire) { this.hud.banner('L\'arène t\'a vaincu\nretour devant la Gardienne', 2200); break; }
          this.hud.banner(`Arène gagnée · ${chrono(e.temps)}${e.record ? ' · record !' : ''}\n${e.reussi ? `Défi réussi (${e.defi}) : butin en plus` : `Défi raté (${e.defi})`}${e.chaine ? ' · grand coffre' : ''}`, 3000);
          this.encoreArene(e.encore); this.sauver(); this.windows?.refresh(); break;
        case 'capture': this.hud.loot(`${e.ame ? ITEMS.resources[e.ame]?.name ?? 'Âme capturée' : `${GAME_DATA.monsters[e.monster]?.name ?? 'Archimonstre'} capturé`}${e.neuf && GAME_DATA.monsters[e.monster]?.archiDe ? ` (nouvelle · ${this.world.player.ames.filter(a => GAME_DATA.monsters[a]?.archiDe).length} / ${NB_ARCHIS})` : e.neuf ? ' (nouvelle)' : ''}`, '#ffd27a'); this.windows?.refresh(); break;
        case 'dofusGagne': this.hud.loot(`${PORTABLE(e.id)?.nom ?? 'Dofus'} obtenu ! ${TROPHEES[e.id] && !this.world.player.dofusPortes.includes(e.id) ? 'Il est dans ton sac (fenêtre des Dofus, onglet Trophées)' : 'Il est dans tes emplacements de Dofus (Inventaire)'}`, '#e8c76b'); this.sauver(); this.windows?.refresh(); break;
        case 'dofusPassif': if (e.dofus === 'argente') this.hud.loot(`Souvenir d'Argent : +${e.n ?? 0} PV`, '#e8c76b'); break;   // le bouclier du Cacao se voit déjà (bouclier violet)
        case 'almanax': this.hud.loot(`Almanax : offrande faite, +${e.pepites} Pépites et « ${e.bonus} » jusqu'à minuit`, '#ffd27a'); this.sauver(); this.windows?.refresh(); break;
        case 'etabliForge': this.windows?.ouvrirForge(); break;
        case 'deco': if (!e.ok && e.texte) this.hud.toast(e.texte); else this.decoPanneau?.dessiner(); break;
        case 'meubleGagne': this.hud.loot(`Meuble ${MEUBLES[e.id]?.tier === 'fabrique' ? 'fabriqué' : 'rare'} pour ton Havre-Sac ! (touche ${Touches.nomAction('deco')} chez toi)`, '#c28bff'); this.decoPanneau?.dessiner(); break;
        case 'meubleActif': this.decoPanneau?.choix(e.sorte, e.c); break;
        case 'coffreOuvert': if (this.windows) { this.windows.coffreHardcore = this.sorteCoffre === 'hardcore'; this.windows.show('coffre'); } break;
        // l'objet a changé de place : coffre et perso sauvés ensemble (pas d'objet perdu ni doublé si la page se ferme)
        case 'coffre': sauverCoffre(this.sorteCoffre, this.world.coffre); this.sauver(); this.windows?.refresh(); break;
        case 'codexOuvert': this.hud.loot('Le Codex des pouvoirs s\'ouvre : brise un Légendaire chez Malek pour garder son pouvoir', '#f08a2c'); this.windows?.refresh(); break;
        case 'impression': { const o = POUVOIR_PAR_ID[e.id], c = PC_PAR_ID[e.id]; this.hud.loot('Impression réussie : l\'objet devient Légendaire', '#f08a2c');
          this.windows?.noteForge({ t: `Impression : ${o ? o.officiel : c ? c.nom : LEGENDARY[e.id as keyof typeof LEGENDARY]?.name ?? e.id}`, c: 'ok' }); break; }
        case 'menagerie': this.hud.loot(`Nouveau dans ta Ménagerie : ${e.nom}`, '#e8c46a'); break;
        case 'apparence': this.hud.loot(`Apparence débloquée : ${APPARATS.objets[e.id]?.name ?? ITEMS.equipment[e.id]?.name ?? 'objet'}`, e.rarete ? RARITY_COLORS[e.rarete] : '#e6b85c'); break;
        case 'fusion': this.windows?.noteForge({ t: `Fusion : ${e.n} ${ITEMS.resources[e.vers]?.name ?? e.vers}`, c: 'br' }); break;
        case 'commande':
          if (e.etat === 'confiee') this.windows?.noteForge({ t: `Objet confié à Malek : ${e.essais} rune${e.essais > 1 ? 's' : ''} à poser, prêt dans ${mmss(e.reste)}`, c: 'ne' });
          else if (e.etat === 'prete') { this.hud.toast('Malek le Forgemage a fini ta commande : ton objet t\'attend au Bastion des Douze'); this.windows?.noteForge({ t: 'Malek a fini ta commande', c: 'ok' }); }
          this.windows?.majForge(); break;
        case 'signature': this.hud.loot(`Objet signé : ${e.nom}`, '#e6b85c'); break;
        case 'achat': this.hud.loot(`${e.n ? `${e.n} × ` : ''}${e.id.startsWith('sac:') ? 'Sac garanti' : e.id === 'confort:sac' ? 'Places de sac' : e.id === 'confort:prereglage' ? 'Préréglage' : e.id === 'confort:onglet' ? 'Onglet du coffre' : e.id === 'confort:emplacement' ? 'Emplacement de perso' : e.id.startsWith('benediction:') ? (BENEDICTIONS[e.id.slice(12) as 'xp']?.nom ?? 'Bénédiction') : ITEMS.resources[e.id]?.name ?? APPARATS.objets[e.id]?.name ?? 'Objet'} acheté (−${e.prix.toLocaleString('fr-FR')} ${e.monnaie === 'kamas' ? 'kamas' : e.monnaie ? (ITEMS.resources[e.monnaie]?.name ?? 'Cawottes') : 'Pépites'})`, '#b9e54b'); break;
        case 'rappel': this.hud.banner(`Rappel\n${e.name}`, 1200); this.snapCam = true; break;
        // 17A : lieu découvert (bandeau, un peu d'XP)
        case 'lieuDecouvert': this.hud.banner(`Lieu découvert : ${e.nom}\n+${e.xp} XP`, 2000); Son.jouer(MANIFESTE.ui.objectif, 'interface', { vol: 0.7 }); break;
        // 14B : signal d'un joueur du groupe (Alt + clic)
        case 'signal': Son.jouer(MANIFESTE.ui.checkpoint, 'interface', { vol: 0.6, vitesse: 1.3, cle: 'signal', ecart: 0.5 }); break;
        case 'recolteFin': {
          const r = RECOLTES.ressources[e.item];
          this.hud.loot(`${r?.nom ?? 'Ressource'} x${e.n}${e.dore ? ' (dorée !)' : ''}`, e.dore ? '#ffd34a' : '#9ad15a'); this.windows?.refresh(); break;
        }
        case 'recolteNiveau': this.hud.toast(`Il faut ${RECOLTES.metiers[e.metier]?.nom ?? 'ce métier'} niveau ${e.niveau} pour récolter cette ressource`); break;
        case 'cleManquante': {
          const ve = this.world.quetes?.vendeurDe(e.id), nom = ve ? this.world.quetes!.data.pnj[ve].nom : 'un marchand';
          this.hud.toast(`${ITEMS.resources[e.id]?.name ?? 'Une clé'} requise : ${nom} en vend une, au Bastion des Douze`); break;
        }
        case 'lootResource': this.hud.loot(`${ITEMS.resources[e.id]?.name ?? 'Ressource'} x${e.n}`, '#c9c4ab'); this.windows?.refresh(); break;
        case 'levelUp': this.hud.banner(`Niveau ${e.level} !\n+5 points (C)${e.level === 100 ? '\n+1 PA' : ''}`, 1500); this.windows?.refresh(); break;
        case 'newSpell': {
          const KEY = [...[1, 2, 3, 4, 5, 6].map(i => Touches.nomAction(`sort${i}`)), this.reglages.deplacement === 'droit' ? 'clic gauche' : 'clic droit', Touches.nomAction('deplacement')];
          this.hud.toast(`Nouveau sort : ${this.world.player.cls.spells[e.id]?.name ?? e.id}${e.slot >= 0 ? ` (${KEY[e.slot]})` : ` · ${Touches.nomAction('sorts')} pour le placer`}`);
          this.windows?.refresh(); break;
        }
        // 3A : un Zaap tout juste découvert a son bandeau (qui dit aussi « point de retour »)
        case 'checkpoint': if (e.name === this.zaapAnnonce) this.zaapAnnonce = null; else this.hud.banner(`Point de retour\n${e.name}`, 1400); break;
        case 'zaapDecouvert': this.zaapAnnonce = e.name; this.hud.banner(`Zaap découvert : ${this.nomZaap(e.name)}\nPoint de retour, et voyage gratuit vers tous tes Zaaps`, 2200); break;
        case 'zaapDepart': this.windows?.close(false); this.tourbillon(e.x, e.y, false);
          Son.jouer(MANIFESTE.teleport?.[Math.floor(Math.random() * (MANIFESTE.teleport?.length ?? 1))], 'ambiance', { vol: 0.9 }); break;
        case 'respawn': this.hud.banner('De retour !', 900); this.attendreCartes(); this.snapCam = true; break;
        // même nom que l'intérieur où l'on est déjà annoncé (salles d'un donjon) : pas de second bandeau
        case 'enterArea': if (!this.vitrine && e.name !== this.world.lieu) this.hud.zoneBanner(e.name, this.world.area?.region ?? this.world.zone.name, e.level, this.decouvrir(e.name)); break;
        case 'enterLieu': if (!this.vitrine) this.hud.zoneBanner(e.name, e.region, e.level, this.decouvrir(e.name)); break;
        case 'queteDebut': {
          const q = this.world.quetes!.def(e.id);
          if (q.type === 'campagne') this.hud.toast(`Campagne · ${q.serie ?? ''} : ${q.nom}`, 2400);
          else if (q.type !== 'tutoriel') this.hud.toast(`Nouvelle quête : ${q.nom}`);
          this.windows?.refresh(); break;
        }
        case 'queteEtape': this.windows?.refresh(); break;
        case 'queteFin': {
          const q = this.world.quetes!.def(e.id);
          if (!e.sautee) this.hud.banner(`${q.type === 'campagne' ? 'Chapitre terminé' : 'Quête terminée'}\n${q.nom}`, 1600);
          if (q.type === 'tutoriel' && !this.test) sauverCompte(this.world, 1);   // partie de test : rien ne compte (10A)
          // fin du tutoriel (idée B) : plus aucune quête de tutoriel en cours un instant après, on invite au Discord
          if (q.type === 'tutoriel' && !e.sautee && !this.test) this.time.delayedCall(2500, () => {
            const qs = this.world.quetes; if (!qs || qs.enCours.some(c => qs.def(c.id).type === 'tutoriel')) return;
            Parcours.noter('tuto'); inviterDiscord();
          });
          this.windows?.refresh(); break;
        }
        // Campagne « Le Carnet des Fêlures »
        case 'campagneSuite': {   // 2D : le chapitre suivant est annoncé, après le bandeau de fin
          const q = this.world.quetes?.def(e.id); if (!q) break;
          const o = this.world.quetes!.etapes(e.id)[0]?.objectifs[0]?.texte;
          this.time.delayedCall(1900, () => this.hud.plaque(`Chapitre suivant : ${q.nom}${o ? `\n${o}` : ''}`, 3600));
          break;
        }
        case 'sceau': this.time.delayedCall(400, () => this.hud.sceau(e.n, SCEAUX)); this.windows?.refresh(); break;   // 10B
        case 'acteFini': {
          const a = this.world.quetes?.actes.find(x => x.id === e.acte); if (!a) break;
          this.time.delayedCall(e.acte === 'prologue' ? 0 : 3200, () => this.hud.banner(`${a.nom} terminé${a.titre ? `\nTitre : ${a.titre}` : ''}`, 2400));
          break;
        }
        case 'campagneBoss': this.sceneBoss(e.x, e.y, e.nom); break;   // 10A
        case 'queteInfo': this.hud.toast(e.texte); break;
        // « Montures : » 2B : bandeau de capture ; 3C + 7C : bulles d'aide ; 12A : sauvage rare (son)
        case 'montureCapturee': if (e.joueur === this.world.player.id) { this.hud.loot(`${e.rare ? 'Rare ! ' : ''}${e.nom} capturée !`, '#f2c45a'); Son.jouer(MANIFESTE.ui.succes, 'interface'); this.windows?.refresh(); } break;
        case 'filetCede': if (e.joueur === this.world.player.id) { this.hud.loot(`Le filet a cédé (${e.nom})`, '#e07a5a'); this.windows?.refresh(); } break;
        case 'aideMonture': if (e.joueur === this.world.player.id) this.hud.toast(e.texte, 5000); break;
        // « Enclos : 6A-6B » : ce qui arrive à l'élevage pendant qu'on joue (bulle + ligne Événements du tchat)
        case 'montureNee': if (e.joueur === this.world.player.id) this.nouvelleEnclos(`${e.nom} est née à l'enclos !`, '#f2a0c0', true); break;
        case 'montureAdulte': if (e.joueur === this.world.player.id) this.nouvelleEnclos(`${e.nom} est devenue adulte`, '#9ad15a'); break;
        case 'montureExpedition': if (e.joueur === this.world.player.id) this.nouvelleEnclos(`${e.nom} est revenue d'expédition${e.blessee ? ', blessée' : ''}`, '#4fc3f7'); break;
        case 'enclosPlein': if (e.joueur === this.world.player.id) this.nouvelleEnclos(`Enclos plein : ${e.nom} attend à l'étable`, '#ff9a5a'); break;
        case 'sauvageRare': if (Math.hypot(e.x - this.world.player.x, e.y - this.world.player.y) < 1500) { this.hud.toast(`Une ${RACES[e.race]?.nom ?? 'monture rare'} sauvage rôde près d'ici !`, 3500); Son.jouer(MANIFESTE.ui.objectif, 'interface'); } break;
        case 'sacQuete': { const it = ITEMS.equipment[e.id]; if (it) this.hud.loot(`Sac de quête : ${it.name}`, RARITY_COLORS[e.rarity]); break; }
        case 'objetQuete': this.hud.loot(`${e.nom}  ${e.n}/${e.sur}`, '#9ad15a'); break;
        case 'succes': {
          const s = QUETES.succes[e.id];
          this.hud.succes(s.nom, s.points, e.id); if (!this.test) sauverCompte(this.world); this.windows?.refresh(); break;
        }
        case 'test': this.hud.toast(e.texte); this.windows?.refresh(); break;
        case 'portalStart': {
          // portail dessiné (bassin, arche) : l'anneau turquoise se referme sur le perso pendant le fondu
          if (this.world.portes.some(o => o.dessin && o.nom === e.nom)) this.fx.ring(this.world.player.x, this.world.player.y, 110, 10, 0x5ff2dc, World.PASSAGE + 0.1, 5);
          this.baisserRideau(); break;
        }   // fondu de sortie (0,2 s), le perso attend devant la porte
        // portail vers une autre zone : on sauve le perso puis la partie repart là-bas (même emplacement)
        case 'changeZone': this.partir(e); return;
        case 'portal': this.attendreCartes(); this.snapCam = true; this.voyageBateau(e.nom); break;   // noir, la caméra saute avec le joueur
      }
    }
  }

  /** Vers une autre zone : on sauve le perso, fondu au noir de 0,2 s (sauf s'il est déjà noir : porte, mort),
   *  puis la partie repart là-bas. Le Havre-Sac passe comme une porte, avec le son du sac (Entrées 14A) ;
   *  les autres zones ont l'écran de voyage (15A). */
  private resumerEnclos() {
    ZoneScene.resumeEnclosVu = true; this.resumeEnclos = 'fait';
    const e = this.world.player.ecurie, depuis = e.depuis ?? 0, now = horloge(this.world);
    if (!depuis || now - depuis < ZoneScene.ABSENCE_MIN) return;
    const r = resumeAbsence(e, depuis, now);
    if (!r) return;
    e.depuis = now;
    const fermer = montrerResume(r, () => this.windows?.ouvrirElevage());
    this.events.once('shutdown', fermer);
    EnLigne.journal(r.tchat, 'evenement');   // 5C
  }
  /** 5A : absence minimale pour un résumé (s). */
  static readonly ABSENCE_MIN = 600;
  /** « Enclos : 6A » : une nouvelle de l'élevage (hors du résumé d'arrivée, qui les regroupe). */
  private nouvelleEnclos(texte: string, couleur: string, fete = false) {
    if (this.resumeEnclos === 'attente') return;
    this.hud.loot(texte, couleur);
    EnLigne.journal(`Élevage : ${texte}`, 'evenement');
    if (fete) Son.jouer(MANIFESTE.ui.succes, 'interface');
    this.windows?.refresh();
  }
  private partir(e: Extract<SimEvent, { k: 'changeZone' }>) {
    if (this.depart) return;
    this.sauver();
    this.depart = true;
    const sac = e.zone === 'havresac';
    const par: Arrivee = sac ? { mode: 'porte' } : { mode: 'voyage', zone: e.zone, nom: GAME_DATA.zones[e.zone]?.name ?? e.nom };
    if (sac || this.world.dansHavreSac) Son.jouer(MANIFESTE.ui.ouvrir, 'interface', { vitesse: sac ? 0.8 : 0.9, vol: 0.8 });
    const go = () => this.scene.restart({ slot: this.slot, zone: e.zone, arrivee: e.arrivee, position: e.position, point: e.point, zaap: e.zaap, retour: e.retour, vues: this.world.player.zonesVues, par });
    const cam = this.cameras.main, noir = this.rideau?.etat === 'sortie' || (cam.fadeEffect.isRunning && cam.fadeEffect.direction) || (cam.fadeEffect.isComplete && cam.fadeEffect.direction);
    if (noir || this.vitrine) { go(); return; }
    cam.fadeOut(World.PASSAGE * 1000, 0, 0, 0);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, go);
  }

  /** Fondu au noir de sortie (5A : 0,2 s, la durée World.PASSAGE). */
  private baisserRideau() {
    if (this.vitrine || !this.worldView) return;
    this.cameras.main.fadeOut(World.PASSAGE * 1000, 0, 0, 0);
    this.rideau = { etat: 'sortie', t: 0, ecran: false };
  }
  /** Arrivée d'un coup (porte, mort, fin de quête, Zaap) : noir tout de suite, puis attente des cartes (render). */
  private attendreCartes() {
    if (this.vitrine || !this.worldView) { this.cameras.main.fadeIn(450, 0, 0, 0); return; }
    this.cameras.main.fadeEffect.start(true, 0, 0, 0, 0, true);
    this.rideau = { etat: 'attente', t: 0, ecran: false };
    this.worldView.presse = true;
  }
  /** Traversée en bateau vers une île du même monde (0.6, 3D : Port de Madrestam <-> Port de givre) : écran de voyage
   *  (illustration, nom, niveaux, astuce) au lieu du noir, le temps que la région d'arrivée se charge, au moins VOYAGE_MIN s. */
  private voyageBateau(nom: string) {
    const r = this.rideau, d = this.world.zone.open?.portes?.find(p => p.nom === nom && p.voyage);
    if (!r || !d?.voyage) return;
    const ici = this.world.worldGrid?.mapAt(this.world.player.x, this.world.player.y)?.tag, versB = ici === d.b[0];
    const zone = d.voyage[versB ? 1 : 0], z = (VOYAGE.zones as Record<string, { nom?: string }>)[zone];
    r.ecran = true; r.min = ZoneScene.VOYAGE_MIN;
    Chargement.montrer({ mode: 'voyage', zone, nom: z?.nom ?? nom });
  }
  /** Durée minimale de l'écran de voyage d'un bateau (s) : on a le temps de lire où l'on va. */
  static readonly VOYAGE_MIN = 2.2;
  /** Lève le rideau quand la carte du joueur et ses voisines sont posées (fondu d'entrée 0,3 s). */
  private leverRideau(dt: number) {
    const r = this.rideau, wv = this.worldView;
    if (!r || !wv) return;
    r.t += dt;
    if (r.etat === 'sortie') {   // porte annulée (mort pendant le fondu) : on rouvre
      if (!this.world.passage && r.t > World.PASSAGE + 0.3) { this.cameras.main.fadeIn(300, 0, 0, 0); this.rideau = null; }
      return;
    }
    const p = this.world.player, etat = wv.pret(p.x, p.y);
    if (!r.ecran && r.t > ZoneScene.RIDEAU_ECRAN && !etat.ok) { r.ecran = true; Chargement.montrer(); }
    if (r.ecran) Chargement.monde(etat.p);
    if ((!etat.ok || r.t < (r.min ?? 0)) && r.t < ZoneScene.RIDEAU_MAX) return;
    if (r.ecran) Chargement.cacher();
    noterMemoire(`arrivée ${this.zoneId}`);
    this.cameras.main.fadeIn(r.ecran ? 400 : 300, 0, 0, 0);
    // 5A : l'interface (HUD, bandeau, mini-carte) apparaît sous le même fondu que le monde, jamais sur un écran vide
    if (r.arrivee) this.cameras.getCamera('ui')?.fadeIn(400, 0, 0, 0);
    wv.presse = false; this.rideau = null;
    if (r.arrivee) this.arriver();
  }
  /** Le monde est affiché après un chargement : musique en fondu (6A), tourbillon à la connexion (4A), chrono (7A). */
  private arriver() {
    Son.lever(1.5);
    const open = this.world.zone.open, connexion = ZoneScene.connexion && !this.essai, p = () => this.world.player;
    if (!this.essai) ZoneScene.connexion = false;
    // maquette « Zaap : » 9A : arrivée par un Zaap, les éclats du tourbillon s'échappent du perso ; Arrivée 4A : pareil à la
    // connexion, avec le son du Zaap. Joués au lever du rideau (avant : 0,3 s après la création, donc souvent sous l'écran noir).
    if (open && (this.transit.zaap || connexion)) this.time.delayedCall(300, () => {
      this.tourbillon(p().x, p().y, true);
      const l = MANIFESTE.teleport; if (connexion && l?.length) Son.jouer(l[Math.floor(Math.random() * l.length)], 'ambiance', { vol: 0.6 });
    });
    // arrivée par un portail d'une autre zone : un anneau turquoise s'ouvre autour du perso, posé à côté du portail
    else if (open && this.arrivee) this.time.delayedCall(300, () => this.fx.ring(p().x, p().y, 10, 110, 0x5ff2dc, 0.6, 5));
    if (ZoneScene.clicJouer !== null) { Parcours.arrivee(performance.now() - ZoneScene.clicJouer); ZoneScene.clicJouer = null; }
  }

  /** Butin au sol (choix 3A) : icône officielle qui flotte, colonne de lumière de la couleur de la rareté dès Rare
   *  (plus haute pour Rare et Légendaire), nom au survol ou avec Alt ; les kamas sont un petit tas de pièces. */
  /** 0.6 (21) : autels de combat, une colonne de lumière de la couleur de leur effet, avec le nom du dieu. */
  private autelViews = new Map<number, Phaser.GameObjects.GameObject[]>();
  private drawAutels() {
    const w = this.world, vus = new Set<number>();
    for (const a of w.autels) {
      vus.add(a.id);
      const p = ISO.toScreen(a.x, a.y), E = infoAutel(a.effet), tint = parseInt(E.couleur.slice(1), 16);
      let v = this.autelViews.get(a.id) as [Phaser.GameObjects.Ellipse, Phaser.GameObjects.Image, Phaser.GameObjects.Image, Phaser.GameObjects.Text, Phaser.GameObjects.Image] | undefined;
      if (!v) {
        v = [this.add.ellipse(p.x, p.y, 70, 30, tint, 0.45), this.add.image(p.x, p.y, 'beam').setOrigin(0.5, 1).setTint(tint).setDisplaySize(46, 260),
          this.add.image(p.x, p.y, 'beam').setOrigin(0.5, 1).setDisplaySize(12, 220),
          this.add.text(p.x, p.y - 70, `Autel de ${E.dieu} · ${E.nom}`, { fontFamily: 'Lexend, Verdana, sans-serif', fontSize: '13px', fontStyle: 'bold', color: E.couleur,
            stroke: '#000', strokeThickness: 3, backgroundColor: '#0d0c0acc', padding: { x: 4, y: 2 } }).setOrigin(0.5),
          this.add.image(p.x, p.y, 'dieux', symboleDieu(E.dieu)).setDisplaySize(44, 44)];
        this.autelViews.set(a.id, v);
      }
      const pulse = 0.75 + Math.sin(w.time * 3 + a.id) * 0.25;
      v[0].setPosition(p.x, p.y).setDepth(p.y - 2).setScale(0.9 + 0.1 * pulse);
      v[1].setPosition(p.x, p.y).setDepth(p.y - 1).setAlpha(pulse);
      v[2].setPosition(p.x, p.y).setDepth(p.y - 0.5).setAlpha(pulse * 0.8);
      v[3].setPosition(p.x, p.y - 74).setDepth(1e6 - 1);
      v[4].setPosition(p.x, p.y - 40 - pulse * 6).setDepth(p.y);
    }
    // 0.6 (20A) : sanctuaires des Douze pas encore trouvés, visibles de près seulement (à trouver en explorant)
    const p0 = w.player;
    if (p0.v06 && w.zone.open) for (const I of regions(w).values()) for (const s of I.sanctuaires) {
      if (p0.sanctuaires.includes(s.id) || Math.hypot(s.x - p0.x, s.y - p0.y) > 700) continue;
      const id = -1 - (I.sanctuaires.indexOf(s) + 100 * [...regions(w).keys()].indexOf(s.region)), p = ISO.toScreen(s.x, s.y);
      vus.add(id);
      let v = this.autelViews.get(id);
      if (!v) {
        v = [this.add.ellipse(p.x, p.y, 40, 18, 0xe8c25a, 0.4), this.add.image(p.x, p.y, 'beam').setOrigin(0.5, 1).setTint(0xe8c25a).setDisplaySize(22, 120).setAlpha(0.7),
          this.add.text(p.x, p.y - 40, `Sanctuaire de ${s.dieu}`, { fontFamily: 'Lexend, Verdana, sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#e8c25a', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5),
          this.add.image(p.x, p.y, 'dieux', symboleDieu(s.dieu)).setDisplaySize(34, 34)];
        this.autelViews.set(id, v);
      }
      (v[0] as Phaser.GameObjects.Ellipse).setPosition(p.x, p.y).setDepth(p.y - 2);
      (v[1] as Phaser.GameObjects.Image).setPosition(p.x, p.y).setDepth(p.y - 1);
      (v[2] as Phaser.GameObjects.Text).setPosition(p.x, p.y - 128).setDepth(1e6 - 1);
      (v[3] as Phaser.GameObjects.Image).setPosition(p.x, p.y - 30 - Math.sin(w.time * 2) * 4).setDepth(p.y);
    }
    for (const [id, v] of this.autelViews) if (!vus.has(id)) { v.forEach(o => o.destroy()); this.autelViews.delete(id); }
  }
  private drawDrops() {
    const seen = new Set<number>(), w = this.world;
    if (!this.textures.exists('beam')) {
      const c = this.textures.createCanvas('beam', 32, 256)!, x = c.getContext();
      const gr = x.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
      const hz = x.createLinearGradient(0, 0, 32, 0);
      hz.addColorStop(0, 'rgba(0,0,0,1)'); hz.addColorStop(0.3, 'rgba(0,0,0,0.15)'); hz.addColorStop(0.7, 'rgba(0,0,0,0.15)'); hz.addColorStop(1, 'rgba(0,0,0,1)');
      x.fillStyle = gr; x.fillRect(0, 0, 32, 256);
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = hz; x.fillRect(0, 0, 32, 256);
      c.refresh();
    }
    const ptr = this.input.activePointer, wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, alt = !!this.keys?.ALT?.isDown;
    for (const d of w.drops) {
      if (d.t < 0) continue;
      seen.add(d.uid);
      let v = this.dropViews.get(d.uid);
      const p = ISO.toScreen(d.x, d.y);
      if (!v) {
        const ap = d.apparat ? APPARATS.objets[d.apparat] : undefined, rar = d.item?.rarity ?? (d.apparat ? rareteApparat(d.apparat) : undefined);
        const fam = d.item?.xpF != null;   // « Familiers : » 3A : un familier tombe au sol, bien visible
        const col = fam ? '#e8c46a' : rar ? RARITY_COLORS[rar] : '#f2d36b', tint = parseInt(col.slice(1), 16);
        const big = fam ? 1 : rar ? ['rare', 'epique', 'legendaire', 'mythique'].indexOf(rar) : -1;
        v = {
          glow: this.add.ellipse(p.x, p.y, 46, 20, tint, 0.35),
          icon: d.item ? this.add.image(p.x, p.y - 14, ICON_SHEET.key, Math.max(0, iconFrame(ITEMS.equipment[d.item.id]?.icon ?? 0))).setDisplaySize(34, 34)
            : ap ? (ap.case >= 0 && this.textures.exists('apparats') ? this.add.image(p.x, p.y - 14, 'apparats', ap.case) : this.add.image(p.x, p.y - 14, ICON_SHEET.key, Math.max(0, iconFrame(ap.icon)))).setDisplaySize(34, 34)
            : this.kamasIcon(d.kamas ?? 1, p),
          label: big >= 0 ? this.add.text(p.x, p.y - 40, d.item ? ITEMS.equipment[d.item.id]?.name ?? '' : ap?.name ?? '', {
            fontFamily: 'Lexend, Verdana, sans-serif', fontSize: '13px', fontStyle: 'bold', color: col, stroke: '#000', strokeThickness: 3,
            backgroundColor: '#0d0c0acc', padding: { x: 4, y: 2 },
          }).setOrigin(0.5) : undefined,
          // colonne : un halo de la couleur de la rareté et un cœur blanc, plus haute à chaque rang
          beam: big >= 0 ? this.add.image(p.x, p.y, 'beam').setOrigin(0.5, 1).setTint(tint)
            .setDisplaySize(30 + big * 6, [110, 160, 220, 290][big]) : undefined,
          core: big >= 0 ? this.add.image(p.x, p.y, 'beam').setOrigin(0.5, 1).setDisplaySize(8 + big * 2, [90, 135, 185, 250][big]) : undefined,
        };
        if (!d.item && !d.apparat) {
          const tier = this.kamasTier(d.kamas ?? 1), n = [3, 5, 8][tier];
          v.tier = tier;
          v.coins = Array.from({ length: n }, () => this.add.image(p.x, p.y, 'kamas_piece').setDisplaySize(15, 8).setOrigin(0.5, 1));
          v.shine = this.add.image(p.x, p.y, v.icon.texture.key).setOrigin(0.5, 1).setTintFill(0xffffff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
        }
        this.dropViews.set(d.uid, v);
      }
      if (!d.item && !d.apparat) { this.drawKamas(d, v, p, w.shown(d)); continue; }
      const shown = w.shown(d);
      const bob = Math.sin(w.time * 4 + d.uid) * 3, pop = Math.min(1, d.t * 4);
      v.glow.setPosition(p.x, p.y).setDepth(p.y - 2).setScale(pop).setVisible(shown);
      v.icon.setPosition(p.x, p.y - 14 - bob - (1 - pop) * 30).setDepth(p.y + 1).setVisible(shown);
      const pulse = (0.85 + Math.sin(w.time * 3 + d.uid) * 0.15) * pop;
      v.beam?.setPosition(p.x, p.y).setDepth(p.y - 1).setAlpha(pulse).setVisible(shown);
      v.core?.setPosition(p.x, p.y).setDepth(p.y - 0.5).setAlpha(pulse * 0.8).setVisible(shown);
      if (v.label) {
        const hover = Math.abs(wp.x - p.x) < 26 && wp.y > p.y - 48 && wp.y < p.y + 10;
        v.label.setPosition(p.x, p.y - 46 - bob).setDepth(1e6 - 1).setVisible(shown && (alt || hover || w.player.pickupId === d.uid));
      }
    }
    for (const [uid, v] of this.dropViews) if (!seen.has(uid)) { v.icon.destroy(); v.label?.destroy(); v.glow.destroy(); v.beam?.destroy(); v.core?.destroy(); v.coins?.forEach(c => c.destroy()); v.shine?.destroy(); this.dropViews.delete(uid); }
  }

  /** Kamas A : taille du tas selon la somme, comparée au niveau du joueur (petite poignée, tas, gros tas d'élite ou de boss). */
  private kamasTier(n: number) { const r = n / Math.max(1, this.world.player.level); return r < 2.2 ? 0 : r < 8 ? 1 : 2; }
  private kamasIcon(n: number, p: { x: number; y: number }) {
    const t = this.kamasTier(n);
    return t === 0 ? this.add.image(p.x, p.y, 'kamas_piece').setDisplaySize(17, 9).setOrigin(0.5, 1)
      : this.add.image(p.x, p.y, 'kamas_tas').setDisplaySize(t === 1 ? 24 : 36, t === 1 ? 24 : 36).setOrigin(0.5, 1);
  }
  /** Kamas B + D : la gerbe de pièces qui jaillit, tourne sur elle-même et rebondit, puis le tas qui scintille.
   *  Tout se calcule depuis l'âge du butin (d.t) : rien n'est gardé à part la chute déjà sonnée. */
  private drawKamas(d: { uid: number; t: number }, v: NonNullable<ReturnType<typeof this.dropViews.get>>, p: { x: number; y: number }, shown: boolean) {
    const t = d.t, U = 0.42, B = 0.16, pop = Math.min(1, t * 4);
    v.glow.setPosition(p.x, p.y).setDepth(p.y - 2).setScale(pop * (0.6 + 0.2 * (v.tier ?? 0))).setVisible(shown);
    // le tas (ou la pièce seule) se pose quand la gerbe retombe
    const k = Phaser.Math.Clamp((t - U * 0.8) / 0.18, 0, 1), sc = k < 1 ? Phaser.Math.Easing.Back.Out(k) : 1;
    const [iw, ih] = v.tier === 0 ? [17, 9] : v.tier === 1 ? [24, 24] : [36, 36];
    v.icon.setPosition(p.x, p.y).setDepth(p.y + 1).setDisplaySize(Math.max(0.01, iw * sc), Math.max(0.01, ih * sc)).setVisible(shown && sc > 0.01);
    // la gerbe : chaque pièce part dans sa direction, monte, retombe et rebondit une fois
    const coins = v.coins ?? [], n = coins.length;
    coins.forEach((c, i) => {
      const a = (i / n) * Math.PI * 2 + d.uid * 1.7, r = 9 + ((d.uid * 7 + i * 13) % 13), H = 26 + ((d.uid + i * 5) % 4) * 7;
      const f = Math.min(1, t / U), ox = Math.cos(a) * r * f, oy = Math.sin(a) * r * 0.5 * f;
      const h = t < U ? Math.sin(Math.PI * f) * H : t < U + B ? Math.sin(Math.PI * (t - U) / B) * H * 0.22 : 0;
      const air = t < U + B, spin = air ? 0.15 + 0.85 * Math.abs(Math.cos(t * 19 + i * 1.3)) : 1;
      c.setPosition(p.x + ox, p.y + oy - h).setScale(15 / c.width * spin, 8 / c.height).setDepth(p.y + oy + (air ? 2 : 0.5)).setVisible(shown);
    });
    // chute : le son officiel des pièces, une fois, quand la gerbe touche le sol (seulement si c'est à l'écran)
    if (!v.sonne && t >= U && t < U + 0.5) {
      v.sonne = true;
      const cam = this.cameras.main;
      if (!this.vitrine && cam.worldView.contains(p.x, p.y)) Son.jouer(Son.auHasard(MANIFESTE.kamas), 'effets', { vol: 0.45, vitesse: 0.95 + Math.random() * 0.1, cle: 'kamasSol', ecart: 0.1 });
    }
    // Kamas D : un reflet doré passe toutes les 2 secondes
    const g = (this.world.time + d.uid * 0.37) % 2, flash = t > U + B && g < 0.3 ? Math.sin(Math.PI * g / 0.3) * 0.55 : 0;
    v.shine?.setPosition(p.x, p.y).setDisplaySize(iw, ih).setDepth(p.y + 1.2).setAlpha(flash).setVisible(shown && flash > 0.01);
  }

  /** Planche d'un monstre prête ? Sinon on la demande (une fois) et le monstre apparaît dès qu'elle est arrivée. */
  private planche(L: Look): boolean {
    const a = L.atlas;
    if (this.textures.exists(a)) { this.vuPlanche.set(a, this.time.now); return true; }
    if (!this.demandees.has(a)) {
      this.demandees.add(a);
      if (L.multi) this.load.multiatlas(a, v(`${ASSETS}/sprites/${a}.json`), dossier(`${ASSETS}/sprites/`));
      else this.load.atlas(a, v(`${ASSETS}/sprites/${a}.avif`), v(`${ASSETS}/sprites/${a}.json`));
      this.load.once(`filecomplete-${L.multi ? 'multiatlas' : 'atlasjson'}-${a}`, () => this.time.delayedCall(0, () => this.demandees.delete(a)));
      if (!this.load.isLoading()) this.load.start();
    }
    return false;
  }
  private demandees = new Set<string>();
  /** Alt + clic sur un monstre : ordre donné à la meute de l'Osamodas (7C). */
  private ordreMeute: number | null = null;
  /** Gestes de la carte du monde (drapeaux, signal) pour la prochaine entrée. */
  private carteGeste: GesteCarte | null = null;
  /** Dernier usage de chaque planche de monstre chargée à la demande (ms). */
  private readonly vuPlanche = new Map<string, number>();
  private oubliT = 0;
  /** Planches des monstres qu'on n'a plus vus depuis 30 s : rendues à la carte graphique. Sans ça, une longue balade dans
   *  Astrub gardait toutes les planches croisées (chasse aux bugs du 6 nov. : 1,2 -> 2,9 Go de textures en 14 cartes). */
  private oublierPlanches() {
    const now = this.time.now;
    if (now - this.oubliT < 5000) return;
    this.oubliT = now;
    for (const [a, t] of this.vuPlanche) {
      if (now - t < 30000 || this.demandees.has(a) || a.startsWith('fam_')) continue;   // (familier : sa vue garde la planche)
      // encore affichée ailleurs (habitant ou coffre du monde vivant, PNJ, silhouette...) : on la garde, sinon le jeu se figeait
      if (this.textures.exists(a) && textureAffichee(this.game, a)) { this.vuPlanche.set(a, now); continue; }
      this.vuPlanche.delete(a);
      if (this.textures.exists(a)) this.textures.remove(a);
    }
  }
  /** Apparence d'un monstre ou d'une bête de l'Osamodas (sa planche osa_<bête>, ou celle du monstre dompté). */
  private lookDe(e: Entity): Look {
    if (e instanceof Player) return LOOKS.iop;   // allié (multi) : dessiné par son assemblage, la planche ne sert qu'aux mesures
    return e instanceof Bete ? LOOKS[e.look] ?? LOOKS.osa_tofu : LOOKS[GAME_DATA.monsters[(e as { type?: string }).type!].look];
  }
  /** Campagne 10A : la caméra glisse vers l'élite du chapitre, montre son nom, puis revient sur le perso. */
  private sceneBoss(x: number, y: number, nom: string) {
    if (this.vitrine) return;
    const cam = this.cameras.main, s = ISO.toScreen(x, y);
    cam.stopFollow();
    cam.pan(s.x, s.y - 30, 600, 'Sine.easeInOut');
    this.hud.banner(nom, 1500);
    this.time.delayedCall(1700, () => {
      const pv = this.viewOf(this.world.player).sprite;
      cam.pan(pv.x, pv.y - 30, 450, 'Sine.easeInOut', true, (_c: Phaser.Cameras.Scene2D.Camera, t: number) => {
        if (t >= 1) cam.startFollow(this.viewOf(this.world.player).sprite, true, 0.12, 0.12, 0, 30);
      });
    });
  }
  private viewOf(e: Entity): EntityView {
    let v = this.views.get(e.id);
    // bête éveillée (ou revenue à son rang) : nouvelle planche, nouvelle vue
    if (v && e instanceof Bete && v.look !== this.lookDe(e)) { v.destroy(); this.views.delete(e.id); v = undefined; }
    if (!v && e instanceof Bete && e.def.leurre) {   // Double du Sram (8A) : dessiné avec le perso de son maître
      const moi = e.owner === this.world.player, vv = moi ? this.vivant : this.vivantsAllies.get(e.owner.id);
      if (vv) { v = new EntityView(this, moi ? this.look : LOOKS[e.owner.cls.sorts] ?? LOOKS.iop, vv); this.views.set(e.id, v); return v; }
    }
    if (!v) {
      const moi = e === this.world.player, look = moi ? this.look : this.lookDe(e);
      if (moi && this.assemblage && !this.vivant) {
        this.vivant = this.nouveauVivant(this.assemblage);
      }
      v = new EntityView(this, look, moi ? this.vivant ?? undefined : e instanceof Player ? this.vivantsAllies.get(e.id) ?? undefined : undefined);
      this.views.set(e.id, v);
    }
    return v;
  }

  /** Sacrieur : la goutte de Souffrance numérotée au-dessus du perso (officiel) ; à partir de Souffrance 6, une aura de sang
   *  et quelques gouttes laissées au sol en courant (maquette Sacrieur 9B). */
  private goutteSouffrance?: Phaser.GameObjects.Image;
  private sangG?: Phaser.GameObjects.Graphics;
  private gouttesSol: { x: number; y: number; t: number; r: number }[] = [];
  private gouttesT = 0;
  /** Sram (7A) : pièges au sol, contour violet visible du Sram et de son groupe seulement (pas des monstres) ; plein quand il est armé,
   *  doré quand la Ruse l'a doublé. */
  private piegesG?: Phaser.GameObjects.Graphics;
  private dessinerPieges() {
    const w = this.world, l = w.players.filter(q => q.sram?.pieges.length);
    if (!l.length && !this.piegesG) return;
    const g = this.piegesG ??= this.add.graphics().setDepth(SOL + 49);   // au sol, sous les télégraphes
    g.clear();
    if (this.vitrine) return;
    const t = this.time.now / 1000, arme = (w.player.cls.sram ?? GAME_DATA.classes.sram?.sram)?.pieges.arme ?? 0.5;
    for (const q of l) for (const pg of q.sram!.pieges) {
      const c = ISO.toScreen(pg.x, pg.y), r = 20 + (pg.t < arme ? 0 : 2 * Math.sin(t * 4 + pg.id)), col = pg.double ? 0xf2d36b : 0xb48cff;
      g.lineStyle(2, col, pg.t < arme ? 0.45 : 0.9);
      g.fillStyle(col, pg.t < arme ? 0.08 : 0.22);
      g.beginPath(); g.moveTo(c.x, c.y - r * 0.5); g.lineTo(c.x + r, c.y); g.lineTo(c.x, c.y + r * 0.5); g.lineTo(c.x - r, c.y); g.closePath();
      g.fillPath(); g.strokePath();
    }
  }
  private dessinerSouffrance() {
    const w = this.world, p = w.player;
    if (!p.cls.souffrance) return;
    const n = p.dead || this.vitrine ? 0 : p.souffrance, s = ISO.toScreen(p.x, p.y), v = this.viewOf(p);
    const im = this.goutteSouffrance ??= this.add.image(0, 0, 'souffrance_1').setOrigin(0.5, 1);
    im.setVisible(n > 0 && this.textures.exists(`souffrance_${n}`));
    if (n > 0 && im.visible) im.setTexture(`souffrance_${n}`).setPosition(s.x, s.y - 128 - p.z).setDisplaySize(30, 30).setDepth(v.sprite.depth + 2);
    const g = this.sangG ??= this.add.graphics();
    g.clear(); g.setDepth(v.sprite.depth - 0.6);
    const t = w.time;
    if (n >= 6) {
      const k = 0.5 + 0.5 * Math.sin(t * 5), f = (n - 5) / 5;
      g.fillStyle(0xb01818, (0.12 + 0.1 * k) * (0.6 + 0.4 * f)); g.fillEllipse(s.x, s.y, 86 + 12 * k, 36 + 5 * k);
      if (p.anim === 'run' && t - this.gouttesT > 0.22) { this.gouttesT = t; this.gouttesSol.push({ x: p.x + (Math.random() - 0.5) * 14, y: p.y + (Math.random() - 0.5) * 10, t, r: 2 + Math.random() * 2.5 }); }
    }
    this.gouttesSol = this.gouttesSol.filter(d => t - d.t < 2.5).slice(-40);
    for (const d of this.gouttesSol) {
      const q = ISO.toScreen(d.x, d.y), a = 1 - (t - d.t) / 2.5;
      g.fillStyle(0x7a0c0c, 0.7 * a); g.fillEllipse(q.x, q.y, d.r * 2.4, d.r * 1.2);
    }
  }
  /** Forgelance (maquette 4A, 13A, 13C) : la Lance Immortelle plantée de chaque joueur (squelette officiel 7139 : chute du ciel
   *  à la pose, puis immobile), son glyphe au sol, et un fil de lumière qui la relie à son Forgelance. */
  private lancesVues = new Map<number, Phaser.GameObjects.Sprite>();
  private lanceG?: Phaser.GameObjects.Graphics;
  private dessinerLances() {
    const w = this.world, L = LOOKS.forgelance_lance, g = this.lanceG ??= this.add.graphics();
    g.clear();
    const vus = new Set<number>();
    for (const p of w.players) {
      if (!p.lance || p.dead || this.vitrine) continue;
      vus.add(p.id);
      const s = ISO.toScreen(p.lance.x, p.lance.y), q = ISO.toScreen(p.x, p.y), t = w.time;
      // glyphe (Reprise de Volée) et fil de lumière, sous les persos
      g.setDepth(s.y + 0.4);   // juste sous la Lance (plus bas, les pavés du sol le cachent)
      const rg = p.cls.lance?.glyphe ?? 40, k = 0.5 + 0.5 * Math.sin(t * 4);
      g.fillStyle(0x3a2408, 0.22); g.fillEllipse(s.x, s.y, 2.4 * rg, 1.2 * rg);
      g.lineStyle(3, 0xffc24a, 0.7 + 0.25 * k); g.strokeEllipse(s.x, s.y, 2.4 * rg, 1.2 * rg);
      g.lineStyle(7, 0xffc24a, 0.2); g.lineBetween(q.x, q.y - 34 - p.z, s.x, s.y - 60);
      g.lineStyle(2, 0xfff0b8, 0.75); g.lineBetween(q.x, q.y - 34 - p.z, s.x, s.y - 60);
      if (!this.planche(L)) continue;
      let sp = this.lancesVues.get(p.id);
      if (!sp) {
        const tex = this.textures.get(L.atlas), meta = (tex.customData as { meta?: { cell: number[]; origin: number[] } }).meta ?? { cell: [1, 1], origin: [0.5, 0.97] };
        sp = this.add.sprite(0, 0, L.atlas, 'AnimStatique_1_0').setOrigin(meta.origin[0] / meta.cell[0], meta.origin[1] / meta.cell[1]).setScale(L.scale);
        this.lancesVues.set(p.id, sp);
      }
      // arrivée : les 0,5 premières secondes, l'animation officielle de chute (AnimAttaque0, 60 images)
      const n = this.textures.get(L.atlas).getFrameNames().filter(f => f.startsWith('AnimAttaque0_1_')).length;
      const f = p.lance.t < 0.5 && n ? `AnimAttaque0_1_${Math.min(n - 1, Math.floor(p.lance.t / 0.5 * n))}` : 'AnimStatique_1_0';
      if (sp.frame.name !== f && this.textures.get(L.atlas).has(f)) sp.setFrame(f);
      sp.setPosition(s.x, s.y).setDepth(s.y + 0.5).setVisible(true);
    }
    for (const [id, sp] of this.lancesVues) if (!vus.has(id)) { sp.destroy(); this.lancesVues.delete(id); }
  }
  /** Drapeaux (9A, 14A), tombe (15A) et groupe sur la mini-carte ; drapeau suivi pour la flèche du HUD. */
  private majMarquesCarte() {
    const c = this.carte, w = this.world, zone = w.opts.zone ?? '', l: Hud['marquesMini'] = [];
    let suivi: Hud['drapeauSuivi'] = null;
    if (c) w.players.forEach((o, i) => {
      const coul = parseInt(COULEURS_GROUPE[i % COULEURS_GROUPE.length].slice(1), 16);
      if (o !== w.player) l.push({ x: o.x, y: o.y, genre: 'allie', coul });
      o.drapeaux.forEach((d, j) => {
        if (d.zone !== zone) return;
        const q = c.versJeu(d.x, d.y); if (!q) return;
        l.push({ ...q, genre: 'drapeau', coul: o === w.player ? 0xf2d36b : coul });
        if (o === w.player && c.suivi === j) suivi = { ...q, note: d.note };
      });
    });
    const t = w.player.tombe;
    if (t && t.zone === zone) l.push({ x: t.x, y: t.y, genre: 'tombe', coul: 0xffffff });
    // 0.5 « monde vivant » : boss du monde (rouge), coffre d'invasion (violet), petits événements (orange)
    const vv = w.vueVivant;
    if (vv?.boss && !vv.boss.fin) l.push({ x: vv.boss.x, y: vv.boss.y, genre: 'vivant', coul: 0xe0402f });
    if (vv?.invasion?.coffre) l.push({ ...vv.invasion.coffre, genre: 'vivant', coul: 0xb07bff });
    for (const e of vv?.evenements ?? []) if (!e.fin) l.push({ x: e.x, y: e.y, genre: 'vivant', coul: 0xf08a2c });
    this.hud.marquesMini = l; this.hud.drapeauSuivi = suivi;
  }
  /** Signal Alt + clic (carte « suite » 14B) : cercles qui pulsent au sol, de la couleur du joueur, chez tout le groupe. */
  private signalG?: Phaser.GameObjects.Graphics;
  private dessinerSignaux() {
    const w = this.world, g = this.signalG ??= this.add.graphics().setDepth(1e5), zone = w.opts.zone ?? '';
    g.clear();
    w.players.forEach((o, i) => {
      const s = o.signal; if (!s || s.zone !== zone) return;
      const age = w.time - s.t, c = ISO.toScreen(s.x, s.y), coul = parseInt(COULEURS_GROUPE[i % COULEURS_GROUPE.length].slice(1), 16);
      for (const k of [0, 0.33, 0.66]) {
        const f = (age * 1.1 + k) % 1, a = Math.max(0, 1 - f) * Math.min(1, (SIGNAL_DUREE - age) * 2);
        g.lineStyle(4, coul, a); g.strokeEllipse(c.x, c.y, 40 + 140 * f, (40 + 140 * f) / 2);
      }
      g.fillStyle(coul, 0.8); g.fillCircle(c.x, c.y, 6);
    });
  }
  /** Maj enfoncée (maquette Osamodas 14B) : un fil de laisse relie l'Osamodas à chacune de ses bêtes (bleu pour une bête domptée). */
  private laisseG?: Phaser.GameObjects.Graphics;
  private dessinerLaisse() {
    const w = this.world, g = this.laisseG ??= this.add.graphics().setDepth(1e5);
    g.clear();
    if (!this.keys?.SHIFT?.isDown || w.player.dead || this.vitrine) return;
    const a = ISO.toScreen(w.player.x, w.player.y), t = this.time.now / 1000;
    for (const b of w.betes) {
      if (b.dead) continue;
      const c = ISO.toScreen(b.x, b.y), mx = (a.x + c.x) / 2, my = (a.y + c.y) / 2 + 14 + Math.sin(t * 3 + b.id) * 3;
      g.lineStyle(2, b.dompteT > 0 ? 0x7fd0ff : 0x9ad15a, 0.75);
      const crb = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(a.x, a.y - 30), new Phaser.Math.Vector2(mx, my), new Phaser.Math.Vector2(c.x, c.y - 20));
      crb.draw(g, 16);
    }
  }

  /** « Wabbits : 12A » : la nuit dehors (heure du PC, ou celle du panneau de test / des réglages), lue par la sim. */
  private nuitDehors(): boolean {
    return ambiance(this.panneau && this.panneau.heure !== 'auto' ? { ...this.reglages, heure: this.panneau.heure } : this.reglages, new Date(), false).nom === 'nuit';
  }
  /** Ambiance (render/ambiance.ts) : jour / soir / nuit selon l'heure du PC, lumière fixe dans les intérieurs. Quatre fois par seconde. */
  private updateAmbiance(force = false) {
    const now = this.time.now;
    if (!force && now - this.ambT < 250) return;
    this.ambT = now;
    const w = this.world, inside = !!w.worldGrid?.mapAt(w.player.x, w.player.y)?.inside;
    const a = ambiance(this.panneau && this.panneau.heure !== 'auto' ? { ...this.reglages, heure: this.panneau.heure } : this.reglages, new Date(), inside || !w.zone.open);   // Panneau test 9B
    this.worldView?.setAmbiance(a.tint, a.lumieres, a.soleil);
    Transparence.reglages.actif = this.reglages.transparence !== false;
    if (this.worldView) { this.worldView.vent = this.reglages.vent; this.worldView.eau = this.reglages.eau; if (this.worldView.parts) this.worldView.parts.actif = this.reglages.particules; }
    EntityView.ambiance = a.tintPerso;
    // couleurs adoucies (5B) : un filtre sur la caméra du jeu, seulement s'il sert (WebGL)
    const s = this.reglages.saturation, cam = this.cameras.main;
    if (Math.abs(s - 1) > 0.01 && cam.postFX) { this.sat ??= cam.postFX.addColorMatrix(); this.sat.set(matriceSaturation(s)); }
    else if (this.sat) { cam.postFX.remove(this.sat as unknown as Phaser.FX.Controller); this.sat = undefined; }
  }

  /** Sous-zones déjà vues (bandeau 2C : grand la première fois, petit ensuite) : par personnage. */
  private decouvrir(nom: string): boolean {
    if (this.test) { const z = this.test.zones ??= []; if (z.includes(nom)) return false; z.push(nom); return true; }
    if (!this.perso) return decouvrir(nom);
    if (this.perso.zones.includes(nom)) return false;
    this.perso.zones.push(nom);
    return true;
  }

  /** Vitrine de l'écran d'accueil (17A) : pas d'interface ni de joueur visible, les monstres ne le voient pas (mort pour eux),
   *  et la caméra glisse lentement d'une carte à l'autre autour du départ. Le « joueur » suit la caméra pour que les cartes
   *  se chargent et que les monstres autour vivent. */
  private tour: { x: number; y: number }[] = [];
  private initVitrine() {
    this.cameras.getCamera('ui')?.setVisible(false);
    this.cameras.getCamera('mini')?.setVisible(false);
    const w = this.world, wg = w.worldGrid, p = w.player;
    p.dead = true;
    // Accueil 6A : le fond montre la carte où le dernier perso s'est arrêté (si elle est dehors), sinon le départ
    const d = dernier(), e = d != null ? lirePersos()[d]?.etat : undefined, m = e && wg?.mapAt(e.x, e.y);
    if (e && m && !m.inside && w.zone.open) { p.x = e.x; p.y = e.y; }
    this.tour = [{ x: p.x, y: p.y }];
    if (wg && w.zone.open) {
      const [sx, sy] = m && !m.inside && e ? [m.x, m.y] : w.zone.open.start;
      // boucle sur les cartes du dehors autour du départ, dans l'ordre de l'angle
      const autour = wg.world.maps.filter(m => !m.inside && Math.abs(m.x - sx) <= 2 && Math.abs(m.y - sy) <= 2 && (m.x !== sx || m.y !== sy))
        .sort((a, b) => Math.atan2(a.y - sy, a.x - sx) - Math.atan2(b.y - sy, b.x - sx));
      for (const m of autour) {
        const free = wg.freeByMap.get(m.tag);
        if (free?.length) this.tour.push(wg.cellToWorld(free[Math.floor(free.length / 2)]));
      }
    }
    const s = ISO.toScreen(p.x, p.y);
    this.cameras.main.centerOn(s.x, s.y);
  }
  private updateVitrine(dt: number) {
    const p = this.world.player, n = this.tour.length;
    if (!n) return;
    // ~45 unités par seconde le long de la boucle : on voit le décor vivre sans que ça défile vite
    this.vitrineT += dt * 45;
    const seg = this.tour.map((a, i) => { const b = this.tour[(i + 1) % n]; return Math.hypot(b.x - a.x, b.y - a.y); });
    const total = seg.reduce((x, y) => x + y, 0);
    if (total > 0) {
      let d = this.vitrineT % total, i = 0;
      while (d > seg[i]) d -= seg[i++];
      const a = this.tour[i], b = this.tour[(i + 1) % n], t = seg[i] ? d / seg[i] : 0;
      p.x = a.x + (b.x - a.x) * t; p.y = a.y + (b.y - a.y) * t;
    }
    const s = ISO.toScreen(p.x, p.y), cam = this.cameras.main;
    cam.centerOn(cam.midPoint.x + (s.x - cam.midPoint.x) * 0.03, cam.midPoint.y + (s.y - 40 - cam.midPoint.y) * 0.03);
  }

  private calme = true; private calmeT = 0;
  private render() {
    const w = this.world, alive = new Set<number>(), wv = this.worldView, wg = w.worldGrid;
    const cam = this.cameras.main;
    // 7A : pendant un combat de boss, la caméra recule un peu pour voir ses zones
    const bossEnCombat = w.monsters.some(m => m.def.boss && !m.dead && m.state !== 'idle' && m.state !== 'return' && Math.hypot(m.x - w.player.x, m.y - w.player.y) < 900);
    const zoomVise = this.zoom * densite() * reculCamera() * (bossEnCombat ? DANGER.camera.recul : 1);
    if (Math.abs(cam.zoom - zoomVise) > 0.001) cam.setZoom(cam.zoom + (zoomVise - cam.zoom) * (bossEnCombat ? 0.04 : 0.2));
    this.updateAmbiance();
    this.son.update(!!wg?.mapAt(w.player.x, w.player.y)?.inside);
    Mesure.debut('decor'); wv?.update(w.player.x, w.player.y); Mesure.fin('decor');
    this.leverRideau(this.game.loop.delta / 1000);
    this.drawRageAura();
    this.drawAureoles();
    Mesure.debut('persos');
    for (const e of [...w.players, ...w.betes, ...w.monsters]) {
      // monde ouvert : on n'affiche que les monstres des cartes chargées (les autres vivent quand même dans la simulation)
      if (wv && wg && e !== w.player && !wv.isReady(wg.mapAt(e.x, e.y)?.tag)) continue;
      if (this.vitrine && e === w.player) continue;
      alive.add(e.id);
      // hors de l'écran (avec une marge) : la vue reste, mais on ne la met pas à jour
      if (e !== w.player) {
        const s = ISO.toScreen(e.x, e.y), r = cam.worldView;
        if (s.x < r.x - 250 || s.x > r.right + 250 || s.y < r.y - 150 || s.y > r.bottom + 350) {
          const vu = this.views.get(e.id);
          if (vu) { vu.hide(); this.vuPlanche.set(this.lookDe(e).atlas, this.time.now); }   // vue gardée : sa planche aussi
          continue;
        }
      }
      // bête de l'Osamodas : la planche de son rang suivant arrive d'avance, l'Éveil la change sans trou
      if (e instanceof Bete && e.def.suivant && LOOKS[`osa_${e.def.suivant}`]) this.planche(LOOKS[`osa_${e.def.suivant}`]);
      if (e instanceof Player ? e !== w.player && !this.vivantAllie(e) : !this.planche(this.lookDe(e))) { alive.delete(e.id); continue; }
      this.viewOf(e).sync(e);
    }
    for (const [id, v] of this.views) if (!alive.has(id)) { v.destroy(); this.views.delete(id); }
    Mesure.fin('persos');
    for (const [id, vv] of this.vivantsAllies) if (!w.players.some(q => q.id === id)) { vv?.destroy(); this.vivantsAllies.delete(id); }
    // Bastion partagé : les autres joueurs en ligne s'y promènent ; on donne aussi sa position
    if (EnLigne.connecte && !this.vitrine) {
      const p = w.player;
      EnLigne.position(this.miroir ? Coop.zoneMonde ?? '__groupe' : this.zoneId, p.x, p.y, p.facing, p.anim === 'run' ? 'run' : 'idle', this.time.now, this.lieuPartage(), p.montee);
    }
    // « En ligne : » 1C : aussi dans la Cité d'Astrub et aux abords des Zaaps ; les membres de son groupe y sont déjà en vrai (miroir)
    const lieu = !this.vitrine && (w.dansBastion && !this.miroir || !!this.lieuPartage());
    this.passantsEnLigne?.maj(lieu, this.game.loop.delta / 1000, w.player.x, w.player.y, this.miroir ? new Set(EnLigne.groupe?.membres.map(m => m.id) ?? []) : null);
    this.bullesChat?.maj(w, !!this.miroir);
    this.chat?.placer(this.hud.hautSuivi());
    this.dessinerLaisse();
    this.dessinerSignaux();
    this.dessinerSouffrance();
    this.dessinerPieges();
    this.dessinerLances();
    this.oublierPlanches();
    if (!this.vitrine) this.familierView?.maj(w, this.game.loop.delta / 1000);
    let enclos: Cavalier[] = [];
    if (this.enclosVue) {
      const ptr = this.input.activePointer, wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      enclos = this.enclosVue.maj(this.game.loop.delta / 1000, this.windows?.open ? null : ISO.toWorld(wp.x, wp.y));
    }
    if (!this.vitrine) this.montureView?.maj(w, this.game.loop.delta / 1000, p => p === w.player || alive.has(p.id), [...(lieu ? this.passantsEnLigne?.montes() ?? [] : []), ...enclos]);   // 14A : joueurs en ligne montés
    Mesure.debut('sil');
    if (this.transparence) {
      const caches: Cache[] = [];
      for (const e of [...w.players, ...w.betes, ...w.monsters]) {
        const v = this.views.get(e.id);
        if (v && alive.has(e.id) && !e.dead) caches.push({ id: e.id, sprite: v.sprite, joueur: e === w.player, w: Math.max(34, e.radius * 2.2), h: v.look.height * Math.abs(v.look.scale) });
      }
      this.transparence.update(this.game.loop.delta / 1000, caches);
    }
    Mesure.fin('sil');
    this.majApparence();
    // « Fluidité Thor : » 2B : le perso se prépare dans les moments calmes (combat relu 4 fois par seconde)
    if (this.time.now - this.calmeT > 250) { this.calmeT = this.time.now; this.calme = !enCombat(w); }
    Mesure.debut('perso'); this.vivant?.maj(3, this.calme); Mesure.fin('perso');
    this.windows?.majPerso(this.time.now);
    this.panneau?.maj(this.time.now);
    this.panneau?.editeur.dessiner(this, this.panneau.ouvert && this.panneau.ongletPlacement);
    if (this.snapCam && !this.vitrine) { const pv = this.viewOf(w.player).sprite; cam.centerOn(pv.x, pv.y - 30); this.snapCam = false; }
    const s = w.player.skill;
    if (s && 'charge' in s.def && s.def.charge && !s.def.move && s.t < s.def.impactAt) this.fx.chargeSparks(w.player.x, w.player.y);
    this.fx.draw(w.telegraphs, w.projectiles);
    if (w.players.some(q => q.cls.sadida)) this.fx.sadida(w.monsters, this.time.now / 1000);   // Sadida : lianes d'Infection, ronces
    // Aperçu du sort visé (ou survolé dans la barre), et portée de l'arme en maintenant Maj (9B)
    {
      const p = w.player, id = this.aimId ?? this.hoverId, ptr = this.input.activePointer;
      const wp = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2, m = this.monsterUnder(ptr);
      const aim = this.manAim ?? (m && !m.dead ? { x: m.x, y: m.y } : ISO.toWorld(wp.x, wp.y));
      this.fx.apercu(id && !p.dead ? apercuSort(w, id, aim) : null, p, w.monsters.filter(q => !q.dead), !!this.keys?.SHIFT?.isDown && !p.dead ? p.attackReach() : 0);
    }
    this.drawDrops();
    this.drawAutels();
    // monstre sous le curseur : pas de halo ni de bulle sur la ressource ou l'atelier derrière lui
    const mobSurvol = !!this.monsterUnder(this.input.activePointer);
    this.recolteView?.update(this.cameras.main, this.input.activePointer, mobSurvol);
    this.atelierView?.update(this.cameras.main, this.input.activePointer, mobSurvol);
    this.havreSacView?.update(this.game.loop.delta / 1000);
    this.meublesVue?.update(this.game.loop.delta / 1000);
    if (this.decoPanneau?.actif && this.meublesVue) this.meublesVue.apercu(this.decoPanneau.choisi, this.caseDeco(this.input.activePointer), this.decoPanneau.tourne);
    this.areneView?.update(this.game.loop.delta / 1000);
    if (this.world.arene && this.world.arene.dedale >= 0) this.worldView?.setDedale(this.world.arene.dedale);   // 0.6 (10A)
    this.vivantView?.update(this.game.loop.delta / 1000);
    this.guerreView?.update(this.game.loop.delta / 1000);
    this.siegeView?.update(this.game.loop.delta / 1000);
    this.brume?.update(this.game.loop.delta / 1000);
    this.questView?.update();
    this.passantsView?.update();
    this.publicArene?.update(this.game.loop.delta / 1000);
    this.dialogueView?.update();
    EntityView.temps = this.world.time;
    if (this.reglages.barresVie === 'survol' && !this.vitrine) EntityView.survol = this.monsterUnder(this.input.activePointer)?.id ?? null;
    Mesure.debut('hud'); this.hud.draw(this.fx.juice, this.game.loop.delta / 1000); Mesure.fin('hud');
    this.windows?.majTresor();
  }
}

/** Passage par le Havre-Sac (maquette Hub) : sortie à une position précise ou à un Zaap, entrée (retour), zones visitées. */
interface Transit { position?: { x: number; y: number }; point?: PointDeRetour; zaap?: string; retour?: RetourHavreSac; vues?: string[]; /** 10E : coop, le Havre-Sac de l'hôte */ sacHote?: SacVu }

/** Sous-zones déjà vues sans perso (mode dév), gardées dans le navigateur. Affichage seulement. */
function decouvrir(nom: string): boolean {
  try {
    const k = 'diablofus.zones', vues: string[] = JSON.parse(localStorage.getItem(k) ?? '[]');
    if (vues.includes(nom)) return false;
    localStorage.setItem(k, JSON.stringify([...vues, nom]));
  } catch { /* navigateur sans stockage : toujours le grand bandeau */ }
  return true;
}

/** Compte (succès du compte, 15A ; persos déjà joués, 7B), gardé dans le navigateur. Affichage seulement. */
function chargerCompte(): Compte {
  try { const c = JSON.parse(localStorage.getItem('diablofus.compte') ?? 'null'); if (c && Array.isArray(c.succes)) return { succes: c.succes, persos: +c.persos || 0 }; }
  catch { /* pas de stockage */ }
  return { succes: [], persos: 0 };
}
function sauverCompte(w: World, persos = 0) {
  const q = w.quetes; if (!q) return;
  try { localStorage.setItem('diablofus.compte', JSON.stringify({ succes: [...q.succes], persos: Math.max(q.compte.persos, persos) })); q.compte.persos = Math.max(q.compte.persos, persos); }
  catch { /* pas de stockage */ }
}
