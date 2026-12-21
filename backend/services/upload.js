const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const AppError = require('../utils/AppError');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const cloudReady = () => Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

// Multer garde le fichier en mémoire (5 Mo max, images uniquement), puis on l'envoie à Cloudinary
// (ou, sans clés Cloudinary, dans le dossier local uploads/ — pratique en développement).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (req, file, cb) =>
    /^image\/(jpeg|png|webp)$/.test(file.mimetype) ? cb(null, true) : cb(new AppError('Format non supporté (JPG, PNG ou WEBP).', 400)),
});

// Vérifie la signature réelle du fichier (le type MIME envoyé par le client peut être falsifié).
const looksLikeImage = (b) =>
  (b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50) || (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP');

const saveImage = async (file, folder = 'farkoucha') => {
  if (!looksLikeImage(file.buffer)) throw new AppError('Fichier image invalide.', 400);
  if (cloudReady()) {
    const cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const res = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream({ folder }, (e, r) => (e ? reject(e) : resolve(r))).end(file.buffer);
    });
    return { url: res.secure_url, publicId: res.public_id };
  }
  const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[file.mimetype];
  const name = `${crypto.randomUUID()}${ext}`;
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `/uploads/${name}`, publicId: `local:${name}` };
};

const deleteImage = async (publicId) => {
  if (!publicId) return;
  try {
    if (publicId.startsWith('local:')) fs.unlinkSync(path.join(UPLOAD_DIR, path.basename(publicId.slice(6))));
    else if (cloudReady()) await require('cloudinary').v2.uploader.destroy(publicId);
  } catch { /* image déjà supprimée : sans conséquence */ }
};

module.exports = { upload, saveImage, deleteImage, cloudReady };
