const AppError = require('../utils/AppError');

// Appelé quand aucune route ne correspond à l'URL demandée.
const notFound = (req, res, next) => {
  next(new AppError(`Route introuvable : ${req.method} ${req.originalUrl}`, 404));
};

// Gestionnaire central : toutes les erreurs de l'application passent ici.
// (Express reconnaît un gestionnaire d'erreurs à ses 4 paramètres.)
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Erreur interne du serveur';
  let details = err.details;

  // JSON invalide dans le corps de la requête
  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'JSON invalide dans le corps de la requête';
  }
  // Mongoose : champ obligatoire manquant, valeur invalide...
  if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = 'Données invalides';
    details = Object.values(err.errors).map((e) => ({ champ: e.path, message: e.message }));
  }
  // Mongoose : identifiant mal formé (ex. /products/abc)
  if (err.name === 'CastError') {
    status = 400;
    message = `Valeur invalide pour « ${err.path} »`;
  }
  // MongoDB : valeur unique déjà utilisée (ex. email)
  if (err.code === 11000) {
    status = 409;
    const champ = Object.keys(err.keyValue || {})[0] || 'champ';
    message = `Cette valeur existe déjà (${champ})`;
  }
  // JWT : token invalide ou expiré
  if (err.name === 'JsonWebTokenError') { status = 401; message = 'Token invalide'; }
  if (err.name === 'TokenExpiredError') { status = 401; message = 'Session expirée, reconnectez-vous'; }

  if (status >= 500) console.error('💥', err);

  const isProd = process.env.NODE_ENV === 'production';
  res.status(status).json({
    success: false,
    message: status >= 500 && isProd ? 'Erreur interne du serveur' : message,
    ...(details && { details }),
    ...(!isProd && status >= 500 && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
