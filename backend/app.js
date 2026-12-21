const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const path = require('path');
const routes = require('./routes');

const app = express();

// --- Sécurité et utilitaires ---
app.set('trust proxy', 1); // derrière un hébergeur (Render...) : bonne adresse IP pour le rate limit
app.use(helmet()); // ajoute des en-têtes HTTP de protection
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173', // seul le frontend est autorisé
    credentials: true, // nécessaire pour les cookies (refresh token)
  })
);
app.use(express.json({ limit: '1mb' })); // lit le JSON des requêtes
app.use(cookieParser()); // lit les cookies
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev')); // log des requêtes

// Limite le nombre de requêtes par adresse IP (anti-abus)
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message: 'Trop de requêtes, réessayez dans quelques minutes.' },
  })
);

// --- Routes ---
app.get('/api/health', (req, res) => {
  const etats = ['déconnecté', 'connecté', 'connexion en cours', 'déconnexion en cours'];
  res.json({
    success: true,
    message: 'API FARKOUCHA opérationnelle',
    database: etats[mongoose.connection.readyState],
    time: new Date().toISOString(),
  });
});

// Images envoyées en local (sans Cloudinary) : servies avec CORP cross-origin pour que le frontend puisse les afficher.
app.use('/uploads', (req, res, next) => { res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); next(); },
  express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

app.use('/api', routes);

// --- Erreurs (toujours en dernier) ---
app.use(notFound);
app.use(errorHandler);

module.exports = app;
