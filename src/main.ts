import Phaser from 'phaser';
import { Mesure } from './render/mesureImages';
import { ZoneScene } from './render/zoneScene';
import { Accueil } from './render/accueil';
import { dernier, lirePersos, prendreSecours } from './render/persos';
import './render/phaserRapide';
import { brancherTexturesSures } from './render/texturesSures';
import { brancherTexturesGrandes } from './render/texturesGrandes';
import { preparerInstallation } from './render/installation';
import { Compte } from './render/compte';
import { brancherDensite, reglerDensite } from './render/pixel';
import { chargerReglages } from './render/ambiance';
import { prevenirCarteGraphique } from './render/fluidite';
import { adresseLadder } from './render/ladder';
import { MODE_ORDRES, MODE_IDLE } from './render/idle/mode';
import { IdleAccueil, demarrageIdle, type Onglet } from './render/idle/accueil';
import { demarrerManette, reglerControles } from './render/manette';
import { noterReprise, reglerModeConsole, repriseEnAttente } from './render/console';
import { brancherMiseAJour } from './render/miseAJour';
import { ecranCompagnon } from './render/compagnonPage';
import { brancherDiagGpu, uneTexture } from './render/diagGpu';

// Compte Discord (maquette « Vrai multi : ») : lit le jeton renvoyé par le serveur (#connexion=…) avant de regarder l'adresse
Compte.demarrer();

// Toujours la dernière version, même si le navigateur a gardé l'ancienne page (Mathis, AYN Thor)
brancherMiseAJour();

// Site installable comme application (bouton « Installer le jeu » de l'accueil)
preparerInstallation();

// Écran du bas de l'AYN Thor (maquette « Console : » 9A) : diablofus.com/#compagnon, sans le jeu
if (location.hash.startsWith('#compagnon')) ecranCompagnon();
else lancer();

function lancer() {
  // Carrés noirs sur console (2026-11-16) : textures refusées par la carte graphique, notées pour le rapport de l'écran du bas
  brancherDiagGpu();

  // Polices de Dofus 3 : chargées tout de suite, les textes de Phaser (dégâts, noms, HUD) les dessinent sur le canevas
  for (const f of ['400 13px Lexend', '600 13px Lexend', '700 13px Lexend', '13px Rowdies']) document.fonts?.load(f).catch(() => {});

  // Manette (maquette « Console : ») : lue dès l'écran d'accueil
  reglerControles(chargerReglages().controles); reglerModeConsole(chargerReglages().modeConsole);
  demarrerManette();

  // Téléphone et tablette (maquette « Accueil : » 7A) : écran léger, le jeu ne se charge que si on insiste
  // Diablofus en ordres (« Ordres téléphone : ») : fait pour le téléphone, pas d'écran « joue sur PC »
  demarrer();   // « Téléphone : » le jeu se joue au doigt (render/tactile.ts) : plus d'écran « joue sur PC »
}

function demarrer() {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#12141b',
    // fichiers lourds éventuellement servis par Cloudflare R2 (src/render/assetUrl.ts) : images demandées en CORS
    loader: { crossOrigin: 'anonymous' },
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    // essai lancé depuis l'écran du bas (carrés noirs sur console) : une texture par lot de dessin
    // carte graphique rapide demandée (portable à deux cartes, console) ; « Fluidité Thor : » 7B
    render: { powerPreference: 'high-performance', ...(uneTexture() ? { maxTextures: 1 } : {}) },
  });
  // « Fluidité Thor : » 1A : la mesure intégrée chronomètre chaque image, du début du pas à la fin du dessin
  game.events.on(Phaser.Core.Events.PRE_STEP, () => Mesure.ouvrir());
  game.events.on(Phaser.Core.Events.PRE_RENDER, () => Mesure.debut('dessin'));
  game.events.on(Phaser.Core.Events.POST_RENDER, () => { Mesure.fin('dessin'); Mesure.fermer(); });
  // Écran aux vrais pixels (maquette « Décors : » 1A) : canevas à la densité de l'écran, avant que Phaser le dimensionne
  reglerDensite(chargerReglages().resolution);   // Fluidité 3A, avant le premier dimensionnement
  brancherDensite(game);
  brancherTexturesSures(game);   // plus de jeu figé sur une texture détruite encore affichée (rapport du 2026-11-13)
  game.events.once(Phaser.Core.Events.READY, () => prevenirCarteGraphique(game));   // Fluidité 4A
  // Carrés noirs sur console (2026-11-16) : planches plus grandes que ce que le GPU accepte, recopiées en pages
  game.events.once(Phaser.Core.Events.READY, () => brancherTexturesGrandes(game));

  // Mode dév (#cra, #astrub, #jeu) : directement en jeu, sans perso ni sauvegarde. #test : partie de test (perso à part, outils sur F1). Sinon : écran d'accueil (17A),
  // avec la partie en vitrine derrière ; « Jouer » relance la scène avec le perso choisi.
  // (#ladder/Nom n'en est pas un, même si le nom contient « cra »)
  const lad = adresseLadder();
  const dev = !lad && /cra|astrub|jeu|test/.test(location.hash);
  if (dev) ZoneScene.clicJouer = 0;   // Arrivée 7A : en mode dév, chrono depuis l'ouverture de la page (console seulement)
  // « Confort 2 : » 8A : partie quittée en pleine console et page rechargée depuis : on reprend ce perso directement
  const reprise = dev || lad ? null : repriseEnAttente();
  // « Ordres téléphone : » 13A, 14A : bouton de notification ou raccourci de l'icône (#action=…) : droit dans la partie du dernier perso
  const action = MODE_ORDRES && /action=\w+/.test(location.hash) ? dernier() : null;
  // « Idle en jeu : » 1A : Diablofus Idle part droit en jeu avec le chef du groupe (l'accueil ne sert plus qu'au tout premier héros)
  const chefIdle = MODE_IDLE && !dev && !lad ? demarrageIdle() : null;
  const persoRepris = reprise != null && lirePersos()[reprise] ? reprise : action != null && lirePersos()[action] ? action : chefIdle;
  if (persoRepris != null) { prendreSecours(); ZoneScene.clicJouer = performance.now(); }
  game.scene.add('zone', ZoneScene, true, dev ? {} : persoRepris != null ? { slot: persoRepris } : { vitrine: true });
  const zone = () => game.scene.getScene('zone') as ZoneScene;
  // « Idle en jeu : » 5A : un héros tout juste créé rejoint le groupe, et on repart en jeu avec le chef
  const accueil = new Accueil(slot => { accueil.hide(); ZoneScene.clicJouer = performance.now(); zone().scene.restart({ slot: MODE_IDLE ? demarrageIdle() ?? slot : slot }); },
    // Accueil 8B : essayer une classe 60 s dans les Champs d'Astrub, puis retour à la création
    (classe, sexe, apparence) => { accueil.hide(); zone().scene.restart({ classe, zone: 'champs-astrub', essai: sexe, apparence }); });
  accueil.onOptions = () => zone().ouvrirOptions();
  // Diablofus Idle (4A + 4B) : son propre accueil ; celui de Diablofus ne sert plus qu'à créer un héros et au compte Discord
  const idle = MODE_IDLE ? new IdleAccueil({
    jouer: slot => { idle!.hide(); accueil.hide(); ZoneScene.clicJouer = performance.now(); zone().scene.restart({ slot }); },
    creer: () => { idle!.hide(); if (zone().enPartie) zone().scene.restart({ vitrine: true }); accueil.show('creation'); },
    options: () => zone().ouvrirOptions(),
    compte: () => { idle!.hide(); accueil.show('persos'); },
    enPartie: () => zone().enPartie,
    sauverJeu: () => zone().sauverMaintenant(),
    reformer: (slot, renait) => zone().reformer(slot, renait),
    majBonus: () => zone().majBonusIdle(),
  }) : null;
  // Idle : sans héros, page de bienvenue (6B) ; avec, retour direct en jeu
  const versJeuIdle = () => { const c = demarrageIdle(); if (c == null) { zone().scene.restart({ vitrine: true }); idle!.bienvenue(); } else { ZoneScene.clicJouer = performance.now(); zone().scene.restart({ slot: c }); } };
  if (idle) {
    accueil.versIdle = () => versJeuIdle();
    game.events.on('idle-fenetre', (onglet: Onglet) => idle.ouvrir(onglet));
    if (chefIdle != null) idle.enArriere();
  }
  game.events.on('accueil', (page?: 'creation' | 'persos', onglet?: Onglet) => {
    noterReprise(null); void Compte.toutEnvoyer();
    if (idle && !page) { idle.hide(); if (onglet) { zone().scene.restart({ vitrine: true }); idle.show(onglet); } else versJeuIdle(); return; }
    zone().scene.restart({ vitrine: true }); accueil.show(page ?? 'accueil');
  });
  // Ladder (maquette « Ladder : » 1C) : diablofus.com/#ladder ouvre le classement, #ladder/Nom la fiche d'un perso
  if (!dev) { if (lad) accueil.ouvrirLadder(lad.nom); else if (persoRepris == null) { if (idle) idle.bienvenue(); else accueil.show(); } }
  addEventListener('hashchange', () => { const l = adresseLadder(); if (l && accueil.visible) accueil.ouvrirLadder(l.nom); });

  // Accès console / tests automatisés
  (window as unknown as { game: Phaser.Game }).game = game;
}
