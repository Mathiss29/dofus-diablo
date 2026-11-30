// « Ordres téléphone : » 12A+12B+12C, 13A, 14B, 14C (Mathis 2026-11-30) : notifications du téléphone pour « Diablofus en ordres ».
// Web Push sans contenu chiffré : le serveur réveille le téléphone (en-tête VAPID signé), puis le service worker (public/sw.js)
// demande ici le texte à montrer. Les alertes sont prévues à l'avance par la page (file finie, niveau gagné, sac plein, estimés
// quand on quitte) ; elles partent à l'heure, sauf pendant les heures calmes du joueur (14C) : elles attendent alors le matin.
//   GET    /ordres/push/cle          → { cle }  (clé publique VAPID, créée une fois et gardée dans la base)
//   PUT    /ordres/push              ← { abonnement: { endpoint }, prefs }  (connecté)
//   DELETE /ordres/push              ← { endpoint }
//   POST   /ordres/push/message      ← { endpoint } → { titre, texte, actions, tag } (le service worker, sans connexion)
import { createPublicKey, generateKeyPairSync, sign } from 'node:crypto';

export const PUSH = {
  /** Une alerte au plus tard 12 h après l'heure prévue (heures calmes comprises). */
  retardMax: 12 * 3600e3,
  /** Durée de vie d'un réveil chez le service de push du téléphone. */
  ttl: 12 * 3600,
  sortes: ['fin', 'niveau', 'sac'],
};
const PREFS = { fin: true, niveau: true, sac: false, calme: [22, 8], tz: 60 };
const b64u = b => Buffer.from(b).toString('base64url');

/** Heure locale (0-23) du joueur à l'instant t, avec son décalage en minutes (heure d'été comprise, donné par la page). */
export const heureLocale = (t, tz) => new Date(t + tz * 60e3).getUTCHours();
export function enCalme(t, prefs) {
  const c = prefs?.calme; if (!Array.isArray(c) || c.length !== 2 || c[0] === c[1]) return false;
  const h = heureLocale(t, Number(prefs.tz) || 0), [a, b] = c;
  return a < b ? h >= a && h < b : h >= a || h < b;
}

/** @param {{ db: import('node:sqlite').DatabaseSync, fetch?: typeof fetch, maintenant?: () => number }} o */
export function creerPush({ db, fetch: f = fetch, maintenant = Date.now }) {
  db.exec(`CREATE TABLE IF NOT EXISTS push_cles (id INTEGER PRIMARY KEY CHECK (id = 1), public TEXT NOT NULL, prive TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS push_abos (endpoint TEXT PRIMARY KEY, compte INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
      prefs TEXT NOT NULL DEFAULT '{}', message TEXT, maj INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS push_alertes (compte INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, emplacement INTEGER NOT NULL,
      sorte TEXT NOT NULL, quand INTEGER NOT NULL, titre TEXT NOT NULL, texte TEXT NOT NULL, actions TEXT NOT NULL DEFAULT '[]',
      faits TEXT NOT NULL DEFAULT '[]', envoyee INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (compte, emplacement, sorte));`);
  let cles = db.prepare('SELECT public, prive FROM push_cles WHERE id = 1').get();
  if (!cles) {
    const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const j = publicKey.export({ format: 'jwk' });
    cles = { public: b64u(Buffer.concat([Buffer.from([4]), Buffer.from(j.x, 'base64url'), Buffer.from(j.y, 'base64url')])), prive: privateKey.export({ format: 'pem', type: 'pkcs8' }) };
    db.prepare('INSERT INTO push_cles (id, public, prive) VALUES (1, ?, ?)').run(cles.public, cles.prive);
  }
  createPublicKey(cles.prive);   // clé lisible, sinon on s'arrête ici
  const q = {
    abo: db.prepare(`INSERT INTO push_abos (endpoint, compte, prefs, maj) VALUES (?, ?, ?, ?)
      ON CONFLICT (endpoint) DO UPDATE SET compte = excluded.compte, prefs = excluded.prefs, maj = excluded.maj`),
    abos: db.prepare('SELECT endpoint, prefs FROM push_abos WHERE compte = ?'),
    sansAbo: db.prepare('DELETE FROM push_abos WHERE endpoint = ?'),
    message: db.prepare('UPDATE push_abos SET message = ? WHERE endpoint = ?'),
    lire: db.prepare('SELECT message FROM push_abos WHERE endpoint = ?'),
    alerte: db.prepare(`INSERT INTO push_alertes (compte, emplacement, sorte, quand, titre, texte, actions, faits, envoyee) VALUES (?, ?, ?, ?, ?, ?, ?, '[]', 0)
      ON CONFLICT (compte, emplacement, sorte) DO UPDATE SET quand = excluded.quand, titre = excluded.titre, texte = excluded.texte, actions = excluded.actions, faits = '[]', envoyee = 0`),
    sansAlertes: db.prepare('DELETE FROM push_alertes WHERE compte = ? AND emplacement = ?'),
    dues: db.prepare('SELECT * FROM push_alertes WHERE envoyee = 0 AND quand <= ?'),
    faits: db.prepare('UPDATE push_alertes SET faits = ?, envoyee = ? WHERE compte = ? AND emplacement = ? AND sorte = ?'),
  };

  /** En-tête VAPID (RFC 8292) pour le service de push de cet abonnement. */
  function vapid(endpoint) {
    const aud = new URL(endpoint).origin, t = Math.floor(maintenant() / 1000);
    const corps = `${b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64u(JSON.stringify({ aud, exp: t + 12 * 3600, sub: 'https://diablofus.com' }))}`;
    const sig = sign('sha256', Buffer.from(corps), { key: cles.prive, dsaEncoding: 'ieee-p1363' });
    return `vapid t=${corps}.${b64u(sig)}, k=${cles.public}`;
  }
  async function reveiller(endpoint) {
    const r = await f(endpoint, { method: 'POST', headers: { TTL: String(PUSH.ttl), Urgency: 'normal', Authorization: vapid(endpoint), 'Content-Length': '0' } });
    if (r.status === 404 || r.status === 410) q.sansAbo.run(endpoint);   // abonnement mort (appli désinstallée, notifications coupées)
    else if (!r.ok) throw new Error(`push ${r.status}`);
  }

  /** Remplace les alertes prévues d'un emplacement (appelé à chaque sauvegarde de la partie idle). */
  function planifier(compte, emplacement, alertes) {
    q.sansAlertes.run(compte, emplacement);
    if (!Array.isArray(alertes)) return;
    for (const a of alertes.slice(0, 3)) {
      if (!a || !PUSH.sortes.includes(a.sorte) || !Number.isFinite(a.quand)) continue;
      const actions = Array.isArray(a.actions) ? a.actions.filter(x => x && typeof x.action === 'string' && typeof x.titre === 'string').slice(0, 2).map(x => ({ action: x.action.slice(0, 20), titre: x.titre.slice(0, 40) })) : [];
      q.alerte.run(compte, emplacement, a.sorte, Math.round(a.quand), String(a.titre ?? 'Diablofus en ordres').slice(0, 80), String(a.texte ?? '').slice(0, 300), JSON.stringify(actions));
    }
  }

  /** Les alertes dues partent vers chaque téléphone du compte qui les veut, hors de ses heures calmes. */
  async function tour() {
    const t = maintenant();
    for (const a of q.dues.all(t)) {
      const faits = new Set(JSON.parse(a.faits)), vieux = t - a.quand > PUSH.retardMax;
      let attente = false;
      for (const ab of q.abos.all(a.compte)) {
        if (faits.has(ab.endpoint)) continue;
        const prefs = { ...PREFS, ...JSON.parse(ab.prefs || '{}') };
        if (!prefs[a.sorte] || vieux) { faits.add(ab.endpoint); continue; }
        if (enCalme(t, prefs)) { attente = true; continue; }   // 14C : la nuit attend le matin
        q.message.run(JSON.stringify({ titre: a.titre, texte: a.texte, actions: JSON.parse(a.actions), tag: `ordres-${a.emplacement}-${a.sorte}`, emplacement: a.emplacement }), ab.endpoint);
        try { await reveiller(ab.endpoint); } catch (err) { console.warn('push ordres :', err.message); }
        faits.add(ab.endpoint);
      }
      q.faits.run(JSON.stringify([...faits]), attente ? 0 : 1, a.compte, a.emplacement, a.sorte);
    }
  }

  const json = (res, code, corps) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(corps)); };
  /** Routes /ordres/push… (rend faux si ce n'en est pas une). */
  async function route(req, res, url, connecte, lireCorps) {
    const p = url.pathname, m = req.method;
    if (p !== '/ordres/push' && !p.startsWith('/ordres/push/')) return false;
    if (p === '/ordres/push/cle' && m === 'GET') return json(res, 200, { cle: cles.public }), true;
    let b;
    try { b = await lireCorps(req); } catch { return json(res, 400, { erreur: 'json' }), true; }
    const endpoint = typeof b?.endpoint === 'string' ? b.endpoint : typeof b?.abonnement?.endpoint === 'string' ? b.abonnement.endpoint : '';
    if (!/^https:\/\/[^\s]{8,800}$/.test(endpoint)) return json(res, 400, { erreur: 'endpoint' }), true;
    if (p === '/ordres/push/message' && m === 'POST') {
      const r = q.lire.get(endpoint);
      return json(res, 200, r?.message ? JSON.parse(r.message) : { titre: 'Diablofus en ordres', texte: 'Ton héros a des nouvelles pour toi.', actions: [], tag: 'ordres' }), true;
    }
    if (p !== '/ordres/push') return json(res, 404, { erreur: 'route' }), true;
    const c = connecte(req);
    if (!c) return json(res, 401, { erreur: 'connexion' }), true;
    if (m === 'DELETE') { q.sansAbo.run(endpoint); return json(res, 200, { ok: true }), true; }
    if (m !== 'PUT') return json(res, 405, { erreur: 'methode' }), true;
    const pr = b.prefs ?? {}, prefs = {
      fin: pr.fin !== false, niveau: pr.niveau !== false, sac: !!pr.sac,
      calme: Array.isArray(pr.calme) && pr.calme.length === 2 && pr.calme.every(h => Number.isInteger(h) && h >= 0 && h < 24) ? pr.calme : PREFS.calme,
      tz: Number.isFinite(pr.tz) ? Math.max(-840, Math.min(840, Math.round(pr.tz))) : PREFS.tz,
    };
    q.abo.run(endpoint, c.id, JSON.stringify(prefs), maintenant());
    return json(res, 200, { ok: true, prefs }), true;
  }
  return { route, tour, planifier, cle: () => cles.public };
}
