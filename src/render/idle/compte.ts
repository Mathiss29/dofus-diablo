import { API } from '../compte';
import { lirePersos, sauverPerso, type Perso } from '../persos';

/** « Diablofus en ordres » (5B, 8B) : les persos d'ici vont aussi sur le compte Discord, dans une table du serveur à part
 *  (serveur/ordres.mjs : jamais mêlés aux persos de Diablofus). Avec la sauvegarde part l'heure prévue de fin (file finie ou
 *  hors ligne plein), pour que le robot envoie un message privé à ce moment-là. Sans connexion Discord, rien ne part. */
const ECART = 60_000;
const jeton = () => { try { return localStorage.getItem('diablofus.jeton'); } catch { return null; } };
const derniers = new Map<number, number>();

/** Notification du téléphone prévue (serveur/push.mjs). */
export interface AlertePush { sorte: 'fin' | 'niveau' | 'sac'; quand: number; titre: string; texte: string; actions?: { action: string; titre: string }[] }
export interface Alerte { fin: number | null; alerte: boolean; texte: string; alertes?: AlertePush[] }

/** Envoie le perso de l'emplacement i (au plus une fois par minute, sauf `tout`). */
export function envoyerOrdres(i: number, perso: Perso, a: Alerte, tout = false) {
  const j = jeton(); if (!j) return;
  const t = Date.now();
  if (!tout && t - (derniers.get(i) ?? 0) < ECART) return;
  derniers.set(i, t);
  fetch(`${API}/ordres/${i}`, {
    method: 'PUT', keepalive: tout, headers: { authorization: `Bearer ${j}`, 'content-type': 'application/json' },
    body: JSON.stringify({ perso, maj: perso.maj, fin: a.fin, alerte: a.alerte, texte: a.texte, alertes: a.alertes ?? [] }),
  }).catch(() => { /* hors ligne : la copie du navigateur suffit */ });
}

/** Reprend du compte les persos plus récents que ceux du navigateur (autre PC). Vrai si quelque chose a changé. */
export async function recupererOrdres(): Promise<boolean> {
  const j = jeton(); if (!j) return false;
  try {
    const r = await fetch(`${API}/ordres`, { headers: { authorization: `Bearer ${j}` } });
    if (!r.ok) return false;
    const { persos } = await r.json() as { persos: { emplacement: number; perso: Perso; maj: number }[] };
    const ici = lirePersos();
    let change = false;
    for (const s of persos ?? []) {
      const l = ici[s.emplacement];
      if (s.emplacement >= ici.length || !s.perso || typeof s.perso.nom !== 'string') continue;
      if (!l || (l.nom === s.perso.nom && (s.perso.maj ?? 0) > (l.maj ?? 0))) { sauverPerso(s.emplacement, s.perso); change = true; }
    }
    return change;
  } catch { return false; }
}
