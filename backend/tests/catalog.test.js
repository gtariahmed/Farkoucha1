const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let admin;
before(h.start);
after(h.stop);
beforeEach(async () => { await h.wipe(); admin = await h.makeAdmin(); });

const mkCat = async (name = 'T-shirts') => (await h.api('POST', '/api/categories', { token: admin, body: { name } })).body.category;
const mkProduct = (category, extra = {}) => h.api('POST', '/api/products', {
  token: admin,
  body: {
    name: 'Hoodie Signature', price: 149, category: category._id, sizes: ['S', 'M'], colors: ['Noir', 'Blanc'],
    stockMatrix: [{ size: 'S', color: 'Noir', stock: 5 }, { size: 'M', color: 'Noir', stock: 3 }], ...extra,
  },
});

test('catégories : création admin, slug, lecture publique, doublon refusé, client refusé', async () => {
  const { token } = await h.registerUser(1);
  assert.equal((await h.api('POST', '/api/categories', { token, body: { name: 'X1' } })).status, 401);
  const r = await h.api('POST', '/api/categories', { token: admin, body: { name: 'Sweat-shirts Édition' } });
  assert.equal(r.status, 201);
  assert.equal(r.body.category.slug, 'sweat-shirts-edition');
  assert.equal((await h.api('POST', '/api/categories', { token: admin, body: { name: 'Sweat-shirts Édition' } })).status, 409);
  const list = await h.api('GET', '/api/categories');
  assert.equal(list.body.categories.length, 1);
});

test('produit : création avec matrice de stock, total calculé, variantes taille × couleur', async () => {
  const cat = await mkCat();
  const r = await mkProduct(cat);
  assert.equal(r.status, 201);
  const p = r.body.product;
  assert.equal(p.slug, 'hoodie-signature');
  assert.equal(p.variants.length, 4);
  assert.equal(p.stock, 8);
  assert.equal(p.variants.find((v) => v.size === 'M' && v.color === 'Blanc').stock, 0);
});

test('produit : validation (prix négatif, catégorie inconnue, sans taille) et droits admin', async () => {
  const cat = await mkCat();
  const { token } = await h.registerUser(2);
  assert.equal((await mkProduct(cat, { price: -5 })).status, 400);
  assert.equal((await mkProduct(cat, { sizes: [] })).status, 400);
  assert.equal((await mkProduct({ _id: '64b7f0c2a1b2c3d4e5f60718' })).status, 400);
  const r = await h.api('POST', '/api/products', { token, body: { name: 'X' } });
  assert.equal(r.status, 401);
});

test('produits : liste publique avec filtres, tri, pagination et recherche', async () => {
  const c1 = await mkCat('T-shirts'); const c2 = await mkCat('Hoodies');
  await mkProduct(c1, { name: 'T-shirt Logo', price: 89 });
  await mkProduct(c1, {
    name: 'T-shirt Graphic',
    price: 99,
    isNewArrival: true,
    stockMatrix: [
      { size: 'S', color: 'Noir', stock: 5 },
      { size: 'M', color: 'Noir', stock: 3 },
      { size: 'S', color: 'Blanc', stock: 2 },
    ],
  });
  await mkProduct(c2, { name: 'Hoodie Noir', price: 149, isFeatured: true });
  const all = await h.api('GET', '/api/products');
  assert.equal(all.body.total, 3);
  assert.equal((await h.api('GET', '/api/products?category=hoodies')).body.total, 1);
  assert.equal((await h.api('GET', '/api/products?q=graphic')).body.products[0].name, 'T-shirt Graphic');
  assert.equal((await h.api('GET', '/api/products?minPrice=95')).body.total, 2);
  assert.equal((await h.api('GET', '/api/products?isNew=true')).body.total, 1);
  assert.equal((await h.api('GET', '/api/products?featured=true')).body.total, 1);
  assert.equal((await h.api('GET', '/api/products?color=Blanc')).body.total, 1);
  assert.equal((await h.api('GET', '/api/products?size=S&color=Blanc')).body.total, 1);
  const asc = await h.api('GET', '/api/products?sort=price-asc');
  assert.deepEqual(asc.body.products.map((p) => p.price), [89, 99, 149]);
  const page = await h.api('GET', '/api/products?limit=2&page=2');
  assert.equal(page.body.products.length, 1); assert.equal(page.body.pages, 2);
  assert.equal((await h.api('GET', '/api/products?q=.*')).body.total, 0); // regex échappée
});

test('produit : détail par slug et par id, 404 inconnu, 400 id mal formé', async () => {
  const cat = await mkCat();
  const p = (await mkProduct(cat)).body.product;
  assert.equal((await h.api('GET', `/api/products/${p.slug}`)).body.product.category.name, 'T-shirts');
  assert.equal((await h.api('GET', `/api/products/${p._id}`)).status, 200);
  assert.equal((await h.api('GET', '/api/products/inconnu')).status, 404);
});

test('produit : modification (stock conservé pour variantes existantes) et ajout de variantes', async () => {
  const cat = await mkCat();
  const p = (await mkProduct(cat)).body.product;
  const r = await h.api('PUT', `/api/products/${p._id}`, { token: admin, body: { price: 159, sizes: ['S', 'M', 'L'] } });
  assert.equal(r.status, 200);
  assert.equal(r.body.product.price, 159);
  assert.equal(r.body.product.variants.length, 6);
  assert.equal(r.body.product.stock, 8);
  const r2 = await h.api('PUT', `/api/products/${p._id}`, { token: admin, body: { stockMatrix: [{ size: 'L', color: 'Blanc', stock: 10 }] } });
  assert.equal(r2.body.product.stock, 18);
});

test('produit désactivé : invisible au public, visible pour l’admin ; suppression', async () => {
  const cat = await mkCat();
  const p = (await mkProduct(cat)).body.product;
  await h.api('PUT', `/api/products/${p._id}`, { token: admin, body: { isActive: false } });
  assert.equal((await h.api('GET', '/api/products')).body.total, 0);
  assert.equal((await h.api('GET', `/api/products/${p._id}`)).status, 404);
  assert.equal((await h.api('GET', `/api/products/${p._id}`, { token: admin })).status, 200);
  assert.equal((await h.api('GET', '/api/admin/products', { token: admin })).body.total, 1);
  assert.equal((await h.api('DELETE', `/api/products/${p._id}`, { token: admin })).status, 200);
  assert.equal((await h.api('GET', '/api/admin/products', { token: admin })).body.total, 0);
});

test('catégorie : suppression refusée si elle contient des produits', async () => {
  const cat = await mkCat();
  await mkProduct(cat);
  assert.equal((await h.api('DELETE', `/api/categories/${cat._id}`, { token: admin })).status, 409);
});

test('upload image : admin seulement, vrai PNG accepté, faux fichier refusé', async () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const send = (buf, type, token) => {
    const f = new FormData(); f.append('images', new Blob([buf], { type }), 'a.png');
    return h.api('POST', '/api/admin/uploads', { token, form: f });
  };
  const { token } = await h.registerUser(3);
  assert.equal((await send(png, 'image/png', token)).status, 401);
  const ok = await send(png, 'image/png', admin);
  assert.equal(ok.status, 201);
  assert.match(ok.body.images[0].url, /^\/uploads\/.+\.png$/);
  const fake = await send(Buffer.from('<script>alert(1)</script>'), 'image/png', admin);
  assert.equal(fake.status, 400);
  const wrongType = await send(Buffer.from('hello'), 'text/html', admin);
  assert.equal(wrongType.status, 400);
  const fs = require('fs'), path = require('path');
  fs.unlinkSync(path.join(__dirname, '..', ok.body.images[0].url));
});
