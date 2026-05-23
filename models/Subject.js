const mongoose = require('mongoose');
const SubjectSchema = new mongoose.Schema({
  name: String,
  code: String,
  maxMarks: Number
});
module.exports = mongoose.model('Subject', SubjectSchema);