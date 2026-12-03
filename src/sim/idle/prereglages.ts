import type { World } from '../world';
import type { Player } from '../player';
import { CHASSE_V1, DONJONS_V1, tailleFile, type EtatPilote, type Ordre } from './pilote';

/** « Diablofus en ordres » sur téléphone (« Téléphone : » 22B) : des files toutes faites, remplies selon le niveau du perso.
 *  « Ma nuit » (8 h), « Pause midi » (1 h), « Préparer un donjon ». Le joueur peut aussi garder sa file comme préréglage à lui
 *  (gardé par le navigateur, côté affichage). Rien ici ne tire au hasard : même perso, même file. */

export type CleReglage = 'nuit' | 'midi' | 'donjon';
export const PREREGLAGES: { cle: CleReglage; nom: string; icone: string; texte: string }[] = [
  { cle: 'nuit', nom: 'Ma nuit', icone: '🌙', texte: '8 h : chasse à ton niveau, un passage au coffre et au Bastion, puis encore de la chasse.' },
  { cle: 'midi', nom: 'Pause midi', icone: '☕', texte: '1 h de chasse là où ton héros gagne le plus.' },
  { cle: 'donjon', nom: 'Préparer un donjon', icone: '🗝', texte: 'Un peu de chasse, le butin rangé et vendu, puis le donjon de ton niveau, trois fois.' },
];

export interface SousZone { zone: string; sub: number; nom: string; niveau: number }

/** Sous-zones de chasse de la V1, avec leur niveau (celles qui existent dans les données). */
export function sousZones(w: World): SousZone[] {
  const out: SousZone[] = [];
  for (const [zone, subs] of Object.entries(CHASSE_V1)) for (const sub of subs) {
    const s = w.opts.data.zones[zone]?.open?.subareas[String(sub)];
    if (s && s.monsters?.length) out.push({ zone, sub, nom: s.name, niveau: s.level });
  }
  return out;
}

/** La meilleure sous-zone pour un perso : la plus haute qui ne le dépasse pas de plus de 2 niveaux (sinon la plus basse). */
export function meilleureSousZone(w: World, p: Player): SousZone | null {
  const l = sousZones(w);
  if (!l.length) return null;
  const ok = l.filter(s => s.niveau <= p.level + 2).sort((a, b) => b.niveau - a.niveau || a.sub - b.sub);
  return ok[0] ?? [...l].sort((a, b) => a.niveau - b.niveau)[0];
}

/** Niveau d'un donjon : celui de la sous-zone qui porte son nom (10 par défaut). */
export function niveauDonjon(w: World, zone: string, nom: string): number {
  const subs = w.opts.data.zones[zone]?.open?.subareas ?? {};
  for (const s of Object.values(subs)) if (s.name === nom) return s.level;
  return 10;
}

/** Le donjon de la V1 le plus haut que le perso peut viser (niveau du donjon ≤ niveau du perso + 2). */
export function donjonConseille(w: World, p: Player): { zone: string; nom: string; niveau: number } | null {
  let best: { zone: string; nom: string; niveau: number } | null = null;
  for (const [zone, l] of Object.entries(DONJONS_V1)) for (const nom of l) {
    const niveau = niveauDonjon(w, zone, nom);
    if (niveau > p.level + 2) continue;
    if (!best || niveau > best.niveau) best = { zone, nom, niveau };
  }
  return best;
}

const chasse = (s: SousZone, minutes: number): Ordre => ({ k: 'chasser', zone: s.zone, sub: s.sub, cartes: [], nom: s.nom, fin: { minutes } });

/** Les ordres d'un préréglage pour ce perso (coupés à la place qui reste dans la file). */
export function ordresPrereglage(w: World, p: Player, cle: CleReglage, e: EtatPilote | null = p.pilote): Ordre[] {
  const s = meilleureSousZone(w, p);
  let l: Ordre[] = [];
  if (cle === 'nuit') l = s ? [chasse(s, 240), { k: 'coffre', min: 'rare', vendre: true }, chasse(s, 240)] : [];
  else if (cle === 'midi') l = s ? [chasse(s, 60)] : [];
  else {
    const d = donjonConseille(w, p);
    l = [...(s ? [chasse(s, 30)] : []), { k: 'coffre', min: 'rare', vendre: true }, ...(d ? [{ k: 'donjon', zone: d.zone, nom: d.nom, fois: 3 } as Ordre] : [])];
  }
  const place = e ? tailleFile(e) : 5;
  return l.slice(0, place);
}

/** « Ordres téléphone : » 6B : le préréglage à proposer en premier selon l'heure (0 à 23, donnée par l'affichage). */
export function prereglageDuMoment(heure: number): CleReglage {
  if (heure >= 20 || heure < 6) return 'nuit';
  if (heure >= 11 && heure < 15) return 'midi';
  return 'donjon';
}

/** « Ordres téléphone : » 6C : une file gardée dont les zones suivent le niveau du perso (les chasses prennent la meilleure
 *  sous-zone du moment ; le reste ne change pas). */
export function suivreNiveau(w: World, p: Player, file: Ordre[]): Ordre[] {
  const s = meilleureSousZone(w, p);
  if (!s) return file.map(o => ({ ...o }));
  return file.map(o => (o.k === 'chasser' && o.sub != null ? { ...o, zone: s.zone, sub: s.sub, nom: s.nom } : { ...o }));
}

/** Durée prévue d'une file (minutes de jeu) quand chaque ordre a une fin ; null si un ordre ne s'arrête pas de lui-même. */
export function dureeFile(file: Ordre[]): number | null {
  let m = 0;
  for (const o of file) {
    if (o.k === 'chasser' || o.k === 'recolter') { if (!o.fin.minutes) return null; m += o.fin.minutes; }
    else if (o.k === 'donjon') m += 5 * o.fois;
    else if (o.k === 'coffre') m += o.vendre ? 2 : 1;
    else m += o.k === 'vendre' ? 1.5 : 1;
  }
  return m;
}
