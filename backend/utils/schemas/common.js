const { z } = require('zod');

const objectId = z.string({ error: 'Identifiant requis' }).regex(/^[a-f\d]{24}$/i, 'Identifiant invalide');
const phone = z.string({ error: 'Le téléphone est obligatoire' }).trim()
  .regex(/^\+?[0-9 ]{8,15}$/, 'Téléphone invalide (8 à 15 chiffres)');

module.exports = { objectId, phone };
