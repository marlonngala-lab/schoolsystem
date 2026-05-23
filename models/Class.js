const mongoose = require('mongoose');
const ClassSchema = new mongoose.Schema({
  name: String,          // e.g., "Grade 5A"
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School' },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // assigned teacher
  subjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }]
});
module.exports = mongoose.model('Class', ClassSchema);