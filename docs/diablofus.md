# Diablofus : Les Douze Enfers

ARPG en temps réel dans le Monde des Douze, à l'adresse **[diablofus.com](https://diablofus.com/)** (PC, clavier et
souris ou manette ; interface au doigt sur téléphone). Version publique : **0.7** (niveaux 1 à 120). Le plafond prévu est 200,
puis le Parangon.

Ce fichier dit où se trouve chaque système dans le code. Les choix de conception (maquettes tranchées par Mathis) sont dans
la mémoire du projet et dans la feuille de route ; le Journal du jeu (`src/data/journal.json`) raconte ce qui est sorti.

## La boucle de jeu

Créer un perso (11 classes) → tutoriel au Temple Céleste → Incarnam → Astrub → Amakna et le reste du monde, en suivant
la campagne (Carnet des Fêlures, touche W) et des contrats du jour → donjons en vagues avec clés → butin (6 raretés + Dofus),
Codex des pouvoirs, forgemagie → plus haut niveau, idoles pour monter la difficulté. Autour : métiers, Havre-Sac, familiers,
montures et élevage, Hôtel de Vente, coop à 2-4, boss du monde toutes les 3 h, invasions chaque heure.

## Les trois couches

| Dossier | Rôle | Règle |
| --- | --- | --- |
| `src/sim/` | La partie : joueurs, monstres, sorts, butin, monde | Jamais de Phaser, de `window` ni de `Math.random()` (hasard : `world.rng`). Toujours plusieurs joueurs (`world.players`). |
| `src/render/` | L'affichage Phaser, les fenêtres, le son | Lit l'état, consomme `world.drainEvents()`, ne change pas la partie. |
| `src/data/` | Le contenu en JSON (stats, sorts, zones, objets…) | Généré en grande partie par `tools/` depuis les données de Dofus 3. |

`serveur/` est le serveur Node (comptes Discord, parties en ligne, classement, HDV, boutique) : voir `serveur/LISEZMOI.md`.

## Où est chaque système

| Système | Simulation | Affichage | Données |
| --- | --- | --- | --- |
| Le monde, le pas de jeu | `world.ts`, `gridmap.ts`, `iso.ts`, `math.ts` | `zoneScene.ts`, `worldView.ts`, `mapView.ts` | `zones.json`, `carte.json` |
| Joueur, caractéristiques | `player.ts`, `caracs.ts`, `items.ts`, `entity.ts` | `hud.ts`, `windows.ts` | `classes.json` |
| Sorts des classes | `sorts.ts`, `sorts61.ts`, `sorts06.ts`, `sorts07.ts`, un fichier par classe à jauge (`sadida.ts`, `ecaflip.ts`, `sram.ts`…) | `spellTip.ts`, `fx.ts`, `looks.ts` | `classes.json`, `sorts.json`, `spellfx.json` |
| Monstres et leur IA | `monster.ts`, `elites.ts`, `placement.ts`, `danger.ts` | `entityView.ts`, `looks.ts` | `monsters.json`, `aggro.json`, `danger.json`, `placements.json` |
| Donjons en vagues | `arene.ts`, `arene06.ts`, `arene07.ts`, `waves.ts` | `areneView.ts`, `areneVue.ts` | `zones.json` |
| Butin, raretés, Dofus | `butin.ts`, `items.ts`, `dofus.ts`, `pouvoirs.ts`, `pouvoirsClasse.ts`, `codex.ts` | `butinVue.ts`, `codexVue.ts` | `items.json`, `butin.json`, `dofus.json`, `pouvoirs.json` |
| Forgemagie | `forgemagie.ts` | `forgeVue.ts` | `forgemagie.json` |
| Quêtes, campagne, contrats | `quests.ts`, `campagne.ts`, `contrats.ts`, `trajet.ts` | `carnet.ts`, `carnetFelures.ts` | `quetes.json`, `campagne.json` |
| Métiers, récolte | `metiers.ts`, `recolte.ts`, `artisans.ts`, `oeuvre.ts`, `commandes.ts`, `consommables.ts` | `atelierView.ts` | `recoltes.json`, `consommables.json` |
| Havre-Sac, coffre | `havresac.ts`, `deco.ts`, `meubles.ts`, `coffre.ts` | `havreSacView.ts`, `decoVue.ts` | `meubles.json`, `havresac_themes.json` |
| Familiers, montures, élevage | `menagerie.ts`, `montures.ts` | `familierView.ts`, `montureView.ts`, `elevageVue.ts`, `enclosVue.ts` | `familiers.json`, `montures.json` |
| Monde vivant (boss du monde, invasions) | `mondeVivant.ts`, `autels.ts`, `coffreFuyard.ts`, `renommee.ts` | `vivantView.ts` | `monde_vivant.json` |
| Idoles | `idoles.ts`, `idolesCombat.ts` | `idolesVue.ts` | `idoles.json` |
| Hôtel de Vente, boutique, apparats | `hdv.ts`, `magasin.ts`, `boutiqueOgrines.ts`, `apparats.ts`, `style.ts` | `hdvVue.ts` | `boutique*.json`, `apparat.json` |
| Coop et en ligne | `miroir.ts`, `ordres.ts` (commandes réseau), `etatMonde.ts`, `serveur.ts`, `verifSauvegarde.ts` | `coop.ts`, `compte.ts`, `persos.ts`, `miroir.ts` | |
| Sauvegarde | `sauvegarde.ts` | `persos.ts` (navigateur et compte) | |
| Parangon (en données, pas branché) | `parangon.ts` | | `parangon/` |
| Partie de test (`#test`, F1) | `outilsTest.ts`, `allie.ts` | `panneauTest.ts` | |

## Les touches par défaut

Elles se changent dans Options › Touches (`src/render/touches.ts`). Clic gauche : attaque et déplacement ; 1 à 6 : sorts ;
Espace : déplacement de classe (Bond, Saut…) ; Q : attaquer vers la souris ; E : potion ; X : action de classe (Coffre,
Main, Ralliement) ; I inventaire, C caractéristiques, S sorts, J métiers, M carte, H Havre-Sac, W campagne, O options.

## Applis

- `android/` : appli WebView « Diablofus Thor » pour la console AYN Thor (jeu en haut, `#compagnon` en bas). Gardée
  pour les appareils où la WebView d'Android est à jour.
- `android-gecko/` : la même appli avec le moteur de Firefox livré dedans. C'est celle qui sert sur la Thor, dont la
  WebView (version 109) ne se met plus à jour et ferme la page quand la mémoire graphique monte.

## Diablofus Idle

Le jeu idle tourne sur le même code : voir [`docs/idle.md`](idle.md).
