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
  assert.equal((await fetch(`${base}/ordres/0`, { method: 'DELETE', headers: auth })).status, 200);
  assert.equal((await (await fetch(`${base}/ordres`, { headers: auth })).json()).persos.length, 0);
  await new Promise(ok => { s.close(ok); s.closeAllConnections(); });
});
