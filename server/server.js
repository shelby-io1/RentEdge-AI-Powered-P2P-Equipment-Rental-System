const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

dotenv.config();

const app = express();

// Middleware
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true
  })
);
app.use(express.json({ limit: '10mb' }));

// Root API Welcome & Status Route
app.get('/', (req, res) => {
  res.json({
    status: 'ONLINE',
    service: 'RentEdge Node.js Express REST API Gateway',
    version: '1.0.0',
    documentation: 'API endpoints available under /api/*',
    endpoints: {
      auth: '/api/auth/*',
      equipment: '/api/equipment',
      bookings: '/api/bookings/*',
      payments: '/api/payments/*',
      messages: '/api/messages/*',
      admin: '/api/admin/*'
    }
  });
});

// Routes
const User = require('./models/User');
const Equipment = require('./models/Equipment');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const Review = require('./models/Review');
const Message = require('./models/Message');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'rentedge_secret_key_2026';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'shahikhan2022@gmail.com').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'shahiD@1234';

// Ensure designated Admin account exists in MongoDB
const ensureAdminAccount = async () => {
  try {
    let admin = await User.findOne({ email: ADMIN_EMAIL });
    if (!admin) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, salt);
      admin = await User.create({
        firstName: 'Shahid',
        lastName: 'Khan',
        email: ADMIN_EMAIL,
        passwordHash,
        phone: '+92 300 123 4567',
        role: 'admin',
        isVerified: true
      });
      console.log(`[Admin Account Created]: ${ADMIN_EMAIL}`);
    } else {
      let updated = false;
      if (admin.role !== 'admin') {
        admin.role = 'admin';
        updated = true;
      }
      if (!admin.isVerified) {
        admin.isVerified = true;
        updated = true;
      }
      const passwordMatches = await bcrypt.compare(ADMIN_PASSWORD, admin.passwordHash);
      if (!passwordMatches) {
        const salt = await bcrypt.genSalt(10);
        admin.passwordHash = await bcrypt.hash(ADMIN_PASSWORD, salt);
        updated = true;
      }
      if (updated) {
        await admin.save();
        console.log(`[Admin Account Updated]: ${ADMIN_EMAIL}`);
      }
    }
  } catch (error) {
    console.error(`[Admin Seed Error]: ${error.message}`);
  }
};

// Send an automatic system DM from the official Admin account (non-blocking / safe)
const sendAdminSystemMessage = async (recipientId, text, explicitAdminId = null) => {
  try {
    if (!recipientId || !text || !String(text).trim()) return null;

    let senderId = explicitAdminId;
    if (!senderId) {
      const adminUser =
        (await User.findOne({ email: ADMIN_EMAIL, role: 'admin' }).select('_id')) ||
        (await User.findOne({ role: 'admin' }).select('_id'));
      senderId = adminUser?._id;
    }

    if (!senderId || String(senderId) === String(recipientId)) return null;

    return await Message.create({
      sender: senderId,
      recipient: recipientId,
      text: String(text).trim(),
      read: false
    });
  } catch (err) {
    console.error('[Admin Auto-Message Error]:', err.message);
    return null;
  }
};

// Connect to MongoDB and ensure Admin account exists
connectDB().then(() => ensureAdminAccount());

// Admin JWT Auth Middleware
const requireAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Admin authentication required.' });
  }
  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Admin privileges required.' });
    }
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired admin token.' });
  }
};

const USERNAME_REGEX = /^[a-z0-9._]{3,20}$/;
const normalizeUsername = (raw = '') => raw.trim().toLowerCase().replace(/^@+/, '');

// Enforce active (non-deleted, non-suspended) account on authenticated API requests
const enforceActiveAccount = async (req, res, next) => {
  const skipPaths = ['/auth/login', '/auth/admin-login', '/auth/register', '/health'];
  if (skipPaths.includes(req.path)) {
    return next();
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role === 'admin') {
      return next();
    }

    const dbUser = await User.findById(decoded.id).select('isSuspended isVerified role');
    if (!dbUser) {
      return res.status(401).json({
        code: 'ACCOUNT_DELETED',
        message: 'Your account has been deleted by an administrator.'
      });
    }
    if (dbUser.isSuspended) {
      return res.status(403).json({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been suspended by an administrator.'
      });
    }

    req.authUser = dbUser;
    return next();
  } catch (err) {
    if (req.path === '/auth/session') {
      return res.status(401).json({
        code: 'SESSION_EXPIRED',
        message: 'Your session has expired. Please sign in again.'
      });
    }
    return next();
  }
};

app.use('/api', enforceActiveAccount);

// LIVE SESSION STATUS CHECK (detects immediate suspension/deletion + syncs verification badge)
app.get('/api/auth/session', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      code: 'SESSION_EXPIRED',
      message: 'Authentication required.'
    });
  }

  if (req.authUser) {
    return res.json({
      active: true,
      isVerified: Boolean(req.authUser.isVerified),
      role: req.authUser.role
    });
  }

  try {
    const decoded = jwt.verify(authHeader.slice(7), JWT_SECRET);
    const dbUser = await User.findById(decoded.id).select('isSuspended isVerified role');
    if (!dbUser) {
      return res.status(401).json({
        code: 'ACCOUNT_DELETED',
        message: 'Your account has been deleted by an administrator.'
      });
    }
    if (dbUser.isSuspended) {
      return res.status(403).json({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been suspended by an administrator.'
      });
    }
    return res.json({
      active: true,
      isVerified: Boolean(dbUser.isVerified),
      role: dbUser.role
    });
  } catch (err) {
    return res.status(401).json({
      code: 'SESSION_EXPIRED',
      message: 'Your session has expired. Please sign in again.'
    });
  }
});

// AUTH ENDPOINTS
app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, username, email, password, phone, role } = req.body;
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    const cleanUsername = normalizeUsername(username || '');
    
    // Server-side Username validation
    if (!cleanUsername) {
      return res.status(400).json({ message: 'Please choose a username.' });
    }
    if (!USERNAME_REGEX.test(cleanUsername)) {
      return res.status(400).json({
        message: 'Username must be 3–20 characters using lowercase letters, numbers, dots, or underscores.'
      });
    }

    // Server-side Email constraint validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    // Server-side Password constraints validation
    const hasMinLength = password && password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

    if (!hasMinLength || !hasUppercase || !hasNumber || !hasSpecialChar) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters long and contain 1 uppercase letter, 1 number, and 1 special symbol.'
      });
    }

    let user = await User.findOne({ email: cleanEmail });
    if (user) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const existingUsername = await User.findOne({ username: cleanUsername }).select('_id');
    if (existingUsername) {
      return res.status(400).json({ message: `@${cleanUsername} is already taken. Please choose another username.` });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const allowedRoles = ['renter', 'owner', 'both'];
    const safeRole = allowedRoles.includes(role) ? role : 'both';

    user = await User.create({
      firstName,
      lastName,
      username: cleanUsername,
      email: cleanEmail,
      passwordHash,
      phone: phone || '+92 300 123 4567',
      role: safeRole
    });

    // Send automatic welcome announcement from RentEdge Admin
    const welcomeName = (user.firstName || 'there').trim();
    await sendAdminSystemMessage(
      user._id,
      `Assalam-o-Alaikum ${welcomeName}! 👋 Welcome to RentEdge — Pakistan's AI-powered P2P equipment rental platform. Browse verified gear near you, list your own equipment to earn, and transact safely with Escrow protection.`
    );

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        middleName: user.middleName || '',
        lastName: user.lastName,
        username: user.username || '',
        email: user.email,
        phone: user.phone,
        age: user.age,
        gender: user.gender,
        address: user.address,
        avatar: user.avatar,
        role: user.role,
        isVerified: user.isVerified,
        escrowBalance: user.escrowBalance,
        avgRating: user.avgRating
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// LIVE USERNAME AVAILABILITY CHECK
app.get('/api/auth/check-username', async (req, res) => {
  try {
    const clean = normalizeUsername(req.query.username || '');
    const excludeUserId = req.query.excludeUserId || '';

    if (!clean) {
      return res.json({ valid: true, available: true, message: 'Optional' });
    }

    if (!USERNAME_REGEX.test(clean)) {
      return res.json({
        valid: false,
        available: false,
        message: 'Use 3–20 characters: lowercase letters, numbers, dots, or underscores.'
      });
    }

    const query = { username: clean };
    if (excludeUserId) {
      query._id = { $ne: excludeUserId };
    }

    const existing = await User.findOne(query).select('_id');
    if (existing) {
      return res.json({
        valid: true,
        available: false,
        message: `@${clean} is already taken.`
      });
    }

    res.json({
      valid: true,
      available: true,
      message: `@${clean} is available!`
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const rawIdentifier = (email || '').trim().toLowerCase();
    const cleanUsername = normalizeUsername(rawIdentifier);

    if (!rawIdentifier) {
      return res.status(400).json({ message: 'Please enter your email or username.' });
    }

    const isEmailLookup = rawIdentifier.includes('@') && !rawIdentifier.startsWith('@');
    const user = isEmailLookup
      ? await User.findOne({ email: rawIdentifier })
      : await User.findOne({ $or: [{ username: cleanUsername }, { email: rawIdentifier }] });

    if (!user) {
      return res.status(400).json({ message: 'Invalid email/username or password.' });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        message: 'Your account has been suspended by an administrator. Please contact support.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        middleName: user.middleName || '',
        lastName: user.lastName,
        username: user.username || '',
        email: user.email,
        phone: user.phone,
        age: user.age,
        gender: user.gender,
        address: user.address,
        avatar: user.avatar,
        role: user.role,
        isVerified: user.isVerified,
        escrowBalance: user.escrowBalance,
        avgRating: user.avgRating,
        publicProfileSettings: user.publicProfileSettings || {
          showEmail: false,
          showPhone: false,
          showAddress: false,
          showAge: false,
          showGender: false
        }
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADMIN DIRECT LOGIN ENDPOINT
app.post('/api/auth/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = email ? email.trim().toLowerCase() : '';

    if (cleanEmail !== ADMIN_EMAIL) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    await ensureAdminAccount();
    const admin = await User.findOne({ email: ADMIN_EMAIL, role: 'admin' });
    if (!admin) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const isMatch = await bcrypt.compare(password || '', admin.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const token = jwt.sign({ id: admin._id, role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: admin._id,
        firstName: admin.firstName,
        middleName: admin.middleName || '',
        lastName: admin.lastName,
        username: admin.username || '',
        email: admin.email,
        phone: admin.phone,
        age: admin.age,
        gender: admin.gender,
        address: admin.address,
        avatar: admin.avatar,
        role: admin.role,
        isVerified: admin.isVerified,
        escrowBalance: admin.escrowBalance,
        avgRating: admin.avgRating
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PROFILE UPDATE ENDPOINT
app.put('/api/auth/profile/:id', async (req, res) => {
  try {
    const {
      firstName,
      middleName,
      lastName,
      username,
      email,
      currentPassword,
      newPassword,
      phone,
      age,
      gender,
      address,
      avatar,
      publicProfileSettings
    } = req.body;

    const existingUser = await User.findById(req.params.id);
    if (!existingUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updateSet = {
      firstName: (firstName || '').trim(),
      middleName: (middleName || '').trim(),
      lastName: (lastName || '').trim(),
      phone,
      age,
      gender,
      address,
      avatar
    };

    if (publicProfileSettings && typeof publicProfileSettings === 'object') {
      updateSet.publicProfileSettings = {
        showEmail: Boolean(publicProfileSettings.showEmail),
        showPhone: Boolean(publicProfileSettings.showPhone),
        showAddress: Boolean(publicProfileSettings.showAddress),
        showAge: Boolean(publicProfileSettings.showAge),
        showGender: Boolean(publicProfileSettings.showGender)
      };
    }

    const updateOps = { $set: updateSet };

    // Username validation & uniqueness
    if (username !== undefined) {
      const cleanUsername = normalizeUsername(username);
      if (cleanUsername) {
        if (!USERNAME_REGEX.test(cleanUsername)) {
          return res.status(400).json({
            message: 'Username must be 3–20 characters and contain only lowercase letters, numbers, dots, or underscores.'
          });
        }
        const existingHandle = await User.findOne({
          username: cleanUsername,
          _id: { $ne: req.params.id }
        }).select('_id');
        if (existingHandle) {
          return res.status(400).json({ message: `Username @${cleanUsername} is already taken.` });
        }
        updateSet.username = cleanUsername;
      } else {
        updateOps.$unset = { username: 1 };
      }
    }

    // Check if email or password is being changed
    const cleanEmail = email !== undefined ? email.trim().toLowerCase() : existingUser.email;
    const isChangingEmail = email !== undefined && cleanEmail !== existingUser.email;
    const isChangingPassword = typeof newPassword === 'string' && newPassword.length > 0;

    if (isChangingEmail || isChangingPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          message: 'Please enter your current password to change your email or password.'
        });
      }
      const isCurrentValid = await bcrypt.compare(currentPassword, existingUser.passwordHash);
      if (!isCurrentValid) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }
    }

    if (isChangingEmail) {
      if (existingUser.role === 'admin') {
        return res.status(403).json({ message: 'System admin email cannot be changed from profile settings.' });
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!cleanEmail || !emailRegex.test(cleanEmail)) {
        return res.status(400).json({ message: 'Please provide a valid email address.' });
      }
      const emailTaken = await User.findOne({
        email: cleanEmail,
        _id: { $ne: req.params.id }
      }).select('_id');
      if (emailTaken) {
        return res.status(400).json({ message: 'An account with this email already exists.' });
      }
      updateSet.email = cleanEmail;
    }

    if (isChangingPassword) {
      const hasMinLength = newPassword.length >= 8;
      const hasUppercase = /[A-Z]/.test(newPassword);
      const hasNumber = /[0-9]/.test(newPassword);
      const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);

      if (!hasMinLength || !hasUppercase || !hasNumber || !hasSpecialChar) {
        return res.status(400).json({
          message: 'New password must be at least 8 characters long and contain 1 uppercase letter, 1 number, and 1 special symbol.'
        });
      }

      const salt = await bcrypt.genSalt(10);
      updateSet.passwordHash = await bcrypt.hash(newPassword, salt);
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateOps,
      { new: true }
    );

    res.json({
      user: {
        id: user._id,
        firstName: user.firstName,
        middleName: user.middleName || '',
        lastName: user.lastName,
        username: user.username || '',
        email: user.email,
        phone: user.phone,
        age: user.age,
        gender: user.gender,
        address: user.address,
        role: user.role,
        avatar: user.avatar,
        isVerified: user.isVerified,
        escrowBalance: user.escrowBalance,
        avgRating: user.avgRating,
        publicProfileSettings: user.publicProfileSettings || {
          showEmail: false,
          showPhone: false,
          showAddress: false,
          showAge: false,
          showGender: false
        }
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      if (error.keyPattern?.email) {
        return res.status(400).json({ message: 'An account with this email already exists.' });
      }
      return res.status(400).json({ message: 'Username is already taken.' });
    }
    res.status(500).json({ message: error.message });
  }
});

// PUBLIC USER PROFILE ENDPOINT (Respects user's publicProfileSettings)
app.get('/api/users/:id/public', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash -escrowBalance -totalEarned');
    if (!user) {
      return res.status(404).json({ message: 'User profile not found.' });
    }

    const settings = user.publicProfileSettings || {};

    const [equipment, reviews] = await Promise.all([
      Equipment.find({ owner: user._id, isPaused: { $ne: true } }).sort({ createdAt: -1, _id: -1 }),
      Review.find({ reviewee: user._id, isPublished: true })
        .populate('reviewer', 'firstName middleName lastName username avatar')
        .populate('equipment', 'title')
        .sort({ createdAt: -1 })
    ]);

    const avgFromReviews = reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + (r.overallRating || 0), 0) / reviews.length).toFixed(1))
      : (user.avgRating || 0);

    const profile = {
      _id: user._id,
      id: user._id,
      firstName: user.firstName,
      middleName: user.middleName || '',
      lastName: user.lastName,
      username: user.username || '',
      avatar: user.avatar || '',
      isVerified: user.isVerified,
      memberSince: user.memberSince || 'Jan 2026',
      avgRating: avgFromReviews,
      totalRentals: user.totalRentals || 0,
      ...(settings.showEmail ? { email: user.email } : {}),
      ...(settings.showPhone ? { phone: user.phone } : {}),
      ...(settings.showAddress ? { address: user.address } : {}),
      ...(settings.showAge ? { age: user.age } : {}),
      ...(settings.showGender ? { gender: user.gender } : {})
    };

    res.json({ profile, equipment, reviews });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Helper to verify authenticated user from Bearer JWT
const getAuthenticatedActor = (req) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(authHeader.slice(7), JWT_SECRET);
  } catch {
    return null;
  }
};

const ACTIVE_BOOKING_STATUSES = [
  'requested',
  'approved',
  'escrow_paid',
  'active',
  'pending_return',
  'disputed'
];

const CATEGORY_ICON_MAP = {
  Photography: '📷',
  'Power tools': '🔧',
  Generators: '⚡',
  Construction: '🏗️',
  'Audio / AV': '🎙️',
  Tech: '💻'
};

// EQUIPMENT ENDPOINTS
app.get('/api/equipment', async (req, res) => {
  try {
    const { category, search, forYou, owner, page, limit } = req.query;
    let query = {};

    if (category && category !== 'All') {
      query.category = category;
    }

    if (owner) {
      query.owner = owner;
    } else {
      // Hide paused listings from public marketplace browse
      query.isPaused = { $ne: true };
    }

    if (search && search.trim() !== '') {
      const cleanSearch = search.trim();
      query.$or = [
        { title: { $regex: cleanSearch, $options: 'i' } },
        { description: { $regex: cleanSearch, $options: 'i' } },
        { 'location.city': { $regex: cleanSearch, $options: 'i' } },
        { 'location.address': { $regex: cleanSearch, $options: 'i' } }
      ];
    }

    if (forYou === 'true') {
      query.isFeaturedForYou = true;
    }

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 18));
      const skip = (pageNum - 1) * limitNum;

      const [items, total] = await Promise.all([
        Equipment.find(query)
          .populate('owner', 'firstName middleName lastName username isVerified avgRating')
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(limitNum),
        Equipment.countDocuments(query)
      ]);

      return res.json({
        items,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      });
    }

    const equipment = await Equipment.find(query)
      .populate('owner', 'firstName middleName lastName username isVerified avgRating')
      .sort({ createdAt: -1, _id: -1 });
    res.json(equipment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/equipment/:id', async (req, res) => {
  try {
    const item = await Equipment.findById(req.params.id).populate('owner', 'firstName middleName lastName username avatar isVerified avgRating totalRentals');
    if (!item) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const PAKISTAN_CITIES = [
  { keys: ['islamabad'], lat: 33.6844, lng: 73.0479, city: 'Islamabad' },
  { keys: ['rawalpindi', 'pindi'], lat: 33.5651, lng: 73.0169, city: 'Rawalpindi' },
  { keys: ['attock'], lat: 33.7660, lng: 72.3609, city: 'Attock' },
  { keys: ['lahore'], lat: 31.5204, lng: 74.3587, city: 'Lahore' },
  { keys: ['karachi'], lat: 24.8607, lng: 67.0011, city: 'Karachi' },
  { keys: ['peshawar'], lat: 34.0151, lng: 71.5249, city: 'Peshawar' },
  { keys: ['multan'], lat: 30.1575, lng: 71.5249, city: 'Multan' },
  { keys: ['faisalabad'], lat: 31.4504, lng: 73.1350, city: 'Faisalabad' },
  { keys: ['quetta'], lat: 30.1798, lng: 66.9750, city: 'Quetta' },
  { keys: ['sialkot'], lat: 32.4945, lng: 74.5229, city: 'Sialkot' },
  { keys: ['gujranwala'], lat: 32.1877, lng: 74.1945, city: 'Gujranwala' },
  { keys: ['abbottabad'], lat: 34.1688, lng: 73.2215, city: 'Abbottabad' },
  { keys: ['taxila'], lat: 33.7463, lng: 72.8397, city: 'Taxila' },
  { keys: ['wah cantt', 'wah'], lat: 33.7715, lng: 72.7511, city: 'Wah Cantt' },
  { keys: ['mardan'], lat: 34.1986, lng: 72.0404, city: 'Mardan' },
  { keys: ['swabi'], lat: 34.1202, lng: 72.4698, city: 'Swabi' },
  { keys: ['nowshera'], lat: 34.0158, lng: 71.9747, city: 'Nowshera' },
  { keys: ['haripur'], lat: 33.9946, lng: 72.9106, city: 'Haripur' },
  { keys: ['sargodha'], lat: 32.0836, lng: 72.6711, city: 'Sargodha' },
  { keys: ['bahawalpur'], lat: 29.3956, lng: 71.6836, city: 'Bahawalpur' },
  { keys: ['hyderabad'], lat: 25.3960, lng: 68.3578, city: 'Hyderabad' },
  { keys: ['gujrat'], lat: 32.5731, lng: 74.0750, city: 'Gujrat' },
  { keys: ['jhelum'], lat: 32.9425, lng: 73.7257, city: 'Jhelum' },
  { keys: ['chakwal'], lat: 32.9328, lng: 72.8630, city: 'Chakwal' },
  { keys: ['mirpur'], lat: 33.1480, lng: 73.7518, city: 'Mirpur' },
  { keys: ['muzaffarabad'], lat: 34.3700, lng: 73.4711, city: 'Muzaffarabad' },
  { keys: ['gilgit'], lat: 35.9208, lng: 74.3089, city: 'Gilgit' },
  { keys: ['swat', 'mingora'], lat: 34.7717, lng: 72.3602, city: 'Swat' }
];

const PAKISTAN_AREAS = [
  { keys: ['gulberg iii', 'gulberg 3', 'gulberg'], lat: 31.5105, lng: 74.3490, city: 'Lahore' },
  { keys: ['dha phase 5', 'dha 5'], lat: 31.4622, lng: 74.4090, city: 'Lahore' },
  { keys: ['dha phase 6', 'dha 6'], lat: 31.4694, lng: 74.4426, city: 'Lahore' },
  { keys: ['model town'], lat: 31.4839, lng: 74.3257, city: 'Lahore' },
  { keys: ['johar town'], lat: 31.4697, lng: 74.2728, city: 'Lahore' },
  { keys: ['faisal town'], lat: 31.4769, lng: 74.3046, city: 'Lahore' },
  { keys: ['bahria town lahore', 'bahria town'], lat: 31.3679, lng: 74.1806, city: 'Lahore' },
  { keys: ['blue area'], lat: 33.7138, lng: 73.0630, city: 'Islamabad' },
  { keys: ['f-6', 'f6'], lat: 33.7294, lng: 73.0764, city: 'Islamabad' },
  { keys: ['f-7', 'f7'], lat: 33.7215, lng: 73.0561, city: 'Islamabad' },
  { keys: ['f-8', 'f8'], lat: 33.7099, lng: 73.0384, city: 'Islamabad' },
  { keys: ['f-10', 'f10'], lat: 33.6940, lng: 73.0110, city: 'Islamabad' },
  { keys: ['f-11', 'f11'], lat: 33.6844, lng: 72.9896, city: 'Islamabad' },
  { keys: ['g-9', 'g9'], lat: 33.6889, lng: 73.0332, city: 'Islamabad' },
  { keys: ['g-10', 'g10'], lat: 33.6791, lng: 73.0168, city: 'Islamabad' },
  { keys: ['g-11', 'g11'], lat: 33.6685, lng: 72.9990, city: 'Islamabad' },
  { keys: ['i-8', 'i8'], lat: 33.6684, lng: 73.0749, city: 'Islamabad' },
  { keys: ['comsats attock', 'kamra road'], lat: 33.7824, lng: 72.3568, city: 'Attock' },
  { keys: ['kamra'], lat: 33.8696, lng: 72.4009, city: 'Attock' },
  { keys: ['hazro'], lat: 33.9086, lng: 72.4919, city: 'Attock' },
  { keys: ['hassan abdal', 'hasan abdal'], lat: 33.8195, lng: 72.6890, city: 'Attock' },
  { keys: ['bahria town'], lat: 33.5226, lng: 73.0955, city: 'Rawalpindi' },
  { keys: ['clifton'], lat: 24.8138, lng: 67.0300, city: 'Karachi' }
];

const resolveServerCoordinates = (address = '', city = '', incomingCoords = null) => {
  if (incomingCoords) {
    const lat = Number(incomingCoords.lat);
    const lng = Number(incomingCoords.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && !(lat === 0 && lng === 0)) {
      return { lat, lng };
    }
  }
  const cityLower = String(city || '').toLowerCase().trim();
  const addrLower = String(address || '').toLowerCase().trim();
  const combined = `${addrLower} ${cityLower}`.trim();

  let detectedCity = null;
  if (cityLower) {
    detectedCity = PAKISTAN_CITIES.find((c) => c.keys.some((k) => cityLower.includes(k))) || null;
  }
  if (!detectedCity && addrLower) {
    detectedCity = PAKISTAN_CITIES.find((c) => c.keys.some((k) => addrLower.includes(k))) || null;
  }

  for (const area of PAKISTAN_AREAS) {
    if (detectedCity && area.city.toLowerCase() !== detectedCity.city.toLowerCase()) {
      continue;
    }
    if (area.keys.some((k) => combined.includes(k))) {
      return { lat: area.lat, lng: area.lng };
    }
  }

  if (detectedCity) {
    return { lat: detectedCity.lat, lng: detectedCity.lng };
  }

  return { lat: 31.5204, lng: 74.3587 };
};

app.post('/api/equipment', async (req, res) => {
  try {
    let isVerifiedOwner = false;
    if (req.body.owner) {
      const ownerDoc = await User.findById(req.body.owner).select('isVerified');
      isVerifiedOwner = Boolean(ownerDoc?.isVerified);
    }

    const incomingLoc = req.body.location || {};
    const addressStr = typeof incomingLoc === 'string' ? incomingLoc.trim() : String(incomingLoc.address || '').trim();
    const cityStr = typeof incomingLoc === 'object' && incomingLoc.city
      ? String(incomingLoc.city).trim()
      : (addressStr.split(',').pop()?.trim() || 'Lahore');
    const resolvedCoords = resolveServerCoordinates(addressStr, cityStr, incomingLoc.coordinates);

    const equipment = await Equipment.create({
      ...req.body,
      location: {
        ...(typeof incomingLoc === 'object' ? incomingLoc : {}),
        address: addressStr || 'Gulberg, Lahore',
        city: cityStr,
        coordinates: resolvedCoords
      },
      isVerifiedOwner
    });
    res.status(201).json(equipment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// OWNER EDIT EQUIPMENT LISTING
app.put('/api/equipment/:id', async (req, res) => {
  try {
    const actor = getAuthenticatedActor(req);
    if (!actor) {
      return res.status(401).json({ message: 'Authentication required to edit a listing.' });
    }

    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return res.status(404).json({ message: 'Equipment listing not found.' });
    }

    if (String(equipment.owner) !== String(actor.id) && actor.role !== 'admin') {
      return res.status(403).json({ message: 'You can only edit your own equipment listings.' });
    }

    const { title, category, description, dailyRate, weeklyRate, securityDeposit, location } = req.body;

    if (title !== undefined) {
      const trimmedTitle = String(title).trim();
      if (!trimmedTitle) {
        return res.status(400).json({ message: 'Equipment title cannot be empty.' });
      }
      equipment.title = trimmedTitle;
    }

    if (category !== undefined) {
      if (!CATEGORY_ICON_MAP[category]) {
        return res.status(400).json({ message: 'Invalid equipment category.' });
      }
      equipment.category = category;
      equipment.icon = CATEGORY_ICON_MAP[category];
    }

    if (description !== undefined) {
      const trimmedDesc = String(description).trim();
      if (!trimmedDesc) {
        return res.status(400).json({ message: 'Description cannot be empty.' });
      }
      equipment.description = trimmedDesc;
    }

    if (dailyRate !== undefined) {
      const rate = Number(dailyRate);
      if (!Number.isFinite(rate) || rate <= 0) {
        return res.status(400).json({ message: 'Daily rate must be a positive number.' });
      }
      equipment.dailyRate = rate;
    }

    if (weeklyRate !== undefined) {
      const wRate = Number(weeklyRate);
      if (!Number.isFinite(wRate) || wRate <= 0) {
        return res.status(400).json({ message: 'Weekly rate must be a positive number.' });
      }
      equipment.weeklyRate = wRate;
    }

    if (securityDeposit !== undefined) {
      const dep = Number(securityDeposit);
      if (!Number.isFinite(dep) || dep < 0) {
        return res.status(400).json({ message: 'Security deposit cannot be negative.' });
      }
      equipment.securityDeposit = dep;
    }

    if (location !== undefined) {
      const addressStr = typeof location === 'string' ? location.trim() : String(location.address || '').trim();
      if (addressStr) {
        const nextCity = (typeof location === 'object' && location.city)
          ? String(location.city).trim()
          : (addressStr.split(',').pop()?.trim() || equipment.location?.city || 'Lahore');
        const incomingCoords = typeof location === 'object' ? location.coordinates : null;
        const resolvedCoords = resolveServerCoordinates(addressStr, nextCity, incomingCoords);

        equipment.location = {
          ...(equipment.location?.toObject ? equipment.location.toObject() : equipment.location || {}),
          address: addressStr,
          city: nextCity,
          coordinates: resolvedCoords
        };
      }
    }

    await equipment.save();
    const populated = await Equipment.findById(equipment._id)
      .populate('owner', 'firstName middleName lastName username isVerified avgRating');

    res.json({ message: 'Listing updated successfully.', equipment: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// OWNER PAUSE / RESUME EQUIPMENT LISTING
app.put('/api/equipment/:id/pause', async (req, res) => {
  try {
    const actor = getAuthenticatedActor(req);
    if (!actor) {
      return res.status(401).json({ message: 'Authentication required to update listing status.' });
    }

    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return res.status(404).json({ message: 'Equipment listing not found.' });
    }

    if (String(equipment.owner) !== String(actor.id) && actor.role !== 'admin') {
      return res.status(403).json({ message: 'You can only pause or resume your own listings.' });
    }

    equipment.isPaused = typeof req.body?.isPaused === 'boolean'
      ? req.body.isPaused
      : !equipment.isPaused;
    await equipment.save();

    const populated = await Equipment.findById(equipment._id)
      .populate('owner', 'firstName middleName lastName username isVerified avgRating');

    res.json({
      message: equipment.isPaused
        ? 'Listing paused. It is now hidden from the marketplace.'
        : 'Listing resumed. It is now visible on the marketplace.',
      equipment: populated
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// OWNER PERMANENT DELETE EQUIPMENT LISTING (WITH ACTIVE BOOKING PROTECTION)
app.delete('/api/equipment/:id', async (req, res) => {
  try {
    const actor = getAuthenticatedActor(req);
    if (!actor) {
      return res.status(401).json({ message: 'Authentication required to delete a listing.' });
    }

    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      return res.status(404).json({ message: 'Equipment listing not found.' });
    }

    if (String(equipment.owner) !== String(actor.id) && actor.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own equipment listings.' });
    }

    const activeBookingsCount = await Booking.countDocuments({
      equipment: equipment._id,
      status: { $in: ACTIVE_BOOKING_STATUSES }
    });

    if (activeBookingsCount > 0) {
      return res.status(409).json({
        code: 'ACTIVE_BOOKING_EXISTS',
        activeBookingsCount,
        message: `Cannot delete permanently while ${activeBookingsCount} active booking(s) are in progress. Pause the listing instead until the rental completes.`
      });
    }

    await Equipment.findByIdAndDelete(equipment._id);
    res.json({ message: 'Listing deleted permanently.', deletedId: String(equipment._id) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// BOOKING ENDPOINTS
app.post('/api/bookings', async (req, res) => {
  try {
    const booking = await Booking.create(req.body);
    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/bookings/user/:userId', async (req, res) => {
  try {
    const bookings = await Booking.find({
      $or: [{ renter: req.params.userId }, { owner: req.params.userId }]
    })
      .populate('equipment')
      .populate('renter', 'firstName middleName lastName username avatar isVerified')
      .populate('owner', 'firstName middleName lastName username avatar isVerified')
      .sort({ createdAt: -1 })
      .lean();

    const bookingIds = bookings.map((b) => b._id);
    const payments = await Payment.find({ booking: { $in: bookingIds } }).lean();
    const paymentByBooking = Object.fromEntries(payments.map((p) => [String(p.booking), p]));

    const enriched = bookings.map((b) => ({
      ...b,
      payment: paymentByBooking[String(b._id)] || null
    }));

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PAYMENT / ESCROW ENDPOINTS
app.post('/api/payments/checkout', async (req, res) => {
  try {
    const { bookingId, renterId, amount, paymentMethod } = req.body;

    const payment = await Payment.create({
      booking: bookingId,
      renter: renterId,
      amount,
      paymentMethod: paymentMethod || 'card',
      escrowStatus: 'held',
      transactionId: `TXN_ESCROW_${Date.now()}`
    });

    // Update booking status to escrow_paid and active
    await Booking.findByIdAndUpdate(bookingId, {
      status: 'active',
      escrowHeld: true
    });

    res.status(201).json({
      message: 'Escrow payment processed successfully! Funds held securely.',
      payment
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// REVIEWS ENDPOINTS
app.get('/api/reviews/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const [received, posted] = await Promise.all([
      Review.find({ reviewee: userId, isPublished: true })
        .populate('reviewer', 'firstName middleName lastName username avatar isVerified')
        .populate('equipment', 'title images icon dailyRate')
        .populate('booking', 'startDate endDate totalDays status')
        .sort({ createdAt: -1 }),
      Review.find({ reviewer: userId })
        .populate('reviewee', 'firstName middleName lastName username avatar isVerified')
        .populate('equipment', 'title images icon dailyRate')
        .populate('booking', 'startDate endDate totalDays status')
        .sort({ createdAt: -1 })
    ]);

    res.json({ received, posted });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/reviews', async (req, res) => {
  try {
    const { booking, reviewer, reviewee, equipment, overallRating, criteriaRatings, comment } = req.body;
    const cleanComment = (comment || '').trim();

    if (!booking || !reviewer || !reviewee || !equipment) {
      return res.status(400).json({ message: 'Booking, reviewer, reviewee, and equipment are required.' });
    }
    if (String(reviewer) === String(reviewee)) {
      return res.status(400).json({ message: 'You cannot review yourself.' });
    }
    if (!cleanComment) {
      return res.status(400).json({ message: 'Please write a short review comment.' });
    }

    const numericRating = Number(overallRating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Overall rating must be between 1 and 5.' });
    }

    // Permanent reviews: prevent duplicate submission by same reviewer for same booking
    const existing = await Review.findOne({ booking, reviewer }).select('_id');
    if (existing) {
      return res.status(400).json({ message: 'You have already submitted a review for this order.' });
    }

    const review = await Review.create({
      booking,
      reviewer,
      reviewee,
      equipment,
      overallRating: numericRating,
      criteriaRatings: criteriaRatings || undefined,
      comment: cleanComment,
      isPublished: true
    });

    // Release escrow upon renter completing their review
    const bookingDoc = await Booking.findById(booking);
    if (bookingDoc && String(bookingDoc.renter) === String(reviewer)) {
      bookingDoc.status = 'completed';
      bookingDoc.escrowHeld = false;
      bookingDoc.escrowReleased = true;
      await bookingDoc.save();
    }

    // Recalculate reviewee's avgRating and completed rentals count
    const [revieweeReviews, completedRentals] = await Promise.all([
      Review.find({ reviewee, isPublished: true }).select('overallRating'),
      Booking.countDocuments({
        $or: [{ renter: reviewee }, { owner: reviewee }],
        status: 'completed'
      })
    ]);
    if (revieweeReviews.length > 0) {
      const avg = Number(
        (revieweeReviews.reduce((sum, r) => sum + (r.overallRating || 0), 0) / revieweeReviews.length).toFixed(1)
      );
      await User.findByIdAndUpdate(reviewee, {
        avgRating: avg,
        totalRentals: completedRentals
      });
    }

    // Update equipment rating when the renter reviews the owner's gear
    if (bookingDoc && String(bookingDoc.renter) === String(reviewer)) {
      const equipReviews = await Review.find({
        equipment,
        reviewee: bookingDoc.owner,
        isPublished: true
      }).select('overallRating');
      if (equipReviews.length > 0) {
        const eqAvg = Number(
          (equipReviews.reduce((sum, r) => sum + (r.overallRating || 0), 0) / equipReviews.length).toFixed(1)
        );
        await Equipment.findByIdAndUpdate(equipment, {
          rating: eqAvg,
          totalReviews: equipReviews.length
        });
      }
    }

    const populated = await Review.findById(review._id)
      .populate('reviewer', 'firstName middleName lastName username avatar isVerified')
      .populate('reviewee', 'firstName middleName lastName username avatar isVerified')
      .populate('equipment', 'title images icon dailyRate');

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADMIN ENDPOINTS
app.get('/api/admin/overview', requireAdmin, async (req, res) => {
  try {
    const [
      totalUsers,
      verifiedUsers,
      suspendedUsers,
      activeListings,
      featuredListings,
      totalBookings,
      activeBookings,
      completedBookings,
      openDisputes,
      totalReviews,
      hiddenReviews,
      nonAdminUsers,
      heldBookings,
      allBookingsForRevenue,
      categoryAgg,
      cityAgg,
      bookingStatusAgg,
      recentUsers,
      recentEquipment,
      recentBookings,
      recentReviews,
      unreadMessages
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: { $ne: 'admin' }, isVerified: true }),
      User.countDocuments({ role: { $ne: 'admin' }, isSuspended: true }),
      Equipment.countDocuments(),
      Equipment.countDocuments({ isFeaturedForYou: true }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: { $in: ['active', 'approved', 'escrow_paid'] } }),
      Booking.countDocuments({ status: 'completed' }),
      Booking.countDocuments({ status: { $in: ['disputed', 'pending_return', 'active'] } }),
      Review.countDocuments(),
      Review.countDocuments({ isPublished: false }),
      User.find({ role: { $ne: 'admin' } }).select('escrowBalance').lean(),
      Booking.find({ escrowHeld: true, escrowReleased: false }).select('totalAmount').lean(),
      Booking.find({ status: { $ne: 'cancelled' } }).select('totalAmount serviceFee').lean(),
      Equipment.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Equipment.aggregate([
        { $group: { _id: { $ifNull: ['$location.city', 'Other'] }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 }
      ]),
      Booking.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      User.find({ role: { $ne: 'admin' } })
        .select('firstName middleName lastName username email isVerified isSuspended createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Equipment.find()
        .populate('owner', 'firstName lastName username')
        .select('title category dailyRate location isFeaturedForYou createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Booking.find()
        .populate('equipment', 'title')
        .populate('renter', 'firstName lastName username')
        .populate('owner', 'firstName lastName username')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Review.find()
        .populate('reviewer', 'firstName lastName username')
        .populate('reviewee', 'firstName lastName username')
        .populate('equipment', 'title')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Message.countDocuments({ recipient: req.admin.id, read: false })
    ]);

    const walletEscrow = nonAdminUsers.reduce((sum, u) => sum + (u.escrowBalance || 0), 0);
    const bookingEscrow = heldBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const totalEscrowVolume = allBookingsForRevenue.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const platformServiceFeeRevenue = allBookingsForRevenue.reduce((sum, b) => sum + (b.serviceFee || 0), 0);

    res.json({
      kpis: {
        totalUsers,
        verifiedUsers,
        unverifiedUsers: Math.max(0, totalUsers - verifiedUsers),
        suspendedUsers,
        activeListings,
        featuredListings,
        totalBookings,
        activeBookings,
        completedBookings,
        openDisputes,
        totalReviews,
        hiddenReviews,
        unreadMessages,
        escrowInHold: walletEscrow + bookingEscrow,
        totalEscrowVolume,
        platformServiceFeeRevenue
      },
      categoryBreakdown: categoryAgg.map((c) => ({ name: c._id || 'Other', count: c.count })),
      cityBreakdown: cityAgg.map((c) => ({ name: c._id || 'Other', count: c.count })),
      bookingStatusBreakdown: bookingStatusAgg.map((b) => ({ status: b._id || 'unknown', count: b.count })),
      recentActivity: {
        users: recentUsers,
        equipment: recentEquipment,
        bookings: recentBookings,
        reviews: recentReviews
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/admin/stats', requireAdmin, async (req, res) => {
  try {
    const [totalUsers, activeListings, openDisputes, nonAdminUsers, heldBookings] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      Equipment.countDocuments(),
      Booking.countDocuments({ status: { $in: ['disputed', 'pending_return', 'active'] } }),
      User.find({ role: { $ne: 'admin' } }).select('escrowBalance'),
      Booking.find({ escrowHeld: true, escrowReleased: false }).select('totalAmount')
    ]);

    const walletEscrow = nonAdminUsers.reduce((sum, u) => sum + (u.escrowBalance || 0), 0);
    const bookingEscrow = heldBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    res.json({
      totalUsers,
      activeListings,
      escrowInHold: walletEscrow + bookingEscrow,
      openDisputes
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const { search, status, page, limit } = req.query;
    const query = { role: { $ne: 'admin' } };

    if (status === 'verified') query.isVerified = true;
    else if (status === 'unverified') query.isVerified = false;
    else if (status === 'suspended') query.isSuspended = true;

    if (search && search.trim() !== '') {
      const clean = search.trim().replace(/^@+/, '');
      query.$or = [
        { firstName: { $regex: clean, $options: 'i' } },
        { middleName: { $regex: clean, $options: 'i' } },
        { lastName: { $regex: clean, $options: 'i' } },
        { username: { $regex: clean, $options: 'i' } },
        { email: { $regex: clean, $options: 'i' } },
        { phone: { $regex: clean, $options: 'i' } }
      ];
    }

    const enrichUsers = async (userDocs) => {
      const ids = userDocs.map((u) => u._id);
      const [equipCounts, bookingCounts] = await Promise.all([
        Equipment.aggregate([
          { $match: { owner: { $in: ids } } },
          { $group: { _id: '$owner', count: { $sum: 1 } } }
        ]),
        Booking.aggregate([
          { $match: { $or: [{ renter: { $in: ids } }, { owner: { $in: ids } }] } },
          { $project: { participants: ['$renter', '$owner'] } },
          { $unwind: '$participants' },
          { $match: { participants: { $in: ids } } },
          { $group: { _id: '$participants', count: { $sum: 1 } } }
        ])
      ]);

      const eqMap = Object.fromEntries(equipCounts.map((e) => [String(e._id), e.count]));
      const bkMap = Object.fromEntries(bookingCounts.map((b) => [String(b._id), b.count]));

      return userDocs.map((u) => ({
        ...u,
        listingsCount: eqMap[String(u._id)] || 0,
        bookingsCount: bkMap[String(u._id)] || 0
      }));
    };

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
      const skip = (pageNum - 1) * limitNum;

      const [rawUsers, total] = await Promise.all([
        User.find(query).select('-passwordHash').sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
        User.countDocuments(query)
      ]);
      const items = await enrichUsers(rawUsers);

      return res.json({
        items,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      });
    }

    const rawUsers = await User.find(query).select('-passwordHash').sort({ createdAt: -1 }).lean();
    const enriched = await enrichUsers(rawUsers);
    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/admin/users/:id/verify', requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(403).json({ message: 'Cannot modify admin account.' });

    user.isVerified = !user.isVerified;
    await user.save();
    await Equipment.updateMany({ owner: user._id }, { $set: { isVerifiedOwner: user.isVerified } });

    const name = (user.firstName || 'there').trim();
    const verifyMsg = user.isVerified
      ? `Congratulations ${name}! 🎉 Your RentEdge account is now Verified ✓. Your profile and equipment listings now display the official Verified trust badge.`
      : `Notice: Hi ${name}, your Verified badge on RentEdge has been temporarily removed by our moderation team.`;
    await sendAdminSystemMessage(user._id, verifyMsg, req.admin.id);

    res.json({ message: `User verification updated to ${user.isVerified}`, user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/admin/users/:id/suspend', requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(403).json({ message: 'Cannot suspend admin account.' });

    user.isSuspended = !user.isSuspended;
    await user.save();

    if (!user.isSuspended) {
      const name = (user.firstName || 'there').trim();
      await sendAdminSystemMessage(
        user._id,
        `Welcome back ${name}! Your RentEdge account has been reinstated and you now have full access again.`,
        req.admin.id
      );
    }

    res.json({
      message: user.isSuspended ? 'User account suspended.' : 'User account reinstated.',
      isSuspended: user.isSuspended,
      user
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Admin account cannot be deleted.' });
    }

    await Equipment.deleteMany({ owner: user._id });
    await User.findByIdAndDelete(user._id);

    res.json({ message: 'User account removed successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/admin/equipment', requireAdmin, async (req, res) => {
  try {
    const { search, category, city, featured, page, limit } = req.query;
    const query = {};

    if (category && category !== 'All') {
      query.category = category;
    }
    if (city && city !== 'All') {
      query['location.city'] = { $regex: `^${city}$`, $options: 'i' };
    }
    if (featured === 'featured') {
      query.isFeaturedForYou = true;
    }
    if (search && search.trim() !== '') {
      const clean = search.trim();
      query.$or = [
        { title: { $regex: clean, $options: 'i' } },
        { description: { $regex: clean, $options: 'i' } },
        { 'location.city': { $regex: clean, $options: 'i' } },
        { 'location.address': { $regex: clean, $options: 'i' } }
      ];
    }

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
      const skip = (pageNum - 1) * limitNum;

      const [items, total] = await Promise.all([
        Equipment.find(query)
          .populate('owner', 'firstName middleName lastName username email isVerified')
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Equipment.countDocuments(query)
      ]);

      return res.json({
        items,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      });
    }

    const equipment = await Equipment.find(query)
      .populate('owner', 'firstName middleName lastName username email isVerified')
      .sort({ createdAt: -1, _id: -1 })
      .lean();
    res.json(equipment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/admin/equipment/:id/feature', requireAdmin, async (req, res) => {
  try {
    const item = await Equipment.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Equipment listing not found' });

    item.isFeaturedForYou = !item.isFeaturedForYou;
    await item.save();

    res.json({
      message: item.isFeaturedForYou ? 'Listing promoted to Featured.' : 'Listing removed from Featured.',
      isFeaturedForYou: item.isFeaturedForYou,
      item
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/admin/equipment/:id', requireAdmin, async (req, res) => {
  try {
    const item = await Equipment.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'Equipment listing not found' });
    res.json({ message: 'Equipment listing removed successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/admin/bookings', requireAdmin, async (req, res) => {
  try {
    const { status, page, limit } = req.query;
    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    const attachPayments = async (bookings) => {
      const ids = bookings.map((b) => b._id);
      const payments = await Payment.find({ booking: { $in: ids } }).lean();
      const map = Object.fromEntries(payments.map((p) => [String(p.booking), p]));
      return bookings.map((b) => ({ ...b, payment: map[String(b._id)] || null }));
    };

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
      const skip = (pageNum - 1) * limitNum;

      const [rawBookings, total] = await Promise.all([
        Booking.find(query)
          .populate('equipment', 'title category dailyRate images icon')
          .populate('renter', 'firstName middleName lastName username email phone')
          .populate('owner', 'firstName middleName lastName username email phone')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Booking.countDocuments(query)
      ]);
      const items = await attachPayments(rawBookings);

      return res.json({
        items,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      });
    }

    const rawBookings = await Booking.find(query)
      .populate('equipment', 'title category dailyRate images icon')
      .populate('renter', 'firstName middleName lastName username email phone')
      .populate('owner', 'firstName middleName lastName username email phone')
      .sort({ createdAt: -1 })
      .lean();
    res.json(await attachPayments(rawBookings));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/admin/bookings/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['requested', 'approved', 'escrow_paid', 'active', 'pending_return', 'completed', 'cancelled', 'disputed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status.' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    booking.status = status;
    if (status === 'completed') {
      booking.escrowHeld = false;
      booking.escrowReleased = true;
    } else if (status === 'cancelled') {
      booking.escrowHeld = false;
      booking.escrowReleased = false;
    }
    await booking.save();

    res.json({ message: `Booking status updated to ${status}`, booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/admin/payments', requireAdmin, async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate({
        path: 'booking',
        select: 'status totalDays totalAmount startDate endDate equipment',
        populate: { path: 'equipment', select: 'title' }
      })
      .populate('renter', 'firstName middleName lastName username email')
      .sort({ createdAt: -1 })
      .lean();
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/admin/disputes', requireAdmin, async (req, res) => {
  try {
    const disputes = await Booking.find({ status: { $in: ['disputed', 'pending_return', 'active'] } })
      .populate('equipment')
      .populate('renter', 'firstName middleName lastName username email phone')
      .populate('owner', 'firstName middleName lastName username email phone')
      .sort({ createdAt: -1 });
    res.json(disputes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/admin/disputes/:id/resolve', requireAdmin, async (req, res) => {
  try {
    const { action, note } = req.body; // 'release_owner' or 'refund_renter'
    const booking = await Booking.findById(req.params.id).populate('equipment', 'title');
    
    if (!booking) return res.status(404).json({ message: 'Booking dispute not found' });

    if (action === 'release_owner') {
      booking.status = 'completed';
      booking.escrowHeld = false;
      booking.escrowReleased = true;
      await Payment.updateMany({ booking: booking._id }, { $set: { escrowStatus: 'released' } });
    } else {
      booking.status = 'cancelled';
      booking.escrowHeld = false;
      booking.escrowReleased = false;
      await Payment.updateMany({ booking: booking._id }, { $set: { escrowStatus: 'refunded' } });
    }

    const cleanNote = typeof note === 'string' && note.trim() ? note.trim() : '';
    if (cleanNote) {
      booking.adminResolutionNote = cleanNote;
    }

    await booking.save();

    const gearTitle = booking.equipment?.title || 'your rental booking';
    const amountText = `Rs ${(booking.totalAmount || 0).toLocaleString()}`;
    const noteSuffix = cleanNote ? ` Admin note: "${cleanNote}"` : '';

    if (action === 'release_owner') {
      await Promise.all([
        sendAdminSystemMessage(
          booking.owner,
          `Dispute Resolved ✓: Escrow of ${amountText} for "${gearTitle}" has been released to your account by RentEdge Admin.${noteSuffix}`,
          req.admin.id
        ),
        sendAdminSystemMessage(
          booking.renter,
          `Dispute Update: Your dispute for "${gearTitle}" (${amountText}) was reviewed by RentEdge Admin and escrow was released to the owner.${noteSuffix}`,
          req.admin.id
        )
      ]);
    } else {
      await Promise.all([
        sendAdminSystemMessage(
          booking.renter,
          `Dispute Resolved ✓: Your booking for "${gearTitle}" was cancelled and ${amountText} has been refunded by RentEdge Admin.${noteSuffix}`,
          req.admin.id
        ),
        sendAdminSystemMessage(
          booking.owner,
          `Dispute Update: The dispute for "${gearTitle}" (${amountText}) was reviewed by RentEdge Admin and refunded to the renter.${noteSuffix}`,
          req.admin.id
        )
      ]);
    }

    res.json({ message: `Dispute resolved with action: ${action}`, booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/admin/reviews', requireAdmin, async (req, res) => {
  try {
    const { filter, page, limit } = req.query;
    const query = {};
    if (filter === 'published') query.isPublished = true;
    else if (filter === 'hidden') query.isPublished = false;
    else if (filter === 'low_rating') query.overallRating = { $lte: 2 };

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
      const skip = (pageNum - 1) * limitNum;

      const [items, total] = await Promise.all([
        Review.find(query)
          .populate('reviewer', 'firstName middleName lastName username email')
          .populate('reviewee', 'firstName middleName lastName username email')
          .populate('equipment', 'title category')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Review.countDocuments(query)
      ]);

      return res.json({
        items,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      });
    }

    const reviews = await Review.find(query)
      .populate('reviewer', 'firstName middleName lastName username email')
      .populate('reviewee', 'firstName middleName lastName username email')
      .populate('equipment', 'title category')
      .sort({ createdAt: -1 })
      .lean();
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/admin/reviews/:id/visibility', requireAdmin, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });

    review.isPublished = !review.isPublished;
    await review.save();

    // Recalculate reviewee's avgRating
    const pubUserReviews = await Review.find({ reviewee: review.reviewee, isPublished: true }).select('overallRating');
    const newUserAvg = pubUserReviews.length > 0
      ? Number((pubUserReviews.reduce((s, r) => s + (r.overallRating || 0), 0) / pubUserReviews.length).toFixed(1))
      : 0;
    await User.findByIdAndUpdate(review.reviewee, { avgRating: newUserAvg });

    // Recalculate equipment rating if applicable
    if (review.equipment) {
      const eqReviews = await Review.find({ equipment: review.equipment, isPublished: true }).select('overallRating');
      const eqAvg = eqReviews.length > 0
        ? Number((eqReviews.reduce((s, r) => s + (r.overallRating || 0), 0) / eqReviews.length).toFixed(1))
        : 0;
      await Equipment.findByIdAndUpdate(review.equipment, {
        rating: eqAvg || 4.9,
        totalReviews: eqReviews.length
      });
    }

    res.json({
      message: review.isPublished ? 'Review restored to public.' : 'Review hidden from public.',
      isPublished: review.isPublished,
      review
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// USER SEARCH FOR DIRECT MESSAGING (EXACT COMPLETE @USERNAME ONLY)
app.get('/api/users/search', async (req, res) => {
  try {
    const excludeUserId = req.query.excludeUserId || '';
    const cleanQ = normalizeUsername(req.query.q || '');

    // Only match when a valid, complete @username is provided
    if (!cleanQ || !USERNAME_REGEX.test(cleanQ)) {
      return res.json([]);
    }

    const query = {
      username: cleanQ,
      role: { $ne: 'admin' },
      isSuspended: { $ne: true }
    };
    if (excludeUserId) {
      query._id = { $ne: excludeUserId };
    }

    const user = await User.findOne(query)
      .select('firstName middleName lastName username avatar isVerified');

    res.json(user ? [user] : []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADMIN SUPPORT INBOX ENDPOINTS
app.get('/api/admin/messages', requireAdmin, async (req, res) => {
  try {
    const adminId = req.admin.id;
    const messages = await Message.find({
      $or: [{ sender: adminId }, { recipient: adminId }]
    })
      .populate('sender', 'firstName middleName lastName username email avatar role isVerified isSuspended')
      .populate('recipient', 'firstName middleName lastName username email avatar role isVerified isSuspended')
      .populate('equipment', 'title dailyRate images')
      .sort({ createdAt: 1 });

    const unreadCount = messages.filter(
      (m) => String(m.recipient?._id || m.recipient) === String(adminId) && !m.read
    ).length;

    res.json({ adminId, unreadCount, messages });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/admin/messages', requireAdmin, async (req, res) => {
  try {
    const adminId = req.admin.id;
    const { recipientId, text } = req.body;
    const messageText = String(text || '').trim();

    if (!recipientId) {
      return res.status(400).json({ message: 'Recipient user is required.' });
    }
    if (String(recipientId) === String(adminId)) {
      return res.status(400).json({ message: 'Cannot send a message to yourself.' });
    }
    if (!messageText) {
      return res.status(400).json({ message: 'Message text cannot be empty.' });
    }

    const message = await Message.create({
      sender: adminId,
      recipient: recipientId,
      text: messageText,
      read: false
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'firstName middleName lastName username email avatar role isVerified isSuspended')
      .populate('recipient', 'firstName middleName lastName username email avatar role isVerified isSuspended')
      .populate('equipment', 'title dailyRate images');

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/admin/messages/read/:userId', requireAdmin, async (req, res) => {
  try {
    const adminId = req.admin.id;
    const result = await Message.updateMany(
      { sender: req.params.userId, recipient: adminId, read: false },
      { $set: { read: true } }
    );
    res.json({ modifiedCount: result.modifiedCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// MESSAGING ENDPOINTS
app.get('/api/messages/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const messages = await Message.find({
      $or: [{ sender: userId }, { recipient: userId }]
    })
      .populate('sender', 'firstName middleName lastName username email avatar role isVerified')
      .populate('recipient', 'firstName middleName lastName username email avatar role isVerified')
      .populate('equipment', 'title dailyRate images')
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/messages/unread/:userId', async (req, res) => {
  try {
    const unreadCount = await Message.countDocuments({
      recipient: req.params.userId,
      read: false
    });
    res.json({ unreadCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/messages/read/:senderId/:recipientId', async (req, res) => {
  try {
    const { senderId, recipientId } = req.params;
    const result = await Message.updateMany(
      { sender: senderId, recipient: recipientId, read: false },
      { $set: { read: true } }
    );
    res.json({ modifiedCount: result.modifiedCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/messages/thread/:user1Id/:user2Id', async (req, res) => {
  try {
    const { user1Id, user2Id } = req.params;
    const messages = await Message.find({
      $or: [
        { sender: user1Id, recipient: user2Id },
        { sender: user2Id, recipient: user1Id }
      ]
    })
      .populate('sender', 'firstName middleName lastName username email avatar role isVerified')
      .populate('recipient', 'firstName middleName lastName username email avatar role isVerified')
      .populate('equipment', 'title dailyRate images')
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/messages', async (req, res) => {
  try {
    const { sender, recipient, equipment, text, content } = req.body;
    const messageText = (text || content || '').trim();

    if (!sender || !recipient) {
      return res.status(400).json({ message: 'Sender and recipient are required.' });
    }
    if (String(sender) === String(recipient)) {
      return res.status(400).json({ message: 'You cannot send a message to yourself.' });
    }
    if (!messageText) {
      return res.status(400).json({ message: 'Message text cannot be empty.' });
    }

    const recipientUser = await User.findById(recipient).select('role');
    if (recipientUser?.role === 'admin') {
      return res.status(403).json({
        message: 'RentEdge Official is an announcement-only channel and does not accept replies.'
      });
    }

    const payload = {
      sender,
      recipient,
      text: messageText,
      read: false
    };
    if (equipment) {
      payload.equipment = equipment;
    }

    const message = await Message.create(payload);
    const populated = await Message.findById(message._id)
      .populate('sender', 'firstName middleName lastName username email avatar role isVerified')
      .populate('recipient', 'firstName middleName lastName username email avatar role isVerified')
      .populate('equipment', 'title dailyRate images');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// HEALTH CHECK
app.get('/api/health', (req, res) => {
  const dbStates = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  res.json({
    status: 'OK',
    app: 'RentEdge API Gateway',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date()
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[RentEdge Server Running]: http://localhost:${PORT}`);
});
