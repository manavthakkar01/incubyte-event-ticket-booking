const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../utils/constants');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [EMAIL_PATTERN, 'Email must be a valid email address'],
    },
    // bcrypt hash. `select: false` keeps it out of every query unless explicitly requested.
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'USER' },
  },
  { timestamps: true },
);

/** Hashes the password whenever it is set or changed. Rounds come from BCRYPT_SALT_ROUNDS. */
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  const rounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
  this.password = await bcrypt.hash(this.password, rounds);
});

userSchema.methods.comparePassword = function comparePassword(plainText) {
  return bcrypt.compare(plainText, this.password);
};

// Defence in depth: even if a document with a password is serialised, the hash is removed.
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
