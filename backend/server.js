// dotenv doit être chargé AVANT le reste pour que process.env soit rempli.
require('dotenv').config({ quiet: true });

const app = require('./app');
const connectDB = require('./config/db');
const checkEnv = require('./config/env');

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    checkEnv();
    await connectDB();
    app.listen(PORT, () => console.log(`🚀 API FARKOUCHA : http://localhost:${PORT}/api/health`));
  } catch (err) {
    console.error('❌ Démarrage impossible :', err.message);
    process.exit(1);
  }
};

process.on('unhandledRejection', (err) => {
  console.error('❌ Promesse rejetée non gérée :', err);
  process.exit(1);
});

start();
