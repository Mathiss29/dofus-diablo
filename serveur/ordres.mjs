// « Diablofus en ordres » (ligne « Ordres V1 : 5B 8B », Mathis 2026-11-29) : la partie idle se sauve sur le compte Discord,
// dans une table à part (jamais mêlée aux persos de Diablofus), et le serveur garde l'heure où la file sera finie (ou le
// hors ligne plein) pour envoyer un message privé Discord par le robot (DISCORD_BOT_TOKEN, facultatif : sans lui, rien ne part).
//   GET  /ordres          → { persos: [{ emplacement, perso, maj, fin, alerte }] }
//   PUT  /ordres/<i>      ← { perso, maj, fin (horodatage ms ou null), alerte (vrai/faux), texte } : sauve et (re)programme l'alerte
//   DELETE /ordres/<i>    → efface
//   PUT /ordres/<i> peut aussi porter { alertes: [{ sorte, quand, titre, texte, actions }] } : notifications du téléphone (push.mjs)
import { creerPush } from './push.mjs';

export const ORDRES = {
  emplacements: 5,
  /** Taille maximale d'une sauvegarde idle. */
  tailleMax: 1024 * 1024,
  /** Toutes les minutes : les alertes dont l'heure est passée partent. */
  periode: 60_000,
  /** Une alerte au plus tard 12 h après l'heure prévue (plus vieille : oubliée). */
  retardMax: 12 * 3600e3,
};
const DISCORD = 'https://discord.com/api/v10';

/** @param {{ db: import('node:sqlite').DatabaseSync, connecte: (req: any) => any, lireCorps: (req: any) => Promise<any>, env?: Record<string,string|undefined>, fetch?: typeof fetch, maintenant?: () => number }} o */
export function creerOrdres({ db, connecte, lireCorps, env = process.env, fetch: f = fetch, maintenant = Date.now }) {
  db.exec(`CREATE TABLE IF NOT EXISTS ordres (compte INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, emplacement INTEGER NOT NULL,
    donnees TEXT NOT NULL, maj INTEGER NOT NULL, fin INTEGER, alerte INTEGER NOT NULL DEFAULT 0, texte TEXT NOT NULL DEFAULT '',
    envoyee INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (compte, emplacement));
    CREATE TABLE IF NOT EXISTS ordres_idle (compte INTEGER PRIMARY KEY REFERENCES comptes(id) ON DELETE CASCADE, donnees TEXT NOT NULL, maj INTEGER NOT NULL);`);
  const q = {
    tous: db.prepare('SELECT emplacement, donnees, maj, fin, alerte FROM ordres WHERE compte = ?'),
    ecrire: db.prepare(`INSERT INTO ordres (compte, emplacement, donnees, maj, fin, alerte, texte, envoyee) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
      ON CONFLICT (compte, emplacement) DO UPDATE SET donnees = excluded.donnees, maj = excluded.maj, fin = excluded.fin, alerte = excluded.alerte, texte = excluded.texte, envoyee = 0`),
    effacer: db.prepare('DELETE FROM ordres WHERE compte = ? AND emplacement = ?'),
    dues: db.prepare('SELECT o.compte, o.emplacement, o.fin, o.texte, c.discord FROM ordres o JOIN comptes c ON c.id = o.compte WHERE o.alerte = 1 AND o.envoyee = 0 AND o.fin IS NOT NULL AND o.fin <= ?'),
    envoyee: db.prepare('UPDATE ordres SET envoyee = 1 WHERE compte = ? AND emplacement = ?'),
    idle: db.prepare('SELECT donnees, maj FROM ordres_idle WHERE compte = ?'),
    ecrireIdle: db.prepare('INSERT INTO ordres_idle (compte, donnees, maj) VALUES (?, ?, ?) ON CONFLICT (compte) DO UPDATE SET donnees = excluded.donnees, maj = excluded.maj'),
    tousIdle: db.prepare('SELECT i.compte, i.donnees, c.nom FROM ordres_idle i JOIN comptes c ON c.id = i.compte'),
    amis: db.prepare("SELECT l.vers, c.nom FROM liens l JOIN comptes c ON c.id = l.vers WHERE l.de = ? AND l.sorte = 'ami'"),
  };
  /** Le groupe d'Idle d'un compte : ses héros (nom, classe, niveau), lus dans ses fiches d'ordres. */
  function groupeDe(compte, idle) {
    const fiches = new Map(q.tous.all(compte).map(r => [r.emplacement, JSON.parse(r.donnees)]));
    const membres = Array.isArray(idle?.groupe?.membres) ? idle.groupe.membres : [];
    return membres.map(i => fiches.get(i)).filter(Boolean).map(f => ({ nom: String(f.nom ?? ''), classe: String(f.classe ?? ''), niveau: Number(f.etat?.level) || 1 }));
  }
  /** « Idle menus : » 16C : classement des groupes (niveaux du groupe, puis renaissances, puis contrats), les 50 premiers. */
  function classement(moi) {
    const l = q.tousIdle.all().map(r => {
      let idle = null; try { idle = JSON.parse(r.donnees); } catch { /* sauvegarde abîmée */ }
      const c = idle?.compteurs ?? {};
      return { compte: r.compte, nom: r.nom, niveaux: groupeDe(r.compte, idle).reduce((n, h) => n + h.niveau, 0), renaissances: Number(c.renaissances) || 0, contrats: Number(c.contrats) || 0 };
    }).filter(g => g.niveaux > 0);
    l.sort((a, b) => b.niveaux - a.niveaux || b.renaissances - a.renaissances || b.contrats - a.contrats);
    return l.slice(0, 50).map(({ compte, ...g }) => ({ ...g, ...(compte === moi ? { moi: true } : {}) }));
  }
  const json = (res, code, corps) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(corps)); };
  const emplacement = s => { const i = Number(s); return Number.isInteger(i) && i >= 0 && i < ORDRES.emplacements ? i : null; };
  const robot = env.DISCORD_BOT_TOKEN ?? '';
  // « Ordres téléphone : » 12-14 : notifications du téléphone (serveur/push.mjs)
  const push = creerPush({ db, fetch: f, maintenant });

  /** Message privé Discord : ouvre la conversation avec le joueur, puis y écrit. */
  async function messagePrive(discord, texte) {
    const h = { Authorization: `Bot ${robot}`, 'content-type': 'application/json' };
    const r = await f(`${DISCORD}/users/@me/channels`, { method: 'POST', headers: h, body: JSON.stringify({ recipient_id: discord }) });
    if (!r.ok) throw new Error(`conversation ${r.status}`);
    const { id } = await r.json();
    const m = await f(`${DISCORD}/channels/${id}/messages`, { method: 'POST', headers: h, body: JSON.stringify({ content: texte.slice(0, 1900), allowed_mentions: { parse: [] } }) });
    if (!m.ok) throw new Error(`message ${m.status}`);
  }

  /** Les alertes dues partent (une fois chacune) ; sans robot, elles sont seulement marquées. */
  async function tour() {
    const t = maintenant();
    for (const a of q.dues.all(t)) {
      q.envoyee.run(a.compte, a.emplacement);
      if (!robot || t - a.fin > ORDRES.retardMax) continue;
      try { await messagePrive(a.discord, a.texte || 'Diablofus en ordres : ton personnage a fini sa file d\'ordres. Viens lui en donner d\'autres !'); }
      catch (err) { console.warn('alerte ordres :', err.message); }
    }
  }
  const minuterie = setInterval(() => { tour().catch(() => {}); push.tour().catch(() => {}); }, ORDRES.periode);
  minuterie.unref();

  async function route(req, res, url) {
    const p = url.pathname, m = req.method;
    if (p !== '/ordres' && !p.startsWith('/ordres/')) return false;
    if (await push.route(req, res, url, connecte, lireCorps)) return true;
    const c = connecte(req);
    if (!c) return json(res, 401, { erreur: 'connexion' }), true;
    if (m === 'GET' && p === '/ordres')
      return json(res, 200, { persos: q.tous.all(c.id).map(r => ({ emplacement: r.emplacement, perso: JSON.parse(r.donnees), maj: r.maj, fin: r.fin, alerte: !!r.alerte })), robot: !!robot }), true;
    // « Idle menus : » 16A + 16C : les groupes des amis, et le classement des groupes
    if (m === 'GET' && p === '/ordres/classement') return json(res, 200, { groupes: classement(c.id) }), true;
    if (m === 'GET' && p === '/ordres/amis') return json(res, 200, { amis: q.amis.all(c.id).map(a => {
      const r = q.idle.get(a.vers); let idle = null; try { idle = r ? JSON.parse(r.donnees) : null; } catch { /* abîmée */ }
      return { nom: a.nom, groupe: groupeDe(a.vers, idle) };
    }) }), true;
    // Diablofus Idle (2026-12-01) : l'état du compte (groupe, objectifs, contrats, Éclats, Recherche), un seul par compte
    //   GET /ordres/idle → { idle, maj } ; PUT /ordres/idle ← { idle, maj }
    if (p === '/ordres/idle') {
      if (m === 'GET') { const r = q.idle.get(c.id); return json(res, 200, r ? { idle: JSON.parse(r.donnees), maj: r.maj } : { idle: null, maj: 0 }), true; }
      if (m !== 'PUT') return json(res, 405, { erreur: 'methode' }), true;
      let b;
      try { b = await lireCorps(req); } catch (err) { return json(res, err.code === 413 ? 413 : 400, { erreur: err.code === 413 ? 'trop-gros' : 'json' }), true; }
      if (!b || !b.idle || typeof b.idle !== 'object') return json(res, 400, { erreur: 'idle' }), true;
      const donnees = JSON.stringify(b.idle);
      if (donnees.length > ORDRES.tailleMax) return json(res, 413, { erreur: 'trop-gros' }), true;
      q.ecrireIdle.run(c.id, donnees, Number(b.maj) || maintenant());
      return json(res, 200, { ok: true }), true;
    }
    const i = emplacement(p.slice('/ordres/'.length));
    if (i == null) return json(res, 404, { erreur: 'emplacement' }), true;
    if (m === 'DELETE') { q.effacer.run(c.id, i); push.planifier(c.id, i, null); return json(res, 200, { ok: true }), true; }
    if (m !== 'PUT') return json(res, 405, { erreur: 'methode' }), true;
    let b;
    try { b = await lireCorps(req); } catch (err) { return json(res, err.code === 413 ? 413 : 400, { erreur: err.code === 413 ? 'trop-gros' : 'json' }), true; }
    if (!b || !b.perso || typeof b.perso !== 'object' || typeof b.perso.nom !== 'string') return json(res, 400, { erreur: 'perso' }), true;
    const donnees = JSON.stringify(b.perso);
    if (donnees.length > ORDRES.tailleMax) return json(res, 413, { erreur: 'trop-gros' }), true;
    const fin = Number.isFinite(b.fin) && b.fin > 0 ? Math.round(b.fin) : null;
    q.ecrire.run(c.id, i, donnees, Number(b.maj) || maintenant(), fin, b.alerte ? 1 : 0, typeof b.texte === 'string' ? b.texte.slice(0, 500) : '');
    push.planifier(c.id, i, b.alertes);
    return json(res, 200, { ok: true, robot: !!robot }), true;
  }
  return { route, tour, push, fermer: () => clearInterval(minuterie) };
}
