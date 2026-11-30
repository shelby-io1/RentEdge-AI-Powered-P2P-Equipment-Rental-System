const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');
const Equipment = require('./models/Equipment');

const TOTAL_USERS = 50;
const LISTINGS_PER_USER = 12;

// 60 distinct products - 10 per category. Each user gets 2 from each category
// (12 listings), rotated by user number so accounts do not share the same set.
const CATALOG = {
  Photography: [
    ['Sony Alpha A7 IV Camera Body', '📷', 4500, ['33MP Full Frame', '4K 60fps', 'Dual SD Slots']],
    ['Canon EOS R6 Mark II Body', '📷', 4200, ['24MP', '4K 60fps', 'IBIS']],
    ['Nikon Z6 III Mirrorless', '📷', 4000, ['24MP', '6K Video', 'Weather Sealed']],
    ['DJI RS 3 Gimbal Stabilizer', '🎥', 1800, ['3-Axis', '3kg Payload', 'Quick Release']],
    ['Sigma 24-70mm f/2.8 DG DN Lens', '📷', 2200, ['Constant f/2.8', 'Full Frame', 'Fast AF']],
    ['Godox AD600Pro Flash Kit', '💡', 3500, ['600Ws', 'TTL', '2.4GHz Wireless']],
    ['Canon EOS 5D Mark IV DSLR', '📷', 3800, ['30MP', '4K Video', 'Dual Pixel AF']],
    ['Sony FX3 Cinema Camera', '🎬', 7500, ['4K 120fps', 'S-Log3', 'Cage Included']],
    ['Blackmagic Pocket Cinema 6K', '🎬', 6000, ['6K RAW', 'DaVinci Resolve', 'EF Mount']],
    ['Profoto B10X Plus Light', '💡', 5000, ['250Ws', 'Battery Powered', 'TTL']]
  ],
  Construction: [
    ['Bosch GWS 22-180 Angle Grinder', '🛠️', 900, ['180mm', '2200W', 'Spindle Lock']],
    ['Makita HR5212C Demolition Hammer', '🔨', 2600, ['52mm', 'SDS-Max', '1100W']],
    ['Concrete Mixer 200L Electric', '🏗️', 4000, ['200L Drum', 'Electric Motor', 'Portable']],
    ['Wacker Neuson Plate Compactor', '🏗️', 3200, ['Petrol', '5.5HP', 'Deep Compaction']],
    ['DeWalt D25773K Rotary Hammer', '🔧', 2400, ['SDS-Max', '45mm', 'Case Included']],
    ['Bosch GST 18V Jigsaw', '🪚', 1000, ['Cordless', '18V', '4 Cutting Modes']],
    ['Hilti TE 76-ATC Drill', '🔧', 3500, ['SDS-Max', 'AVR', '40mm']],
    ['Concrete Vibrator 1.5HP', '🏗️', 1500, ['1.5HP', '4m Shaft', 'Copper Motor']],
    ['Makita EW303HD Chain Saw', '🪓', 1800, ['300mm Bar', 'Electric', 'Chain Brake']],
    ['Construction Laser Level 360', '📐', 1200, ['Self Leveling', 'Green Beam', 'Tripod']]
  ],
  'Power tools': [
    ['DeWalt 20V Max Combo Kit', '🔧', 1500, ['Brushless', '2 Batteries', 'Kit Bag']],
    ['Bosch GSB 16 RE Drill', '🔧', 800, ['800W', 'Hammer Mode', 'Masonry Bits']],
    ['Makita DDF487 Impact Driver', '🔧', 1200, ['18V', 'Brushless', 'Compact']],
    ['Milwaukee M12 Fuel Ratchet', '🔧', 1100, ['12V', 'Fuel', '3/8 Inch']],
    ['Bosch Professional Circular Saw', '🪚', 1300, ['190mm', '1200W', 'Dust Bag']],
    ['DeWalt DCD996 Hammer Drill', '🔧', 1600, ['20V', '3-Speed', 'Brushless']],
    ['Metabo HPT Nail Gun', '🔧', 1400, ['18V', 'Collated', 'Depth Adjust']],
    ['Bosch EasyAquatak Pressure Washer', '💧', 1000, ['120 Bar', 'Portable', 'Nozzle Kit']],
    ['Makita GA4530 Angle Grinder', '🛠️', 700, ['115mm', '720W', 'Slim Body']],
    ['Ridgid 18V Pipe Threader', '🔧', 2000, ['18V', '1/2-1.25 Inch', 'Case']]
  ],
  Generators: [
    ['Honda Elemax SH7600EX 6.5kVA', '⚡', 5500, ['GX390', 'Key Start', 'AVR']],
    ['Honda EU70is 7kVA Inverter', '⚡', 8000, ['Inverter', 'Silent', 'Fuel Efficient']],
    ['Yamaha EF6300iSDE Generator', '⚡', 6500, ['6.3kVA', 'Inverter', 'Wheel Kit']],
    ['Perkins 10kVA Diesel Generator', '⚡', 9000, ['Diesel', '10kVA', 'Low Noise']],
    ['Gentec 5kVA Petrol Generator', '⚡', 3500, ['5kVA', 'Key Start', '28L Tank']],
    ['Hyundai DHY6000SE 5kVA', '⚡', 4000, ['Diesel', 'Electric Start', 'AVR']],
    ['Caterpillar DE6500E Generator', '⚡', 7500, ['6.5kW', 'Heavy Duty', 'ATS Ready']],
    ['Fisher 3kVA Silent Generator', '⚡', 2200, ['3kVA', 'Portable', 'Low Fuel']],
    ['Cummins 8kVA Diesel Set', '⚡', 8500, ['8kVA', 'Diesel', 'Canopy']],
    ['AED 12kVA Three Phase', '⚡', 11000, ['12kVA', '3-Phase', 'Industrial']]
  ],
  'Audio / AV': [
    ['JBL EON715 Powered Speaker', '🎙️', 4000, ['1300W', 'Bluetooth', 'Built-in Mixer']],
    ['Rode NT1 Condenser Mic Kit', '🎙️', 1200, ['Cardioid', 'Shock Mount', 'Pop Filter']],
    ['Shure SM7B Broadcast Mic', '🎙️', 2500, ['Dynamic', 'Broadcast', 'Windscreen']],
    ['Yamaha MG10XU Mixing Console', '🎚️', 2200, ['10 Channel', 'FX', 'USB']],
    ['Sony WH-1000XM5 Headphones', '🎧', 1500, ['ANC', '30H Battery', 'Bluetooth']],
    ['Optoma HD27HDR Projector', '📽️', 3000, ['1080p', '3000 Lumens', 'HDMI']],
    ['Sennheiser EW 112P G4 Wireless', '🎙️', 3500, ['Wireless', 'Lavalier', 'UHF']],
    ['Behringer X-Air XR18 Mixer', '🎚️', 4000, ['18 Channel', 'Tablet Control', 'WiFi']],
    ['Bose S1 Pro Portable PA', '🔊', 2800, ['Battery', 'Bluetooth', '3-Channel']],
    ['Blackmagic ATEM Mini Pro', '🎬', 3200, ['4 HDMI', 'Streaming', 'USB-C']]
  ],
  Tech: [
    ['DJI Mini 3 Pro Drone Combo', '💻', 6000, ['4K HDR', '249g', '3 Batteries']],
    ['DJI Mavic Air 2S Fly More', '💻', 7500, ['5K Video', '1-inch Sensor', 'Obstacle Sensing']],
    ['Apple MacBook Pro 16 M3', '💻', 7000, ['M3 Pro', '18GB RAM', '512GB SSD']],
    ['iPad Pro 12.9 M2 + Pencil', '📱', 3500, ['M2 Chip', '256GB', 'Apple Pencil']],
    ['DJI Osmo Action 4 Camera', '📷', 1800, ['4K 120fps', 'Waterproof', 'Stabilization']],
    ['GoPro HERO12 Black', '📷', 2200, ['5.3K', 'HyperSmooth', 'Waterproof']],
    ['Samsung Galaxy S24 Ultra', '📱', 3000, ['200MP', 'S Pen', '512GB']],
    ['Lenovo ThinkPad X1 Carbon', '💻', 3500, ['i7', '16GB RAM', '512GB SSD']],
    ['Unity Canvas 4K Monitor 27', '🖥️', 1500, ['4K', 'IPS Panel', 'USB-C']],
    ['Epson EB-X05 Projector', '📽️', 1800, ['XGA', '3300 Lumens', 'HDMI']]
  ]
};

const IMAGE_POOL = {
  Photography: 'photo-1516035069371-29a1b244cc32',
  Construction: 'photo-1581094288338-2314dddb7ece',
  'Power tools': 'photo-1504148455328-c376907d081c',
  Generators: 'photo-1590247819200-7521c77f0931',
  'Audio / AV': 'photo-1590602847861-f357a9332bbc',
  Tech: 'photo-1527977966376-1c8408f9f108'
};

const CITIES = [
  { city: 'Attock', address: 'COMSATS University Road, Attock', lat: 33.766, lng: 72.3609 },
  { city: 'Islamabad', address: 'Sector F-7/2, Islamabad', lat: 33.7215, lng: 73.0565 },
  { city: 'Rawalpindi', address: 'Saddar Bazar, Rawalpindi', lat: 33.5973, lng: 73.0479 },
  { city: 'Lahore', address: 'Gulberg III, Lahore', lat: 31.5204, lng: 74.3587 }
];

const roundTo = (value, step) => Math.round(value / step) * step;

const seedDummyEquipment = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rentedge';
    await mongoose.connect(connStr);
    console.log('[Dummy Equipment]: Connected to MongoDB');

    const emails = Array.from(
      { length: TOTAL_USERS },
      (_, index) => `dummy${index + 1}@gmail.com`
    );
    const users = await User.find({ email: { $in: emails } });

    if (users.length !== TOTAL_USERS) {
      const found = new Set(users.map((user) => user.email));
      const missing = emails.filter((email) => !found.has(email));
      throw new Error(`Missing dummy accounts: ${missing.join(', ')}. Run npm run seed:dummy first.`);
    }

    const userByEmail = Object.fromEntries(users.map((user) => [user.email, user]));

    // Idempotency: never duplicate a title that an owner already has.
    const existing = await Equipment.find({ owner: { $in: users.map((user) => user._id) } })
      .select('owner title');
    const existingKeys = new Set(existing.map((item) => `${item.owner}|${item.title}`));

    const documents = [];
    const categories = Object.keys(CATALOG);

    for (let userNumber = 1; userNumber <= TOTAL_USERS; userNumber += 1) {
      const owner = userByEmail[`dummy${userNumber}@gmail.com`];
      const base = CITIES[(userNumber - 1) % CITIES.length];
      const offset = (userNumber - 1) % 10;

      categories.forEach((category, categoryIndex) => {
        const products = CATALOG[category];

        // Two different products per category = 12 distinct listings per user.
        [offset, (offset + 5) % 10].forEach((productIndex, pick) => {
          const [title, icon, dailyRate, specsTags] = products[productIndex];
          const key = `${owner._id}|${title}`;
          if (existingKeys.has(key)) return;

          const listingIndex = categoryIndex * 2 + pick;
          const daily = dailyRate + ((userNumber + listingIndex) % 4) * 100;

          documents.push({
            owner: owner._id,
            title,
            description: `${title} available for rent in ${base.city}. Well maintained, fully tested, and supplied with all essential accessories. Ideal for personal projects, events, and professional work. Flexible pickup and delivery options.`,
            category,
            dailyRate: daily,
            weeklyRate: roundTo(daily * 5.5, 100),
            securityDeposit: roundTo(daily * 3, 500),
            images: [
              `https://images.unsplash.com/${IMAGE_POOL[category]}?auto=format&fit=crop&w=800&q=80`
            ],
            icon,
            location: {
              address: base.address,
              city: base.city,
              distanceKm: Number((0.5 + ((userNumber * 7 + listingIndex * 3) % 90) / 10).toFixed(1)),
              coordinates: {
                lat: Number((base.lat + (listingIndex % 5) * 0.004).toFixed(4)),
                lng: Number((base.lng + (listingIndex % 5) * 0.004).toFixed(4))
              }
            },
            specsTags,
            rating: Number((4.5 + ((userNumber + listingIndex) % 6) / 10).toFixed(1)),
            totalReviews: 5 + ((userNumber * 13 + listingIndex * 7) % 40),
            isFeaturedForYou: listingIndex % 3 === 0,
            isVerifiedOwner: true
          });
        });
      });
    }

    if (documents.length > 0) {
      await Equipment.insertMany(documents, { ordered: false });
    }

    // Verify the final distribution per dummy account.
    const allDummyListings = await Equipment.find({ owner: { $in: users.map((user) => user._id) } })
      .select('owner title');
    const counts = {};
    allDummyListings.forEach((item) => {
      const id = String(item.owner);
      counts[id] = (counts[id] || 0) + 1;
    });
    const perUserCounts = users.map((user) => counts[String(user._id)] || 0);

    console.log(`[Dummy Equipment]: Created ${documents.length} new listing(s). Skipped ${existing.length} already present.`);
    console.log(`[Dummy Equipment]: Listings per account -> min: ${Math.min(...perUserCounts)}, max: ${Math.max(...perUserCounts)}, accounts: ${perUserCounts.length}`);
    console.log(`[Dummy Equipment]: Catalog size: ${TOTAL_USERS} accounts x ${LISTINGS_PER_USER} listings = ${allDummyListings.length} total.`);
    console.log('[Dummy Equipment]: Sample for dummy1@gmail.com:');
    console.log(allDummyListings
      .filter((item) => String(item.owner) === String(userByEmail['dummy1@gmail.com']._id))
      .slice(0, 5)
      .map((item) => `  - ${item.title}`)
      .join('\n'));

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('[Dummy Equipment Error]:', error);
    process.exit(1);
  }
};

seedDummyEquipment();
