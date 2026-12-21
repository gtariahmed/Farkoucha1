const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Un utilisateur : client (par défaut) ou admin.
const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: [true, 'Le prénom est obligatoire'], trim: true, minlength: [2, 'Prénom trop court'], maxlength: 50 },
    lastName: { type: String, required: [true, 'Le nom est obligatoire'], trim: true, minlength: [2, 'Nom trop court'], maxlength: 50 },
    email: {
      type: String, required: [true, "L'email est obligatoire"], unique: true, lowercase: true, trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email invalide'],
    },
    phone: { type: String, required: [true, 'Le téléphone est obligatoire'], trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ['client', 'admin'], default: 'client' },
    isActive: { type: Boolean, default: true },
    refreshTokenHash: { type: String, select: false },
    adminRefreshTokenHash: { type: String, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

userSchema.virtual('name').get(function () {
  return `${this.firstName} ${this.lastName}`.trim();
});

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.password; delete ret.refreshTokenHash; delete ret.adminRefreshTokenHash; delete ret.resetTokenHash;
    delete ret.resetTokenExpires; delete ret.__v; delete ret.id;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
