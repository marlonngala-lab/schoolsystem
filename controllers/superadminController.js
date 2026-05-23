const School = require('../models/School');
const Event = require('../models/Event');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

// Dashboard
exports.dashboard = async (req, res) => {
  const schools = await School.find();
  const events = await Event.find().sort({ date: -1 }).limit(5);
  const schoolAdmins = await User.find({ role: 'admin' });
  res.render('superadmin/dashboard', { user: req.user, schools, events, schoolAdmins });
};

// Schools
exports.getSchools = async (req, res) => {
  const schools = await School.find();
  res.render('superadmin/schools', { schools, user: req.user });
};

exports.createSchool = async (req, res) => {
  const { name, address, phone, email, motto } = req.body;
  await School.create({ name, address, phone, email, motto, logos: [], slidingImages: [] });
  res.redirect('/superadmin/schools');
};

exports.updateSchool = async (req, res) => {
  const { id } = req.params;
  const { name, address, phone, email, motto } = req.body;
  await School.findByIdAndUpdate(id, { name, address, phone, email, motto });
  res.redirect('/superadmin/schools');
};

exports.deleteSchool = async (req, res) => {
  await School.findByIdAndDelete(req.params.id);
  res.redirect('/superadmin/schools');
};

exports.uploadLogo = async (req, res) => {
  const schoolId = req.params.id;
  const school = await School.findById(schoolId);
  if (req.file) {
    school.logos.push('/uploads/logos/' + req.file.filename);
    await school.save();
  }
  res.redirect('/superadmin/schools');
};

// Add to superadminController.js:
exports.updateSchoolLogos = async (req, res) => {
  try {
    const { schoolId, leftLogo, rightLogo } = req.body;
    await School.findByIdAndUpdate(schoolId, { leftLogo, rightLogo });
    res.redirect('/superadmin/schools');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.deleteSignature = async (req, res) => {
  try {
    const { schoolId, signatureType } = req.body;
    const school = await School.findById(schoolId);
    if (signatureType === 'principal') school.principalSignature = '';
    else if (signatureType === 'teacher') school.teacherSignature = '';
    await school.save();
    res.redirect('/superadmin/schools');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.uploadSlidingImage = async (req, res) => {
  const schoolId = req.params.id;
  const school = await School.findById(schoolId);
  if (req.file) {
    school.slidingImages.push('/uploads/schools/' + req.file.filename);
    await school.save();
  }
  res.redirect('/superadmin/schools');
};

exports.deleteImage = async (req, res) => {
  try {
    const { schoolId, imageType, imageUrl } = req.body;
    const school = await School.findById(schoolId);
    if (!school) return res.status(404).send('School not found');
    
    if (imageType === 'logo') {
      school.logos = school.logos.filter(img => img !== imageUrl);
    } else if (imageType === 'sliding') {
      school.slidingImages = school.slidingImages.filter(img => img !== imageUrl);
    }
    await school.save();
    
    // Optionally delete physical file
    const filePath = path.join(__dirname, '../public', imageUrl);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    
    res.redirect('/superadmin/schools');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// Landing page editor
exports.getLandingEditor = async (req, res) => {
  const school = await School.findOne();
  res.render('superadmin/landing-editor', { school, user: req.user });
};

exports.updateLandingInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, phone, email, motto } = req.body;
    await School.findByIdAndUpdate(id, { name, address, phone, email, motto });
    res.redirect('/superadmin/landing-editor');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// Events
exports.getEvents = async (req, res) => {
  const events = await Event.find().sort({ date: -1 });
  res.render('superadmin/events', { events, user: req.user });
};

exports.createEvent = async (req, res) => {
  const { title, description, date, type } = req.body;
  let imageUrl = '';
  if (req.file) imageUrl = '/uploads/events/' + req.file.filename;
  await Event.create({ title, description, date, type, imageUrl });
  res.redirect('/superadmin/events');
};

exports.deleteEvent = async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (event && event.imageUrl) {
    const filePath = path.join(__dirname, '../public', event.imageUrl);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  await Event.findByIdAndDelete(req.params.id);
  res.redirect('/superadmin/events');
};

// Grading
exports.getGrading = async (req, res) => {
  const school = await School.findOne();
  res.render('superadmin/grading', { grading: school?.gradingSystem || [], user: req.user });
};

exports.updateGrading = async (req, res) => {
  try {
    const { min, max, grade, remark } = req.body;
    const grading = [];
    if (min && Array.isArray(min)) {
      for (let i = 0; i < min.length; i++) {
        if (min[i] !== "" && max[i] !== "" && grade[i] !== "") {
          grading.push({
            min: parseFloat(min[i]),
            max: parseFloat(max[i]),
            grade: grade[i],
            remark: remark[i] || ""
          });
        }
      }
    }
    const school = await School.findOne();
    if (!school) return res.status(404).send("No school found.");
    school.gradingSystem = grading;
    await school.save();
    res.redirect('/superadmin/grading');
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error saving grading.");
  }
};

// School Admins
exports.getSchoolAdmins = async (req, res) => {
  const admins = await User.find({ role: 'admin' }).populate('schoolId');
  const schools = await School.find();
  const tempPassword = req.session.tempPassword || null;
  req.session.tempPassword = null; // clear after reading
  res.render('superadmin/school-admins', { 
    admins, 
    schools, 
    user: req.user,
    tempPassword 
  });
};

exports.createSchoolAdmin = async (req, res) => {
  const { email, fullName, phone, schoolId, password } = req.body;
  
  let finalPassword;
  if (password && password.trim() !== "") {
    finalPassword = password.trim();
  } else {
    finalPassword = Math.random().toString(36).slice(-8);
  }
  
  // ✅ Pass plain password – the pre‑save hook will hash it automatically
  await User.create({
    email,
    password: finalPassword,
    plainPassword: finalPassword,
    role: 'admin',
    fullName,
    phone,
    schoolId,
    isActive: true,
  });
  
  console.log(`✅ School admin created: ${email} / Password: ${finalPassword}`);
  res.redirect('/superadmin/school-admins');
};

exports.resetAdminPassword = async (req, res) => {
  const { id } = req.params;
  const newPassword = Math.random().toString(36).slice(-8);
  const user = await User.findById(id);
  user.password = newPassword;
  user.plainPassword = newPassword;
  await user.save();  // pre‑save hook will hash the password
  console.log(`🔑 Password reset for admin ${user.email}: new password = ${newPassword}`);
  res.redirect('/superadmin/school-admins');
};

exports.deleteSchoolAdmin = async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.redirect('/superadmin/school-admins');
};

// Upload principal signature
exports.uploadPrincipalSignature = async (req, res) => {
  try {
    const schoolId = req.params.id;
    const school = await School.findById(schoolId);
    if (req.file) {
      school.principalSignature = '/uploads/signatures/' + req.file.filename;
      await school.save();
    }
    res.redirect('/superadmin/schools');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// Upload teacher signature
exports.uploadTeacherSignature = async (req, res) => {
  try {
    const schoolId = req.params.id;
    const school = await School.findById(schoolId);
    if (req.file) {
      school.teacherSignature = '/uploads/signatures/' + req.file.filename;
      await school.save();
    }
    res.redirect('/superadmin/schools');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// Delete signature
exports.deleteSignature = async (req, res) => {
  try {
    const { schoolId, signatureType } = req.body;
    const school = await School.findById(schoolId);
    if (signatureType === 'principal') {
      school.principalSignature = '';
    } else if (signatureType === 'teacher') {
      school.teacherSignature = '';
    }
    await school.save();
    res.redirect('/superadmin/schools');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};