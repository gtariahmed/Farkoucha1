const AppError = require('../utils/AppError');

// Utilisation : router.post('/x', validate(monSchema), controleur)
// Vérifie req.body avec le schéma Zod ; sinon répond 400 avec la liste des erreurs.
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ champ: i.path.join('.'), message: i.message }));
    return next(new AppError('Données invalides', 400, details));
  }
  req.body = result.data; // données nettoyées (espaces retirés, email en minuscules...)
  next();
};

module.exports = validate;
