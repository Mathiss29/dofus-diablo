import type { World } from '../../sim/world';
import { exporterJoueur } from '../../sim/sauvegarde';
import { DONJONS_V1, exporterPilote, regleSac, type EtatPilote, type SauvePilote } from '../../sim/idle/pilote';
import { finEstimee, reelDepuisJeu, type Compagnon, type RapportHorsLigne } from '../../sim/idle/partie';
import { estimer } from '../../sim/idle/estimations';
import type { Player } from '../../sim/player';
import type { Demande, Reponse } from './horsLigneWorker';
import { v } from '../assetUrl';
import type { Perso } from '../persos';
import type { Coffre } from '../../sim/coffre';
import { envoyerOrdres, type AlertePush } from './compte';

/** « Diablofus en ordres » côté scène : hors ligne au retour (calculé dans un fil à part), vrai Coach, et ce que la
 *  sauvegarde du perso emporte (pilote, heure de départ, alerte Discord). */
export const ORDRES_SCENE = {
  /** Sous 2 min d'absence, rien à rattraper. */
  absenceMin: 120,
  /** Mondes de la V1 (Incarnam et Astrub), que le fil lit à leur adresse. */
  mondes: ['incarnam', 'astrub'],
};

let premiere = true;
let rapport: RapportHorsLigne | null = null;
/** Absence à rattraper (s) : seulement à la première arrivée de la page (pas après un changement de zone). */
export function absence(perso: Perso): number {
  if (!premiere) return 0;
  premiere = false;
  const q = perso.ordresQuitte;
  return q ? Math.max(0, (Date.now() - q) / 1000) : 0;
}
export const garderRapport = (r: RapportHorsLigne) => { rapport = r; };
export const prendreRapport = () => { const r = rapport; rapport = null; return r; };

const urls = () => Object.fromEntries(ORDRES_SCENE.mondes.map(m => [m, new URL(v(`assets/mondes/${m}/monde.json`), location.href).href]));
function demander<K extends Reponse['k']>(d: Demande, attendu: K, avance?: (x: number) => void): Promise<Extract<Reponse, { k: K }>> {
  return new Promise((ok, ko) => {
    let fil: Worker;
    try { fil = new Worker(new URL('./horsLigneWorker.ts', import.meta.url), { type: 'module' }); } catch (e) { ko(e); return; }
    fil.addEventListener('message', (e: MessageEvent<Reponse>) => {
      const r = e.data;
      if (r.k === 'avance') { avance?.(r.part); return; }
      fil.terminate();
      if (r.k === attendu) ok(r as Extract<Reponse, { k: K }>); else ko(new Error(r.k === 'erreur' ? r.texte : r.k));
    });
    fil.addEventListener('error', e => { fil.terminate(); ko(e); });
    fil.postMessage(d);
  });
}

/** Le hors ligne : la partie du perso jouée `secondes` (par tranches) dans le fil à part. */
export function horsLigneFil(w: World, classId: string, secondes: number, avance: (x: number) => void, compagnons?: Compagnon[]) {
  const coffre = w.coffre;
  const p = w.players[0], pilote: SauvePilote = { ...exporterPilote(p.pilote!), pause: false };
  const etat = w.commeJoueur(p, () => exporterJoueur(w));
  return demander({ k: 'horsLigne', urls: urls(), zone: w.opts.zone, classId, seed: (Math.random() * 2 ** 32) >>> 0, etat, pilote, secondes, coffre, compagnons }, 'horsLigne', avance);
}
/** Diablofus Idle : le hors ligne d'un héros détaché (ou hors du groupe), depuis sa seule fiche, sans scène. */
export function horsLigneFiche(perso: Perso, secondes: number, avance: (x: number) => void, coffre?: Coffre) {
  const etat = perso.etat!, pilote: SauvePilote = { ...perso.ordres!, pause: false };
  return demander({ k: 'horsLigne', urls: urls(), zone: etat.zone ?? 'incarnam', classId: perso.classe, seed: (Math.random() * 2 ** 32) >>> 0, etat, pilote, secondes, coffre }, 'horsLigne', avance);
}
/** Vrai Coach (8C) : le donjon rejoué depuis l'entrée avec trois réglages. */
export function coachFil(w: World, classId: string, donjon: string) {
  const p = w.players[0], zone = Object.entries(DONJONS_V1).find(([, l]) => l.includes(donjon))?.[0] ?? 'astrub';
  const pilote: SauvePilote = { ...exporterPilote(p.pilote!), pause: false };
  return demander({ k: 'coach', urls: urls(), zone, classId, seed: (Math.random() * 2 ** 32) >>> 0, etat: { ...exporterJoueur(w), zone }, pilote, donjon }, 'coach').then(r => r.essais);
}

/** À chaque sauvegarde du perso : le pilote, l'heure de départ, et l'envoi au compte (avec l'heure de l'alerte). */
export function sauverOrdres(w: World, perso: Perso, slot: number, tout = false) {
  const e = w.players[0].pilote;
  if (!e) return;
  perso.ordres = exporterPilote(e); perso.ordresQuitte = Date.now();
  const f = finEstimee(e, perso.ordresQuitte, perso.nom);
  envoyerOrdres(slot, perso, { fin: f.fin, alerte: e.reglages.alerte !== false && !e.pause, texte: f.texte, alertes: e.pause ? [] : alertesPush(e, w.players[0], perso, f.fin) }, tout);
}

/** « Ordres téléphone : » 12A-12C : les notifications prévues au moment où l'on quitte (fin, niveau et sac estimés). */
function alertesPush(e: EtatPilote, p: Player, perso: Perso, fin: number): AlertePush[] {
  const t = perso.ordresQuitte ?? Date.now(), nom = perso.nom, est = estimer(e, p), l: AlertePush[] = [];
  const quand = (s: number) => t + reelDepuisJeu(e, s / 60) * 60e3;
  if (e.file.length) l.push({ sorte: 'fin', quand: fin, titre: `${nom} a fini sa file d'ordres`, texte: 'Viens voir ce qu\'il a rapporté, ou relance une file.',
    actions: [{ action: 'rapport', titre: 'Voir le rapport' }, { action: 'nuit', titre: 'Relancer « Ma nuit »' }] });
  if (est.niveau != null && quand(est.niveau) < fin) l.push({ sorte: 'niveau', quand: quand(est.niveau), titre: `${nom} passe niveau ${p.level + 1}`, texte: 'Estimé quand tu as quitté, à 20 % près.', actions: [{ action: 'pause', titre: 'Pause' }] });
  if (est.sacPlein != null && est.sacPlein > 0 && quand(est.sacPlein) < fin) {
    const r = regleSac(e), q = { coffre: 'range au coffre puis vend le reste', vendre: 'va vendre au Bastion', defaire: 'défait le Commun et le Rare sur place', demander: 'prend le premier choix (Coffre puis vendre)' }[r];
    l.push({ sorte: 'sac', quand: quand(est.sacPlein), titre: `Sac plein pour ${nom}`, texte: `Comme tu l'as réglé, il ${q}, puis reprend son ordre.` });
  }
  return l;
}
