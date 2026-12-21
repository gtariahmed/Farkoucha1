// Crée le PREMIER compte administrateur. Aucun mot de passe n'est écrit dans le code.
// Usage : npm run create-admin
//   (les valeurs sont lues dans .env : ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FIRST_NAME, ADMIN_LAST_NAME, ADMIN_PHONE
//    ou passées en variables d'environnement). Retirez ADMIN_PASSWORD du .env après usage.
// Sécurité : refuse de s'exécuter si un administrateur existe déjà.
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { passwordRule } = require('../utils/schemas/authSchemas');

(async () => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FIRST_NAME = 'Admin', ADMIN_LAST_NAME = 'FARKOUCHA', ADMIN_PHONE = '+21600000000' } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Définissez ADMIN_EMAIL et ADMIN_PASSWORD dans le fichier .env.');
  const pw = passwordRule.safeParse(ADMIN_PASSWORD);
  if (!pw.success) throw new Error(`Mot de passe trop faible : ${pw.error.issues[0].message}`);
  await connectDB();
  if (await User.exists({ role: 'admin' })) throw new Error('Un administrateur existe déjà : création refusée.');
  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (await User.exists({ email })) throw new Error('Cet email est déjà utilisé par un compte client.');
  await User.create({ firstName: ADMIN_FIRST_NAME, lastName: ADMIN_LAST_NAME, email, phone: ADMIN_PHONE, password: ADMIN_PASSWORD, role: 'admin' });
  console.log(`✅ Administrateur créé : ${email}\n⚠️  Supprimez maintenant ADMIN_PASSWORD du fichier .env.`);
  await mongoose.disconnect();
})().catch((e) => { console.error('❌', e.message); process.exit(1); });
