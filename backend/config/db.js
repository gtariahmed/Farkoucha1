const mongoose = require('mongoose');

// Ouvre la connexion à MongoDB (appelée une seule fois, au démarrage du serveur).
const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI est manquant dans le fichier .env');

  mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB déconnecté'));
  mongoose.connection.on('reconnected', () => console.log('🔄 MongoDB reconnecté'));

  // Si MongoDB ne répond pas en 5 secondes, on arrête avec un message clair.
  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log(`✅ MongoDB connecté : ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);
};

module.exports = connectDB;
