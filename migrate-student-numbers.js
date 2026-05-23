require('dotenv').config();
const mongoose = require('mongoose');
const Student = require('./models/Student');

const migrate = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const students = await Student.find();
  let counter = 1;
  for (let s of students) {
    if (!s.studentNumber) {
      const year = new Date().getFullYear();
      const num = (counter++).toString().padStart(4, '0');
      s.studentNumber = `${year}${num}`;
      await s.save();
    }
  }
  console.log('Migration done');
  process.exit();
};
migrate();