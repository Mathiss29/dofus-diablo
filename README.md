<p align="center"><img src="public/assets/logo/logo.png" alt="Diablofus : Les Douze Enfers" width="560"></p>

# Diablofus : Les Douze Enfers

Deux jeux dans l'univers de Dofus 3, sur le même code, jouables dans le navigateur :

| Jeu | Adresse | En deux mots |
| --- | --- | --- |
| **Diablofus** | [diablofus.com](https://diablofus.com/) | ARPG en temps réel : on incarne une classe de Dofus et on nettoie le Monde des Douze, avec un combat nerveux. Version 0.7, niveaux 1 à 120. |
| **Diablofus Idle** | [diablofus.com/idle](https://diablofus.com/idle) | Un groupe de héros joue seul dans le même monde ; on lui donne des ordres, on l'équipe, il renaît plus fort. |

- Comment est fait Diablofus, et où se trouve chaque système : [`docs/diablofus.md`](docs/diablofus.md)
- Comment est fait Diablofus Idle : [`docs/idle.md`](docs/idle.md)
- Règles pour travailler sur le dépôt : [`CLAUDE.md`](CLAUDE.md)
- Ce qui est sorti, côté joueur : le Journal du jeu (`src/data/journal.json`, onglet Journal de l'accueil)

## Lancer le jeu

```bash
npm install
node tools/hebergement/envoi.mjs --recuperer   # clone neuf : reprend les images et sons lourds sur R2
npm run dev        # http://localhost:5173 (Diablofus) et http://localhost:5173/idle (Idle)
npm test           # tests (vitest)
npm run build      # vérifie les types et construit le site dans dist/
```

Partie de test (tout débloqué, outils sur F1) : `http://localhost:5173/#test`.

## Le dépôt

```
src/
  sim/           La partie : joueurs, monstres, sorts, butin, monde. Sans affichage ni navigateur ;
    idle/        tourne aussi dans les tests, sur le serveur et dans le calcul hors ligne de l'Idle.
  render/        L'affichage Phaser, les fenêtres et le son. Lit la partie, ne la change jamais.
    idle/        L'interface propre à Diablofus Idle.
  data/          Le contenu en JSON (classes et sorts, monstres, zones, objets, quêtes, journal…).
index.html       Page de Diablofus.  idle.html : page de Diablofus Idle.  ordres.html : ancienne adresse de l'Idle.
public/          Icônes, manifestes d'appli, service worker. Les images et sons lourds sont sur R2 (assets.diablofus.com).
serveur/         Serveur Node : comptes Discord, parties en ligne, classement, Hôtel de Vente, boutique (LISEZMOI.md).
tools/           Extraction depuis Dofus 3, génération du contenu, hébergement, robot Discord (un LISEZMOI par dossier).
tests/           Tests de la simulation et des fenêtres.
android/         Appli « Diablofus Thor » (WebView) ; android-gecko/ : la même avec le moteur de Firefox, celle qui sert sur la Thor.
docs/            Fiches du jeu et de l'Idle.
```

## Mise en ligne

- Chaque fusion dans `main` publie le site sur GitHub Pages (`diablofus.com`), workflow `pages.yml`.
- Le serveur (`api.diablofus.com`) se met à jour tout seul depuis `main` (voir `serveur/LISEZMOI.md`).
- Les fichiers lourds (`.webp`, `.avif`, `.mp3`…) ne sont pas dans git : après un export, `node tools/hebergement/envoi.mjs`.

Les sprites, cartes et sons viennent de Dofus 3 (Ankama), utilisés avec autorisation, sans monétisation.
