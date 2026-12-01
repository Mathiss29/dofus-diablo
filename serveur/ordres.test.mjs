import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { creerServeur } from './index.mjs';
import { creerComptes } from './comptes.mjs';

const envois = [];
/** Faux Discord : connexion du joueur 123, et le robot qui ouvre une conversation privée puis y écrit. */
const faux = async (url, o) => {
  const r = (code, corps) => ({ ok: code < 300, status: code, json: async () => corps });
  if (url.endsWith('/oauth2/token')) return r(200, { access_token: 'acces' });
  if (url.endsWith('/users/@me')) return r(200, { id: '123', username: 'mathis', global_name: 'Mathis', avatar: null });
  if (url.includes('/member')) return r(200, { roles: [] });
  if (url.endsWith('/users/@me/channels')) { envois.push(['dm', JSON.parse(o.body).recipient_id, o.headers.Authorization]); return r(200, { id: 'c1' }); }
  if (url.endsWith('/channels/c1/messages')) { envois.push(['msg', JSON.parse(o.body).content]); return r(200, {}); }
  return r(404, {});
};

test('ordres : sauvegarde à part du compte, alerte privée à l\'heure de fin', async () => {
  let t = 1_000_000;
  const dossier = mkdtempSync(join(tmpdir(), 'diablofus-ordres-'));
  const comptes = creerComptes({ dossier, env: { DISCORD_ID: 'id', DISCORD_SECRET: 's', DISCORD_BOT_TOKEN: 'robot' }, origines: new Set(['https://diablofus.com']), fetch: faux, maintenant: () => t });
  const s = creerServeur({ comptes });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${s.address().port}`;
  const a = await fetch(`${base}/connexion?retour=${encodeURIComponent('https://diablofus.com/ordres')}`, { redirect: 'manual' });
  const st = new URL(a.headers.get('location')).searchParams.get('state');
  const b = await fetch(`${base}/connexion/retour?code=x&state=${st}`, { redirect: 'manual' });
  const jeton = /#connexion=([0-9a-f]{64})$/.exec(b.headers.get('location'))[1];
  const auth = { authorization: `Bearer ${jeton}`, 'content-type': 'application/json' };

  assert.equal((await fetch(`${base}/ordres`)).status, 401);
  const put = await fetch(`${base}/ordres/0`, { method: 'PUT', headers: auth, body: JSON.stringify({ perso: { nom: 'Tilou', classe: 'iop' }, maj: t, fin: t + 3600e3, alerte: true, texte: 'Tilou a fini sa file.' }) });
  assert.equal(put.status, 200);
  const l = await (await fetch(`${base}/ordres`, { headers: auth })).json();
  assert.equal(l.persos.length, 1); assert.equal(l.persos[0].perso.nom, 'Tilou'); assert.equal(l.persos[0].alerte, true);
  // les persos de Diablofus ne sont pas touchés
  const moi = await (await fetch(`${base}/moi`, { headers: auth })).json();
  assert.deepEqual(moi.persos.filter(Boolean), []);

  await comptes.ordres.tour(); assert.equal(envois.length, 0);   // pas encore l'heure
  t += 3601e3; await comptes.ordres.tour();
  assert.deepEqual(envois, [['dm', '123', 'Bot robot'], ['msg', 'Tilou a fini sa file.']]);
  await comptes.ordres.tour(); assert.equal(envois.length, 2);   // une seule fois

  assert.equal((await fetch(`${base}/ordres/9`, { method: 'PUT', headers: auth, body: '{}' })).status, 404);
  // Diablofus Idle : l'état du compte
  assert.deepEqual(await (await fetch(`${base}/ordres/idle`, { headers: auth })).json(), { idle: null, maj: 0 });
  assert.equal((await fetch(`${base}/ordres/idle`, { method: 'PUT', headers: auth, body: JSON.stringify({ idle: { v: 1, eclats: 12 }, maj: 5 }) })).status, 200);
  assert.deepEqual(await (await fetch(`${base}/ordres/idle`, { headers: auth })).json(), { idle: { v: 1, eclats: 12 }, maj: 5 });
  // « Idle menus : » 16C : le groupe (emplacement 0, Tilou) compte dans le classement ; pas d'amis
  assert.equal((await fetch(`${base}/ordres/idle`, { method: 'PUT', headers: auth, body: JSON.stringify({ idle: { v: 1, groupe: { membres: [0] }, compteurs: { renaissances: 2 } }, maj: 6 }) })).status, 200);
  const cl = await (await fetch(`${base}/ordres/classement`, { headers: auth })).json();
  assert.equal(cl.groupes.length, 1); assert.equal(cl.groupes[0].renaissances, 2); assert.equal(cl.groupes[0].moi, true); assert.ok(cl.groupes[0].niveaux >= 1);
  assert.deepEqual(await (await fetch(`${base}/ordres/amis`, { headers: auth })).json(), { amis: [] });
  assert.equal((await fetch(`${base}/ordres/idle`, { method: 'PUT', headers: auth, body: '{}' })).status, 400);
  assert.equal((await fetch(`${base}/ordres/0`, { method: 'DELETE', headers: auth })).status, 200);
  assert.equal((await (await fetch(`${base}/ordres`, { headers: auth })).json()).persos.length, 0);
  await new Promise(ok => { s.close(ok); s.closeAllConnections(); });
});

test('ordres : notifications du téléphone (réveil VAPID, texte demandé par le service worker, heures calmes)', async () => {
  const { enCalme } = await import('./push.mjs');
  assert.equal(enCalme(Date.UTC(2026, 10, 30, 22, 30), { calme: [22, 8], tz: 60 }), true);    // 23 h 30 à Paris
  assert.equal(enCalme(Date.UTC(2026, 10, 30, 12, 0), { calme: [22, 8], tz: 60 }), false);
  let t = Date.UTC(2026, 10, 30, 12, 0);
  const reveils = [];
  const f = async (url, o) => {
    const r = (code, corps) => ({ ok: code < 300, status: code, json: async () => corps });
    if (url.startsWith('https://push.exemple/')) { reveils.push([url, o.headers.Authorization]); return r(201, {}); }
    return faux(url, o);
  };
  const dossier = mkdtempSync(join(tmpdir(), 'diablofus-push-'));
  const comptes = creerComptes({ dossier, env: { DISCORD_ID: 'id', DISCORD_SECRET: 's' }, origines: new Set(['https://diablofus.com']), fetch: f, maintenant: () => t });
  const s = creerServeur({ comptes });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${s.address().port}`;
  const a = await fetch(`${base}/connexion?retour=${encodeURIComponent('https://diablofus.com/ordres')}`, { redirect: 'manual' });
  const st = new URL(a.headers.get('location')).searchParams.get('state');
  const b = await fetch(`${base}/connexion/retour?code=x&state=${st}`, { redirect: 'manual' });
  const jeton = /#connexion=([0-9a-f]{64})$/.exec(b.headers.get('location'))[1];
  const auth = { authorization: `Bearer ${jeton}`, 'content-type': 'application/json' };

  const { cle } = await (await fetch(`${base}/ordres/push/cle`)).json();
  assert.equal(Buffer.from(cle, 'base64url').length, 65);
  const endpoint = 'https://push.exemple/abc123456';
  assert.equal((await fetch(`${base}/ordres/push`, { method: 'PUT', headers: auth, body: JSON.stringify({ abonnement: { endpoint }, prefs: { fin: true, niveau: true, sac: false, calme: [22, 8], tz: 60 } }) })).status, 200);
  const alertes = [
    { sorte: 'niveau', quand: t + 600e3, titre: 'Tilou passe niveau 21', texte: 'Estimé à 20 % près.' },
    { sorte: 'sac', quand: t + 300e3, titre: 'Sac plein', texte: 'Il range au coffre.' },
    { sorte: 'fin', quand: t + 10.5 * 3600e3, titre: 'File finie', texte: 'Viens voir.', actions: [{ action: 'relancer', titre: 'Relancer « Ma nuit »' }] },
  ];
  await fetch(`${base}/ordres/0`, { method: 'PUT', headers: auth, body: JSON.stringify({ perso: { nom: 'Tilou' }, maj: t, fin: null, alerte: false, texte: '', alertes }) });
  t += 700e3; await comptes.ordres.push.tour();
  assert.equal(reveils.length, 1);   // le niveau ; pas le sac (non voulu)
  assert.match(reveils[0][1], /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]+$/);
  const m = await (await fetch(`${base}/ordres/push/message`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint }) })).json();
  assert.equal(m.titre, 'Tilou passe niveau 21');
  // la fin tombe à 22 h 30 (heure de Paris) : elle attend 8 h
  t += 10 * 3600e3; await comptes.ordres.push.tour(); assert.equal(reveils.length, 1);
  t = Date.UTC(2026, 11, 1, 7, 5); await comptes.ordres.push.tour(); assert.equal(reveils.length, 2);
  const m2 = await (await fetch(`${base}/ordres/push/message`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint }) })).json();
  assert.equal(m2.actions[0].action, 'relancer');
  await comptes.ordres.push.tour(); assert.equal(reveils.length, 2);   // une seule fois
  await new Promise(ok => { s.close(ok); s.closeAllConnections(); });
});
