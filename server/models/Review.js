const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  equipment: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: true },
  overallRating: { type: Number, required: true, min: 1, max: 5 },
  criteriaRatings: {
    equipmentCondition: { type: Number, default: 5 },
    communication: { type: Number, default: 5 },
    listingAccuracy: { type: Number, default: 4 },
    pickupExperience: { type: Number, default: 5 }
  },
  comment: { type: String, required: true },
  isPublished: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Review', ReviewSchema);
