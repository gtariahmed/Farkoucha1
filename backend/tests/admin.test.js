const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let admin, product;
before(h.start);
after(h.stop);
beforeEach(async () => {
  await h.wipe();
  admin = await h.makeAdmin();
  const cat = (await h.api('POST', '/api/categories', { token: admin, body: { name: 'Hoodies' } })).body.category;
  product = (await h.api('POST', '/api/products', {
    token: admin, body: { name: 'Hoodie', price: 100, category: cat._id, sizes: ['M'], colors: ['Noir'], stockMatrix: [{ size: 'M', color: 'Noir', stock: 10 }] },
  })).body.product;
});
const address = { fullName: 'Ahmed Test', phone: '+21625311384', street: '12 rue de la Liberté', city: 'Ariana' };
const buy = (token, q = 1) => h.api('POST', '/api/orders', { token, body: { shippingAddress: address, items: [{ productId: product._id, size: 'M', color: 'Noir', quantity: q }] } });
const setStatus = (id, status) => h.api('PUT', `/api/admin/orders/${id}/status`, { token: admin, body: { status } });

test('tableau de bord : tout à zéro sur une base vide (aucune donnée fictive)', async () => {
  const s = (await h.api('GET', '/api/admin/stats', { token: admin })).body.stats;
  assert.equal(s.revenue, 0); assert.equal(s.ordersCount, 0); assert.equal(s.customers, 0);
  assert.equal(s.productsCount, 1); assert.equal(s.salesByDay.length, 30);
  assert.deepEqual(s.topProducts, []);
});

test('tableau de bord : chiffres réels après commandes (annulées exclues du chiffre d’affaires)', async () => {
  const u = await h.registerUser(1);
  const o1 = (await buy(u.token, 2)).body.order; // 200 + 0 livraison
  const o2 = (await buy(u.token, 1)).body.order; // 100 + 8
  await setStatus(o2._id, 'annulee');
  let s = (await h.api('GET', '/api/admin/stats', { token: admin })).body.stats;
  assert.equal(s.ordersCount, 2); assert.equal(s.revenue, o1.total);
  assert.equal(s.customers, 1); assert.equal(s.pendingOrders, 1);
  assert.equal(s.ordersByStatus.annulee, 1);
  assert.equal(s.topProducts[0].sold, 2);
  assert.equal(s.recentOrders.length, 2);
  const today = s.salesByDay[s.salesByDay.length - 1];
  assert.equal(today.orders, 1); assert.equal(today.revenue, o1.total);
  await buy(u.token, 7); // reste 1 en stock → alerte stock bas
  s = (await h.api('GET', '/api/admin/stats', { token: admin })).body.stats;
  assert.equal(s.lowStock.length, 1);
});

test('commandes admin : cycle de vie, transitions interdites, COD payé à la livraison', async () => {
  const u = await h.registerUser(2);
  const o = (await buy(u.token)).body.order;
  assert.equal((await h.api('GET', '/api/admin/orders', { token: admin })).body.orders[0].user.email, 'user2@test.com');
  assert.equal((await setStatus(o._id, 'livree')).status, 400); // saut interdit
  assert.equal((await setStatus(o._id, 'confirmee')).status, 200);
  assert.equal((await setStatus(o._id, 'expediee')).status, 200);
  const done = await setStatus(o._id, 'livree');
  assert.equal(done.body.order.paymentStatus, 'paye');
  assert.equal(done.body.order.history.length, 4);
  assert.equal((await setStatus(o._id, 'annulee')).status, 400); // livrée = final
  const directDelivery = (await buy(u.token)).body.order;
  assert.equal((await setStatus(directDelivery._id, 'confirmee')).status, 200);
  const deliveredFromConfirmed = await setStatus(directDelivery._id, 'livree');
  assert.equal(deliveredFromConfirmed.status, 200);
  assert.equal(deliveredFromConfirmed.body.order.paymentStatus, 'paye');
  assert.equal((await h.api('PUT', `/api/admin/orders/${o._id}/status`, { token: admin, body: { status: 'nimporte' } })).status, 400);
  assert.equal((await h.api('GET', '/api/admin/orders?status=livree', { token: admin })).body.orders.length, 2);
});

test('annulation par l’admin : stock remis', async () => {
  const u = await h.registerUser(3);
  const o = (await buy(u.token, 4)).body.order;
  assert.equal((await h.api('GET', `/api/products/${product._id}`)).body.product.stock, 6);
  await setStatus(o._id, 'annulee');
  assert.equal((await h.api('GET', `/api/products/${product._id}`)).body.product.stock, 10);
});

test('produit déjà commandé : suppression = archivage', async () => {
  const u = await h.registerUser(4);
  await buy(u.token);
  const r = await h.api('DELETE', `/api/products/${product._id}`, { token: admin });
  assert.equal(r.body.archived, true);
  assert.equal((await h.api('GET', '/api/products')).body.total, 0);
  assert.equal((await h.api('GET', '/api/admin/products', { token: admin })).body.total, 1);
});

test('utilisateurs : liste avec totaux, désactivation (connexion bloquée), admin protégé', async () => {
  const u = await h.registerUser(5);
  await buy(u.token, 1);
  const list = (await h.api('GET', '/api/admin/users', { token: admin })).body.users;
  const mine = list.find((x) => x.email === 'user5@test.com');
  assert.equal(mine.ordersCount, 1); assert.equal(mine.totalSpent, 108); assert.equal(mine.password, undefined);
  const t = await h.api('PUT', `/api/admin/users/${u.user._id}/toggle`, { token: admin });
  assert.equal(t.body.user.isActive, false);
  assert.equal((await h.api('POST', '/api/auth/login', { body: { email: 'user5@test.com', password: 'Motdepasse1' } })).status, 403);
  assert.equal((await h.api('GET', '/api/auth/me', { token: u.token })).status, 401);
  const adminId = list.find((x) => x.role === 'admin')._id;
  assert.equal((await h.api('PUT', `/api/admin/users/${adminId}/toggle`, { token: admin })).status, 403);
});

test('profil client admin : modification, suppression et protection des administrateurs', async () => {
  const u = await h.registerUser(9);
  const o = (await buy(u.token)).body.order;
  const path = `/api/admin/users/${u.user._id}`;
  const updated = await h.api('PUT', path, {
    token: admin,
    body: { firstName: 'Nouveau', lastName: 'Client', email: 'nouveau@test.com', phone: '+21622000111' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.user.name, 'Nouveau Client');
  assert.equal(updated.body.user.email, 'nouveau@test.com');
  assert.equal((await h.api('PUT', path, {
    token: admin,
    body: { firstName: 'Nouveau', lastName: 'Client', email: 'bad-email', phone: '+21622000111' },
  })).status, 400);

  const adminUser = (await h.api('GET', '/api/admin/users', { token: admin })).body.users.find((user) => user.role === 'admin');
  assert.equal((await h.api('PUT', `/api/admin/users/${adminUser._id}`, {
    token: admin,
    body: { firstName: 'Admin', lastName: 'Farkoucha', email: adminUser.email, phone: '+21625311384' },
  })).status, 403);
  assert.equal((await h.api('DELETE', `/api/admin/users/${adminUser._id}`, { token: admin })).status, 403);

  assert.equal((await h.api('DELETE', path, { token: admin })).status, 200);
  assert.equal((await h.api('GET', '/api/admin/users', { token: admin })).body.users.some((user) => user._id === u.user._id), false);
  const orders = (await h.api('GET', '/api/admin/orders', { token: admin })).body.orders;
  assert.equal(orders.some((order) => order._id === o._id && order.user === null), true);
});

test('codes promo admin : CRUD complet, pourcentage > 100 refusé', async () => {
  const c = await h.api('POST', '/api/admin/coupons', { token: admin, body: { code: 'ete20', type: 'percent', value: 20 } });
  assert.equal(c.body.coupon.code, 'ETE20');
  assert.equal((await h.api('POST', '/api/admin/coupons', { token: admin, body: { code: 'BAD', type: 'percent', value: 150 } })).status, 400);
  assert.equal((await h.api('PUT', `/api/admin/coupons/${c.body.coupon._id}`, { token: admin, body: { value: 25 } })).body.coupon.value, 25);
  assert.equal((await h.api('PUT', `/api/admin/coupons/${c.body.coupon._id}`, { token: admin, body: { value: 150 } })).status, 400);
  assert.equal((await h.api('GET', '/api/admin/coupons', { token: admin })).body.coupons.length, 1);
  assert.equal((await h.api('DELETE', `/api/admin/coupons/${c.body.coupon._id}`, { token: admin })).status, 200);
});

test('messages de contact et avis : consultation et modération admin', async () => {
  await h.api('POST', '/api/contact', { body: { name: 'Sami', email: 'sami@test.com', message: 'Bonjour, une question.' } });
  const msgs = (await h.api('GET', '/api/admin/messages', { token: admin })).body.messages;
  assert.equal(msgs.length, 1); assert.equal(msgs[0].isRead, false);
  assert.equal((await h.api('GET', '/api/admin/stats', { token: admin })).body.stats.unreadMessages, 1);
  await h.api('PUT', `/api/admin/messages/${msgs[0]._id}/read`, { token: admin });
  assert.equal((await h.api('GET', '/api/admin/stats', { token: admin })).body.stats.unreadMessages, 0);
  assert.equal((await h.api('DELETE', `/api/admin/messages/${msgs[0]._id}`, { token: admin })).status, 200);

  const u = await h.registerUser(6);
  const o = (await buy(u.token)).body.order;
  for (const s of ['confirmee', 'expediee', 'livree']) await setStatus(o._id, s);
  await h.api('POST', `/api/reviews/product/${product._id}`, { token: u.token, body: { rating: 5, comment: 'Top' } });
  const rv = (await h.api('GET', '/api/admin/reviews', { token: admin })).body.reviews;
  assert.equal(rv[0].product.name, 'Hoodie');
  await h.api('PUT', `/api/admin/reviews/${rv[0]._id}/toggle`, { token: admin });
  assert.equal((await h.api('GET', `/api/reviews/product/${product._id}`)).body.reviews.length, 0);
  assert.equal((await h.api('GET', `/api/products/${product._id}`)).body.product.ratingCount, 0);
});

test('réglages : frais de livraison modifiables et appliqués aux commandes', async () => {
  const bad = await h.api('PUT', '/api/admin/settings', { token: admin, body: { shippingFee: -1 } });
  assert.equal(bad.status, 400);
  await h.api('PUT', '/api/admin/settings', { token: admin, body: { shippingFee: 12, freeShippingThreshold: 500, sizes: ['S', 'M'] } });
  const u = await h.registerUser(7);
  assert.equal((await buy(u.token)).body.order.shipping, 12);
  assert.equal((await h.api('GET', '/api/meta')).body.freeShippingThreshold, 500);
});

test('toutes les routes /api/admin refusent le client', async () => {
  const { token } = await h.registerUser(8);
  for (const [m, p] of [['GET', '/stats'], ['GET', '/orders'], ['GET', '/users'], ['GET', '/coupons'], ['GET', '/messages'], ['GET', '/reviews'], ['GET', '/settings'], ['GET', '/products']]) {
    assert.equal((await h.api(m, `/api/admin${p}`, { token })).status, 401, p);
  }
});
