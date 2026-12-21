const Message = require('../models/Message');
const Settings = require('../models/Settings');
const { methods } = require('../services/payments');
const { cloudReady, saveImage } = require('../services/upload');
const AppError = require('../utils/AppError');

const contact = async (req, res) => {
  await Message.create(req.body);
  res.status(201).json({ success: true, message: 'Message envoyé. Nous vous répondons rapidement.' });
};

// GET /api/meta : réglages publics (livraison, tailles, couleurs, modes de paiement disponibles)
const meta = async (req, res) => {
  const s = await Settings.get();
  res.json({
    success: true,
    shippingFee: s.shippingFee, freeShippingThreshold: s.freeShippingThreshold, currency: s.currency,
    sizes: s.sizes, colors: s.colors, contactEmail: s.contactEmail, contactPhone: s.contactPhone,
    paymentMethods: methods(),
  });
};

// POST /api/uploads (admin) : jusqu'à 6 images, renvoie leurs URLs
const uploadImages = async (req, res) => {
  if (!req.files || !req.files.length) throw new AppError('Aucune image reçue.', 400);
  const images = [];
  for (const f of req.files) images.push(await saveImage(f)); // eslint-disable-line no-await-in-loop
  res.status(201).json({ success: true, images, storage: cloudReady() ? 'cloudinary' : 'local' });
};

// POST /api/uploads/review (client connecté) : photos d'avis
module.exports = { contact, meta, uploadImages };
