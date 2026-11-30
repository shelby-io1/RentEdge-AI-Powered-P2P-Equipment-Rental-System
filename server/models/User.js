const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  middleName: { type: String, default: '', trim: true },
  lastName: { type: String, required: true, trim: true },
  username: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  phone: { type: String, required: true, default: '+92 300 123 4567' },
  age: { type: Number, default: null },
  gender: { type: String, default: '' },
  address: { type: String, default: '' },
  role: { type: String, enum: ['renter', 'owner', 'both', 'admin'], default: 'both' },
  isVerified: { type: Boolean, default: false },
  isSuspended: { type: Boolean, default: false },
  avatar: { type: String, default: '' },
  escrowBalance: { type: Number, default: 0 },
  totalEarned: { type: Number, default: 0 },
  avgRating: { type: Number, default: 0 },
  totalRentals: { type: Number, default: 0 },
  memberSince: { type: String, default: 'Jan 2026' },
  publicProfileSettings: {
    showEmail: { type: Boolean, default: false },
    showPhone: { type: Boolean, default: false },
    showAddress: { type: Boolean, default: false },
    showAge: { type: Boolean, default: false },
    showGender: { type: Boolean, default: false }
  }
}, { timestamps: true });

UserSchema.virtual('fullName').get(function() {
  return [this.firstName, this.middleName, this.lastName].filter(Boolean).join(' ');
});

UserSchema.set('toJSON', { virtuals: true });
UserSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('User', UserSchema);
