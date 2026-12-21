import api, { USE_MOCK } from './api';
import { read, write, wait, newId } from './mockDb';

import { resizeImage } from '../utils/format';

const mock = {
  // Démo : pas de serveur, on garde une version réduite de l'image dans le navigateur.
  uploadPhotos: (files) => Promise.all(files.map((file) => resizeImage(file))),
  async list({ sort = 'recent', page = 1, limit = 4 } = {}) {
    await wait();
    const all = [...read().reviews];
    all.sort((a, b) => (sort === 'top' ? b.rating - a.rating || new Date(b.createdAt) - new Date(a.createdAt) : new Date(b.createdAt) - new Date(a.createdAt)));
    const total = all.length;
    const count = [1, 2, 3, 4, 5].reduce((acc, s) => ({ ...acc, [s]: all.filter((r) => r.rating === s).length }), {});
    const average = total ? all.reduce((s, r) => s + r.rating, 0) / total : 0;
    return { items: all.slice(0, page * limit), total, average, count, hasMore: page * limit < total };
  },
  async create(data) {
    await wait(350);
    const db = read();
    const review = { ...data, product: data.productName || data.product, _id: newId(), verified: false, createdAt: new Date().toISOString() };
    db.reviews.unshift(review);
    write(db);
    return review;
  },
};

const real = {
  // Envoie les fichiers au serveur (vérification du type réel, 5 Mo max) et récupère leurs URLs.
  uploadPhotos: async (files) => {
    if (!files.length) return [];
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    return (await api.post('/uploads/review', formData)).data.urls || [];
  },
  list: (params) => api.get('/reviews', { params }).then((r) => ({ ...r.data, items: r.data.reviews || [] })),
  create: (data) => api.post(`/reviews/product/${data.productId}`, {
    rating: data.rating,
    comment: data.comment,
    photos: data.photos,
  }).then((r) => r.data.review),
};

export default USE_MOCK ? mock : real;
