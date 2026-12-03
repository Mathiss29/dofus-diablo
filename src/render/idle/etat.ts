import { API } from '../compte';
import { lireIdle, nouvelIdle, type EtatIdle } from '../../sim/idle/etat';

/** Diablofus Idle : l'état du compte (groupe, objectifs, contrats, Éclats, Recherche…), dans le navigateur et sur le compte Discord
 *  (serveur/ordres.mjs, route /ordres/idle). Sans connexion, le jeu se joue en local (5C). Les apparats gagnés ici sont aussi rangés
 *  sous « diablofus.apparatsIdle », que Diablofus lit pour les donner à tous ses persos (6B). */
const CLE = 'diablofus.ordres.idle', APPARATS = 'diablofus.apparatsIdle';
const jeton = () => { try { return localStorage.getItem('diablofus.jeton'); } catch { return null; } };
let cache: EtatIdle | null = null, envoiT = 0;

export function lireEtatIdle(): EtatIdle {
  if (cache) return cache;
  try { cache = lireIdle(JSON.parse(localStorage.getItem(CLE) ?? 'null')); } catch { cache = nouvelIdle(); }
  return cache;
}
export function sauverEtatIdle(e: EtatIdle, tout = false) {
  cache = e; e.maj = Date.now();
  try { localStorage.setItem(CLE, JSON.stringify(e)); localStorage.setItem(APPARATS, JSON.stringify(e.apparats)); } catch { /* stockage plein ou refusé */ }
  const j = jeton(); if (!j) return;
  if (!tout && Date.now() - envoiT < 60_000) return;
  envoiT = Date.now();
  fetch(`${API}/ordres/idle`, { method: 'PUT', keepalive: tout, headers: { authorization: `Bearer ${j}`, 'content-type': 'application/json' }, body: JSON.stringify({ idle: e, maj: e.maj }) })
    .catch(() => { /* hors ligne : la copie du navigateur suffit */ });
}
/** Reprend l'état du compte s'il est plus récent que celui du navigateur. */
export async function recupererEtatIdle(): Promise<boolean> {
  const j = jeton(); if (!j) return false;
  try {
    const r = await fetch(`${API}/ordres/idle`, { headers: { authorization: `Bearer ${j}` } });
    if (!r.ok) return false;
    const { idle } = await r.json() as { idle: unknown };
    const e = lireIdle(idle);
    if (!idle || e.maj <= lireEtatIdle().maj) return false;
    cache = e;
    try { localStorage.setItem(CLE, JSON.stringify(e)); localStorage.setItem(APPARATS, JSON.stringify(e.apparats)); } catch { /* idem */ }
    return true;
  } catch { return false; }
}
/** Pour Diablofus : les apparats gagnés dans Diablofus Idle sur ce navigateur. */
export function apparatsIdle(): string[] {
  try { const l = JSON.parse(localStorage.getItem(APPARATS) ?? '[]'); return Array.isArray(l) ? l.filter((a): a is string => typeof a === 'string') : []; } catch { return []; }
}
