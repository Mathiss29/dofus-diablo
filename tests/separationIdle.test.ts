import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/**
 * Grand rangement (« Rangement : 2A+2B », 2026-12-03) : Diablofus Idle vit dans src/render/idle/ et src/sim/idle/,
 * par-dessus Diablofus. Seuls quelques « points de branchement » de Diablofus ont le droit d'importer un fichier de l'Idle.
 * Si ce test casse : soit ranger le nouveau code dans un dossier idle/, soit ajouter le fichier ici exprès (et le dire
 * dans docs/idle.md, rubrique « Points de branchement »).
 */
const BRANCHEMENTS = new Set([
  'src/main.ts',              // choisit la page : Diablofus ou Idle (data-jeu="idle")
  'src/render/accueil.ts',    // accueil en mode Idle + reprise des persos Idle du compte
  'src/render/persos.ts',     // clés de sauvegarde à part (diablofus.ordres.*)
  'src/render/son.ts',        // le son sait s'il joue dans l'Idle
  'src/render/zoneScene.ts',  // la scène de jeu monte le HUD, les menus et le pilote de l'Idle
  'src/sim/world.ts',         // le pilote joue pendant le pas de la sim
  'src/sim/player.ts',        // Player.pilote (état du pilote, propre au joueur)
  'src/sim/outilsTest.ts',    // bouton « Chasser ici » de la partie de test (F1)
]);

const RACINE = join(__dirname, '..');
function fichiers(d: string): string[] {
  return readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? fichiers(p) : p.endsWith('.ts') ? [p] : []; });
}
const rel = (p: string) => relative(RACINE, p).split(sep).join('/');
const estIdle = (p: string) => p.includes('/idle/');

describe('Diablofus Idle reste une couche par-dessus Diablofus', () => {
  it('seuls les points de branchement listés importent un fichier de l\'Idle', () => {
    const fautifs: string[] = [];
    for (const f of fichiers(join(RACINE, 'src')).map(rel)) {
      if (estIdle(f) || BRANCHEMENTS.has(f)) continue;
      const src = readFileSync(join(RACINE, f), 'utf8');
      if (/(from\s+|import\(\s*)['"][^'"]*\/idle\/[^'"]*['"]/.test(src)) fautifs.push(f);
    }
    expect(fautifs).toEqual([]);
  });

  it('la sim de l\'Idle n\'importe pas l\'affichage', () => {
    for (const f of fichiers(join(RACINE, 'src/sim/idle')).map(rel)) {
      const src = readFileSync(join(RACINE, f), 'utf8');
      expect(src, f).not.toMatch(/from\s+['"][^'"]*render\//);
      expect(src, f).not.toMatch(/from\s+['"]phaser['"]/);
    }
  });
});
