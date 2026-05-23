const mongoose = require('mongoose');
const User = require('../models/User');
const School = require('../models/School');
require('dotenv').config();

const seedSuperAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('DB connected');

    // Delete existing superadmin
    await User.deleteOne({ email: 'marlonngala@gmail.com' });

    // Create superadmin
    const superAdmin = await User.create({
      email: 'marlonngala@gmail.com',
      password: 'admin123',
      role: 'superadmin',
      fullName: 'Marlon Ngala',
      isActive: true,
    });

    // Create a default school (optional)
    const defaultSchool = await School.create({
      name: 'Demo International School',
      logos: ['/uploads/logo1.png', '/uploads/logo2.png'],
      slidingImages: [],
      address: '123 School Street',
      phone: '+123456789',
      email: 'info@demo.school',
      gradingSystem: [
        { min: 80, max: 100, grade: 'A', remark: 'Excellent' },
        { min: 60, max: 79, grade: 'B', remark: 'Good' },
        { min: 40, max: 59, grade: 'C', remark: 'Average' },
        { min: 0, max: 39, grade: 'F', remark: 'Fail' },
      ],
    });

    console.log('Superadmin created:', superAdmin.email);
    console.log('Default school created:', defaultSchool.name);
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedSuperAdmin();