// Vérifie au démarrage que les variables indispensables existent dans .env.
const REQUIRED = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];

const checkEnv = () => {
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(`Variables manquantes dans .env : ${missing.join(', ')}`);
  }
};

module.exports = checkEnv;
