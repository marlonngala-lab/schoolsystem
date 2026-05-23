const Student = require('../models/Student');
const User = require('../models/User');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Term = require('../models/Term');
const Result = require('../models/Result');
const bcrypt = require('bcryptjs');
const ExcelJS = require('exceljs');

// ========== DASHBOARD ==========
exports.dashboard = async (req, res) => {
  try {
    const schoolId = req.user.schoolId;
    const students = await Student.find({ schoolId });
    const teachers = await User.find({ role: 'teacher', schoolId });
    const classes = await Class.find({ schoolId });
    const terms = await Term.find({ schoolId });
    res.render('admin/dashboard', { user: req.user, students, teachers, classes, terms });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// ========== STUDENTS ==========
exports.getStudents = async (req, res) => {
  try {
    const students = await Student.find({ schoolId: req.user.schoolId }).populate('classId');
    const classes = await Class.find({ schoolId: req.user.schoolId });
    res.render('admin/students', { students, classes, user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.createStudent = async (req, res) => {
  try {
    const { name, classId, gender } = req.body;
    const year = new Date().getFullYear();

    // Find the highest student number for this school and year
    const lastStudent = await Student.findOne({
      schoolId: req.user.schoolId,
      studentNumber: { $regex: `^${year}` }
    }).sort({ studentNumber: -1 });

    let lastNum = 0;
    if (lastStudent && lastStudent.studentNumber) {
      const lastDigits = lastStudent.studentNumber.slice(-4);
      lastNum = parseInt(lastDigits, 10) || 0;
    }
    const newNum = (lastNum + 1).toString().padStart(4, '0');
    const studentNumber = `${year}${newNum}`;
    const accessCode = Math.floor(100000 + Math.random() * 900000).toString();

    await Student.create({
      name,
      studentNumber,
      classId,
      schoolId: req.user.schoolId,
      accessCode,
      gender: gender || 'Not specified'
    });

    res.redirect('/admin/students');
  } catch (err) {
    console.error(err);
    if (err.code === 11000) {
      // Duplicate key – fallback to a random number
      const fallbackNumber = `${year}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
      const accessCode = Math.floor(100000 + Math.random() * 900000).toString();
      await Student.create({
        name,
        studentNumber: fallbackNumber,
        classId,
        schoolId: req.user.schoolId,
        accessCode,
        gender: req.body.gender || 'Not specified'
      });
      return res.redirect('/admin/students');
    }
    res.status(500).send('Server error: ' + err.message);
  }
};

exports.editStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id).populate('classId');
    const classes = await Class.find({ schoolId: req.user.schoolId });
    res.render('admin/edit-student', { student, classes, user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.updateStudent = async (req, res) => {
  try {
    const { name, classId, gender } = req.body;
    await Student.findByIdAndUpdate(req.params.id, { name, classId, gender });
    res.redirect('/admin/students');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.deleteStudent = async (req, res) => {
  try {
    await Student.findByIdAndDelete(req.params.id);
    res.redirect('/admin/students');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// ========== TEACHERS ==========
exports.getTeachers = async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher', schoolId: req.user.schoolId }).populate('teacherClass');
    const classes = await Class.find({ schoolId: req.user.schoolId });
    res.render('admin/teachers', { teachers, classes, user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.createTeacher = async (req, res) => {
  try {
    let { fullName, email, phone, teacherClass } = req.body;
    if (teacherClass === "") teacherClass = null;   // ✅ fix for empty string
    const plainPassword = Math.random().toString(36).slice(-8);
    const hashed = await bcrypt.hash(plainPassword, 10);
    await User.create({
      fullName, email, password: hashed, plainPassword,
      role: 'teacher', phone, teacherClass, schoolId: req.user.schoolId, isActive: true
    });
    res.redirect('/admin/teachers');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.resetTeacherPassword = async (req, res) => {
  try {
    const newPassword = '12345';   // default password
    const hashed = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(req.params.id, {
      password: hashed,
      plainPassword: newPassword
    });
    console.log(`Teacher password reset to 12345 for user ID ${req.params.id}`);
    res.redirect('/admin/teachers');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.deleteTeacher = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.redirect('/admin/teachers');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.editTeacher = async (req, res) => {
  try {
    const teacher = await User.findById(req.params.id);
    const classes = await Class.find({ schoolId: req.user.schoolId });
    res.render('admin/edit-teacher', { teacher, classes, user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.updateTeacher = async (req, res) => {
  try {
    const { fullName, email, phone, teacherClass } = req.body;
    const updateData = { fullName, email, phone };
    if (teacherClass === "") updateData.teacherClass = null;
    else updateData.teacherClass = teacherClass;
    await User.findByIdAndUpdate(req.params.id, updateData);
    res.redirect('/admin/teachers');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// ========== PARENT MANAGEMENT ==========
exports.getParents = async (req, res) => {
  try {
    const parents = await User.find({ role: 'parent', schoolId: req.user.schoolId });
    const parentsWithChildren = [];
    for (let parent of parents) {
      const children = await Student.find({ parentIds: parent._id });
      parentsWithChildren.push({ parent, children });
    }
    const allStudents = await Student.find({ schoolId: req.user.schoolId });
    res.render('admin/parents', {
      parents: parentsWithChildren,
      students: allStudents,
      user: req.user,
      error: req.query.error || null,
      success: req.query.success || null
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.createParent = async (req, res) => {
  try {
    const { fullName, email, phone, password, studentId } = req.body;
    
    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      // Redirect back with error message (you can use flash or query param)
      return res.redirect('/admin/parents?error=Email already exists');
    }
    
    let finalPassword = password;
    let isAutoGenerated = false;
    if (!finalPassword || finalPassword.trim() === '') {
      finalPassword = Math.random().toString(36).slice(-8);
      isAutoGenerated = true;
    }
    const hashed = await bcrypt.hash(finalPassword, 10);
    const parent = await User.create({
      fullName,
      email,
      password: hashed,
      plainPassword: finalPassword,
      role: 'parent',
      phone,
      schoolId: req.user.schoolId,
      isActive: true
    });
    if (studentId) {
      await Student.findByIdAndUpdate(studentId, { $addToSet: { parentIds: parent._id } });
    }
    console.log(`Parent created: ${email} / Password: ${finalPassword} ${isAutoGenerated ? '(auto)' : ''}`);
    res.redirect('/admin/parents?success=Parent created successfully');
  } catch (err) {
    console.error(err);
    // Handle other errors (like database issues)
    if (err.code === 11000) {
      return res.redirect('/admin/parents?error=Duplicate email');
    }
    res.redirect('/admin/parents?error=Server error, try again');
  }
};

exports.linkChildToParent = async (req, res) => {
  try {
    const { parentId, studentId } = req.body;
    await Student.findByIdAndUpdate(studentId, { $addToSet: { parentIds: parentId } });
    res.redirect('/admin/parents');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.unlinkChild = async (req, res) => {
  try {
    const { parentId, studentId } = req.body;
    await Student.findByIdAndUpdate(studentId, { $pull: { parentIds: parentId } });
    res.redirect('/admin/parents');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.resetParentPassword = async (req, res) => {
  try {
    const newPassword = '12345';   // default
    const hashed = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(req.params.id, {
      password: hashed,
      plainPassword: newPassword
    });
    console.log(`Parent password reset to 12345 for user ${req.params.id}`);
    res.redirect('/admin/parents');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.deleteParent = async (req, res) => {
  try {
    const parent = await User.findById(req.params.id);
    await Student.updateMany({ parentIds: parent._id }, { $pull: { parentIds: parent._id } });
    await User.findByIdAndDelete(req.params.id);
    res.redirect('/admin/parents');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// ========== CLASSES (FULL CODE WITH FIX) ==========
exports.getClasses = async (req, res) => {
  try {
    const classes = await Class.find({ schoolId: req.user.schoolId })
      .populate('teacherId')
      .populate('subjects');
    const teachers = await User.find({ role: 'teacher', schoolId: req.user.schoolId });
    const subjects = await Subject.find();
    res.render('admin/classes', { classes, teachers, subjects, user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.createClass = async (req, res) => {
  try {
    let { name, teacherId, subjects } = req.body;
    // ✅ Fix: empty string to null for optional ObjectId
    if (teacherId === "") teacherId = null;
    // Ensure subjects is an array
    if (subjects && !Array.isArray(subjects)) subjects = [subjects];
    await Class.create({
      name,
      schoolId: req.user.schoolId,
      teacherId,
      subjects: subjects || []
    });
    res.redirect('/admin/classes');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.deleteClass = async (req, res) => {
  try {
    await Class.findByIdAndDelete(req.params.id);
    res.redirect('/admin/classes');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// ========== EDIT CLASS ==========
exports.editClass = async (req, res) => {
  try {
    const classId = req.params.id;
    const singleClass = await Class.findById(classId).populate('teacherId subjects');
    const teachers = await User.find({ role: 'teacher', schoolId: req.user.schoolId });
    const subjects = await Subject.find();
    res.render('admin/edit-class', { class: singleClass, teachers, subjects, user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.updateClass = async (req, res) => {
  try {
    const classId = req.params.id;
    let { name, teacherId, subjects } = req.body;
    if (teacherId === "") teacherId = null;
    if (subjects && !Array.isArray(subjects)) subjects = [subjects];
    await Class.findByIdAndUpdate(classId, { name, teacherId, subjects });
    res.redirect('/admin/classes');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// ========== SUBJECTS ==========
exports.getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find();
    res.render('admin/subjects', { subjects, user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.createSubject = async (req, res) => {
  try {
    const { name, code, maxMarks } = req.body;
    await Subject.create({ name, code, maxMarks });
    res.redirect('/admin/subjects');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.deleteSubject = async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    res.redirect('/admin/subjects');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// ========== TERMS ==========
exports.getTerms = async (req, res) => {
  try {
    const terms = await Term.find({ schoolId: req.user.schoolId });
    res.render('admin/terms', { terms, user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.createTerm = async (req, res) => {
  try {
    const { name, startDate, endDate, isPublished } = req.body;
    await Term.create({
      name, startDate, endDate, isPublished: isPublished === 'on',
      schoolId: req.user.schoolId
    });
    res.redirect('/admin/terms');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.togglePublish = async (req, res) => {
  try {
    const term = await Term.findById(req.params.id);
    term.isPublished = !term.isPublished;
    await term.save();
    res.redirect('/admin/terms');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.deleteTerm = async (req, res) => {
  try {
    await Term.findByIdAndDelete(req.params.id);
    res.redirect('/admin/terms');
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// ========== RESULTS ENTRY ==========
exports.enterResults = async (req, res) => {
  try {
    const { classId, termId, subjectId } = req.query;
    let students = [], marks = [];
    if (classId && termId && subjectId) {
      students = await Student.find({ classId, schoolId: req.user.schoolId });
      marks = await Result.find({ termId, subjectId }).populate('studentId');
    }
    const classes = await Class.find({ schoolId: req.user.schoolId });
    const terms = await Term.find({ schoolId: req.user.schoolId });
    const subjects = await Subject.find();
    res.render('admin/results-entry', {
      students, marks, classId, termId, subjectId,
      classes, terms, subjects, user: req.user
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.saveResults = async (req, res) => {
  try {
    const { classId, termId, subjectId, marks, remarks } = req.body;
    const students = await Student.find({ classId, schoolId: req.user.schoolId });
    for (let i = 0; i < students.length; i++) {
      await Result.deleteMany({ studentId: students[i]._id, termId, subjectId });
      if (marks[i] !== undefined && marks[i] !== '') {
        await Result.create({
          studentId: students[i]._id,
          termId,
          subjectId,
          marksObtained: parseFloat(marks[i]),
          remarks: remarks ? remarks[i] : ''
        });
      }
    }
    res.redirect(`/admin/results-entry?classId=${classId}&termId=${termId}&subjectId=${subjectId}`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// ========== RESULTS ANALYSIS & DOWNLOAD ==========
exports.resultsAnalysis = async (req, res) => {
  try {
    const { termId, classId } = req.query;
    let analysis = [];
    if (termId && classId) {
      const students = await Student.find({ classId, schoolId: req.user.schoolId });
      const subjects = await Subject.find();
      for (let student of students) {
        let total = 0, maxTotal = 0;
        let studentMarks = [];
        for (let sub of subjects) {
          const result = await Result.findOne({ studentId: student._id, termId, subjectId: sub._id });
          const obtained = result ? result.marksObtained : 0;
          studentMarks.push({ subject: sub.name, obtained, max: sub.maxMarks });
          total += obtained;
          maxTotal += sub.maxMarks;
        }
        const percentage = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
        let grade = 'F';
        if (percentage >= 80) grade = 'A';
        else if (percentage >= 60) grade = 'B';
        else if (percentage >= 40) grade = 'C';
        analysis.push({
          student: student.name, rollNo: student.rollNo, marks: studentMarks,
          total, percentage, grade
        });
      }
      analysis.sort((a,b) => b.percentage - a.percentage);
    }
    const classes = await Class.find({ schoolId: req.user.schoolId });
    const terms = await Term.find({ schoolId: req.user.schoolId });
    res.render('admin/results-analysis', { analysis, classId, termId, classes, terms, user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.downloadExcel = async (req, res) => {
  try {
    const { termId, classId } = req.query;
    const students = await Student.find({ classId, schoolId: req.user.schoolId });
    const subjects = await Subject.find();

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Results');

    // Header
    const headerRow = ['Student Name', 'Roll No'];
    subjects.forEach(sub => headerRow.push(sub.name));
    worksheet.addRow(headerRow);
    worksheet.getRow(1).font = { bold: true };

    // Data rows
    for (let student of students) {
      const row = [student.name, student.rollNo];
      for (let sub of subjects) {
        const result = await Result.findOne({ studentId: student._id, termId, subjectId: sub._id });
        row.push(result ? result.marksObtained : '');
      }
      worksheet.addRow(row);
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=results_term_${termId}_class_${classId}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).send('Error generating Excel file');
  }
};