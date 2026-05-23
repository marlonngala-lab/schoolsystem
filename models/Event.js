const mongoose = require('mongoose');
const EventSchema = new mongoose.Schema({
  title: String,
  description: String,
  date: Date,
  type: { type: String, enum: ['event', 'news', 'notification'] },
  imageUrl: String,
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School' }
});
module.exports = mongoose.model('Event', EventSchema);