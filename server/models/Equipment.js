const mongoose = require('mongoose');

const EquipmentSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Photography', 'Construction', 'Power tools', 'Generators', 'Audio / AV', 'Tech'],
    required: true 
  },
  dailyRate: { type: Number, required: true },
  weeklyRate: { type: Number, required: true },
  securityDeposit: { type: Number, default: 0 },
  images: [{ type: String }],
  icon: { type: String, default: '📷' }, // Fallback emoji / icon
  location: {
    address: { type: String, default: 'Gulberg, Lahore' },
    city: { type: String, default: 'Lahore' },
    distanceKm: { type: Number, default: 2.3 },
    coordinates: {
      lat: { type: Number, default: 31.5204 },
      lng: { type: Number, default: 74.3587 }
    }
  },
  specsTags: [{ type: String }], // e.g. ['Full-frame', '24MP', '4K video']
  unavailableDates: [{ type: Date }],
  rating: { type: Number, default: 4.9 },
  totalReviews: { type: Number, default: 23 },
  isFeaturedForYou: { type: Boolean, default: false },
  isVerifiedOwner: { type: Boolean, default: false },
  isPaused: { type: Boolean, default: false }
}, { timestamps: true });

EquipmentSchema.index({ 'location.coordinates': '2dsphere' });

module.exports = mongoose.model('Equipment', EquipmentSchema);
