const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');

const TOTAL_ACCOUNTS = 50;
const PASSWORD = 'Pass@1234';

const seedDummyUsers = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rentedge';
    await mongoose.connect(connStr);
    console.log('[Dummy Seed]: Connected to MongoDB');

    // Build the list of requested dummy emails: dummy1@gmail.com ... dummy50@gmail.com
    const emails = Array.from(
      { length: TOTAL_ACCOUNTS },
      (_, index) => `dummy${index + 1}@gmail.com`
    );

    // Never overwrite or wipe existing accounts - only add the missing ones.
    const existingUsers = await User.find({ email: { $in: emails } }).select('email');
    const existingEmails = new Set(existingUsers.map((user) => user.email));
    const emailsToCreate = emails.filter((email) => !existingEmails.has(email));

    if (emailsToCreate.length === 0) {
      console.log(`[Dummy Seed]: All ${TOTAL_ACCOUNTS} dummy accounts already exist. Nothing to do.`);
      await mongoose.disconnect();
      process.exit(0);
    }

    const passwordHashes = await Promise.all(
      emailsToCreate.map(() => bcrypt.hash(PASSWORD, 10))
    );

    const documents = emailsToCreate.map((email, index) => {
      const number = email.match(/\d+/)[0];
      return {
        firstName: 'Dummy',
        lastName: `User ${number}`,
        email,
        passwordHash: passwordHashes[index],
        phone: '+92 300 0000000',
        role: 'both',
        isVerified: true,
        escrowBalance: 0,
        totalEarned: 0,
        avgRating: 0,
        totalRentals: 0
      };
    });

    await User.insertMany(documents, { ordered: false });

    console.log(
      `[Dummy Seed]: Created ${documents.length} account(s). Already existed: ${existingEmails.size}.`
    );
    console.log(`[Dummy Seed]: Email pattern: dummy1@gmail.com ... dummy${TOTAL_ACCOUNTS}@gmail.com`);
    console.log(`[Dummy Seed]: Password for all accounts: ${PASSWORD}`);

    const total = await User.countDocuments({ email: { $in: emails } });
    console.log(`[Dummy Seed]: Verified ${total}/${TOTAL_ACCOUNTS} dummy accounts are in the database.`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('[Dummy Seed Error]:', error);
    process.exit(1);
  }
};

seedDummyUsers();
