const { z } = require('zod');
const { phone } = require('./common');
const { passwordRule } = require('./authSchemas');

const profileSchema = z.object({
  firstName: z.string().trim().min(2).max(50).optional(),
  lastName: z.string().trim().min(2).max(50).optional(),
  phone: phone.optional(),
});

const adminProfileSchema = z.object({
  firstName: z.string().trim().min(2).max(50),
  lastName: z.string().trim().min(2).max(50),
  email: z.string().trim().toLowerCase().email('Email invalide'),
  phone,
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Mot de passe actuel requis'),
  newPassword: passwordRule,
});

const addressSchema = z.object({
  label: z.string().trim().max(40).optional(),
  fullName: z.string().trim().min(2, 'Nom requis'),
  phone,
  street: z.string().trim().min(3, 'Adresse requise'),
  city: z.string().trim().min(2, 'Ville requise'),
  governorate: z.string().trim().optional(),
  postalCode: z.string().trim().optional(),
  country: z.string().trim().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  isDefault: z.boolean().optional(),
});

module.exports = { profileSchema, adminProfileSchema, passwordSchema, addressSchema };
