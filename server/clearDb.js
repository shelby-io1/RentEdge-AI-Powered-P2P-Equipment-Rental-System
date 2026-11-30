const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');
const Equipment = require('./models/Equipment');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const Review = require('./models/Review');
const Message = require('./models/Message');

const clearDatabase = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rentedge';
    await mongoose.connect(connStr);
    console.log('[Clear DB]: Connected to MongoDB');

    // Wipe all collections
    await User.deleteMany({});
    await Equipment.deleteMany({});
    await Booking.deleteMany({});
    await Payment.deleteMany({});
    await Review.deleteMany({});
    await Message.deleteMany({});

    console.log('[Clear DB]: Successfully wiped all seed data and collections from MongoDB database!');
    process.exit(0);
  } catch (error) {
    console.error('[Clear DB Error]:', error);
    process.exit(1);
  }
};

clearDatabase();
