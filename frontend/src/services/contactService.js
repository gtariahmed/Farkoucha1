import api, { USE_MOCK } from './api';
import { read, write, wait, newId } from './mockDb';

const mock = {
  async send(data) {
    await wait(350);
    const db = read();
    db.messages.unshift({ ...data, _id: newId(), createdAt: new Date().toISOString() });
    write(db);
    return { message: 'Message envoyé. Nous vous répondons sous 24h.' };
  },
};

const real = {
  send: (d) => api.post('/contact', d).then((r) => r.data),
};

export default USE_MOCK ? mock : real;
