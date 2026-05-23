const mongoose = require('mongoose');

const SchoolSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: String,
  phone: String,
  email: String,
  motto: { type: String, default: '' },
  logos: [String],
  leftLogo: { type: String, default: '' },
  rightLogo: { type: String, default: '' },
  slidingImages: [String],
  principalSignature: { type: String, default: '' },
  teacherSignature: { type: String, default: '' },
  gradingSystem: [{
    min: Number,
    max: Number,
    grade: String,
    remark: String
  }]
});

module.exports = mongoose.model('School', SchoolSchema);