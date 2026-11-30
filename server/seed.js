const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');
const Equipment = require('./models/Equipment');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const Review = require('./models/Review');

const seedData = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rentedge';
    await mongoose.connect(connStr);
    console.log('[Seed]: Connected to MongoDB');

    // Clear existing collection data
    await User.deleteMany({});
    await Equipment.deleteMany({});
    await Booking.deleteMany({});
    await Payment.deleteMany({});
    await Review.deleteMany({});

    // Hash passwords
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    // Create users
    const shahid = await User.create({
      firstName: 'Shahid',
      lastName: 'Khan',
      email: 'shahid@example.com',
      passwordHash,
      phone: '+92 300 123 4567',
      role: 'both',
      isVerified: true,
      escrowBalance: 12400,
      totalEarned: 18400,
      avgRating: 4.9,
      totalRentals: 7,
      memberSince: 'May 2024'
    });

    const ahmed = await User.create({
      firstName: 'Ahmed',
      lastName: 'Hassan',
      email: 'ahmed@example.com',
      passwordHash,
      phone: '+92 321 987 6543',
      role: 'owner',
      isVerified: true,
      escrowBalance: 25000,
      totalEarned: 41000,
      avgRating: 4.8,
      totalRentals: 41,
      memberSince: 'Jan 2022'
    });

    const haris = await User.create({
      firstName: 'Haris',
      lastName: 'Ashraf',
      email: 'haris@example.com',
      passwordHash,
      phone: '+92 333 444 5555',
      role: 'renter',
      isVerified: true,
      escrowBalance: 5000,
      totalEarned: 0,
      avgRating: 5.0,
      totalRentals: 3,
      memberSince: 'Mar 2025'
    });

    console.log('[Seed]: Users created successfully');

    // Create sample equipment matching screenshot 2 (rentedge_2_home_browse.png)
    const equipmentItems = [
      {
        owner: ahmed._id,
        title: 'Sony A7 III Camera',
        description: 'Sony A7 III with 28-70mm kit lens. Perfect for events, weddings, and commercial shoots. Includes 2x batteries, SD card, and carry bag. Available for pickup or delivery in Lahore.',
        category: 'Photography',
        dailyRate: 2500,
        weeklyRate: 14000,
        securityDeposit: 10000,
        icon: '📷',
        images: [
          'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'Gulberg III, Lahore',
          city: 'Lahore',
          distanceKm: 2.3,
          coordinates: { lat: 31.5204, lng: 74.3587 }
        },
        specsTags: ['Full-frame', '24MP', '4K video', 'Includes lens', 'Carry bag'],
        rating: 4.9,
        totalReviews: 23,
        isFeaturedForYou: true
      },
      {
        owner: ahmed._id,
        title: 'Bosch Rotary Drill',
        description: 'Professional grade Bosch heavy-duty hammer drill. Perfect for concrete drilling, masonry, and renovation projects.',
        category: 'Power tools',
        dailyRate: 800,
        weeklyRate: 4500,
        securityDeposit: 3000,
        icon: '🔧',
        images: [
          'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'DHA Phase 5, Lahore',
          city: 'Lahore',
          distanceKm: 1.1,
          coordinates: { lat: 31.4704, lng: 74.4087 }
        },
        specsTags: ['800W', 'Hammer Mode', 'Case Included', 'Masonry Bits'],
        rating: 4.7,
        totalReviews: 41,
        isFeaturedForYou: true
      },
      {
        owner: ahmed._id,
        title: 'Honda Generator 5kW',
        description: 'Heavy duty Honda silent petrol generator. Suitable for powering homes, wedding events, and construction sites.',
        category: 'Generators',
        dailyRate: 3500,
        weeklyRate: 19000,
        securityDeposit: 15000,
        icon: '⚡',
        images: [
          'https://images.unsplash.com/photo-1590247819200-7521c77f0931?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'Model Town, Lahore',
          city: 'Lahore',
          distanceKm: 3.8,
          coordinates: { lat: 31.4804, lng: 74.3287 }
        },
        specsTags: ['5kW Output', 'Key Start', 'Low Fuel Noise', 'Petrol Engine'],
        rating: 4.8,
        totalReviews: 17,
        isFeaturedForYou: true
      },
      {
        owner: shahid._id,
        title: 'Rode NT1 Mic Kit',
        description: 'Complete studio recording package including Rode NT1 condenser microphone, shock mount, pop filter, and XLR cable.',
        category: 'Audio / AV',
        dailyRate: 1200,
        weeklyRate: 6500,
        securityDeposit: 5000,
        icon: '🎙️',
        images: [
          'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'Johar Town, Lahore',
          city: 'Lahore',
          distanceKm: 4.2,
          coordinates: { lat: 31.4604, lng: 74.2987 }
        },
        specsTags: ['Cardioid', 'Low Noise', 'Pop Filter', 'Studio Grade'],
        rating: 5.0,
        totalReviews: 9,
        isFeaturedForYou: false
      },
      {
        owner: shahid._id,
        title: 'Concrete Mixer',
        description: 'Heavy civil work electric concrete mixer. High capacity drum ideal for house construction and slab pouring.',
        category: 'Construction',
        dailyRate: 4000,
        weeklyRate: 22000,
        securityDeposit: 20000,
        icon: '🏗️',
        images: [
          'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'Faisal Town, Lahore',
          city: 'Lahore',
          distanceKm: 5.5,
          coordinates: { lat: 31.4904, lng: 74.3187 }
        },
        specsTags: ['Heavy Duty', 'Electric Motor', '200L Capacity'],
        rating: 4.6,
        totalReviews: 32,
        isFeaturedForYou: false
      },
      {
        owner: ahmed._id,
        title: 'LED Studio Lights',
        description: 'Pair of dimmable bi-color LED video light panels with softboxes and adjustable light stands.',
        category: 'Photography',
        dailyRate: 1800,
        weeklyRate: 9500,
        securityDeposit: 8000,
        icon: '💡',
        images: [
          'https://images.unsplash.com/photo-1527011046414-4781f1f94f8c?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'Bahria Town, Lahore',
          city: 'Lahore',
          distanceKm: 6.1,
          coordinates: { lat: 31.3604, lng: 74.1887 }
        },
        specsTags: ['Bi-color 3200-5600K', 'Softbox included', 'Light stands x2'],
        rating: 4.8,
        totalReviews: 14,
        isFeaturedForYou: false
      }
    ];

    const createdEquipment = await Equipment.insertMany(equipmentItems);
    console.log('[Seed]: Equipment listings created successfully');

    // Create sample booking matching screenshot 6 (rentedge_6_dashboard.png)
    const activeBooking = await Booking.create({
      equipment: createdEquipment[0]._id, // Sony A7 III
      renter: shahid._id,
      owner: ahmed._id,
      startDate: new Date('2025-05-06'),
      endDate: new Date('2025-05-08'),
      totalDays: 3,
      dailyRate: 2500,
      subtotal: 7500,
      serviceFee: 375,
      deliveryOption: 'self_pickup',
      deliveryFee: 0,
      totalAmount: 7875,
      specialRequests: 'Please include the 50mm prime lens if possible.',
      status: 'active',
      escrowHeld: true,
      escrowReleased: false
    });

    const pendingBooking = await Booking.create({
      equipment: createdEquipment[2]._id, // Honda Generator
      renter: haris._id,
      owner: ahmed._id,
      startDate: new Date('2025-05-02'),
      endDate: new Date('2025-05-03'),
      totalDays: 2,
      dailyRate: 3500,
      subtotal: 7000,
      serviceFee: 350,
      deliveryOption: 'delivery',
      deliveryFee: 500,
      totalAmount: 7850,
      status: 'pending_return',
      escrowHeld: true,
      escrowReleased: false
    });

    console.log('[Seed]: Bookings created successfully');
    console.log('[Seed]: Seeding Complete!');
    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]:', error);
    process.exit(1);
  }
};

seedData();
