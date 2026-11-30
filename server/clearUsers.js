const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');
const Equipment = require('./models/Equipment');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const Review = require('./models/Review');
const Message = require('./models/Message');

const clearAllUsers = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rentedge';
    await mongoose.connect(connStr);
    console.log('[Clear Users]: Connected to MongoDB');

    // Wipe users and all related collections
    const userResult = await User.deleteMany({});
    const eqResult = await Equipment.deleteMany({});
    const bkResult = await Booking.deleteMany({});
    const payResult = await Payment.deleteMany({});
    const revResult = await Review.deleteMany({});
    const msgResult = await Message.deleteMany({});

    console.log(`[Clear Users]: Successfully deleted ${userResult.deletedCount} users!`);
    console.log(`[Clear Users]: Cleared database collections for fresh registration.`);
    process.exit(0);
  } catch (error) {
    console.error('[Clear Users Error]:', error);
    process.exit(1);
  }
};

clearAllUsers();
