require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

const backfill = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const admins = await User.find({ role: 'admin', plainPassword: null });
  for (let admin of admins) {
    // We cannot recover the original plain password, so set a new random one
    const newPlain = Math.random().toString(36).slice(-8);
    admin.plainPassword = newPlain;
    admin.password = await bcrypt.hash(newPlain, 10);
    await admin.save();
    console.log(`Updated ${admin.email} -> new password: ${newPlain}`);
  }
  console.log('Backfill complete');
  process.exit();
};
backfill();