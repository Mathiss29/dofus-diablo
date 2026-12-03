import type Phaser from 'phaser';
import type { World } from '../../sim/world';
import type { Player } from '../../sim/player';
import {
  ARBRE, BRANCHES, CHASSE_V1, DONJONS_V1, PILOTE, ajouterOrdre, bonus, cleClasse, monterOrdre, nomOrdre, oublierArbre, ordreChasserIci,
  pauserPilote, peutPrendre, pointsLibres, prendreNoeud, regleSac, repondre, retirerOrdre, tailleFile, texteClasse,
  type EtatPilote, type Fin, type Ordre, type Posture, type RegleSac, type RegleSort,
} from '../../sim/idle/pilote';
import { planifier, recettesVisables, type Plan } from '../../sim/idle/planificateur';
import { coachConseils, minutesOrdres, type RapportHorsLigne } from '../../sim/idle/partie';
import { estimer, niveauApres } from '../../sim/idle/estimations';
import { PREREGLAGES, dureeFile, ordresPrereglage, prereglageDuMoment, sousZones, suivreNiveau, type CleReglage, type SousZone } from '../../sim/idle/prereglages';
import { RARITY_COLORS, type Rarity } from '../../sim/items';
import ORDRES from '../../data/ordres.json';
import CARTE from '../../data/carte.json';
import { CLE_INTRO, GANYMEDE, POSTURES, REFLEXES, REGLES, REGLES_SAC, avance, connecte, duree, esc, horloge, vu, type OptionsPanneau } from './panneauOrdres';
import { v } from '../assetUrl';
import { activerPush, envoyerPrefs, etatPush, lirePrefs, type EtatPush } from './push';

/** « Diablofus en ordres » au téléphone (ligne « Ordres téléphone : » du 2026-11-30) : un écran entier fait pour le doigt,
 *  à la place de la fenêtre du PC. Le héros et le monde en vignette en haut (1A), la fin prévue, les préréglages (6A-6C),
 *  les onglets en bas, le bouton « ＋ Ordre » en trois étapes (4A) ou sur la carte (4B). En paysage, deux colonnes (18A) ;
 *  sur un téléphone déplié, le monde à gauche et la file avec le journal à droite (19A + 19B).
 *  Comme PanneauOrdres, il lit l'état du pilote et ses boutons changent les ordres du perso. */

type Onglet = 'file' | 'combat' | 'arbre' | 'fabriquer' | 'journal';
const ONGLETS: [Onglet, string, string][] = [['file', 'File', '☰'], ['combat', 'Combat', '⚔'], ['arbre', 'Arbre', '✦'], ['fabriquer', 'Fabriquer', '⚒'], ['journal', 'Journal', '✎']];
const CLE_FILES = 'diablofus.ordres.files';
const FILTRES: [string, string, LigneGenre[]][] = [['tout', 'Tout', []], ['niveau', 'Niveaux', ['niveau']], ['butin', 'Butin', ['butin']], ['mort', 'Défaites', ['mort']], ['ordre', 'Ordres', ['ordre', 'decision']]];
type LigneGenre = EtatPilote['journal'][number]['genre'];
const POSITIONS = (ORDRES as unknown as { positions?: Record<string, [number, number]> }).positions ?? {};
interface Peinte { img: string; w: number; h: number; k: number; ox: number; oy: number; mw: number; mh: number }
const CD = CARTE as unknown as { peintes: Record<string, Peinte>; mondes: Record<string, { peinte: number; nom: string }> };
interface FileGardee { nom: string; file: Ordre[]; suivre: boolean }

/** Écran téléphone quand l'appareil est tactile ou l'écran étroit (choix forçable : localStorage diablofus.ordres.ecran = tel | pc). */
export function ecranTelephoneOrdres(): boolean {
  try { const f = localStorage.getItem('diablofus.ordres.ecran'); if (f === 'tel') return true; if (f === 'pc') return false; } catch { /* rien */ }
  if (/[#&]tel\b/.test(location.hash)) return true;
  return matchMedia('(pointer: coarse)').matches || innerWidth < 760;
}

const CSS = `
#ot{position:fixed;inset:0;z-index:30;display:grid;background:#0d0f14;color:#e8e2d4;font:500 14px/1.4 Lexend,Nunito,system-ui,sans-serif;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;
  padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left);grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto auto minmax(0,1fr) auto;grid-template-areas:"tete" "vig" "fin" "puces" "corps" "nav"}
#ot *{box-sizing:border-box}
#ot button{font:600 14px Lexend,sans-serif;color:#e8e2d4;background:#232a1a;border:1px solid #4d5a2c;border-radius:10px;padding:10px 12px;touch-action:manipulation;cursor:pointer}
#ot button.ok{background:linear-gradient(#a9d84a,#6f9e22);border-color:#c9f07a;color:#13200a}
#ot button.g{background:#1b1e26;border-color:#3a3f4c}
#ot button.rouge{background:#3a1a16;border-color:#a4553f;color:#ffb9a8}
#ot button:disabled{opacity:.4}
#ot button:active{transform:scale(.97)}
#ot .tete{grid-area:tete;display:flex;align-items:center;gap:10px;padding:8px 12px}
#ot .tete img{width:44px;height:44px;object-fit:contain;border-radius:50%;background:#1b1e26;border:2px solid #c9a35a}
#ot .tete .id{flex:1;min-width:0;display:grid;gap:2px}
#ot .tete b{font:400 17px Rowdies,Lexend,sans-serif;color:#f4ead0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ot .tete .pv{height:7px;border-radius:4px;background:#2a1414;overflow:hidden}#ot .tete .pv i{display:block;height:100%;background:linear-gradient(90deg,#d9473a,#f0735f)}
#ot .tete .etat{font-size:12px;color:#c9a35a}
#ot .tete button{padding:8px 12px;font-size:13px}
#ot .vig{grid-area:vig;position:relative;margin:0 12px;height:min(30vh,240px);border-radius:14px;overflow:hidden;background:#000;box-shadow:0 0 0 1px #c9a35a55}
#ot .vig #game{position:absolute;inset:0;pointer-events:none}
#ot .vig .voile{position:absolute;inset:0}
#ot .vig .ordre{position:absolute;left:8px;bottom:8px;right:52px;padding:5px 9px;border-radius:8px;background:#000b;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ot .vig .rep{position:absolute;right:8px;bottom:8px;width:36px;height:36px;padding:0;border-radius:50%;background:#000b;border-color:#c9a35a77;font-size:16px}
#ot.replie .vig{height:44px}#ot.replie .vig #game{visibility:hidden}
#ot.replie .vig::after{content:'Monde en veille : la partie continue';position:absolute;left:12px;top:12px;font-size:12.5px;color:#a7a28a}
#ot.grand .fab{display:none}
#ot.grand .vig{position:fixed;inset:0;margin:0;height:auto;border-radius:0;z-index:5}
#ot.grand .vig .ordre{top:calc(10px + env(safe-area-inset-top));bottom:auto;right:10px;left:10px;font-size:14px}
#ot .fin{grid-area:fin;display:flex;flex-wrap:wrap;gap:4px 12px;padding:8px 14px 2px;font-size:12.5px;color:#a7a28a}
#ot .fin b{color:#f4ead0;font-weight:600}
#ot .puces{grid-area:puces;padding:6px 12px 4px}
#ot .bonjour{font-size:13px;color:#cfc9b8;margin:0 2px 6px}#ot .bonjour b{color:#f4d27a}
#ot .rang{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}#ot .rang::-webkit-scrollbar{display:none}
#ot .puce{flex:none;padding:8px 12px;border-radius:20px;background:#1b1e26;border:1px solid #3a3f4c;font-size:13px;white-space:nowrap}
#ot .puce.mom{border-color:#c9a35a;background:#2a2516;color:#f4ead0}
#ot .puce.garde{border-style:dashed}
#ot .corps{grid-area:corps;overflow:auto;padding:6px 12px 90px;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
#ot h4{margin:14px 2px 8px;font:400 15px Rowdies,Lexend,sans-serif;color:#f4ead0;display:flex;justify-content:space-between;align-items:baseline}
#ot h4 small{font:500 12px Lexend,sans-serif;color:#a7a28a}
#ot .mini{color:#a7a28a;font-size:12.5px}
#ot .nav{grid-area:nav;display:grid;grid-template-columns:repeat(5,1fr);border-top:1px solid #2a2f3a;background:#12151c;padding-bottom:env(safe-area-inset-bottom)}
#ot .nav button{border:0;border-radius:0;background:none;padding:8px 0 7px;display:grid;justify-items:center;gap:1px;font-size:11.5px;color:#8e8a78}
#ot .nav button i{font-style:normal;font-size:19px;line-height:1.1}
#ot .nav button.on{color:#f4d27a;box-shadow:inset 0 3px #c9a35a;background:#1a1810}
#ot .nav button .pt{position:absolute;margin:-2px 0 0 18px;width:8px;height:8px;border-radius:50%;background:#e8743b}
#ot .fab{position:fixed;right:calc(16px + env(safe-area-inset-right));bottom:calc(70px + env(safe-area-inset-bottom));z-index:6;padding:14px 18px;border-radius:28px;font:400 16px Rowdies,Lexend,sans-serif;box-shadow:0 6px 18px #000c}
#ot .frise{position:relative;height:46px;margin:4px 2px 12px;border-radius:8px;background:#151820;border:1px solid #2a2f3a;overflow:hidden}
#ot .frise .seg{position:absolute;top:0;bottom:0;border-right:1px solid #0d0f14;display:flex;align-items:center;padding:0 6px;font-size:11px;color:#12141b;overflow:hidden;white-space:nowrap}
#ot .frise .mk{position:absolute;top:0;bottom:0;width:2px;background:#f4d27a}
#ot .frise .mk span{position:absolute;bottom:2px;left:4px;font-size:10.5px;color:#f4d27a;white-space:nowrap;text-shadow:0 0 3px #000}
#ot .frise .mk.sac{background:#e8743b}#ot .frise .mk.sac span{color:#ffb38a}
#ot .frise .h{position:absolute;top:2px;font-size:10px;color:#a7a28a}
#ot .carte{position:relative;margin-bottom:8px;border-radius:12px;background:#171a22;border:1px solid #2a2f3a;padding:11px 12px;touch-action:pan-y;transition:transform .18s,opacity .18s}
#ot .carte.prem{border-color:#c9a35a;background:#1f1c14}
#ot .carte.auto{border-style:dashed;border-color:#e8743b88;background:#1d1612}
#ot .carte b{display:block;font-size:14.5px;color:#f4ead0}
#ot .carte .av{display:flex;justify-content:space-between;font-size:12px;color:#a7a28a;margin-top:3px}
#ot .carte .barre{height:5px;margin-top:7px;border-radius:3px;background:#ffffff12;overflow:hidden}#ot .carte .barre i{display:block;height:100%;background:#c9a35a}
#ot .carte.leve{z-index:3;box-shadow:0 10px 26px #000d,0 0 0 2px #f4d27a;transition:none}
#ot .carte.part{transform:translateX(-110%)!important;opacity:0}
#ot .vide{padding:18px;text-align:center;border-radius:12px;border:1px dashed #3a3f4c;color:#a7a28a}
#ot .ligne{display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #ffffff0d}
#ot .ligne>span{flex:1;min-width:0}
#ot .postures{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#ot .postures button{display:grid;gap:3px;text-align:left;padding:10px;font-size:13px}
#ot .postures button small{font:500 11px Lexend,sans-serif;color:#a7a28a}
#ot .postures button.on,#ot .choix.on{background:#3b3216;border-color:#f4d27a;color:#f4ead0}
#ot input[type=range]{width:100%;height:32px;accent-color:#c9a35a}
#ot select,#ot input[type=search],#ot input[type=text],#ot input[type=number]{font:500 15px Lexend,sans-serif;color:#e8e2d4;background:#0f1117;border:1px solid #3a3f4c;border-radius:10px;padding:10px 12px;width:100%}
#ot .sort{display:grid;grid-template-columns:40px 1fr;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #ffffff0d}
#ot .sort img{width:40px;height:40px;border-radius:50%;background:#1b1e26;border:1px solid #3a3f4c}
#ot .sort .rg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-top:5px}#ot .sort .rg::-webkit-scrollbar{display:none}
#ot .choix{flex:none;padding:7px 10px;font-size:12.5px;border-radius:16px;background:#1b1e26;border:1px solid #3a3f4c}
#ot .sacs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#ot .sacs button{text-align:left;display:grid;gap:3px;font-size:13px;padding:10px}
#ot .sacs button small{font:500 11px/1.35 Lexend,sans-serif;color:#a7a28a}
#ot .case{display:flex;align-items:center;gap:12px;padding:11px 2px;border-bottom:1px solid #ffffff0d}
#ot .case input{width:22px;height:22px;accent-color:#c9a35a}
#ot .conseil{padding:10px 12px;border-radius:10px;background:#6fa8dc1f;border-left:3px solid #6fa8dc;margin:6px 0;font-size:13.5px}
#ot .conseil button{margin-top:8px;padding:7px 12px;font-size:13px}
#ot .branches{display:flex;gap:6px;margin-bottom:8px}
#ot .branches button{flex:1;padding:9px 4px;font-size:13px;border-color:var(--c);background:#151820}
#ot .branches button.on{background:var(--c);color:#12141b}
#ot .noeud{padding:11px 12px;margin-bottom:8px;border-radius:12px;background:#171a22;border:1px solid #2a2f3a}
#ot .noeud.pris{border-color:var(--c);background:color-mix(in srgb,var(--c) 18%,#171a22)}
#ot .noeud b{font:400 15px Rowdies,Lexend,sans-serif;color:#f4ead0}
#ot .noeud p{margin:4px 0 8px;font-size:13px;color:#cfc9b8}
#ot .rec{display:flex;align-items:center;gap:10px;padding:9px 2px;border-bottom:1px solid #ffffff0d}
#ot .rec .ic,#ot .ob .ic{width:40px;height:40px;flex:none;background:#1b1e26 center/contain no-repeat;border-radius:8px;border:1px solid #3a3f4c}
#ot .rec span{flex:1;min-width:0}#ot .rec small{display:block;color:#a7a28a;font-size:12px}
#ot .filtres{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:6px}#ot .filtres::-webkit-scrollbar{display:none}
#ot .jl{display:flex;gap:10px;padding:8px 2px;border-bottom:1px solid #ffffff0a;font-size:13.5px}
#ot .jl i{font-style:normal;width:22px;text-align:center}#ot .jl small{color:#6f6b5c;min-width:38px}
#ot .jl.mort{color:#ff9a7a}#ot .jl.niveau{color:#f4d27a}#ot .jl.ordre{color:#9fc6ee}#ot .jl.butin{color:#b6e3a5}
#ot .heure{padding:11px 12px;margin-bottom:6px;border-radius:10px;background:#171a22;border:1px solid #2a2f3a;font-size:13.5px}
#ot .heure b{color:#f4ead0}
#ot .bulle{position:fixed;left:12px;right:12px;bottom:calc(64px + env(safe-area-inset-bottom));z-index:8;display:grid;grid-template-columns:44px 1fr;gap:10px;align-items:start;padding:12px;border-radius:14px;background:#1d1a14f7;border:1px solid #e8743b;box-shadow:0 10px 30px #000d}
#ot .bulle .anneau{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font:600 13px Lexend,sans-serif;background:conic-gradient(#e8743b var(--p),#ffffff14 0)}
#ot .bulle .anneau span{width:34px;height:34px;border-radius:50%;background:#1d1a14;display:grid;place-items:center}
#ot .bulle .opts{grid-column:1/3;display:flex;gap:8px;flex-wrap:wrap}
#ot .bulle .opts button{flex:1 1 40%}
#ot .plein{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:24px;background:radial-gradient(#3a2412,#0b0c10 75%)}
#ot .plein .c{max-width:480px;width:100%;display:grid;gap:14px;text-align:center}
#ot .plein small{color:#f08a2c;font:700 12px Nunito,sans-serif;letter-spacing:.25em;text-transform:uppercase}
#ot .plein h3{margin:0;font:400 24px Rowdies,Lexend,sans-serif;color:#f4ead0}
#ot .plein .anneau{margin:auto;width:64px;height:64px;font-size:16px}#ot .plein .anneau span{width:52px;height:52px}
#ot .plein .opts{display:grid;gap:10px}#ot .plein .opts button{padding:16px;font-size:16px}
#ot .voileF{position:fixed;inset:0;z-index:15;background:#000a}
#ot .feuille{position:fixed;left:0;right:0;bottom:0;z-index:16;max-height:88vh;display:flex;flex-direction:column;border-radius:18px 18px 0 0;background:#151820;border-top:1px solid #c9a35a77;box-shadow:0 -10px 30px #000c;padding-bottom:env(safe-area-inset-bottom)}
#ot .feuille .poignee{width:42px;height:5px;border-radius:3px;background:#3a3f4c;margin:8px auto 2px}
#ot .feuille .ft{display:flex;align-items:center;gap:10px;padding:6px 14px 8px}
#ot .feuille .ft b{flex:1;font:400 18px Rowdies,Lexend,sans-serif;color:#f4ead0}
#ot .feuille .ft button{padding:6px 12px}
#ot .feuille .fc{overflow:auto;padding:0 14px 16px}
#ot .feuille .bas{display:flex;gap:8px;padding:10px 14px 14px;border-top:1px solid #2a2f3a}
#ot .feuille .bas button{flex:1;padding:13px}
#ot .etapes{display:flex;gap:6px;padding:0 14px 8px}#ot .etapes span{flex:1;height:4px;border-radius:2px;background:#2a2f3a}#ot .etapes span.on{background:#c9a35a}
#ot .tuiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#ot .tuiles button{display:grid;gap:4px;text-align:left;padding:14px 12px;font-size:15px}
#ot .tuiles button i{font-style:normal;font-size:24px}
#ot .tuiles button small{font:500 12px/1.35 Lexend,sans-serif;color:#a7a28a}
#ot .zc{position:relative;margin-bottom:10px;border-radius:14px;overflow:hidden;border:1px solid #2a2f3a;background:#171a22 center/cover no-repeat}
#ot .zc.on{border-color:#f4d27a;box-shadow:0 0 0 2px #f4d27a55}
#ot .zc .zi{padding:12px;background:linear-gradient(90deg,#0d0f14f0 45%,#0d0f1488)}
#ot .zc b{font:400 16px Rowdies,Lexend,sans-serif;color:#f4ead0}
#ot .zc .tag{position:absolute;right:10px;top:10px;padding:3px 9px;border-radius:12px;font-size:11.5px;font-weight:700}
#ot .zc .tag.c{background:#6f9e22;color:#fff}#ot .zc .tag.p{background:#c9a35a;color:#12141b}#ot .zc .tag.d{background:#a4553f;color:#fff}#ot .zc .tag.f{background:#3a3f4c;color:#cfc9b8}
#ot .zc .mons{font-size:12px;color:#cfc9b8;margin-top:4px}
#ot .zc .drops{display:flex;gap:6px;margin-top:6px}#ot .zc .drops i{width:30px;height:30px;border-radius:6px;background:#0d0f14 center/contain no-repeat;border:1px solid #3a3f4c}
#ot .bascule{display:flex;gap:6px;margin-bottom:10px}#ot .bascule button{flex:1;padding:8px}
#ot .plan{position:relative;border-radius:12px;overflow:hidden;background:#0b0c10;border:1px solid #2a2f3a}
#ot .plan img{display:block;width:100%;height:auto;opacity:.92}
#ot .plan .pin{position:absolute;transform:translate(-50%,-50%);padding:4px 8px;border-radius:12px;font-size:11px;font-weight:700;white-space:nowrap;background:#12141bdd;border:1px solid #c9a35a;color:#f4ead0}
#ot .plan .pin.on{background:#f4d27a;color:#12141b}
#ot .plan .pin.d{border-color:#a4553f;color:#ffb9a8}
#ot .est{margin-top:12px;padding:12px;border-radius:12px;background:#1f1c14;border:1px solid #c9a35a66;font-size:13.5px}
#ot .est b{color:#f4d27a}
#ot .toast{position:fixed;left:50%;bottom:calc(132px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:12;display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:12px;background:#262a34;box-shadow:0 8px 20px #000c;font-size:13.5px;max-width:92vw}
#ot .toast button{padding:6px 12px;font-size:13px}
#ot .histoires{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:2px}#ot .histoires::-webkit-scrollbar{display:none}
#ot .hist{flex:0 0 86%;scroll-snap-align:center;padding:16px;border-radius:16px;background:linear-gradient(160deg,#232016,#14161c);border:1px solid #c9a35a55;display:grid;gap:8px;align-content:start;min-height:280px}
#ot .hist small{color:#c9a35a;font:700 11px Nunito,sans-serif;letter-spacing:.2em;text-transform:uppercase}
#ot .hist h3{margin:0;font:400 22px Rowdies,Lexend,sans-serif;color:#f4ead0}
#ot .hist .ch{display:grid;grid-template-columns:1fr 1fr;gap:8px}#ot .hist .ch div{padding:10px;border-radius:10px;background:#ffffff0a;text-align:center;font-size:12px;color:#a7a28a}#ot .hist .ch b{display:block;font:400 19px Rowdies,Lexend,sans-serif;color:#f4ead0}
#ot .ob{display:flex;align-items:center;gap:10px;padding:6px 0}#ot .ob span{flex:1;font-size:13.5px}
#ot .rapport{position:fixed;inset:0;z-index:18;background:#0b0c10f2;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:20px 14px calc(20px + env(safe-area-inset-bottom))}
#ot .rapport .bas{display:flex;gap:8px}#ot .rapport .bas button{flex:1;padding:13px}
#ot .gany{position:fixed;inset:0;z-index:19;display:grid;place-items:end center;background:#0b0c10cc;padding:16px 14px calc(20px + env(safe-area-inset-bottom))}
#ot .gany .c{width:100%;max-width:520px;padding:18px;border-radius:16px;background:#171a22;border:1px solid #c9a35a77;display:grid;gap:10px}
#ot .gany h3{margin:0;font:400 20px Rowdies,Lexend,sans-serif;color:#f4ead0}
#ot .gany p{margin:0;font-size:15px;line-height:1.5}
/* paysage (18A) : le héros et le monde à gauche, les onglets à droite */
#ot.paysage{grid-template-columns:minmax(0,44%) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto auto;grid-template-areas:"tete corps" "vig corps" "fin corps" "puces corps" "puces nav"}
#ot.paysage .vig{height:auto;min-height:120px}
#ot.paysage .corps{padding-bottom:20px}
#ot.paysage .fab{bottom:calc(62px + env(safe-area-inset-bottom))}
#ot.paysage .bulle{left:auto;width:min(420px,54%)}
#ot.paysage .feuille{left:auto;width:min(560px,70%);max-height:94vh;border-radius:18px 0 0 0}
/* déplié (19A + 19B) : onglets en haut à droite, file et journal ensemble */
#ot.deplie{grid-template-columns:minmax(0,46%) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto auto;grid-template-areas:"tete nav" "vig corps" "vig corps" "fin corps" "puces corps"}
#ot.deplie .vig{height:auto}
#ot.deplie .nav{border-top:0;border-bottom:1px solid #2a2f3a}
#ot.deplie .corps{padding-bottom:20px}
#ot.deplie .fab{bottom:calc(20px + env(safe-area-inset-bottom))}
#ot.deplie .bulle{left:auto;width:min(460px,50%);bottom:calc(20px + env(safe-area-inset-bottom))}
#ot.deplie .feuille{left:auto;width:min(600px,54%);max-height:94vh;border-radius:18px 0 0 0}
#ot.deplie .jdeux{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
`;

interface OptionsTel extends OptionsPanneau {
  /** Le jeu Phaser (son canevas passe dans la vignette). */
  game?: Phaser.Game;
  /** Nom du perso (celui de la sauvegarde). */
  nom?: string;
  /** 17B : le monde n'est plus dessiné (la partie continue). */
  veille?: (oui: boolean) => void;
}

export class EcranOrdres {
  private root: HTMLDivElement;
  private style: HTMLStyleElement;
  private vig: HTMLDivElement;
  private gameEl: HTMLElement | null;
  private gameParent: Node | null = null;
  private gameSuivant: Node | null = null;
  private onglet: Onglet = 'file';
  private branche = Object.keys(BRANCHES)[0];
  private filtre = 'tout';
  private parHeure = false;
  private recherche = '';
  private textes: Record<string, string> = {};
  private decisionVue: string | null = null;
  private feuille: HTMLDivElement | null = null;
  private toastT = 0;
  private coachTexte = '';
  private mode = '';
  private replie = false;
  private glisse: { el: HTMLElement; i: number; x0: number; y0: number; t0: number; leve: boolean; dx: number; dy: number; timer: number } | null = null;
  private quitter: (() => void)[] = [];
  private push: EtatPush = 'impossible';

  constructor(private world: World, private opts: OptionsTel = {}) {
    this.style = document.createElement('style'); this.style.textContent = CSS; document.head.appendChild(this.style);
    const r = this.root = document.createElement('div'); r.id = 'ot';
    r.innerHTML = `<div class="tete"></div><div class="vig"><div class="voile"></div><div class="ordre"></div><button type="button" class="rep" data-a="replier" aria-label="Replier le monde">▴</button></div>
      <div class="fin"></div><div class="puces"></div><div class="corps"></div>
      <div class="nav">${ONGLETS.map(([k, n, i]) => `<button type="button" data-onglet="${k}"><i>${i}</i>${n}</button>`).join('')}</div>
      <button type="button" class="fab ok" data-a="nouveau">＋ Ordre</button><div class="dec"></div>`;
    document.body.appendChild(r);
    this.vig = r.querySelector('.vig')!;
    // le canevas du jeu passe dans la vignette (1A) ; rendu à sa place au départ
    this.gameEl = document.getElementById('game');
    if (this.gameEl) { this.gameParent = this.gameEl.parentNode; this.gameSuivant = this.gameEl.nextSibling; this.vig.prepend(this.gameEl); this.rafraichirJeu(); }
    r.addEventListener('click', e => this.clic(e));
    r.addEventListener('input', e => this.saisie(e));
    r.addEventListener('change', e => this.change(e));
    this.brancherGestes();
    const taille = () => { this.disposer(); this.rafraichirJeu(); };
    addEventListener('resize', taille); this.quitter.push(() => removeEventListener('resize', taille));
    const cache = () => this.opts.veille?.(document.hidden || this.replie);
    document.addEventListener('visibilitychange', cache); this.quitter.push(() => document.removeEventListener('visibilitychange', cache));
    this.disposer();
    this.dessinerOnglet(true);
    this.maj();
    etatPush().then(st => { this.push = st; if (this.onglet === 'file') this.dessinerOnglet(true); }).catch(() => {});
    const action = /action=(\w+)/.exec(location.hash)?.[1];
    if (action) { history.replaceState(null, '', location.pathname + location.search); try { localStorage.setItem(CLE_INTRO, '1'); } catch { /* rien */ } }
    if (action && this.faire(action)) return;
    if (!vu()) this.montrerGanymede();
    else if (opts.rapport) this.montrerRapport(opts.rapport);
  }

  /** 13A, 14A : action demandée par un bouton de notification ou un raccourci de l'icône (#action=…), faite tout de suite. */
  private faire(action: string): boolean {
    const e = this.e, p = this.p, w = this.world;
    if (!e) return false;
    if (action === 'rapport') { if (this.opts.rapport) this.montrerRapport(this.opts.rapport); else this.toast('Pas de nouveau rapport depuis ton dernier passage'); return true; }
    if (action === 'pause') { if (!e.pause) pauserPilote(p, true); this.toast('En pause : touche Reprendre quand tu veux'); }
    else if (action === 'nuit' || action === 'midi' || action === 'donjon') {
      const f = ordresPrereglage(w, p, action);
      e.file = []; e.cours = null; e.cible = null; e.voie = null; e.vers = null;
      for (const o of f) ajouterOrdre(w, p, o);
      if (e.pause) pauserPilote(p, false);
      this.toast(`${PREREGLAGES.find(x => x.cle === action)!.nom} relancée : ${f.length} ordre${f.length > 1 ? 's' : ''}`);
    } else if (action === 'ici') { ajouterOrdre(w, p, ordreChasserIci(w, p), true); if (e.pause) pauserPilote(p, false); this.toast('Chasse ici, tout de suite'); }
    else return false;
    this.sauver(); this.maj();
    if (this.opts.rapport && action !== 'pause') this.montrerRapport(this.opts.rapport);
    return true;
  }

  private get p(): Player { return this.world.players[0]; }
  private get e() { return this.p.pilote; }

  private rafraichirJeu() { requestAnimationFrame(() => this.opts.game?.scale.refresh()); }

  /** Portrait, paysage (18A) ou déplié (19A). */
  private disposer() {
    const w = innerWidth, h = innerHeight;
    const m = w >= 700 && h >= 560 && w / h < 1.6 ? 'deplie' : w > h ? 'paysage' : 'portrait';
    if (m === this.mode) return;
    this.root.classList.remove('deplie', 'paysage', 'portrait'); this.root.classList.add(m); this.mode = m;
    this.textes = {}; this.dessinerOnglet(true);
  }

  private poser(sel: string, html: string) {
    if (this.textes[sel] === html) return;
    this.textes[sel] = html;
    const el = this.root.querySelector(sel); if (el) el.innerHTML = html;
  }

  /** Deux fois par seconde (la scène l'appelle). */
  maj() {
    const p = this.p, e = this.e, w = this.world;
    const etat = !e ? 'Sans ordre' : e.pause ? 'En pause' : p.dead ? 'À terre, se relève…' : e.decision ? 'Attend ta décision' : e.cible != null ? 'Combat' : e.cours?.phase === 'voyage' ? 'En route' : 'En chemin';
    const cls = cleClasse(p);
    this.poser('.tete', `<img src="assets/accueil/c_${cls}.png" alt=""><div class="id"><b>${esc(this.opts.nom || p.nom || p.cls.name)} · niv. ${p.level}</b>
      <div class="pv"><i style="width:${Math.round(Math.max(0, p.hp) / Math.max(1, p.maxHp) * 100)}%"></i></div><span class="etat">${etat}${e && pointsLibres(e) > 0 ? ` · ${pointsLibres(e)} pt${pointsLibres(e) > 1 ? 's' : ''} de Maîtrise` : ''}</span></div>
      <button type="button" class="g" data-a="pause">${e?.pause ? '▶ Reprendre' : '❚❚ Pause'}</button>`);
    const o = e?.file[0];
    this.poser('.vig .ordre', o ? `▶ ${esc(nomOrdre(w, o))}${e?.cours ? ` · ${esc(avance(e, o))}` : ''}` : 'Aucun ordre : il chasse là où il est');
    // fin prévue, sac, niveau (1A, 21B)
    if (e) {
      const est = estimer(e, p), mins = minutesOrdres(e), borne = mins.length > 0 && mins.every(m => m != null);
      const total = borne ? (mins as number[]).reduce((a, b) => a + b, 0) : null;
      const l: string[] = [];
      if (total != null) l.push(`File finie à <b>${heureDans(total)}</b>`);
      else if (e.file.length) l.push('File <b>sans fin</b>');
      l.push(`Sac <b>${p.bag.length} / ${p.tailleSac}</b>${est.sacPlein != null && est.sacPlein > 0 && est.sacPlein < 3600 ? ` · plein dans ≈ ${duree(est.sacPlein / 60)}` : ''}`);
      if (est.niveau != null) l.push(`Niveau ${p.level + 1} dans <b>≈ ${duree(est.niveau / 60)}</b>`);
      this.poser('.fin', l.map(x => `<span>${x}</span>`).join(''));
    }
    this.dessinerPuces();
    this.dessinerOnglet();
    this.dessinerDecision();
    this.poser('.nav', ONGLETS.map(([k, n, i]) => `<button type="button" data-onglet="${k}" class="${k === this.onglet ? 'on' : ''}"><i>${i}</i>${n}${k === 'arbre' && e && pointsLibres(e) > 0 ? '<span class="pt"></span>' : ''}</button>`).join(''));
  }

  // --- Préréglages (6A, 6B, 6C) -----------------------------------------------------------------------------------
  private dessinerPuces() {
    const e = this.e; if (!e) return;
    const h = new Date().getHours(), mom = prereglageDuMoment(h);
    const l = [...PREREGLAGES].sort((a, b) => (a.cle === mom ? -1 : b.cle === mom ? 1 : 0));
    const gardees = lireFiles();
    let bonjour = '';
    if (!e.file.length || e.pause) {
      const pr = PREREGLAGES.find(x => x.cle === mom)!, f = ordresPrereglage(this.world, this.p, mom), m = dureeFile(f), est = estimer(e, this.p);
      const niv = m != null && est.xpMin > 0 ? niveauApres(this.p, est.xpMin, m) : null;
      bonjour = `<p class="bonjour">${h >= 18 || h < 5 ? 'Bonsoir' : 'Bonjour'} ! ${mom === 'nuit' ? 'Ce soir' : mom === 'midi' ? 'Ce midi' : 'Maintenant'} : <b>${pr.icone} ${pr.nom}</b>${niv && niv > this.p.level ? `, ≈ niveau ${niv} ${mom === 'nuit' ? 'au réveil' : 'à la fin'}` : ''}.</p>`;
    }
    this.poser('.puces', `${bonjour}<div class="rang">${l.map(x => `<button type="button" class="puce ${x.cle === mom ? 'mom' : ''}" data-pre="${x.cle}">${x.icone} ${x.nom}</button>`).join('')}
      ${gardees.map((g, i) => `<button type="button" class="puce garde" data-garde="${i}">★ ${esc(g.nom)}</button>`).join('')}</div>`);
  }

  private montrerPrereglage(cle: CleReglage | null, garde: number | null) {
    const e = this.e; if (!e) return;
    const w = this.world, p = this.p, g = garde != null ? lireFiles()[garde] : null;
    const pr = cle ? PREREGLAGES.find(x => x.cle === cle)! : null;
    const file = cle ? ordresPrereglage(w, p, cle) : g ? (g.suivre ? suivreNiveau(w, p, g.file) : g.file.map(o => ({ ...o }))) : [];
    const m = dureeFile(file), est = estimer(e, p), niv = m != null && est.xpMin > 0 ? niveauApres(p, est.xpMin, m) : null;
    const place = tailleFile(e) - e.file.length;
    this.ouvrirFeuille(pr ? `${pr.icone} ${pr.nom}` : `★ ${esc(g!.nom)}`, `
      ${pr ? `<p class="mini">${esc(pr.texte)}</p>` : g!.suivre ? '<p class="mini">Les zones de chasse suivent ton niveau.</p>' : ''}
      ${file.map((o, i) => `<div class="ligne"><span>${i + 1}. ${esc(nomOrdre(w, o))}</span></div>`).join('') || '<p class="mini">Rien à ton niveau pour l\'instant.</p>'}
      <div class="est">${m != null ? `Durée : <b>${duree(m)}</b> de jeu.` : 'Sans fin prévue.'}${niv && niv > p.level ? ` À ce rythme, <b>niveau ${niv}</b> à la fin.` : est.xpMin <= 0 ? ' Estimation du niveau après quelques minutes de jeu.' : ''}</div>
      ${g ? `<div class="case"><input type="checkbox" data-suivre="${garde}" ${g.suivre ? 'checked' : ''}><span>Les zones suivent mon niveau</span></div><button type="button" class="rouge" data-oublier="${garde}" style="width:100%;margin-top:8px">Oublier cette file</button>` : ''}`,
    `<button type="button" class="g" data-pfile="ajouter" ${file.length && file.length <= place ? '' : 'disabled'}>Ajouter</button><button type="button" class="ok" data-pfile="remplacer" ${file.length ? '' : 'disabled'}>Remplacer la file</button>`,
    f => {
      f.addEventListener('click', ev => {
        const b = (ev.target as HTMLElement).closest('button'); if (!b) return;
        if (b.dataset.pfile) {
          if (b.dataset.pfile === 'remplacer') { e.file = []; e.cours = null; e.cible = null; e.voie = null; e.vers = null; }
          for (const o of file) ajouterOrdre(w, p, o);
          if (e.pause) pauserPilote(p, false);
          this.sauver(); this.fermerFeuille(); this.toast(`${pr ? pr.nom : g!.nom} : ${file.length} ordre${file.length > 1 ? 's' : ''} dans la file`);
        } else if (b.dataset.oublier != null) { const l = lireFiles(); l.splice(Number(b.dataset.oublier), 1); ecrireFiles(l); this.fermerFeuille(); this.textes = {}; this.maj(); }
      });
      f.addEventListener('change', ev => {
        const t = ev.target as HTMLInputElement;
        if (t.dataset.suivre != null) { const l = lireFiles(); const x = l[Number(t.dataset.suivre)]; if (x) { x.suivre = t.checked; ecrireFiles(l); } }
      });
    });
  }

  private garderFile() {
    const e = this.e; if (!e || !e.file.length) return;
    this.ouvrirFeuille('★ Garder cette file', `<p class="mini">Elle apparaîtra dans tes préréglages, sous la vignette.</p>
      <input type="text" data-f="nomfile" maxlength="24" placeholder="Nom (ex. Ma soirée)" value="Ma file">
      <div class="case"><input type="checkbox" data-f="suivre" checked><span>Les zones de chasse suivent mon niveau</span></div>
      ${e.file.map((o, i) => `<div class="ligne"><span>${i + 1}. ${esc(nomOrdre(this.world, o))}</span></div>`).join('')}`,
    '<button type="button" class="ok" data-g="ok">Garder</button>', f => {
      f.addEventListener('click', ev => {
        if (!(ev.target as HTMLElement).closest('[data-g=ok]')) return;
        const nom = ((f.querySelector('[data-f=nomfile]') as HTMLInputElement).value.trim() || 'Ma file').slice(0, 24);
        const l = lireFiles(); l.push({ nom, file: e.file.map(o => ({ ...o })), suivre: (f.querySelector('[data-f=suivre]') as HTMLInputElement).checked }); ecrireFiles(l.slice(-6));
        this.fermerFeuille(); this.toast(`« ${nom} » gardée dans tes préréglages`); this.textes = {}; this.maj();
      });
    });
  }

  // --- Onglets -----------------------------------------------------------------------------------------------------
  private dessinerOnglet(force = false) {
    const e = this.e; if (!e) { this.poser('.corps', '<p class="mini">Le pilote est coupé.</p>'); return; }
    if (this.glisse?.leve) return;   // pas de redessin pendant qu'une carte est soulevée
    const corps = this.root.querySelector('.corps') as HTMLElement;
    const actif = document.activeElement as HTMLElement | null;
    if (!force && actif && corps.contains(actif) && /INPUT|SELECT/.test(actif.tagName)) return;   // ne pas couper une saisie
    let h = '';
    if (this.onglet === 'file') h = this.mode === 'deplie' ? `<div class="jdeux"><div>${this.ongletFile(e)}</div><div>${this.ongletJournal(e)}</div></div>` : this.ongletFile(e);
    else if (this.onglet === 'combat') h = this.ongletCombat(e);
    else if (this.onglet === 'arbre') h = this.ongletArbre(e);
    else if (this.onglet === 'fabriquer') h = this.ongletFabriquer();
    else h = this.ongletJournal(e);
    if (force) delete this.textes['.corps'];
    this.poser('.corps', h);
  }

  private ongletFile(e: EtatPilote): string {
    const w = this.world, p = this.p, mins = minutesOrdres(e), est = estimer(e, p);
    let h = `<h4>File d'ordres <small>${e.file.length} / ${tailleFile(e)}</small></h4>`;
    // frise des prochaines heures (2B)
    const conn = mins.map(m => m ?? 120), tot = Math.min(8 * 60, Math.max(30, conn.reduce((a, b) => a + b, 0)));
    if (e.file.length) {
      const cols = ['#c9a35a', '#8fae5a', '#6fa8dc', '#b77cf0', '#d9845a', '#7fc4b8', '#c96fa8'];
      let x = 0, segs = '';
      e.file.forEach((o, i) => { const l = Math.min(conn[i], tot - x); if (l <= 0) return; segs += `<div class="seg" style="left:${x / tot * 100}%;width:${l / tot * 100}%;background:${cols[i % cols.length]}">${esc(court(nomOrdre(w, o)))}</div>`; x += l; });
      const mk = (min: number | null, cls: string, t: string) => (min != null && min > 0 && min < tot ? `<div class="mk ${cls}" style="left:${min / tot * 100}%"><span>${t}</span></div>` : '');
      const heures = [1, 2, 4, 6, 8].filter(hh => hh * 60 < tot).map(hh => `<span class="h" style="left:${hh * 60 / tot * 100}%">${hh} h</span>`).join('');
      h += `<div class="frise">${segs}${heures}${mk(est.niveau != null ? est.niveau / 60 : null, '', `niv. ${p.level + 1}`)}${mk(est.sacPlein != null ? est.sacPlein / 60 : null, 'sac', 'sac plein')}</div>`;
    }
    if (!e.file.length) h += '<div class="vide">File vide : il chasse là où il est.<br>Touche <b>＋ Ordre</b> ou un préréglage.</div>';
    e.file.forEach((o, i) => {
      const m = mins[i];
      const pc = i === 0 && e.cours ? progression(e, o) : null;
      h += `<div class="carte ${i ? '' : 'prem'}" data-i="${i}"><b>${i ? `${i + 1}. ` : '▶ '}${esc(nomOrdre(w, o))}</b>
        <div class="av"><span>${i === 0 && e.cours ? esc(avance(e, o)) || 'en cours' : 'en attente'}</span><span>${m != null ? `≈ ${duree(m)}` : 'sans fin'}</span></div>
        ${pc != null ? `<div class="barre"><i style="width:${Math.round(pc * 100)}%"></i></div>` : ''}</div>`;
      // 21B : le sac plein annoncé avant l'ordre où il arrivera
      if (i === 0 && est.sacPlein != null && est.sacPlein > 0 && !e.file.some(x => x.k === 'vendre' || x.k === 'coffre') && (m == null || est.sacPlein / 60 < m)) {
        const r = regleSac(e);
        h += `<div class="carte auto"><b>Sac plein dans ≈ ${duree(est.sacPlein / 60)}</b><div class="av"><span>${r === 'demander' ? 'Il te demandera quoi faire' : `Il ira : ${REGLES_SAC.find(x => x[0] === r)![1]}`}, puis reviendra ici</span></div></div>`;
      }
    });
    if (e.file.length) h += `<p class="mini" style="margin:4px 2px 10px">Glisse une carte vers la gauche pour la retirer, garde le doigt dessus pour la déplacer, touche-la pour les détails.</p>
      <button type="button" class="g" data-a="garder" style="width:100%">★ Garder cette file</button>`;
    return h + this.alertes(e);
  }

  /** 14B + 14C : quelles alertes, sur l'appli et/ou Discord, et les heures calmes. */
  private alertes(e: EtatPilote): string {
    const P = lirePrefs(), ps = this.push;
    const heures = (k: number, v: number) => `<select data-calme="${k}" style="width:auto">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === v ? 'selected' : ''}>${h} h</option>`).join('')}</select>`;
    const etat = ps === 'actif' ? '<span class="mini" style="color:#b6e3a5">Notifications activées sur ce téléphone ✓</span>'
      : ps === 'deconnecte' ? '<span class="mini">Connecte-toi avec Discord à l\'accueil pour recevoir les alertes.</span>'
      : ps === 'refuse' ? '<span class="mini">Notifications bloquées : autorise-les dans les réglages du navigateur pour diablofus.com.</span>'
      : ps === 'impossible' ? '<span class="mini">Ce navigateur ne sait pas recevoir de notifications. Installe le site comme une appli (menu ⋮ › Installer).</span>'
      : '<button type="button" class="ok" data-a="push" style="width:100%">🔔 Activer les notifications</button>';
    return `<h4>Alertes</h4>${etat}
      <div class="case"><input type="checkbox" data-pref="fin" ${P.fin ? 'checked' : ''}><span>File finie <small class="mini">(avec « Voir le rapport » et « Relancer Ma nuit »)</small></span></div>
      <div class="case"><input type="checkbox" data-pref="niveau" ${P.niveau ? 'checked' : ''}><span>Niveau gagné <small class="mini">(estimé quand tu quittes)</small></span></div>
      <div class="case"><input type="checkbox" data-pref="sac" ${P.sac ? 'checked' : ''}><span>Sac plein <small class="mini">(estimé, il suit ta règle)</small></span></div>
      <div class="case"><input type="checkbox" data-f="alerte" ${e.reglages.alerte !== false ? 'checked' : ''}><span>Aussi un message privé Discord quand la file est finie</span></div>
      <div class="case" style="gap:8px"><span style="flex:1">Heures calmes</span>${heures(0, P.calme[0])}<span>à</span>${heures(1, P.calme[1])}</div>
      <p class="mini">Ce qui arrive pendant les heures calmes attend le matin.${connecte() ? '' : ' Connecte-toi avec Discord pour garder ta partie sur ton compte.'}</p>`;
  }

  private ongletCombat(e: EtatPilote): string {
    const p = this.p, R = e.reglages, cls = cleClasse(p);
    let h = '';
    const cs = coachConseils({ e, p });   // 8B : le Coach en premier, avec « Appliquer »
    if (cs.length) h += `<h4>Coach</h4>${cs.map((c, i) => `<div class="conseil">${esc(c.texte)}${c.reglage ? `<br><button type="button" class="ok" data-coach="${i}">Appliquer</button>` : ''}</div>`).join('')}`;
    h += `<h4>Façon de combattre</h4><p class="mini">${esc(texteClasse(cls))}</p><div class="postures">${POSTURES.map(([k, n, t]) => `<button type="button" class="${R.posture === k ? 'on' : ''}" data-posture="${k}">${n}<small>${t}</small></button>`).join('')}</div>
      <h4>Potion <small>sous ${Math.round(R.potion * 100)} % de PV${bonus(e, 'potion') ? ` (+${Math.round(bonus(e, 'potion') * 100)} % avec l'arbre)` : ''}</small></h4>
      <input type="range" data-f="potion" min="10" max="90" step="5" value="${Math.round(R.potion * 100)}">`;
    if (R.distance) h += `<h4>Distance <small>${R.distance} (0 = au contact)</small></h4><input type="range" data-f="distance" min="0" max="400" step="20" value="${R.distance}">`;
    h += '<h4>Sorts</h4>';
    for (const id of p.bar) {
      if (!id || id === p.autoAttack || id === 'arme') continue;
      const sp = p.spell(id); if (!sp || sp.move) continue;
      const cur = R.sorts[id] ?? 'toujours';
      h += `<div class="sort"><img src="assets/ui/sorts/sort_${sp.itemIcon ?? sp.icon}.png" alt="" onerror="this.style.visibility='hidden'"><div><b>${esc(sp.name)}</b><div class="rg">${REGLES.map(([k, n]) => `<button type="button" class="choix ${cur === k ? 'on' : ''}" data-sort="${id}" data-regle="${k}">${n}</button>`).join('')}</div></div></div>`;
    }
    const rs = regleSac(e);
    h += `<h4>Sac plein</h4><div class="sacs">${REGLES_SAC.map(([k, n, t]) => `<button type="button" class="${rs === k ? 'choix on' : ''}" data-sac="${k}">${n}<small>${t}</small></button>`).join('')}</div>
      <h4>Réflexes</h4>${REFLEXES.map(([k, n]) => `<label class="case"><input type="checkbox" data-reflexe="${k}" ${R.reflexes[k] ? 'checked' : ''}><span>${n}</span></label>`).join('')}
      <p class="mini">Sans réponse en ${PILOTE.decision + bonus(e, 'decision')} s, il prend le choix surligné.</p>
      <h4>Vrai Coach (donjons)</h4><p class="mini">Il rejoue le donjon depuis l'entrée sous trois réglages et te dit lequel passe.</p>
      <select data-f="coach">${Object.values(DONJONS_V1).flat().map(n => `<option>${esc(n)}</option>`).join('')}</select>
      <button type="button" class="ok" data-a="coach" style="width:100%;margin-top:8px" ${this.opts.coach ? '' : 'disabled'}>Essayer</button><div>${this.coachTexte}</div>`;
    return h;
  }

  private ongletArbre(e: EtatPilote): string {
    const def = BRANCHES[this.branche];
    let h = `<h4>Arbre du pilote <small>${pointsLibres(e)} point${pointsLibres(e) > 1 ? 's' : ''} libre${pointsLibres(e) > 1 ? 's' : ''}</small></h4>
      <div class="branches">${Object.entries(BRANCHES).map(([k, d]) => `<button type="button" style="--c:${d.couleur}" class="${k === this.branche ? 'on' : ''}" data-branche="${k}">${esc(d.nom)}</button>`).join('')}</div>
      <p class="mini">${esc(def.texte)} Balaie pour changer de branche.</p><div class="pg-arbre">`;
    for (const n of ARBRE.filter(x => x.b === this.branche)) {
      const pris = e.arbre.includes(n.id), dispo = peutPrendre(e, n.id);
      h += `<div class="noeud ${pris ? 'pris' : ''}" style="--c:${def.couleur}"><b>${esc(n.nom)}</b><p>${esc(n.texte)}</p>${pris ? '<span class="mini">Pris ✓</span>' : `<button type="button" class="${dispo ? 'ok' : 'g'}" data-noeud="${n.id}" ${dispo ? '' : 'disabled'}>Prendre</button>`}</div>`;
    }
    h += `</div><p class="mini">Un point de Maîtrise par niveau gagné ici, et un toutes les 2 h de jeu.</p><button type="button" class="rouge" data-a="oublier" ${e.arbre.length ? '' : 'disabled'} style="width:100%">Rendre tous les points</button>`;
    return h;
  }

  private ongletFabriquer(): string {
    const w = this.world, p = this.p, r = this.recherche.trim().toLowerCase();
    const l = recettesVisables(w, p).filter(x => !r || x.nom.toLowerCase().includes(r) || x.metier.toLowerCase().includes(r)).slice(0, 40);
    return `<h4>Viser un objet</h4><p class="mini">Choisis un objet : il te dit ce qui manque, où le trouver et combien de temps ça prend, puis met les ordres dans la file.</p>
      <input type="search" data-f="recherche" placeholder="Chercher (nom ou métier)" value="${esc(this.recherche)}">
      ${l.map(x => { const res = w.opts.items?.recipes?.[x.i]?.result; return `<div class="rec" data-recette="${x.i}"><i class="ic" style="${iconeStyle(w, res)}"></i><span>${esc(x.nom)}<small>${esc(x.metier)} ${x.level}</small></span><span style="flex:none;color:#c9a35a">›</span></div>`; }).join('') || '<p class="mini">Aucune recette trouvée.</p>'}`;
  }

  private ongletJournal(e: EtatPilote): string {
    const F = FILTRES.find(f => f[0] === this.filtre)!;
    let h = `<h4>Journal <small><button type="button" class="choix ${this.parHeure ? 'on' : ''}" data-a="parheure">Par heure</button></small></h4>`;
    if (this.parHeure) {   // 10B : une ligne par heure
      const maintenant = Date.now(), parH = new Map<number, Record<string, number>>();
      for (const l of e.journal) {
        const t = new Date(maintenant - (e.horloge - l.t) * 1000), k = new Date(t.getFullYear(), t.getMonth(), t.getDate(), t.getHours()).getTime();
        const c = parH.get(k) ?? {}; c[l.genre] = (c[l.genre] ?? 0) + 1; parH.set(k, c);
      }
      const n = (c: Record<string, number>, g: string, s: string, pl: string) => (c[g] ? `${c[g]} ${c[g] > 1 ? pl : s}` : '');
      h += [...parH.entries()].sort((a, b) => b[0] - a[0]).slice(0, 24).map(([k, c]) => `<div class="heure"><b>${new Date(k).getHours()} h</b> : ${[n(c, 'niveau', 'niveau', 'niveaux'), n(c, 'butin', 'objet', 'objets'), n(c, 'mort', 'défaite', 'défaites'), n(c, 'ordre', 'ordre', 'ordres')].filter(Boolean).join(', ') || 'chasse tranquille'}</div>`).join('') || '<p class="mini">Rien pour l\'instant.</p>';
      return h;
    }
    h += `<div class="filtres">${FILTRES.map(([k, n]) => `<button type="button" class="choix ${k === this.filtre ? 'on' : ''}" data-filtre="${k}">${n}</button>`).join('')}</div>`;
    const ic: Record<string, string> = { niveau: '★', butin: '◆', mort: '✝', ordre: '▶', decision: '?', info: '·' };
    const lignes = [...e.journal].reverse().filter(l => !F[2].length || F[2].includes(l.genre)).slice(0, 80);
    h += lignes.map(l => `<div class="jl ${l.genre}" ${l.genre === 'butin' ? `data-butin="${esc(l.texte)}"` : ''}><small>${horloge(l.t)}</small><i>${ic[l.genre] ?? '·'}</i><span>${esc(l.texte)}</span></div>`).join('') || '<p class="mini">Rien pour l\'instant.</p>';
    return h;
  }

  // --- Décisions (11A, 11B) -----------------------------------------------------------------------------------------
  private dessinerDecision() {
    const d = this.e?.decision;
    const cle = d ? `${d.id}:${d.texte}` : null;
    if (cle !== this.decisionVue) {
      this.decisionVue = cle; delete this.textes['.dec'];
      if (d) try { navigator.vibrate?.(d.id === 'archi' || d.id === 'legendaire' ? [200, 120, 400] : 180); } catch { /* rien */ }
    }
    if (!d) { this.poser('.dec', ''); return; }
    const pct = Math.max(0, Math.min(100, d.reste / d.total * 100)), s = Math.ceil(d.reste);
    const opts = d.options.map((x, i) => `<button type="button" class="${i === d.defaut ? 'ok' : 'g'}" data-rep="${i}">${esc(x)}</button>`).join('');
    const grand = d.id === 'archi' || d.id === 'legendaire';
    this.poser('.dec', grand
      ? `<div class="plein"><div class="c"><small>${d.id === 'archi' ? 'Archimonstre en vue' : 'Objet Légendaire'}</small><h3>${esc(d.texte)}</h3><div class="anneau" style="--p:${pct}%"><span>${s}</span></div><div class="opts">${opts}</div></div></div>`
      : `<div class="bulle"><div class="anneau" style="--p:${pct}%"><span>${s}</span></div><div>${esc(d.texte)}</div><div class="opts">${opts}</div></div>`);
  }

  // --- Clics --------------------------------------------------------------------------------------------------------
  private clic(ev: MouseEvent) {
    const t = ev.target as HTMLElement, b = t.closest('button') as HTMLButtonElement | null;
    const p = this.p, e = this.e, w = this.world;
    if (this.glisse?.leve) return;
    if (!b) {
      if (t.closest('.vig') && !this.replie) { this.root.classList.toggle('grand'); this.rafraichirJeu(); return; }   // 17A
      if (this.root.classList.contains('grand')) { this.root.classList.remove('grand'); this.rafraichirJeu(); return; }
      const c = t.closest('.carte[data-i]') as HTMLElement | null; if (c && e) { this.detailsOrdre(Number(c.dataset.i)); return; }
      const r = t.closest('[data-recette]') as HTMLElement | null; if (r) { this.montrerPlan(planifier(w, p, Number(r.dataset.recette), 1)); return; }
      const bu = t.closest('[data-butin]') as HTMLElement | null; if (bu) { const id = objetDuTexte(w, bu.dataset.butin ?? ''); if (id) this.ficheObjet(id); return; }
      return;
    }
    if (b.dataset.onglet) { this.onglet = b.dataset.onglet as Onglet; this.dessinerOnglet(true); (this.root.querySelector('.corps') as HTMLElement).scrollTop = 0; this.maj(); return; }
    if (b.dataset.pre) { this.montrerPrereglage(b.dataset.pre as CleReglage, null); return; }
    if (b.dataset.garde) { this.montrerPrereglage(null, Number(b.dataset.garde)); return; }
    if (b.dataset.rep && e) { repondre(w, p, Number(b.dataset.rep)); this.sauver(); this.maj(); return; }
    if (b.dataset.filtre) { this.filtre = b.dataset.filtre; this.dessinerOnglet(true); return; }
    if (b.dataset.branche) { this.branche = b.dataset.branche; this.dessinerOnglet(true); return; }
    const a = b.dataset.a;
    if (a === 'replier') { this.replie = !this.replie; this.root.classList.toggle('replie', this.replie); b.textContent = this.replie ? '▾' : '▴'; this.opts.veille?.(this.replie || document.hidden); this.rafraichirJeu(); return; }
    if (a === 'nouveau') { this.nouvelOrdre(); return; }
    if (a === 'push') { b.disabled = true; activerPush().then(st => { this.push = st; this.dessinerOnglet(true); if (st === 'actif') this.toast('Notifications activées'); }).catch(() => { b.disabled = false; }); return; }
    if (a === 'parheure') { this.parHeure = !this.parHeure; this.dessinerOnglet(true); return; }
    if (!e) return;
    if (a === 'pause') pauserPilote(p, !e.pause);
    else if (a === 'garder') { this.garderFile(); return; }
    else if (a === 'oublier') oublierArbre(p);
    else if (a === 'coach' && this.opts.coach) {
      const n = (this.root.querySelector('[data-f=coach]') as HTMLSelectElement | null)?.value ?? '';
      this.coachTexte = '<p class="mini">Le Coach rejoue le donjon trois fois…</p>'; this.dessinerOnglet(true);
      this.opts.coach(n).then(l => {
        const bon = l.find(x => x.reussi);
        this.coachTexte = l.map(x => `<div class="ligne"><span>${esc(x.reglage)}</span><span class="mini">${x.reussi ? 'passe ✓' : `tombe (vague ${x.vagues})`}</span></div>`).join('')
          + `<div class="conseil">${bon ? `Avec « ${esc(bon.reglage)} », il passe ${esc(n)}.` : `Aucun réglage ne passe ${esc(n)} pour l'instant : gagne quelques niveaux, puis réessaie.`}</div>`;
        if (this.onglet === 'combat') this.dessinerOnglet(true);
      }).catch(() => { this.coachTexte = '<p class="mini">Le Coach n\'a pas pu rejouer le donjon.</p>'; if (this.onglet === 'combat') this.dessinerOnglet(true); });
      return;
    } else if (b.dataset.coach) {
      const c = coachConseils({ e, p })[Number(b.dataset.coach)];
      if (c?.reglage?.posture) e.reglages.posture = c.reglage.posture;
      if (c?.reglage?.potion) e.reglages.potion = c.reglage.potion;
      this.toast('Conseil du Coach appliqué');
    } else if (b.dataset.posture) e.reglages.posture = b.dataset.posture as Posture;
    else if (b.dataset.sort) e.reglages.sorts[b.dataset.sort] = b.dataset.regle as RegleSort;
    else if (b.dataset.sac) { e.reglages.sac = b.dataset.sac as RegleSac; e.sacVu = false; }
    else if (b.dataset.noeud) { if (prendreNoeud(p, b.dataset.noeud)) try { navigator.vibrate?.(30); } catch { /* rien */ } }
    else return;
    this.sauver(); this.dessinerOnglet(true); this.maj();
  }

  private saisie(ev: Event) {
    const t = ev.target as HTMLInputElement, e = this.e;
    if (t.dataset.f === 'recherche') {
      this.recherche = t.value;
      const pos = t.selectionStart; this.dessinerOnglet(true);
      const n = this.root.querySelector('[data-f=recherche]') as HTMLInputElement | null; if (n) { n.focus(); if (pos != null) n.setSelectionRange(pos, pos); }
    } else if (e && t.dataset.f === 'potion') { e.reglages.potion = Math.max(0.1, Math.min(0.9, Number(t.value) / 100)); const s = t.previousElementSibling?.querySelector('small'); if (s) s.textContent = `sous ${t.value} % de PV`; }
    else if (e && t.dataset.f === 'distance') { e.reglages.distance = Math.max(0, Math.min(400, Number(t.value) || 0)); }
  }

  private change(ev: Event) {
    const t = ev.target as HTMLInputElement, e = this.e; if (!e) return;
    if (t.dataset.pref || t.dataset.calme) {
      const P = lirePrefs();
      if (t.dataset.pref) P[t.dataset.pref as 'fin' | 'niveau' | 'sac'] = t.checked;
      else P.calme[Number(t.dataset.calme)] = Number(t.value);
      void envoyerPrefs(P); return;
    }
    if (t.dataset.reflexe) e.reglages.reflexes[t.dataset.reflexe as keyof EtatPilote['reglages']['reflexes']] = t.checked;
    else if (t.dataset.f === 'alerte') e.reglages.alerte = t.checked;
    else if (t.dataset.f === 'potion' || t.dataset.f === 'distance') this.dessinerOnglet(true);
    else return;
    this.sauver();
  }

  // --- Gestes sur la file (3A glisser pour retirer, 3B appui long pour déplacer, 3C toucher = détails) --------------
  private brancherGestes() {
    const corps = this.root.querySelector('.corps') as HTMLElement;
    corps.addEventListener('pointerdown', ev => {
      const c = (ev.target as HTMLElement).closest('.carte[data-i]') as HTMLElement | null;
      if (!c || !this.e) return;
      const g = this.glisse = { el: c, i: Number(c.dataset.i), x0: ev.clientX, y0: ev.clientY, t0: performance.now(), leve: false as boolean, dx: 0, dy: 0, timer: 0 };
      g.timer = window.setTimeout(() => {
        if (this.glisse !== g || Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8) return;
        g.leve = true; c.classList.add('leve'); corps.style.touchAction = 'none'; try { navigator.vibrate?.(25); } catch { /* rien */ }
        try { c.setPointerCapture(ev.pointerId); } catch { /* rien */ }
      }, 420);
    });
    corps.addEventListener('pointermove', ev => {
      const g = this.glisse; if (!g) return;
      g.dx = ev.clientX - g.x0; g.dy = ev.clientY - g.y0;
      if (g.leve) { ev.preventDefault(); g.el.style.transform = `translateY(${g.dy}px)`; }
      else if (Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3) { g.el.style.transition = 'none'; g.el.style.transform = `translateX(${Math.min(0, g.dx)}px)`; g.el.style.opacity = String(1 + Math.min(0, g.dx) / 400); }
    });
    const fin = () => {
      const g = this.glisse; if (!g) return;
      clearTimeout(g.timer); this.glisse = null; corps.style.touchAction = '';
      const e = this.e; if (!e) return;
      if (g.leve) {
        const h = g.el.getBoundingClientRect().height + 8, cible = Math.max(0, Math.min(e.file.length - 1, g.i + Math.round(g.dy / h)));
        deplacerOrdre(this.p, g.i, cible); g.el.classList.remove('leve'); g.el.style.transform = '';
        if (cible !== g.i) { this.sauver(); this.toast(`Ordre déplacé en ${cible + 1}ᵉ place`); }
        this.dessinerOnglet(true); this.suppClic();
      } else if (g.dx < -Math.min(140, g.el.offsetWidth * 0.35)) {
        g.el.classList.add('part'); this.suppClic();
        const o = e.file[g.i], i = g.i;
        setTimeout(() => {
          retirerOrdre(this.p, i); this.sauver(); this.dessinerOnglet(true); this.maj();
          this.toast(`Retiré : ${court(nomOrdre(this.world, o), 34)}`, 'Annuler', () => { const ee = this.e; if (!ee) return; ee.file.splice(Math.min(i, ee.file.length), 0, o); if (i === 0) { ee.cours = null; ee.cible = null; ee.voie = null; } this.sauver(); this.dessinerOnglet(true); this.maj(); });
        }, 180);
      } else { g.el.style.transform = ''; g.el.style.opacity = ''; g.el.style.transition = ''; if (Math.abs(g.dx) > 10) this.suppClic(); }
    };
    corps.addEventListener('pointerup', fin); corps.addEventListener('pointercancel', ev => { if (!this.glisse?.leve) fin(); else ev.preventDefault(); });
    // carte soulevée : la page ne défile pas sous le doigt
    corps.addEventListener('touchmove', ev => { if (this.glisse?.leve) ev.preventDefault(); }, { passive: false });
    // Arbre (9A) : balayer d'une branche à l'autre
    let x0 = 0, y0 = 0;
    corps.addEventListener('touchstart', ev => { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; }, { passive: true });
    corps.addEventListener('touchend', ev => {
      if (this.onglet !== 'arbre') return;
      const dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const l = Object.keys(BRANCHES), i = l.indexOf(this.branche);
      this.branche = l[(i + (dx < 0 ? 1 : -1) + l.length) % l.length]; this.dessinerOnglet(true);
    }, { passive: true });
  }
  /** Le clic qui suit un geste ne doit pas ouvrir la carte. */
  private suppClic() { const s = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); }; this.root.addEventListener('click', s, { capture: true, once: true }); setTimeout(() => this.root.removeEventListener('click', s, { capture: true }), 350); }

  private detailsOrdre(i: number) {
    const e = this.e; if (!e) return;
    const o = e.file[i]; if (!o) return;
    const m = minutesOrdres(e)[i];
    this.ouvrirFeuille(esc(nomOrdre(this.world, o)), `<p>${esc(expliquer(this.world, o))}</p><div class="est">${m != null ? `Encore ≈ <b>${duree(m)}</b> de jeu.` : 'Il continue jusqu\'à ce que tu le changes.'}${i === 0 && e.cours ? `<br>${esc(avance(e, o))}` : ''}</div>`,
      `<button type="button" class="g" data-d="tete" ${i ? '' : 'disabled'}>En tête</button><button type="button" class="g" data-d="haut" ${i ? '' : 'disabled'}>↑</button><button type="button" class="g" data-d="bas" ${i < e.file.length - 1 ? '' : 'disabled'}>↓</button><button type="button" class="rouge" data-d="retirer">Retirer</button>`,
      f => f.addEventListener('click', ev => {
        const b = (ev.target as HTMLElement).closest('[data-d]') as HTMLElement | null; if (!b) return;
        const d = b.dataset.d;
        if (d === 'tete') deplacerOrdre(this.p, i, 0); else if (d === 'haut') monterOrdre(this.p, i); else if (d === 'bas') monterOrdre(this.p, i + 1); else if (d === 'retirer') retirerOrdre(this.p, i);
        this.sauver(); this.fermerFeuille(); this.dessinerOnglet(true); this.maj();
      }));
  }

  // --- Nouvel ordre en trois étapes (4A), sur la carte (4B), cartes de zones (5A + 5B) -----------------------------
  private nouvelOrdre() {
    const e = this.e; if (!e) return;
    const w = this.world, p = this.p;
    const st: { k: Ordre['k'] | null; etape: number; zone: SousZone | null; ici: boolean; donjon: string | null; fois: number; item: string | null; fin: Fin; vue: 'liste' | 'carte'; monde: string } =
      { k: null, etape: 1, zone: null, ici: false, donjon: null, fois: 1, item: null, fin: { minutes: 60 }, vue: 'liste', monde: w.opts.zone in CHASSE_V1 ? w.opts.zone : Object.keys(CHASSE_V1)[0] };
    const zones = sousZones(w);
    const pleine = e.file.length >= tailleFile(e);
    const dessiner = (f: HTMLDivElement) => {
      const fc = f.querySelector('.fc') as HTMLElement, bas = f.querySelector('.bas') as HTMLElement, et = f.querySelector('.etapes') as HTMLElement;
      et.innerHTML = [1, 2, 3].map(n => `<span class="${n <= st.etape ? 'on' : ''}"></span>`).join('');
      let h = '', bh = '';
      if (st.etape === 1) {
        h = `<div class="tuiles">${([['chasser', '⚔', 'Chasser', 'Des monstres d\'une sous-zone'], ['donjon', '🗝', 'Donjon', 'Il achète la clé s\'il le faut'], ['recolter', '🌿', 'Récolter', 'Une ressource de ses métiers'],
          ['vendre', '⚖', 'Vendre', 'Défaire et vendre au Bastion'], ['coffre', '▣', 'Coffre puis vendre', 'Range le Rare et mieux, vend le reste']] as const)
          .map(([k, i, n, t]) => `<button type="button" data-k="${k}"><i>${i}</i>${n}<small>${t}</small></button>`).join('')}</div>${pleine ? '<p class="mini">File pleine : retire un ordre d\'abord.</p>' : ''}`;
      } else if (st.etape === 2) {
        if (st.k === 'chasser') {
          h = `<div class="bascule"><button type="button" class="${st.vue === 'liste' ? 'choix on' : 'g'}" data-vue="liste">Liste</button><button type="button" class="${st.vue === 'carte' ? 'choix on' : 'g'}" data-vue="carte">Carte</button></div>
            <div class="zc ${st.ici ? 'on' : ''}" data-ici="1"><div class="zi"><b>Ici</b><div class="mons">Cette carte et ses voisines</div></div></div>`;
          if (st.vue === 'carte') h += planZones(w, zones, st.monde, st.zone, p.level);
          else h += zones.map(z => carteZone(w, z, p.level, st.zone === z)).join('');
        } else if (st.k === 'donjon') {
          h = Object.entries(DONJONS_V1).map(([z, l]) => l.map(n => { const niv = niveauDonjonTel(w, z, n); return `<div class="zc ${st.donjon === `${z}:${n}` ? 'on' : ''}" data-donjon="${z}:${esc(n)}" style="background-image:url(assets/voyage/${z}.webp)"><div class="zi"><b>${esc(n)}</b><div class="mons">${esc(w.opts.data.zones[z]?.name ?? z)} · niv. ${niv}</div></div>${tag(niv, p.level)}</div>`; }).join('')).join('');
        } else if (st.k === 'recolter') {
          const R = w.opts.recoltes, items = new Map<string, string>();
          for (const z of Object.keys(CHASSE_V1)) for (const l of (R as unknown as Record<string, [string, number, string][]>)?.[z] ?? []) {
            const d = R?.ressources[l[2]]; if (d && !items.has(`${z}:${l[2]}`)) items.set(`${z}:${l[2]}`, `${d.nom}${d.metier ? ` · ${R!.metiers[d.metier]?.nom ?? d.metier} ${d.niveau}` : ''} · ${w.opts.data.zones[z]?.name ?? z}`);
          }
          h = [...items.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => `<div class="rec ${st.item === k ? 'on' : ''}" data-item="${k}"><span>${esc(n)}</span><span style="flex:none;color:${st.item === k ? '#f4d27a' : '#c9a35a'}">${st.item === k ? '✓' : '›'}</span></div>`).join('');
        }
      } else {
        const o = this.lireNouvel(st);
        if (st.k === 'donjon') h = `<div class="rang">${[1, 2, 3, 5, 10].map(n => `<button type="button" class="puce ${st.fois === n ? 'mom' : ''}" data-fois="${n}">× ${n}</button>`).join('')}</div>`;
        else if (st.k === 'chasser' || st.k === 'recolter') {
          const fins: [string, Fin][] = [['30 min', { minutes: 30 }], ['1 h', { minutes: 60 }], ['2 h', { minutes: 120 }], ['4 h', { minutes: 240 }], ['100 monstres', { tues: 100 }], [`Niveau ${p.level + 1}`, { niveau: p.level + 1 }], [`Niveau ${p.level + 3}`, { niveau: p.level + 3 }], ['Sans fin', {}]];
          h = `<div class="rang" style="flex-wrap:wrap">${fins.filter(([n]) => st.k === 'chasser' || !/monstres|Niveau/.test(n)).map(([n, f]) => `<button type="button" class="puce ${JSON.stringify(f) === JSON.stringify(st.fin) ? 'mom' : ''}" data-fin='${JSON.stringify(f)}'>${n}</button>`).join('')}</div>`;
        }
        if (o) h += `<div class="est">${this.estimation(o)}</div>`;
        bh = `<button type="button" class="g" data-fait="ajouter" ${o && !pleine ? '' : 'disabled'}>Ajouter à la file</button><button type="button" class="ok" data-fait="maintenant" ${o && !pleine ? '' : 'disabled'}>Tout de suite</button>`;
      }
      if (st.etape > 1) bh = `<button type="button" class="g" data-retour="1" style="flex:0 0 auto">‹</button>` + (bh || `<button type="button" class="ok" data-suite="1" ${st.k === 'chasser' && !st.zone && !st.ici || st.k === 'donjon' && !st.donjon || st.k === 'recolter' && !st.item ? 'disabled' : ''}>Suite ›</button>`);
      fc.innerHTML = h; bas.innerHTML = bh; bas.hidden = !bh;
      (f.querySelector('.ft b') as HTMLElement).textContent = st.etape === 1 ? 'Quoi ?' : st.etape === 2 ? 'Où ?' : st.k === 'vendre' || st.k === 'coffre' ? 'Résumé' : st.k === 'donjon' ? 'Combien de fois ?' : 'Jusqu\'à quand ?';
    };
    this.ouvrirFeuille('Quoi ?', '', '', f => {
      f.querySelector('.poignee')!.insertAdjacentHTML('afterend', '<div class="etapes"></div>');
      dessiner(f);
      f.addEventListener('click', ev => {
        const t = ev.target as HTMLElement, b = t.closest('[data-k],[data-vue],[data-ici],[data-sub],[data-donjon],[data-item],[data-fois],[data-fin],[data-fait],[data-retour],[data-suite],[data-monde]') as HTMLElement | null;
        if (!b) return;
        const d = b.dataset;
        if (d.k && !pleine) { st.k = d.k as Ordre['k']; st.etape = st.k === 'vendre' || st.k === 'coffre' ? 3 : 2; }
        else if (d.vue) st.vue = d.vue as 'liste' | 'carte';
        else if (d.monde) st.monde = d.monde;
        else if (d.ici) { st.ici = true; st.zone = null; st.etape = 3; }
        else if (d.sub) { st.zone = zones.find(z => String(z.sub) === d.sub) ?? null; st.ici = false; st.etape = 3; }
        else if (d.donjon) { st.donjon = d.donjon; st.etape = 3; }
        else if (d.item) { st.item = d.item; st.etape = 3; }
        else if (d.fois) st.fois = Number(d.fois);
        else if (d.fin) st.fin = JSON.parse(d.fin) as Fin;
        else if (d.retour) st.etape = st.k === 'vendre' || st.k === 'coffre' ? 1 : st.etape - 1;
        else if (d.suite) st.etape++;
        else if (d.fait) {
          const o = this.lireNouvel(st); if (!o) return;
          if (e.pause) pauserPilote(p, false);
          ajouterOrdre(w, p, o, d.fait === 'maintenant');
          this.sauver(); this.fermerFeuille(); this.onglet = 'file'; this.dessinerOnglet(true); this.maj();
          this.toast(`${d.fait === 'maintenant' ? 'Tout de suite' : 'Ajouté'} : ${court(nomOrdre(w, o), 34)}`);
          return;
        }
        dessiner(f);
      });
    });
  }

  private lireNouvel(st: { k: Ordre['k'] | null; zone: SousZone | null; ici: boolean; donjon: string | null; fois: number; item: string | null; fin: Fin }): Ordre | null {
    const w = this.world, p = this.p;
    if (st.k === 'chasser') {
      if (st.ici) { const o = ordreChasserIci(w, p); if (o.k === 'chasser') o.fin = { ...st.fin }; return o; }
      return st.zone ? { k: 'chasser', zone: st.zone.zone, sub: st.zone.sub, cartes: [], nom: st.zone.nom, fin: { ...st.fin } } : null;
    }
    if (st.k === 'donjon' && st.donjon) { const i = st.donjon.indexOf(':'); return { k: 'donjon', zone: st.donjon.slice(0, i), nom: st.donjon.slice(i + 1), fois: st.fois }; }
    if (st.k === 'recolter' && st.item) { const [zone, item] = st.item.split(':'); return { k: 'recolter', zone, item, fin: { ...st.fin } }; }
    if (st.k === 'vendre') return { k: 'vendre' };
    if (st.k === 'coffre') return { k: 'coffre', min: 'rare', vendre: true };
    return null;
  }

  /** Estimation à la fin du panneau (4A) : durée, monstres, niveau, sac plein. */
  private estimation(o: Ordre): string {
    const e = this.e!, p = this.p, est = estimer(e, p), m = dureeFile([o]);
    const l: string[] = [];
    if (m != null) l.push(`Durée : <b>${duree(m)}</b>`);
    if (o.k === 'chasser' && m != null) l.push(`≈ <b>${Math.round(m * 3)}</b> monstres`);
    if (m != null && est.xpMin > 0) { const n = niveauApres(p, est.xpMin, m); if (n > p.level) l.push(`≈ <b>niveau ${n}</b> à la fin`); }
    if (est.sacPlein != null && m != null && est.sacPlein / 60 < m && (o.k === 'chasser' || o.k === 'donjon')) l.push(`sac plein après ≈ ${duree(est.sacPlein / 60)} (il suivra ta règle)`);
    if (o.k === 'vendre' || o.k === 'coffre') l.push(esc(expliquer(this.world, o)));
    return l.join(' · ') || 'Le rythme du héros sera connu après quelques minutes de jeu.';
  }

  // --- Viser un objet (7A, 7B) -----------------------------------------------------------------------------------
  private montrerPlan(pl: Plan) {
    const e = this.e; if (!e) return;
    const ic = { avoir: '✓', recolter: '🌿', chasser: '⚔', fabriquer: '🔨', introuvable: '✕' } as const;
    const place = tailleFile(e) - e.file.length;
    let fois = pl.fois;
    const corps = (pp: Plan) => `<div class="rang" style="margin-bottom:8px">${[1, 5, 10, 20].map(n => `<button type="button" class="puce ${pp.fois === n ? 'mom' : ''}" data-nfab="${n}">× ${n}</button>`).join('')}</div>
      <p class="mini">Environ ${duree(pp.minutes)}</p>${pp.etapes.map(s => `<div class="ligne"><span>${ic[s.k]} ${esc(s.nom)}<br><small class="mini">${s.k === 'avoir' ? `${s.n} dans le sac` : s.k === 'fabriquer' ? `× ${s.n} · ${esc(s.ou ?? '')}` : `il en manque ${s.manque} sur ${s.n}${s.ou ? ` · ${esc(s.ou)}` : ''}`}</small></span><span class="mini">${s.minutes && s.k !== 'fabriquer' ? duree(s.minutes) : ''}</span></div>`).join('')}
      ${!pp.possible ? '<p class="mini">Pas faisable pour l\'instant (voir les ✕).</p>' : pp.ordres.length > place ? '<p class="mini">Pas assez de place dans la file.</p>' : ''}`;
    const bas = (pp: Plan) => `<button type="button" class="ok" data-planfile="1" ${pp.possible && pp.ordres.length <= place ? '' : 'disabled'}>Mettre ${pp.ordres.length} ordre${pp.ordres.length > 1 ? 's' : ''} dans la file</button>`;
    this.ouvrirFeuille(esc(pl.nom), corps(pl), bas(pl), f => f.addEventListener('click', ev => {
      const b = (ev.target as HTMLElement).closest('button'); if (!b) return;
      if (b.dataset.nfab) { fois = Number(b.dataset.nfab); pl = planifier(this.world, this.p, pl.recette, fois); f.querySelector('.fc')!.innerHTML = corps(pl); f.querySelector('.bas')!.innerHTML = bas(pl); }
      else if (b.dataset.planfile) {
        for (const o of pl.ordres) ajouterOrdre(this.world, this.p, o);
        if (e.pause) pauserPilote(this.p, false);
        this.sauver(); this.fermerFeuille(); this.onglet = 'file'; this.dessinerOnglet(true); this.maj(); this.toast(`${pl.nom} : ${pl.ordres.length} ordre${pl.ordres.length > 1 ? 's' : ''} dans la file`);
      }
    }));
  }

  /** Fiche d'un objet (journal, rapport) avec « Je veux ça » (7B) et le partage d'un objet seul (16B). */
  private ficheObjet(id: string, rarete?: string) {
    const w = this.world, d = w.opts.items?.equipment[id] ?? w.opts.items?.resources[id];
    if (!d) return;
    const recette = (w.opts.items?.recipes ?? []).findIndex(r => r.result === id);
    const src = recette < 0 ? zoneDuButin(w, id) : null;
    const col = rarete ? RARITY_COLORS[rarete as Rarity] ?? '#f4ead0' : '#f4ead0';
    this.ouvrirFeuille(`<span style="color:${col}">${esc(d.name)}</span>`, `<div class="ob"><i class="ic" style="${iconeStyle(w, id)};width:64px;height:64px"></i><span>${rarete ? `${rareteNom(rarete)} · ` : ''}niveau ${d.level ?? '?'}</span></div>
      <p class="mini">${recette >= 0 ? 'Il peut le fabriquer : « Je veux ça » prépare les ordres (récolte, chasse, fabrication).' : src ? `Il tombe sur les monstres de ${esc(src.nom)} : « Je veux ça » l'y envoie chasser 1 h.` : 'Introuvable pour l\'instant dans les zones des ordres.'}</p>`,
    `${rarete && /legendaire|mythique|unique|dofus/.test(rarete) ? '<button type="button" class="g" data-o="partager">Partager</button>' : ''}<button type="button" class="ok" data-o="veux" ${recette >= 0 || src ? '' : 'disabled'}>Je veux ça</button>`,
    f => f.addEventListener('click', ev => {
      const b = (ev.target as HTMLElement).closest('button'); if (!b) return;
      if (b.dataset.o === 'veux') {
        if (recette >= 0) { this.fermerFeuille(); this.montrerPlan(planifier(w, this.p, recette, 1)); return; }
        if (src && ajouterOrdre(w, this.p, { k: 'chasser', zone: src.zone, sub: src.sub, cartes: [], nom: src.nom, fin: { minutes: 60 } })) { this.sauver(); this.fermerFeuille(); this.toast(`Ajouté : chasser à ${src.nom} (1 h)`); this.maj(); }
      } else if (b.dataset.o === 'partager') void partager(this.carteImage({ titre: d.name, ligne: `${rareteNom(rarete!)} · niveau ${d.level ?? '?'}`, couleur: col, icone: iconeUrl(w, id) }), `${d.name} · Diablofus Idle`);
    }));
  }

  // --- Rapport au retour (15A, 15C) et partage (16A) ------------------------------------------------------------
  montrerRapport(r: RapportHorsLigne) {
    const w = this.world, p = this.p, nom = this.opts.nom || p.nom || p.cls.name;
    if (r.duree < 3600) {   // 15C : absence courte = bandeau
      this.toast(`De retour après ${duree(r.duree / 60)} : ${r.tues} monstres, +${r.xp.toLocaleString('fr-FR')} XP${r.niveaux ? `, +${r.niveaux} niv.` : ''}`, undefined, undefined, 7000);
      return;
    }
    const ordre = ['dofus', 'unique', 'mythique', 'legendaire', 'epique', 'rare', 'commun'];
    const objets = [...r.objets].sort((a, b) => ordre.indexOf(a.rarete) - ordre.indexOf(b.rarete));
    const meilleur = objets[0];
    const res = Object.entries(r.ressources).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, n]) => `${n} × ${esc(w.opts.items?.resources[id]?.name ?? id)}`).join(', ');
    const cs = this.e ? coachConseils({ e: this.e, p }) : [];
    const el = document.createElement('div'); el.className = 'rapport';
    el.innerHTML = `<div class="histoires">
      <div class="hist"><small>Ta ${new Date().getHours() < 12 ? 'nuit' : 'absence'} · ${duree(r.duree / 60)}</small><h3>${esc(nom)} ${r.niveaux ? `a pris ${r.niveaux} niveau${r.niveaux > 1 ? 'x' : ''}` : 'a bien travaillé'}</h3>
        <div class="ch"><div><b>niv. ${p.level}</b>maintenant</div><div><b>+${r.xp.toLocaleString('fr-FR')}</b>XP</div><div><b>${r.kamas >= 0 ? '+' : ''}${r.kamas.toLocaleString('fr-FR')}</b>kamas</div><div><b>${r.ordres}</b>ordre${r.ordres > 1 ? 's' : ''} fini${r.ordres > 1 ? 's' : ''}</div></div>
        <p class="mini">${Math.round(r.compte / Math.max(1, r.duree) * 100)} % compté : 100 % pendant 2 h, puis 75 % jusqu'à 8 h.</p></div>
      <div class="hist"><small>Le butin</small><h3>${objets.length} objet${objets.length > 1 ? 's' : ''}</h3>
        ${objets.slice(0, 6).map(o => `<div class="ob" data-obj="${o.id}" data-rar="${o.rarete}"><i class="ic" style="${iconeStyle(w, o.id)}"></i><span style="color:${RARITY_COLORS[o.rarete as Rarity] ?? '#e8e2d4'}">${esc(w.opts.items?.equipment[o.id]?.name ?? o.id)}</span><span class="mini" style="flex:none">›</span></div>`).join('')}
        ${res ? `<p class="mini">${res}</p>` : ''}</div>
      <div class="hist"><small>Les combats</small><h3>${r.tues.toLocaleString('fr-FR')} monstres</h3>
        <div class="ch"><div><b>${r.morts}</b>défaite${r.morts > 1 ? 's' : ''}</div><div><b>${r.tues ? Math.round(r.tues / Math.max(1, r.compte / 60)) : 0}</b>par minute</div></div>
        ${r.defaites.slice(0, 4).map(t => `<p class="mini">✝ ${esc(t)}</p>`).join('')}</div>
      <div class="hist"><small>Le Coach</small><h3>${r.coach.length || cs.length ? 'Un conseil' : 'Rien à redire'}</h3>
        ${(r.coach.length ? r.coach : cs.map(c => c.texte)).map(c => `<div class="conseil">${esc(c)}</div>`).join('') || '<p class="mini">Pas de défaite qui se répète : continue comme ça.</p>'}
        ${cs.some(c => c.reglage) ? '<button type="button" class="ok" data-r="coach">Appliquer le conseil</button>' : ''}</div></div>
      <p class="mini" style="text-align:center">Balaie pour voir les quatre cartes.</p>
      <div class="bas"><button type="button" class="g" data-r="partager">Partager</button><button type="button" class="ok" data-r="ok">Reprendre</button></div>`;
    el.addEventListener('click', ev => {
      const t = ev.target as HTMLElement, o = t.closest('[data-obj]') as HTMLElement | null;
      if (o) { this.ficheObjet(o.dataset.obj!, o.dataset.rar); return; }
      const b = t.closest('button'); if (!b) return;
      if (b.dataset.r === 'ok') el.remove();
      else if (b.dataset.r === 'coach' && this.e) { const c = cs.find(x => x.reglage)!; Object.assign(this.e.reglages, c.reglage); this.sauver(); b.disabled = true; b.textContent = 'Appliqué ✓'; }
      else if (b.dataset.r === 'partager') {
        const mo = meilleur ? w.opts.items?.equipment[meilleur.id] : null;
        void partager(this.carteImage({ titre: nom, ligne: `${r.niveaux ? `+${r.niveaux} niveau${r.niveaux > 1 ? 'x' : ''} · ` : ''}${r.tues.toLocaleString('fr-FR')} monstres · ${duree(r.duree / 60)}`,
          couleur: meilleur ? RARITY_COLORS[meilleur.rarete as Rarity] ?? '#f4ead0' : '#f4ead0', icone: meilleur ? iconeUrl(w, meilleur.id) : null, sous: mo ? mo.name : undefined }), `${nom} · Diablofus Idle`);
      }
    });
    this.root.appendChild(el);
  }

  /** Image de partage (16A, 16B) : nom, ligne de résumé, meilleur objet, l'adresse. */
  private async carteImage(o: { titre: string; ligne: string; couleur: string; icone: string | null; sous?: string }): Promise<Blob | null> {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1080;
    const g = c.getContext('2d'); if (!g) return null;
    const fond = g.createRadialGradient(540, 420, 60, 540, 540, 760); fond.addColorStop(0, '#2d2816'); fond.addColorStop(1, '#0d0f14');
    g.fillStyle = fond; g.fillRect(0, 0, 1080, 1080);
    g.strokeStyle = '#c9a35a'; g.lineWidth = 6; g.strokeRect(36, 36, 1008, 1008);
    g.textAlign = 'center'; g.fillStyle = '#c9a35a'; g.font = '700 34px Nunito, sans-serif'; g.fillText('DIABLOFUS EN ORDRES', 540, 130);
    g.fillStyle = '#f4ead0'; g.font = '72px Rowdies, Lexend, sans-serif'; g.fillText(o.titre.slice(0, 22), 540, 240);
    g.fillStyle = '#cfc9b8'; g.font = '500 38px Lexend, sans-serif'; g.fillText(o.ligne.slice(0, 48), 540, 310);
    if (o.icone) {
      const im = await chargerImage(o.icone);
      if (im) { g.fillStyle = '#ffffff10'; g.beginPath(); g.arc(540, 590, 190, 0, Math.PI * 2); g.fill(); g.drawImage(im, 540 - 150, 590 - 150, 300, 300); }
    }
    if (o.sous) { g.fillStyle = o.couleur; g.font = '56px Rowdies, Lexend, sans-serif'; g.fillText(o.sous.slice(0, 26), 540, 880); }
    g.fillStyle = '#a7a28a'; g.font = '600 36px Lexend, sans-serif'; g.fillText('diablofus.com/idle', 540, 990);
    return new Promise(res => c.toBlob(b => res(b), 'image/png'));
  }

  private montrerGanymede() {
    let i = 0;
    const d = document.createElement('div'); d.className = 'gany';
    const dessiner = () => { d.innerHTML = `<div class="c"><small class="mini">Diablofus Idle</small><h3>Ganymède</h3><p>${GANYMEDE[i]}</p><button type="button" class="ok">${i < GANYMEDE.length - 1 ? 'Suite' : 'À toi de donner les ordres'}</button></div>`; };
    d.addEventListener('click', e => {
      if (!(e.target as HTMLElement).closest('button')) return;
      if (++i < GANYMEDE.length) dessiner();
      else { try { localStorage.setItem(CLE_INTRO, '1'); } catch { /* rien */ } d.remove(); if (this.opts.rapport) this.montrerRapport(this.opts.rapport); }
    });
    dessiner(); this.root.appendChild(d);
  }

  // --- Feuille du bas, bandeau ------------------------------------------------------------------------------------
  private ouvrirFeuille(titre: string, corps: string, bas: string, brancher?: (f: HTMLDivElement) => void) {
    this.fermerFeuille();
    const v = document.createElement('div'); v.className = 'voileF';
    const f = document.createElement('div'); f.className = 'feuille';
    f.innerHTML = `<div class="poignee"></div><div class="ft"><b>${titre}</b><button type="button" class="g" data-fermer="1">✕</button></div><div class="fc">${corps}</div><div class="bas" ${bas ? '' : 'hidden'}>${bas}</div>`;
    v.addEventListener('click', () => this.fermerFeuille());
    f.addEventListener('click', ev => { if ((ev.target as HTMLElement).closest('[data-fermer]')) this.fermerFeuille(); });
    // glisser la poignée vers le bas ferme
    let y0 = -1;
    f.querySelector('.poignee')!.addEventListener('pointerdown', ev => { y0 = (ev as PointerEvent).clientY; });
    f.addEventListener('pointerup', ev => { if (y0 >= 0 && ev.clientY - y0 > 60) this.fermerFeuille(); y0 = -1; });
    this.root.append(v, f); this.feuille = f;
    brancher?.(f);
  }
  private fermerFeuille() { if (!this.feuille) return; this.feuille.previousElementSibling?.classList.contains('voileF') && this.feuille.previousElementSibling.remove(); this.feuille.remove(); this.feuille = null; }

  private toast(t: string, action?: string, faire?: () => void, ms = 4000) {
    this.root.querySelector('.toast')?.remove(); clearTimeout(this.toastT);
    const d = document.createElement('div'); d.className = 'toast';
    d.innerHTML = `<span>${esc(t)}</span>${action ? `<button type="button" class="ok">${esc(action)}</button>` : ''}`;
    if (faire) d.querySelector('button')!.addEventListener('click', () => { faire(); d.remove(); });
    this.root.appendChild(d);
    this.toastT = window.setTimeout(() => d.remove(), ms);
  }

  private sauver() { this.opts.sauver?.(); }

  detruire() {
    for (const f of this.quitter) f();
    if (this.gameEl && this.gameParent) { this.gameParent.insertBefore(this.gameEl, this.gameSuivant); this.rafraichirJeu(); }
    this.opts.veille?.(false);
    this.root.remove(); this.style.remove();
  }
}

// --- Aides -------------------------------------------------------------------------------------------------------------
function lireFiles(): FileGardee[] { try { const l = JSON.parse(localStorage.getItem(CLE_FILES) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
function ecrireFiles(l: FileGardee[]) { try { localStorage.setItem(CLE_FILES, JSON.stringify(l)); } catch { /* rien */ } }
const court = (t: string, n = 22) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
function heureDans(min: number): string { const d = new Date(Date.now() + min * 60e3); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; }

/** Part faite de l'ordre en tête (0 à 1), si sa fin est connue. */
function progression(e: EtatPilote, o: Ordre): number | null {
  const c = e.cours!;
  if (o.k === 'donjon') return c.faits / Math.max(1, o.fois);
  if (o.k === 'fabriquer') return c.faits / Math.max(1, o.n);
  if (o.k === 'chasser' || o.k === 'recolter') {
    const l: number[] = [];
    if (o.fin.minutes) l.push(c.duree / 60 / o.fin.minutes);
    if (o.fin.tues) l.push(c.tues / o.fin.tues);
    return l.length ? Math.min(1, Math.max(...l)) : null;
  }
  return null;
}

/** Déplace l'ordre i à la place j (en passant par les échanges du pilote). */
function deplacerOrdre(p: Player, i: number, j: number) {
  if (i === j) return;
  if (j < i) for (let k = i; k > j; k--) monterOrdre(p, k);
  else for (let k = i + 1; k <= j; k++) monterOrdre(p, k);
}

function expliquer(w: World, o: Ordre): string {
  switch (o.k) {
    case 'chasser': return o.sub == null ? 'Il chasse sur cette carte et ses voisines, boit ses potions et ramasse le butin.' : `Il va à ${o.nom} (${w.opts.data.zones[o.zone]?.name ?? o.zone}) et y chasse les groupes de monstres.`;
    case 'donjon': return `Il fait ${o.nom} ${o.fois} fois. Il achète la clé au vendeur s'il n'en a pas.`;
    case 'recolter': return 'Il récolte cette ressource avec son métier, et chasse ce qui le gêne.';
    case 'fabriquer': return 'Il va à l\'atelier et fabrique l\'objet avec ce qu\'il a dans le sac.';
    case 'vendre': return 'Il va au Bastion : défait chez Kerubim l\'équipement en trop (jusqu\'à Épique, sauf mieux que le porté) et vend les ressources qui ne servent pas.';
    case 'coffre': return 'Il range au coffre partagé l\'équipement Rare et mieux (jamais mieux que le porté)' + (o.vendre ? ', puis vend le reste au Bastion. Coffre plein : ce qui ne rentre pas est vendu.' : '.');
    case 'quete': return 'Il joue la quête : il va au bon endroit, parle aux PNJ et chasse ce qu\'il faut. Une étape spéciale l\'arrête.';
  }
}

function tag(niv: number, moi: number): string {
  if (niv > moi + 4) return '<span class="tag d">trop dur</span>';
  if (niv > moi) return `<span class="tag p">+${niv - moi} niv.</span>`;
  if (niv >= moi - 6) return '<span class="tag c">conseillé</span>';
  return '<span class="tag f">facile</span>';
}

function niveauDonjonTel(w: World, zone: string, nom: string): number {
  for (const s of Object.values(w.opts.data.zones[zone]?.open?.subareas ?? {})) if (s.name === nom) return s.level;
  return 10;
}

/** Carte d'une sous-zone (5A image + étiquette, 5B monstres et butin). */
function carteZone(w: World, z: SousZone, moi: number, on: boolean): string {
  const s = w.opts.data.zones[z.zone]?.open?.subareas[String(z.sub)];
  const mons = (s?.monsters ?? []).map(id => w.opts.data.monsters[id]?.name ?? id).slice(0, 5);
  const drops = dropsDe(w, s?.monsters ?? []).slice(0, 5);
  return `<div class="zc ${on ? 'on' : ''}" data-sub="${z.sub}" style="background-image:url(assets/voyage/${z.zone}.webp)"><div class="zi"><b>${esc(z.nom)}</b>
    <div class="mons">${esc(w.opts.data.zones[z.zone]?.name ?? z.zone)} · niv. ${z.niveau}<br>${mons.map(esc).join(', ')}</div>
    <div class="drops">${drops.map(id => `<i style="${iconeStyle(w, id)}" title="${esc(nomObjet(w, id))}"></i>`).join('')}</div></div>${tag(z.niveau, moi)}</div>`;
}

/** Choisir sur la carte peinte officielle (4B). */
function planZones(w: World, zones: SousZone[], monde: string, choisie: SousZone | null, moi: number): string {
  const mondes = Object.keys(CHASSE_V1);
  const pe = CD.peintes[String(CD.mondes[monde]?.peinte ?? 1)];
  const l = zones.filter(z => z.zone === monde && POSITIONS[z.sub]);
  if (!pe || !l.length) return '<p class="mini">Pas de carte pour cette région.</p>';
  const px = l.map(z => (pe.ox + POSITIONS[z.sub][0] * pe.mw) * pe.k), py = l.map(z => (pe.oy + POSITIONS[z.sub][1] * pe.mh) * pe.k);
  const m = 140, x0 = Math.max(0, Math.min(...px) - m), x1 = Math.min(pe.w, Math.max(...px) + m), y0 = Math.max(0, Math.min(...py) - m), y1 = Math.min(pe.h, Math.max(...py) + m);
  const W = x1 - x0, H = y1 - y0;
  return `<div class="bascule">${mondes.map(z => `<button type="button" class="${z === monde ? 'choix on' : 'g'}" data-monde="${z}">${esc(w.opts.data.zones[z]?.name ?? z)}</button>`).join('')}</div>
    <div class="plan" style="aspect-ratio:${W}/${H}"><img src="${v(`assets/${pe.img}`)}" alt="" style="position:absolute;width:${pe.w / W * 100}%;left:${-x0 / W * 100}%;top:${-y0 / H * 100}%;max-width:none">
    ${l.map((z, i) => `<span class="pin ${choisie === z ? 'on' : ''} ${z.niveau > moi + 4 ? 'd' : ''}" data-sub="${z.sub}" style="left:${(px[i] - x0) / W * 100}%;top:${(py[i] - y0) / H * 100}%">${esc(court(z.nom, 18))} · ${z.niveau}</span>`).join('')}</div>
    <p class="mini">Touche une sous-zone sur la carte.</p>`;
}

type ItemsDrops = Record<string, { item: string; chance: number; cond?: string }[]>;
function dropsDe(w: World, monstres: string[]): string[] {
  const D = (w.opts.items as unknown as { drops?: ItemsDrops })?.drops ?? {}, vus = new Map<string, number>();
  for (const m of monstres) for (const d of D[m] ?? []) if (!d.cond && iconeUrl(w, d.item)) vus.set(d.item, Math.max(vus.get(d.item) ?? 0, d.chance));
  return [...vus.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
/** Sous-zone de chasse dont un monstre laisse tomber cet objet (7B). */
function zoneDuButin(w: World, id: string): SousZone | null {
  const D = (w.opts.items as unknown as { drops?: ItemsDrops })?.drops ?? {};
  let best: SousZone | null = null, bc = 0;
  for (const z of sousZones(w)) for (const m of w.opts.data.zones[z.zone]?.open?.subareas[String(z.sub)]?.monsters ?? []) {
    const d = (D[m] ?? []).find(x => x.item === id && !x.cond);
    if (d && d.chance > bc) { bc = d.chance; best = z; }
  }
  return best;
}
function nomObjet(w: World, id: string) { return w.opts.items?.equipment[id]?.name ?? w.opts.items?.resources[id]?.name ?? id; }
function iconeUrl(w: World, id: string | undefined): string | null {
  if (!id) return null;
  const n = w.opts.items?.equipment[id]?.icon ?? w.opts.items?.resources[id]?.icon;
  return n ? `assets/ui/objets/${n}.webp` : null;
}
const iconeStyle = (w: World, id: string | undefined) => { const u = iconeUrl(w, id); return u ? `background-image:url(${u})` : ''; };
let parNom: Map<string, string> | null = null;
/** Objet d'une ligne de journal « butin » (par son nom). */
function objetDuTexte(w: World, t: string): string | null {
  if (!parNom) { parNom = new Map(); for (const [id, d] of Object.entries(w.opts.items?.equipment ?? {})) parNom.set(d.name, id); }
  let best: string | null = null, n = 0;
  for (const [nom, id] of parNom) if (nom.length > n && t.includes(nom)) { best = id; n = nom.length; }
  return best;
}
const RARETES: Record<string, string> = { commun: 'Commun', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire', mythique: 'Mythique', unique: 'Unique', dofus: 'Dofus' };
const rareteNom = (r: string) => RARETES[r] ?? r;
function chargerImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
}
/** Partage par le téléphone (Discord, galerie, message) ; sinon téléchargement de l'image. */
async function partager(bp: Promise<Blob | null>, titre: string) {
  const b = await bp; if (!b) return;
  const f = new File([b], 'diablofus-ordres.png', { type: 'image/png' });
  try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: titre, text: 'diablofus.com/idle' }); return; } } catch { return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
