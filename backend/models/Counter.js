const mongoose = require('mongoose');

// Compteur atomique pour numéroter les commandes (FK-000001).
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });
const Counter = mongoose.model('Counter', counterSchema);

Counter.next = async (name) => {
  const c = await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { returnDocument: 'after', upsert: true });
  return c.seq;
};

module.exports = Counter;
