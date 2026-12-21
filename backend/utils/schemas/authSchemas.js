const { z } = require('zod');
const { phone } = require('./common');

const email = z.string({ error: "L'email est obligatoire" }).trim().toLowerCase().email('Email invalide');
const password = z.string({ error: 'Le mot de passe est obligatoire' })
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
  .max(72, 'Le mot de passe est trop long (72 caractères maximum)')
  .regex(/[A-Za-z]/, 'Le mot de passe doit contenir une lettre')
  .regex(/[0-9]/, 'Le mot de passe doit contenir un chiffre');

// Les champs non listés (ex. "role") sont supprimés par Zod : impossible de se déclarer admin.
const registerSchema = z
  .object({
    firstName: z.string({ error: 'Le prénom est obligatoire' }).trim().min(2, 'Prénom trop court').max(50),
    lastName: z.string({ error: 'Le nom est obligatoire' }).trim().min(2, 'Nom trop court').max(50),
    email,
    phone,
    password,
    confirmPassword: z.string({ error: 'Confirmation obligatoire' }),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Les mots de passe ne correspondent pas' })
  .transform(({ confirmPassword, ...rest }) => rest);

const loginSchema = z.object({
  email,
  password: z.string({ error: 'Le mot de passe est obligatoire' }).min(1, 'Le mot de passe est obligatoire'),
});

const forgotSchema = z.object({ email });
const resetSchema = z
  .object({
    token: z.string().min(10, 'Lien invalide'),
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Les mots de passe ne correspondent pas' });

module.exports = { registerSchema, loginSchema, forgotSchema, resetSchema, passwordRule: password };
