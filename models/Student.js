const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  studentNumber: { type: String, unique: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School' },
  accessCode: { type: String, unique: true },
  parentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Not specified' }
});

module.exports = mongoose.model('Student', StudentSchema);