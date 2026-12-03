import { API } from '../compte';

/** « Ordres téléphone : » 12A-12C, 14B, 14C : notifications du téléphone. La page s'abonne au push du navigateur (service
 *  worker public/sw.js) et envoie au serveur (serveur/push.mjs) ce que le joueur veut recevoir et ses heures calmes.
 *  Les alertes elles-mêmes partent avec chaque sauvegarde de la partie idle (idle/compte.ts). */
export interface PrefsAlertes { fin: boolean; niveau: boolean; sac: boolean; calme: [number, number]; tz: number }
const CLE = 'diablofus.ordres.alertes';
const jeton = () => { try { return localStorage.getItem('diablofus.jeton'); } catch { return null; } };

export function lirePrefs(): PrefsAlertes {
  let p: Partial<PrefsAlertes> = {};
  try { p = JSON.parse(localStorage.getItem(CLE) ?? '{}') as Partial<PrefsAlertes>; } catch { /* rien */ }
  return { fin: p.fin !== false, niveau: p.niveau !== false, sac: !!p.sac, calme: Array.isArray(p.calme) ? p.calme : [22, 8], tz: -new Date().getTimezoneOffset() };
}
function ecrirePrefs(p: PrefsAlertes) { try { localStorage.setItem(CLE, JSON.stringify(p)); } catch { /* rien */ } }

export type EtatPush = 'impossible' | 'deconnecte' | 'refuse' | 'actif' | 'inactif';
export async function etatPush(): Promise<EtatPush> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'impossible';
  if (!jeton()) return 'deconnecte';
  if (Notification.permission === 'denied') return 'refuse';
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ? 'actif' : 'inactif';
}

const b64 = (s: string) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };

/** Demande la permission, s'abonne et envoie les préférences. Rend le nouvel état. */
export async function activerPush(prefs = lirePrefs()): Promise<EtatPush> {
  const j = jeton(); if (!j) return 'deconnecte';
  if ((await Notification.requestPermission()) !== 'granted') return 'refuse';
  const reg = await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  let abo = await reg.pushManager.getSubscription();
  if (!abo) {
    const { cle } = await (await fetch(`${API}/ordres/push/cle`)).json() as { cle: string };
    abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(cle) });
  }
  await envoyerPrefs(prefs, abo);
  return 'actif';
}

/** Préférences changées (14B, 14C) : gardées ici, et sur le serveur si le téléphone est abonné. */
export async function envoyerPrefs(prefs: PrefsAlertes, abo?: PushSubscription | null) {
  ecrirePrefs(prefs);
  const j = jeton(); if (!j) return;
  abo ??= await (await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription();
  if (!abo) return;
  await fetch(`${API}/ordres/push`, { method: 'PUT', headers: { authorization: `Bearer ${j}`, 'content-type': 'application/json' }, body: JSON.stringify({ abonnement: { endpoint: abo.endpoint }, prefs }) }).catch(() => {});
}

export async function couperPush() {
  const abo = await (await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription();
  if (!abo) return;
  const j = jeton();
  if (j) await fetch(`${API}/ordres/push`, { method: 'DELETE', headers: { authorization: `Bearer ${j}`, 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: abo.endpoint }) }).catch(() => {});
  await abo.unsubscribe().catch(() => {});
}
