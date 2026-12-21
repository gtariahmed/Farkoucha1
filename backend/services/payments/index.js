// Paiements FARKOUCHA.
// - 'cod' (paiement à la livraison) : réel, aucun prestataire nécessaire.
// - 'online' : DÉSACTIVÉ pour le moment. L'architecture est prête (ajouter un fournisseur ici),
//   mais on ne simule jamais un paiement réussi et on ne stocke aucune donnée de carte.
const AppError = require('../../utils/AppError');

const providers = {}; // ex. providers.konnect = require('./konnect') quand les clés seront disponibles

const onlineEnabled = () => Object.keys(providers).length > 0;

const methods = () => [
  { id: 'cod', label: 'Paiement à la livraison', enabled: true },
  { id: 'online', label: 'Paiement en ligne par carte', enabled: onlineEnabled(), reason: onlineEnabled() ? undefined : 'Bientôt disponible' },
];

const assertMethod = (method) => {
  if (method === 'cod') return;
  if (method === 'online' && !onlineEnabled()) throw new AppError('Le paiement en ligne est indisponible pour le moment. Choisissez le paiement à la livraison.', 400);
  if (method !== 'online') throw new AppError('Mode de paiement invalide.', 400);
};

module.exports = { methods, assertMethod, onlineEnabled };
