const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let admin, cat, product, vId;
before(h.start);
after(h.stop);
beforeEach(async () => {
  await h.wipe();
  admin = await h.makeAdmin();
  cat = (await h.api('POST', '/api/categories', { token: admin, body: { name: 'Hoodies' } })).body.category;
  product = (await h.api('POST', '/api/products', {
    token: admin,
    body: { name: 'Hoodie', price: 100, category: cat._id, sizes: ['M'], colors: ['Noir'], stockMatrix: [{ size: 'M', color: 'Noir', stock: 5 }] },
  })).body.product;
});

const item = (q = 1, extra = {}) => ({ productId: product._id, size: 'M', color: 'Noir', quantity: q, ...extra });
const address = { fullName: 'Ahmed Test', phone: '+21625311384', street: '12 rue de la Liberté', city: 'Ariana', governorate: 'Ariana', lat: 36.86, lng: 10.19 };
const order = (token, body = {}) => h.api('POST', '/api/orders', { token, body: { shippingAddress: address, paymentMethod: 'cod', ...body } });
const stockNow = async () => (await h.api('GET', `/api/products/${product._id}`)).body.product;
const mkCoupon = (body) => h.api('POST', '/api/admin/coupons', { token: admin, body: { code: 'PROMO10', type: 'percent', value: 10, ...body } });

test('panier : ajout, cumul, plafond au stock, modification, suppression, protégé', async () => {
  assert.equal((await h.api('GET', '/api/cart')).status, 401);
  const { token } = await h.registerUser(1);
  let r = await h.api('POST', '/api/cart/items', { token, body: item(2) });
  assert.equal(r.status, 201);
  assert.equal(r.body.cart.subtotal, 200);
  r = await h.api('POST', '/api/cart/items', { token, body: item(2) });
  assert.equal(r.body.cart.items[0].quantity, 4);
  r = await h.api('POST', '/api/cart/items', { token, body: item(5) });
  assert.equal(r.body.cart.items[0].quantity, 5); // plafonné au stock
  const lineId = r.body.cart.items[0]._id;
  r = await h.api('PUT', `/api/cart/items/${lineId}`, { token, body: { quantity: 2 } });
  assert.equal(r.body.cart.items[0].quantity, 2);
  assert.equal((await h.api('POST', '/api/cart/items', { token, body: item(1, { size: 'XL' }) })).status, 400);
  r = await h.api('DELETE', `/api/cart/items/${lineId}`, { token });
  assert.equal(r.body.cart.items.length, 0);
});

test('panier invité fusionné à la connexion + frais de livraison offerts au-dessus du seuil', async () => {
  const { token } = await h.registerUser(2);
  await h.api('POST', '/api/cart/items', { token, body: item(1) });
  const r = await h.api('POST', '/api/cart/merge', { token, body: { items: [item(1), { ...item(1), productId: '64b7f0c2a1b2c3d4e5f60718' }] } });
  assert.equal(r.status, 200);
  assert.equal(r.body.cart.items.length, 1);
  assert.equal(r.body.cart.items[0].quantity, 2);
  assert.equal(r.body.cart.shipping, 0); // 200 TND ≥ seuil par défaut
  const one = await h.api('DELETE', '/api/cart', { token });
  await h.api('POST', '/api/cart/items', { token, body: item(1) });
  const small = await h.api('GET', '/api/cart', { token });
  assert.equal(small.body.cart.shipping, 8);
  assert.equal(small.body.cart.total, 108);
  assert.equal(one.status, 200);
});

test('commande COD : totaux calculés par le serveur, stock décrémenté, adresse GPS enregistrée, panier vidé', async () => {
  const { token } = await h.registerUser(3);
  await h.api('POST', '/api/cart/items', { token, body: item(2) });
  const r = await order(token);
  assert.equal(r.status, 201);
  const o = r.body.order;
  assert.match(o.number, /^FK-\d{6}$/);
  assert.equal(o.subtotal, 200); assert.equal(o.total, 200);
  assert.equal(o.paymentMethod, 'cod'); assert.equal(o.paymentStatus, 'non_paye'); assert.equal(o.status, 'en_attente');
  assert.equal(o.shippingAddress.lat, 36.86);
  const p = await stockNow();
  assert.equal(p.stock, 3); assert.equal(p.variants[0].stock, 3); assert.equal(p.sold, 2);
  assert.equal((await h.api('GET', '/api/cart', { token })).body.cart.items.length, 0);
  const second = await order(token, { items: [item(1)] });
  assert.equal(second.body.order.number, 'FK-000002');
});

test('commande : prix envoyé par le client ignoré, validations, panier vide, paiement en ligne refusé', async () => {
  const { token } = await h.registerUser(4);
  const r = await order(token, { items: [{ ...item(1), price: 1 }] });
  assert.equal(r.body.order.subtotal, 100);
  assert.equal((await order(token)).status, 400); // panier vide
  assert.equal((await order(token, { items: [item(1)], shippingAddress: { ...address, phone: '1' } })).status, 400);
  const online = await order(token, { items: [item(1)], paymentMethod: 'online' });
  assert.equal(online.status, 400);
  assert.match(online.body.message, /indisponible/);
  assert.equal((await stockNow()).stock, 4); // la commande refusée n'a pas touché au stock
  assert.equal((await h.api('POST', '/api/orders', { body: { shippingAddress: address } })).status, 401);
});

test('stock : commande refusée si insuffisant, rien n’est réservé (rollback)', async () => {
  const { token } = await h.registerUser(5);
  const r = await order(token, { items: [item(6)] });
  assert.equal(r.status, 409);
  assert.equal((await stockNow()).stock, 5);
});

test('stock : deux commandes simultanées pour le dernier article → une seule réussit', async () => {
  await h.api('PUT', `/api/products/${product._id}`, { token: admin, body: { stockMatrix: [{ size: 'M', color: 'Noir', stock: 1 }] } });
  const a = await h.registerUser(6); const b = await h.registerUser(7);
  const [r1, r2] = await Promise.all([order(a.token, { items: [item(1)] }), order(b.token, { items: [item(1)] })]);
  assert.deepEqual([r1.status, r2.status].sort(), [201, 409]);
  const p = await stockNow();
  assert.equal(p.stock, 0); assert.equal(p.variants[0].stock, 0);
});

test('code promo : remise serveur, usage limité, minimum, expiré, remboursé à l’annulation', async () => {
  const { token } = await h.registerUser(8);
  assert.equal((await mkCoupon({ maxUses: 1, minOrder: 50 })).status, 201);
  assert.equal((await mkCoupon({})).status, 409);
  const v = await h.api('POST', '/api/coupons/validate', { body: { code: 'promo10', subtotal: 100 } });
  assert.equal(v.body.discount, 10);
  assert.equal((await h.api('POST', '/api/coupons/validate', { body: { code: 'PROMO10', subtotal: 10 } })).status, 400);
  assert.equal((await h.api('POST', '/api/coupons/validate', { body: { code: 'NOPE' } })).status, 400);
  const r = await order(token, { items: [item(1)], coupon: 'PROMO10' });
  assert.equal(r.body.order.discount, 10);
  assert.equal(r.body.order.total, 98); // 100 - 10 + 8 livraison
  const again = await order(token, { items: [item(1)], coupon: 'PROMO10' });
  assert.equal(again.status, 400); // maxUses atteint
  await h.api('PUT', `/api/orders/${r.body.order._id}/cancel`, { token });
  const ok = await order(token, { items: [item(1)], coupon: 'PROMO10' });
  assert.equal(ok.status, 201); // utilisation rendue
  await h.api('POST', '/api/admin/coupons', { token: admin, body: { code: 'OLD', type: 'fixed', value: 5, expiresAt: '2020-01-01' } });
  assert.equal((await order(token, { items: [item(1)], coupon: 'OLD' })).status, 400);
});

test('panier : application d’un code promo côté serveur', async () => {
  const { token } = await h.registerUser(9);
  await mkCoupon({});
  await h.api('POST', '/api/cart/items', { token, body: item(1) });
  const r = await h.api('POST', '/api/cart/coupon', { token, body: { code: 'PROMO10' } });
  assert.equal(r.body.cart.discount, 10);
  assert.equal(r.body.cart.total, 98);
  assert.equal((await h.api('DELETE', '/api/cart/coupon', { token })).body.cart.discount, 0);
});

test('annulation client : seulement en attente, stock remis, commandes des autres invisibles', async () => {
  const a = await h.registerUser(10); const b = await h.registerUser(11);
  const o = (await order(a.token, { items: [item(2)] })).body.order;
  assert.equal((await h.api('GET', `/api/orders/${o._id}`, { token: b.token })).status, 404);
  assert.equal((await h.api('PUT', `/api/orders/${o._id}/cancel`, { token: b.token })).status, 404);
  assert.equal((await h.api('GET', '/api/orders', { token: b.token })).body.orders.length, 0);
  const c = await h.api('PUT', `/api/orders/${o._id}/cancel`, { token: a.token });
  assert.equal(c.body.order.status, 'annulee');
  assert.equal((await stockNow()).stock, 5);
  assert.equal((await h.api('PUT', `/api/orders/${o._id}/cancel`, { token: a.token })).status, 400);
  await h.api('PUT', `/api/admin/orders/${(await order(a.token, { items: [item(1)] })).body.order._id}/status`, { token: admin, body: { status: 'confirmee' } });
});

test('avis : réservés aux clients livrés, un seul par produit, note moyenne recalculée', async () => {
  const { token } = await h.registerUser(12);
  const rev = { rating: 4, comment: 'Très bien' };
  assert.equal((await h.api('POST', `/api/reviews/product/${product._id}`, { token, body: rev })).status, 403);
  const o = (await order(token, { items: [item(1)] })).body.order;
  for (const s of ['confirmee', 'expediee', 'livree']) await h.api('PUT', `/api/admin/orders/${o._id}/status`, { token: admin, body: { status: s } });
  assert.equal((await h.api('POST', `/api/reviews/product/${product._id}`, { token, body: { rating: 9 } })).status, 400);
  assert.equal((await h.api('POST', `/api/reviews/product/${product._id}`, { token, body: rev })).status, 201);
  assert.equal((await h.api('POST', `/api/reviews/product/${product._id}`, { token, body: rev })).status, 409);
  const p = await stockNow();
  assert.equal(p.ratingAvg, 4); assert.equal(p.ratingCount, 1);
  const list = await h.api('GET', `/api/reviews/product/${product._id}`);
  assert.equal(list.body.reviews[0].author, 'Ahmed T.');
  const allReviews = await h.api('GET', '/api/reviews?sort=top');
  assert.equal(allReviews.status, 200);
  assert.equal(allReviews.body.reviews[0].name, 'Ahmed Test12');
  assert.equal(allReviews.body.reviews[0].product, 'Hoodie');
  assert.equal(allReviews.body.average, 4);
  assert.equal(allReviews.body.count[4], 1);
});

test('favoris : ajout sans doublon, liste, retrait', async () => {
  const { token } = await h.registerUser(13);
  await h.api('POST', `/api/favorites/${product._id}`, { token });
  await h.api('POST', `/api/favorites/${product._id}`, { token });
  assert.equal((await h.api('GET', '/api/favorites', { token })).body.products.length, 1);
  assert.deepEqual((await h.api('GET', '/api/favorites/ids', { token })).body.ids, [product._id]);
  await h.api('DELETE', `/api/favorites/${product._id}`, { token });
  assert.equal((await h.api('GET', '/api/favorites', { token })).body.products.length, 0);
  assert.equal((await h.api('GET', '/api/favorites')).status, 401);
});

test('profil et adresses : modification, mot de passe, adresse par défaut unique', async () => {
  const { token } = await h.registerUser(14);
  const up = await h.api('PUT', '/api/users/me', { token, body: { firstName: 'Sami', role: 'admin' } });
  assert.equal(up.body.user.firstName, 'Sami'); assert.equal(up.body.user.role, 'client');
  assert.equal((await h.api('PUT', '/api/users/me/password', { token, body: { currentPassword: 'faux', newPassword: 'Nouveau123' } })).status, 400);
  assert.equal((await h.api('PUT', '/api/users/me/password', { token, body: { currentPassword: 'Motdepasse1', newPassword: 'Nouveau123' } })).status, 200);
  const a1 = (await h.api('POST', '/api/users/me/addresses', { token, body: address })).body.address;
  const a2 = (await h.api('POST', '/api/users/me/addresses', { token, body: { ...address, label: 'Bureau', isDefault: true } })).body.address;
  const list = (await h.api('GET', '/api/users/me/addresses', { token })).body.addresses;
  assert.equal(list.filter((a) => a.isDefault).length, 1);
  assert.equal(list.find((a) => a.isDefault)._id, a2._id);
  assert.equal((await h.api('DELETE', `/api/users/me/addresses/${a1._id}`, { token })).status, 200);
});

test('public : contact, réglages (/meta) avec paiement en ligne indisponible', async () => {
  assert.equal((await h.api('POST', '/api/contact', { body: { name: 'Sami', email: 'sami@test.com', message: 'Bonjour, une question.' } })).status, 201);
  assert.equal((await h.api('POST', '/api/contact', { body: { name: 'S', email: 'x', message: 'court' } })).status, 400);
  const m = (await h.api('GET', '/api/meta')).body;
  assert.equal(m.paymentMethods.find((p) => p.id === 'cod').enabled, true);
  assert.equal(m.paymentMethods.find((p) => p.id === 'online').enabled, false);
});

test('commande depuis le panier serveur : le code promo du panier est appliqué puis le panier est vidé', async () => {
  const { token } = await h.registerUser(20);
  await mkCoupon({});
  await h.api('POST', '/api/cart/items', { token, body: item(1) });
  await h.api('POST', '/api/cart/coupon', { token, body: { code: 'PROMO10' } });
  const r = await order(token); // pas d'items : le panier serveur fait foi
  assert.equal(r.status, 201);
  assert.equal(r.body.order.coupon, 'PROMO10');
  assert.equal(r.body.order.discount, 10);
  const cart = (await h.api('GET', '/api/cart', { token })).body.cart;
  assert.equal(cart.items.length, 0);
  assert.equal(cart.coupon, '');
});

test('commande avec articles explicites : le panier serveur n’est pas effacé', async () => {
  const { token } = await h.registerUser(21);
  await h.api('POST', '/api/cart/items', { token, body: item(1) });
  assert.equal((await order(token, { items: [item(1)] })).status, 201);
  assert.equal((await h.api('GET', '/api/cart', { token })).body.cart.items.length, 1);
});

test('annulations simultanées (client + admin) : le stock et le code promo ne sont rendus qu’une fois', async () => {
  const { token } = await h.registerUser(22);
  await mkCoupon({ maxUses: 5 });
  const o = (await order(token, { items: [item(2)], coupon: 'PROMO10' })).body.order;
  assert.equal((await stockNow()).stock, 3);
  const results = await Promise.all([
    h.api('PUT', `/api/orders/${o._id}/cancel`, { token }),
    h.api('PUT', `/api/admin/orders/${o._id}/status`, { token: admin, body: { status: 'annulee' } }),
  ]);
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.equal((await stockNow()).stock, 5); // et non 7
  const coupon = (await h.api('GET', '/api/admin/coupons', { token: admin })).body.coupons[0];
  assert.equal(coupon.used, 0);
});

test('avis : les photos doivent venir de l’upload du site (pas de base64 ni de lien externe)', async () => {
  const { token } = await h.registerUser(23);
  const o = (await order(token, { items: [item(1)] })).body.order;
  for (const s of ['confirmee', 'expediee', 'livree']) await h.api('PUT', `/api/admin/orders/${o._id}/status`, { token: admin, body: { status: s } });
  const bad = await h.api('POST', `/api/reviews/product/${product._id}`, { token, body: { rating: 5, photos: ['data:image/png;base64,AAAA'] } });
  assert.equal(bad.status, 400);
  const ext = await h.api('POST', `/api/reviews/product/${product._id}`, { token, body: { rating: 5, photos: ['https://evil.example/x.png'] } });
  assert.equal(ext.status, 400);
  const ok = await h.api('POST', `/api/reviews/product/${product._id}`, { token, body: { rating: 5, photos: ['/uploads/0d54c6f2-404b-49bd-85d9-193caea0102a.jpg'] } });
  assert.equal(ok.status, 201);
});

test('boutique : un prix non numérique dans l’URL est ignoré', async () => {
  const r = await h.api('GET', '/api/products?maxPrice=abc');
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 1);
});
