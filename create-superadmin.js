require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const createSuperAdmin = async () => {
  try {
    // Check MONGO_URI
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is not defined in .env file');
    }
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ DB connected');

    // Delete existing
    await User.deleteOne({ email: 'marlonngala@gmail.com' });

    // Create superadmin (password will be hashed automatically by pre-save hook)
    const superAdmin = new User({
      email: 'marlonngala@gmail.com',
      password: 'admin123',   // plain text, model will hash it
      role: 'superadmin',
      fullName: 'Marlon Ngala',
      isActive: true,
    });
    await superAdmin.save();
    console.log('✅ Superadmin created successfully');
    console.log('Email: marlonngala@gmail.com');
    console.log('Password: admin123');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
};

createSuperAdmin();