const User = require('../models/User');
const Student = require('../models/Student');
const Term = require('../models/Term');
const Result = require('../models/Result');
const Subject = require('../models/Subject');
const School = require('../models/School');
const bcrypt = require('bcryptjs');

// Dashboard
exports.dashboard = async (req, res) => {
  try {
    const children = await Student.find({ parentIds: req.user._id }).populate('classId');
    const terms = await Term.find({ schoolId: req.user.schoolId, isPublished: true });
    res.render('parent/dashboard', { user: req.user, children, terms });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// Link child form
exports.linkChildForm = (req, res) => {
  res.render('parent/link-child', { user: req.user, error: null });
};

// Link child using access code
exports.linkChild = async (req, res) => {
  try {
    const { accessCode, relationship } = req.body;
    const student = await Student.findOne({ accessCode });
    if (!student) {
      return res.render('parent/link-child', { user: req.user, error: 'Invalid access code' });
    }
    if (student.parentIds.includes(req.user._id)) {
      return res.render('parent/link-child', { user: req.user, error: 'Child already linked' });
    }
    student.parentIds.push(req.user._id);
    await student.save();
    res.redirect('/parent/dashboard');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// View report card
exports.viewReport = async (req, res) => {
  try {
    const { studentId, termId } = req.query;
    if (!studentId || !termId) {
      return res.redirect('/parent/dashboard');
    }

    const student = await Student.findById(studentId).populate('classId');
    if (!student || !student.parentIds.includes(req.user._id)) {
      return res.status(403).send('Not your child');
    }

    const term = await Term.findById(termId);
    if (!term) return res.status(404).send('Term not found');

    const subjects = await Subject.find();
    const school = await School.findOne(); // fetch school for logos & name

    let results = [];
    let totalObtained = 0, totalMax = 0;

    for (let sub of subjects) {
      const result = await Result.findOne({ studentId, termId, subjectId: sub._id });
      const obtained = result ? result.marksObtained : 0;
      results.push({ subject: sub.name, obtained, max: sub.maxMarks });
      totalObtained += obtained;
      totalMax += sub.maxMarks;
    }

    const percentage = totalMax ? (totalObtained / totalMax) * 100 : 0;
    let grade = 'F';
    if (percentage >= 80) grade = 'A';
    else if (percentage >= 60) grade = 'B';
    else if (percentage >= 40) grade = 'C';

    res.render('parent/report-card', {
      user: req.user,
      student,
      term,
      results,
      totalObtained,
      totalMax,
      percentage,
      grade,
      school
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// Print report (same as view but auto-print)
exports.printReport = async (req, res) => {
  try {
    const { studentId, termId } = req.query;
    if (!studentId || !termId) return res.redirect('/parent/dashboard');

    const student = await Student.findById(studentId).populate('classId');
    if (!student || !student.parentIds.includes(req.user._id)) return res.status(403).send('Not your child');

    const term = await Term.findById(termId);
    const subjects = await Subject.find();
    const school = await School.findOne();

    let results = [], totalObtained = 0, totalMax = 0;
    for (let sub of subjects) {
      const result = await Result.findOne({ studentId, termId, subjectId: sub._id });
      const obtained = result ? result.marksObtained : 0;
      results.push({ subject: sub.name, obtained, max: sub.maxMarks });
      totalObtained += obtained;
      totalMax += sub.maxMarks;
    }
    const percentage = totalMax ? (totalObtained / totalMax) * 100 : 0;
    let grade = 'F';
    if (percentage >= 80) grade = 'A';
    else if (percentage >= 60) grade = 'B';
    else if (percentage >= 40) grade = 'C';

    res.render('parent/print-report', {
      student,
      term,
      results,
      totalObtained,
      totalMax,
      percentage,
      grade,
      school
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};