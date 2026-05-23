const mongoose = require('mongoose');
const TermSchema = new mongoose.Schema({
  name: String,
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School' },
  isPublished: { type: Boolean, default: false },
  startDate: Date,
  endDate: Date
});
module.exports = mongoose.model('Term', TermSchema);