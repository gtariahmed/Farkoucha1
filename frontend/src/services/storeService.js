import api, { USE_MOCK } from './api';
import { COLORS, read } from './mockDb';

const mock = {
  async meta() {
    const db = read();
    return {
      shippingFee: db.settings.shipping ?? 10,
      freeShippingThreshold: db.settings.freeShippingThreshold ?? 200,
      sizes: db.sizes,
      colors: db.colors,
    };
  },
  async categories() {
    return read().categories;
  },
  async filters() {
    const [meta, categories] = await Promise.all([this.meta(), this.categories()]);
    return { ...meta, categories };
  },
};

const real = {
  meta: () => api.get('/meta').then((r) => r.data),
  categories: () => api.get('/categories').then((r) => r.data.categories || []),
  async filters() {
    const [meta, categories] = await Promise.all([this.meta(), this.categories()]);
    return { ...meta, categories };
  },
};

export const DEFAULT_COLORS = COLORS;
export default USE_MOCK ? mock : real;
