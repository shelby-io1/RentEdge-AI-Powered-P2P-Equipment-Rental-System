const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  equipment: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: true },
  renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  totalDays: { type: Number, required: true },
  dailyRate: { type: Number, required: true },
  subtotal: { type: Number, required: true },
  serviceFee: { type: Number, default: 375 },
  deliveryOption: { type: String, enum: ['self_pickup', 'delivery'], default: 'self_pickup' },
  deliveryFee: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  specialRequests: { type: String, default: '' },
  status: {
    type: String,
    enum: ['requested', 'approved', 'escrow_paid', 'active', 'pending_return', 'completed', 'cancelled', 'disputed'],
    default: 'requested'
  },
  escrowHeld: { type: Boolean, default: false },
  escrowReleased: { type: Boolean, default: false },
  adminResolutionNote: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Booking', BookingSchema);
