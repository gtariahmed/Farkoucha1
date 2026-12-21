const User = require('../models/User');
const Address = require('../models/Address');
const AppError = require('../utils/AppError');

// PUT /api/users/me
const updateMe = async (req, res) => {
  Object.assign(req.user, req.body);
  await req.user.save();
  res.json({ success: true, user: req.user });
};

// PUT /api/users/me/password
const changePassword = async (req, res) => {
  const user = await User.findById(req.user._id).select('+password +refreshTokenHash +adminRefreshTokenHash');
  if (!(await user.comparePassword(req.body.currentPassword))) throw new AppError('Mot de passe actuel incorrect.', 400);
  user.password = req.body.newPassword;
  user.refreshTokenHash = undefined;
  user.adminRefreshTokenHash = undefined;
  await user.save();
  res.json({ success: true, message: 'Mot de passe modifié.' });
};

const listAddresses = async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
  res.json({ success: true, addresses });
};

const unsetDefaults = (userId, exceptId) =>
  Address.updateMany({ user: userId, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }, { isDefault: false });

const createAddress = async (req, res) => {
  const first = !(await Address.exists({ user: req.user._id }));
  const address = await Address.create({ ...req.body, user: req.user._id, isDefault: first || req.body.isDefault });
  if (address.isDefault) await unsetDefaults(req.user._id, address._id);
  res.status(201).json({ success: true, address });
};

const updateAddress = async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) throw new AppError('Adresse introuvable.', 404);
  Object.assign(address, req.body);
  await address.save();
  if (address.isDefault) await unsetDefaults(req.user._id, address._id);
  res.json({ success: true, address });
};

const deleteAddress = async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!address) throw new AppError('Adresse introuvable.', 404);
  // Si l'adresse par défaut est supprimée, la plus récente restante devient l'adresse par défaut.
  if (address.isDefault) {
    const next = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    if (next) await Address.updateOne({ _id: next._id }, { isDefault: true });
  }
  res.json({ success: true, message: 'Adresse supprimée.' });
};

module.exports = { updateMe, changePassword, listAddresses, createAddress, updateAddress, deleteAddress };
