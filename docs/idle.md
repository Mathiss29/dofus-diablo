# Diablofus Idle

Le jeu idle de Diablofus, à l'adresse **[diablofus.com/idle](https://diablofus.com/idle)**.
Un groupe de héros (un chef et jusqu'à 3 compagnons) joue seul dans le vrai monde de Diablofus, avec les vrais sorts,
monstres et butins. Le joueur ne le dirige jamais en combat : il lui donne des **ordres** (chasser ici, faire un donjon,
récolter, fabriquer, vendre, ranger au coffre…), règle ses tactiques, l'équipe et le fait renaître plus fort.

Historique des noms : « Escouade » (idée, 2026-11-29), puis « Diablofus en ordres » (V1, `ordres.html`), puis
**Diablofus Idle** (2026-12-01). Depuis le grand rangement du 2026-12-03, on dit **Idle** partout ; « ordres » ne désigne
plus que la mécanique (la file d'ordres du pilote).

## Ce que fait la page

1. `idle.html` lance le même `src/main.ts` que Diablofus, avec `<html data-mode="ordres" data-jeu="idle">`.
2. `src/render/idle/mode.ts` lit ces attributs (`MODE_ORDRES`, `MODE_IDLE`) : les persos, le coffre et les réglages
   passent sur des clés à part (`diablofus.ordres.*`), le tutoriel et le jeu en ligne de Diablofus sont coupés.
3. La scène de jeu de Diablofus (`zoneScene.ts`) monte le HUD, les menus et le pilote de l'Idle. Tout se fait en jeu :
   l'accueil n'apparaît qu'au tout premier lancement, sans héros.
4. Le **pilote** (`src/sim/idle/pilote.ts`) joue le perso à chaque pas de la simulation : déplacement, choix des cibles,
   sorts, jauges, esquive des grands sorts annoncés, réflexes (sac plein, PV bas, archimonstre…).
5. Hors ligne et onglet caché : la partie est rejouée sans affichage dans un Web Worker (`horsLigneWorker.ts`), par
   tranches, puis un rapport s'affiche au retour (100 % pendant 2 h, puis 75 % jusqu'à 8 h).

## Où est le code

| Fichier | Rôle |
| --- | --- |
| `src/sim/idle/pilote.ts` | Le pilote : file d'ordres, postures, règles par sort, réflexes, arbre du pilote (4 branches × 8 nœuds) |
| `src/sim/idle/etat.ts` | L'état du compte Idle : groupe, rôles, objectifs, contrats, défis, renaissance, Recherche, expéditions, boutique, Almanax, campagne |
| `src/sim/idle/partie.ts` | La partie sans affichage : hors ligne, rapport d'absence, Coach (rejoue un donjon avec la même graine) |
| `src/sim/idle/planificateur.ts` | Objectifs de fabrication : quoi récolter et fabriquer pour une recette |
| `src/sim/idle/prereglages.ts` | Files d'ordres toutes faites selon le niveau du perso |
| `src/sim/idle/estimations.ts` | Ce que le pilote va faire bientôt (niveau, temps), au rendement des dernières minutes |
| `src/render/idle/mode.ts` | Savoir si on est dans l'Idle, et les clés de sauvegarde à part |
| `src/render/idle/accueil.ts` | Démarrage de l'Idle, accueil du premier lancement, fenêtres Groupe / Objectifs / Renaissance / Journal |
| `src/render/idle/hud.ts` | La colonne du HUD (familles de boutons, héros suivi, bandeau du rapport) |
| `src/render/idle/menus.ts` | Les fenêtres propres à l'Idle et les barres ajoutées aux fenêtres de Diablofus |
| `src/render/idle/panneauOrdres.ts` | Le panneau de la file d'ordres en jeu |
| `src/render/idle/scene.ts` | Le groupe dans la scène : compagnons, reformation, renaissance |
| `src/render/idle/horsLigne.ts` + `horsLigneWorker.ts` | Sauvegarde du pilote, calcul hors ligne en tâche de fond |
| `src/render/idle/etat.ts` | Lire et écrire l'état du compte Idle (navigateur + compte Discord) |
| `src/render/idle/compte.ts` | Les persos de l'Idle sur le compte Discord (table à part côté serveur) |
| `src/render/idle/push.ts` | Notifications du téléphone (push) |
| `src/render/idle/telephone.ts` | L'interface au doigt de l'Idle |

Contenu : `src/data/idle.json` (rôles, règles, objectifs, contrats, renaissance, boutique…), `src/data/ordres.json`
(classes, branches et arbre du pilote, zones exclues de la chasse, positions), `src/data/journal-idle.json` (journal de l'Idle).

Serveur : `serveur/ordres.mjs` (routes `/ordres`, `/ordres/idle`, `/ordres/classement`, `/ordres/amis`) et
`serveur/push.mjs` (`/ordres/push/*`).

**Attention au nom « ordres »** : `src/sim/ordres.ts` et `src/render/ordres.ts` ne sont **pas** l'Idle. Ce sont les
commandes réseau de la coop de Diablofus (`ORDRES_JOUEUR`, `ORDRES_MONDE`).

## Points de branchement

Diablofus ne dépend de l'Idle qu'à ces endroits, vérifiés par `tests/separationIdle.test.ts` :

- `src/main.ts` : choisit la page à lancer ;
- `src/render/accueil.ts`, `persos.ts`, `son.ts`, `zoneScene.ts` : mode Idle, clés à part, HUD et menus ;
- `src/sim/world.ts`, `player.ts` (`Player.pilote`, dans `REFUS` du miroir), `outilsTest.ts` (bouton « Chasser ici »
  de la partie de test, F1).

Tout nouveau code de l'Idle va dans un dossier `idle/`. Un nouveau point de branchement s'ajoute exprès à la liste du test.

## Ce qu'il ne faut jamais changer

- Les clés du navigateur `diablofus.ordres.*` et `diablofus.apparatsIdle` : ce sont les sauvegardes des joueurs.
- Les routes serveur `/ordres/*` : les pages déjà ouvertes et le service worker les appellent.
- L'`id` du manifeste (`public/idle.webmanifest`, `"./idle.html"`) : c'est l'identité de l'appli installée.
- `ordres.html` : l'ancienne adresse redirige vers `idle`, avec son `#action=…`.

## Adresse

En ligne, GitHub Pages sert `idle.html` à l'adresse `/idle`. En dev (`npm run dev`), `vite.config.ts` fait pareil
(`/idle` et `/ordres` servent `idle.html`).

## Choix déjà tranchés

Voir la mémoire du projet (fiche `diablofus-idle`) : jamais de prise en main en combat, pas d'achat intégré,
niveaux 1 à 40 pour la V1, butin à part de Diablofus avec seulement des apparats en pont.
