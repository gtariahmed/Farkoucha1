const nodemailer = require('nodemailer');

// Envoi d'e-mails. Si SMTP_HOST n'est pas configuré, en développement on affiche le message dans la console
// (aucun e-mail n'est réellement envoyé) ; en production l'envoi échoue clairement.
const smtpReady = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const sendMail = async ({ to, subject, text }) => {
  if (!smtpReady()) {
    if (process.env.NODE_ENV === 'production') throw new Error('SMTP non configuré');
    console.log(`✉️  [MAIL NON ENVOYÉ - SMTP absent] À: ${to}\n   ${subject}\n   ${text}`);
    return { sent: false };
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
  return { sent: true };
};

module.exports = { sendMail, smtpReady };
