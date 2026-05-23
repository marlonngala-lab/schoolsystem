const mongoose = require('mongoose');
const ResultSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
  termId: { type: mongoose.Schema.Types.ObjectId, ref: 'Term' },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  marksObtained: Number,
  remarks: String,
  teacherComment: String
});
module.exports = mongoose.model('Result', ResultSchema);