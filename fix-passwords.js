require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const fixPasswords = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const admins = await User.find({ role: 'admin' });
  for (let admin of admins) {
    const newPlainPassword = 'admin123';  // temporary known password
    admin.password = newPlainPassword;
    admin.plainPassword = newPlainPassword;
    await admin.save();
    console.log(`✅ Fixed ${admin.email} -> password: admin123`);
  }
  console.log('All admin passwords reset to: admin123');
  process.exit();
};

fixPasswords();