const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');
const Equipment = require('./models/Equipment');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const Review = require('./models/Review');
const Message = require('./models/Message');

const realSeedData = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rentedge';
    await mongoose.connect(connStr);
    console.log('[Real Seed]: Connected to MongoDB');

    // Wipe existing data first
    await User.deleteMany({});
    await Equipment.deleteMany({});
    await Booking.deleteMany({});
    await Payment.deleteMany({});
    await Review.deleteMany({});
    await Message.deleteMany({});

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    // Create Real Accounts for Project Team & Verified Owners in Pakistan
    const shahid = await User.create({
      firstName: 'Shahid Zahoor',
      lastName: 'Khan',
      email: 'shahid.fyp@comsats.edu.pk',
      passwordHash,
      phone: '+92 301 5551234',
      role: 'both',
      isVerified: true,
      escrowBalance: 25000,
      totalEarned: 38500,
      avgRating: 4.9,
      totalRentals: 12,
      memberSince: 'Jan 2024'
    });

    const haris = await User.create({
      firstName: 'Haris Ashraf',
      lastName: 'Khan',
      email: 'haris.fyp@comsats.edu.pk',
      passwordHash,
      phone: '+92 333 4447890',
      role: 'both',
      isVerified: true,
      escrowBalance: 15000,
      totalEarned: 22000,
      avgRating: 5.0,
      totalRentals: 8,
      memberSince: 'Feb 2024'
    });

    const kamran = await User.create({
      firstName: 'Muhammad',
      lastName: 'Kamran',
      email: 'kamran.tech@gmail.com',
      passwordHash,
      phone: '+92 312 9876543',
      role: 'both',
      isVerified: true,
      escrowBalance: 45000,
      totalEarned: 67000,
      avgRating: 4.8,
      totalRentals: 28,
      memberSince: 'Nov 2023'
    });

    console.log('[Real Seed]: Created 3 real user accounts in Pakistan');

    // Authentic Equipment Listings across Attock, Islamabad, Rawalpindi, and Lahore
    const realEquipment = [
      {
        owner: shahid._id,
        title: 'Sony Alpha A7 IV Mirrorless Camera Body',
        description: '33MP Full-frame BSI CMOS Sensor, 4K 60p video, 10-bit 4:2:2 recording. Includes 2x original Sony NP-FZ100 batteries, dual 128GB SanDisk Extreme PRO SD cards, and Peak Design neck strap. Ideal for professional wedding & event media production in Attock / Islamabad.',
        category: 'Photography',
        dailyRate: 4500,
        weeklyRate: 25000,
        securityDeposit: 30000,
        icon: '📷',
        images: [
          'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'COMSATS University Road, Attock',
          city: 'Attock',
          distanceKm: 0.8,
          coordinates: { lat: 33.766, lng: 72.3609 }
        },
        specsTags: ['33MP Full Frame', '4K 60FPS', 'Dual SD Slots', 'Batteries x2'],
        rating: 4.9,
        totalReviews: 18,
        isFeaturedForYou: true,
        isVerifiedOwner: true
      },
      {
        owner: haris._id,
        title: 'DJI Mini 3 Pro Fly More Combo Drone',
        description: 'Under 249g ultra-lightweight folding mini drone with 4K/60fps HDR video, 48MP photos, 34-min flight time per battery, and tri-directional obstacle sensing. Includes DJI RC Controller, 3 batteries, charging hub, and shoulder bag.',
        category: 'Tech',
        dailyRate: 6000,
        weeklyRate: 35000,
        securityDeposit: 40000,
        icon: '💻',
        images: [
          'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'Sector F-7/2, Islamabad',
          city: 'Islamabad',
          distanceKm: 4.5,
          coordinates: { lat: 33.7215, lng: 73.0565 }
        },
        specsTags: ['4K HDR Video', 'Tri-Obstacle Sensing', 'DJI Smart RC', '3 Batteries'],
        rating: 5.0,
        totalReviews: 12,
        isFeaturedForYou: true,
        isVerifiedOwner: true
      },
      {
        owner: kamran._id,
        title: 'Honda Elemax SH7600EX 6.5kVA Silent Generator',
        description: 'Original Japanese Honda GX390 4-stroke engine. Key start, automatic voltage regulator (AVR), 28-liter long-run fuel tank. Easily runs 2.5 ton inverter AC, refrigerators, and heavy construction power tools during outages.',
        category: 'Generators',
        dailyRate: 5500,
        weeklyRate: 30000,
        securityDeposit: 25000,
        icon: '⚡',
        images: [
          'https://images.unsplash.com/photo-1590247819200-7521c77f0931?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'Saddar Bazar, Rawalpindi',
          city: 'Rawalpindi',
          distanceKm: 3.2,
          coordinates: { lat: 33.5973, lng: 73.0479 }
        },
        specsTags: ['6.5kVA Honda GX390', 'Electric Key Start', 'Long Tank 28L', 'AVR Protected'],
        rating: 4.8,
        totalReviews: 31,
        isFeaturedForYou: true,
        isVerifiedOwner: true
      },
      {
        owner: shahid._id,
        title: 'DeWalt 20V MAX Cordless Drill & Impact Driver Combo Kit',
        description: 'Brushless motor delivering up to 57% more run time. Includes DCD791 1/2" Drill/Driver, DCF887 1/4" Impact Driver, 2x 2.0Ah 20V MAX Lithium Ion Batteries, charger, and contractor kit bag.',
        category: 'Power tools',
        dailyRate: 1500,
        weeklyRate: 8000,
        securityDeposit: 10000,
        icon: '🔧',
        images: [
          'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'Kamra Road, Attock',
          city: 'Attock',
          distanceKm: 1.5,
          coordinates: { lat: 33.771, lng: 72.355 }
        },
        specsTags: ['20V Brushless', 'Dual Tool Kit', '2x 2Ah Batteries', 'DeWalt Original'],
        rating: 4.9,
        totalReviews: 22,
        isFeaturedForYou: false,
        isVerifiedOwner: true
      },
      {
        owner: haris._id,
        title: 'JBL EON715 1300W Powered 15-inch PA Sound Speaker System',
        description: '1300-watt peak Class D amplifier, built-in 3-channel digital mixer, color LCD screen, Bluetooth 5.0 streaming and DSP control via JBL Pro Connect app. Includes heavy-duty tripod light stands and XLR audio cables.',
        category: 'Audio / AV',
        dailyRate: 4000,
        weeklyRate: 22000,
        securityDeposit: 20000,
        icon: '🎙️',
        images: [
          'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'Gulberg III, Lahore',
          city: 'Lahore',
          distanceKm: 6.8,
          coordinates: { lat: 31.5204, lng: 74.3587 }
        },
        specsTags: ['1300W Peak', 'Bluetooth 5.0', 'Built-in Mixer', 'Tripod Stands Included'],
        rating: 4.9,
        totalReviews: 15,
        isFeaturedForYou: false,
        isVerifiedOwner: true
      },
      {
        owner: kamran._id,
        title: 'Electric Concrete Vibrator 1.5HP with 4m Needle Shaft',
        description: '1.5HP copper motor electric concrete poker vibrator with 4-meter flexible shaft. Essential for eliminating air pockets and consolidating poured concrete footings, pillars, and roof slabs.',
        category: 'Construction',
        dailyRate: 2500,
        weeklyRate: 12000,
        securityDeposit: 12000,
        icon: '🏗️',
        images: [
          'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=800&q=80'
        ],
        location: {
          address: 'I-9 Industrial Area, Islamabad',
          city: 'Islamabad',
          distanceKm: 5.1,
          coordinates: { lat: 33.6669, lng: 73.056 }
        },
        specsTags: ['1.5HP Copper Motor', '4-Meter Needle', 'Heavy Civil Use'],
        rating: 4.7,
        totalReviews: 19,
        isFeaturedForYou: false,
        isVerifiedOwner: true
      }
    ];

    await Equipment.insertMany(realEquipment);
    console.log('[Real Seed]: Inserted authentic Pakistani equipment listings');
    console.log('[Real Seed]: Database populated with authentic data successfully!');
    process.exit(0);
  } catch (error) {
    console.error('[Real Seed Error]:', error);
    process.exit(1);
  }
};

realSeedData();
