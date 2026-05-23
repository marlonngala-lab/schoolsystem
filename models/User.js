const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  plainPassword: { type: String, default: null },
  role: { type: String, enum: ['superadmin', 'admin', 'teacher', 'parent'], required: true },
  fullName: String,
  phone: String,
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School' },
  teacherClass: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  resetToken: String,
  resetExpires: Date,
  isActive: { type: Boolean, default: true }
});

// ✅ No `next` parameter – async function without `next`
UserSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

module.exports = mongoose.model('User', UserSchema);