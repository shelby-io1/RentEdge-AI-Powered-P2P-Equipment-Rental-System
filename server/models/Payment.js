const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  paymentMethod: { 
    type: String, 
    enum: ['card', 'jazzcash', 'easypaisa', 'paypal'],
    default: 'card' 
  },
  cardNumberMasked: { type: String, default: '4242 **** **** 4242' },
  cardholderName: { type: String, default: 'Shahid Zahoor Khan' },
  escrowStatus: { 
    type: String, 
    enum: ['held', 'released', 'refunded'], 
    default: 'held' 
  },
  transactionId: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Payment', PaymentSchema);
