const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const h = require('./helpers');

before(h.start);
after(h.stop);
beforeEach(h.wipe);

test('inscription valide : crée un client avec token et cookie, sans mot de passe dans la réponse', async () => {
  const { res } = await h.registerUser(1);
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.role, 'client');
  assert.equal(res.body.user.password, undefined);
  assert.equal(res.body.user.name, 'Ahmed Test1');
  assert.ok(res.cookie.startsWith('refreshToken='));
});

test('inscription : le rôle admin envoyé par le client est ignoré', async () => {
  const r = await h.api('POST', '/api/auth/register', { body: { ...h.userData(2), role: 'admin' } });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, 'client');
});

test('inscription : validations (confirmation, téléphone, mot de passe faible, email doublon)', async () => {
  let r = await h.api('POST', '/api/auth/register', { body: { ...h.userData(3), confirmPassword: 'autre1234' } });
  assert.equal(r.status, 400);
  r = await h.api('POST', '/api/auth/register', { body: { ...h.userData(3), phone: 'abc' } });
  assert.equal(r.status, 400);
  r = await h.api('POST', '/api/auth/register', { body: { ...h.userData(3), password: 'abcdefgh', confirmPassword: 'abcdefgh' } });
  assert.equal(r.status, 400);
  await h.registerUser(3);
  r = await h.api('POST', '/api/auth/register', { body: h.userData(3) });
  assert.equal(r.status, 409);
});

test('connexion : bon mot de passe OK, mauvais refusé, /me protégé', async () => {
  await h.registerUser(4);
  let r = await h.api('POST', '/api/auth/login', { body: { email: 'user4@test.com', password: 'faux' } });
  assert.equal(r.status, 401);
  r = await h.api('POST', '/api/auth/login', { body: { email: 'user4@test.com', password: 'Motdepasse1' } });
  assert.equal(r.status, 200);
  const me = await h.api('GET', '/api/auth/me', { token: r.body.token });
  assert.equal(me.body.user.email, 'user4@test.com');
  assert.equal((await h.api('GET', '/api/auth/me')).status, 401);
});

test('connexion administrateur : endpoint, JWT et session distincts du client', async () => {
  const { token: clientToken, cookie: clientCookie } = await h.registerUser(41);
  const adminUser = await h.makeAdmin();
  const clientLogin = await h.api('POST', '/api/auth/login', { body: { email: 'admin@test.com', password: 'Motdepasse1' } });
  assert.equal(clientLogin.status, 401);

  const adminLogin = await h.api('POST', '/api/admin/auth/login', { body: { email: 'user41@test.com', password: 'Motdepasse1' } });
  assert.equal(adminLogin.status, 401);
  const adminSession = await h.api('POST', '/api/admin/auth/login', { body: { email: 'admin@test.com', password: 'Motdepasse1' } });
  assert.equal(adminSession.status, 200);
  assert.ok(adminSession.body.token);
  assert.equal(adminSession.body.user.adminRefreshTokenHash, undefined);
  assert.ok(adminSession.cookie.startsWith('adminRefreshToken='));
  assert.ok(clientCookie.startsWith('refreshToken='));

  const adminMe = await h.api('GET', '/api/admin/auth/me', { token: adminSession.body.token });
  assert.equal(adminMe.body.user.role, 'admin');
  assert.equal((await h.api('GET', '/api/auth/me', { token: adminSession.body.token })).status, 401);
  assert.equal((await h.api('GET', '/api/admin/auth/me', { token: clientToken })).status, 401);
  assert.equal((await h.api('GET', '/api/admin/stats', { token: adminSession.body.token })).status, 200);
  assert.equal((await h.api('GET', '/api/admin/stats', { token: clientToken })).status, 401);
  assert.ok(adminUser);
});

test('durée des sessions : client une semaine, administrateur deux heures', async () => {
  const { token: clientToken, cookie: clientCookie } = await h.registerUser(43);
  const adminUser = await h.makeAdmin();
  const adminSession = await h.api('POST', '/api/admin/auth/login', {
    body: { email: 'admin@test.com', password: 'Motdepasse1' },
  });
  const clientRefresh = jwt.decode(clientCookie.split('=')[1]);
  const adminRefresh = jwt.decode(adminSession.cookie.split('=')[1]);

  assert.equal(jwt.decode(clientToken).exp - jwt.decode(clientToken).iat, 7 * 24 * 60 * 60);
  assert.equal(clientRefresh.exp - clientRefresh.iat, 7 * 24 * 60 * 60);
  assert.equal(jwt.decode(adminSession.body.token).exp - jwt.decode(adminSession.body.token).iat, 2 * 60 * 60);
  assert.equal(adminRefresh.exp - adminRefresh.iat, 2 * 60 * 60);
  const { refreshCookieOptions, adminRefreshCookieOptions } = require('../utils/tokens');
  assert.equal(refreshCookieOptions().maxAge, 7 * 24 * 60 * 60 * 1000);
  assert.equal(adminRefreshCookieOptions().maxAge, 2 * 60 * 60 * 1000);
  assert.ok(adminUser);
});

test('sessions refresh administrateur et client utilisent des cookies indépendants', async () => {
  const { cookie: clientCookie } = await h.registerUser(42);
  await h.makeAdmin();
  const adminLogin = await h.api('POST', '/api/admin/auth/login', { body: { email: 'admin@test.com', password: 'Motdepasse1' } });

  const adminRefresh = await h.api('POST', '/api/admin/auth/refresh', { cookie: adminLogin.cookie });
  assert.equal(adminRefresh.status, 200);
  assert.ok(adminRefresh.cookie.startsWith('adminRefreshToken='));
  await h.api('POST', '/api/admin/auth/logout', { cookie: adminRefresh.cookie });
  assert.equal((await h.api('POST', '/api/admin/auth/refresh', { cookie: adminRefresh.cookie })).status, 401);
  assert.equal((await h.api('POST', '/api/auth/refresh', { cookie: clientCookie })).status, 200);
});

test('refresh : renouvelle la session, l’ancien refresh token devient invalide', async () => {
  const { cookie } = await h.registerUser(5);
  const r1 = await h.api('POST', '/api/auth/refresh', { cookie });
  assert.equal(r1.status, 200);
  const replay = await h.api('POST', '/api/auth/refresh', { cookie });
  assert.equal(replay.status, 401);
});

test('déconnexion : le refresh token ne marche plus', async () => {
  const { cookie } = await h.registerUser(6);
  await h.api('POST', '/api/auth/logout', { cookie });
  assert.equal((await h.api('POST', '/api/auth/refresh', { cookie })).status, 401);
});

test('routes admin : refusées au client et sans token (401)', async () => {
  const { token } = await h.registerUser(7);
  assert.equal((await h.api('GET', '/api/admin/stats', { token })).status, 401);
  assert.equal((await h.api('GET', '/api/admin/stats')).status, 401);
  const admin = await h.makeAdmin();
  assert.equal((await h.api('GET', '/api/admin/stats', { token: admin })).status, 200);
});

test('mot de passe oublié : réponse identique pour email inconnu, puis réinitialisation', async () => {
  const mail = require('../services/mail');
  const original = mail.sendMail; let link = '';
  const sent = [];
  require.cache[require.resolve('../services/mail')].exports.sendMail = async (m) => { sent.push(m); return { sent: false }; };
  await h.registerUser(8);
  const a = await h.api('POST', '/api/auth/forgot-password', { body: { email: 'inconnu@test.com' } });
  const b = await h.api('POST', '/api/auth/forgot-password', { body: { email: 'user8@test.com' } });
  assert.equal(a.status, 200); assert.deepEqual(a.body, b.body);
  assert.equal(sent.length, 1);
  link = sent[0].text.match(/token=([a-f0-9]+)/)[1];
  const bad = await h.api('POST', '/api/auth/reset-password', { body: { token: 'x'.repeat(64), password: 'Nouveau123', confirmPassword: 'Nouveau123' } });
  assert.equal(bad.status, 400);
  const ok = await h.api('POST', '/api/auth/reset-password', { body: { token: link, password: 'Nouveau123', confirmPassword: 'Nouveau123' } });
  assert.equal(ok.status, 200);
  assert.equal((await h.api('POST', '/api/auth/login', { body: { email: 'user8@test.com', password: 'Nouveau123' } })).status, 200);
  const reuse = await h.api('POST', '/api/auth/reset-password', { body: { token: link, password: 'Autre12345', confirmPassword: 'Autre12345' } });
  assert.equal(reuse.status, 400);
  require.cache[require.resolve('../services/mail')].exports.sendMail = original;
});
