const Class = require('../models/Class');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Term = require('../models/Term');
const Result = require('../models/Result');
const ExcelJS = require('exceljs');
const bcrypt = require('bcryptjs');

// Dashboard
exports.dashboard = async (req, res) => {
  const teacher = req.user;
  const assignedClass = await Class.findById(teacher.teacherClass).populate('subjects');
  const terms = await Term.find({ schoolId: teacher.schoolId });
  res.render('teacher/dashboard', { teacher, assignedClass, terms, user: teacher });
};

// Enter Results (GET)
exports.enterResults = async (req, res) => {
  const { termId, subjectId } = req.query;
  const teacher = req.user;
  const assignedClass = await Class.findById(teacher.teacherClass).populate('subjects');
  const students = await Student.find({ classId: teacher.teacherClass, schoolId: teacher.schoolId });
  let marks = [];
  if (termId && subjectId) {
    marks = await Result.find({ termId, subjectId }).populate('studentId');
  }
  const terms = await Term.find({ schoolId: teacher.schoolId });
  res.render('teacher/results-entry', {
    assignedClass, students, marks, termId, subjectId, terms, user: teacher
  });
};

// Save Results (POST)
exports.saveResults = async (req, res) => {
  const { termId, subjectId, marks, remarks } = req.body;
  const teacher = req.user;
  const students = await Student.find({ classId: teacher.teacherClass, schoolId: teacher.schoolId });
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
  res.redirect(`/teacher/results-entry?termId=${termId}&subjectId=${subjectId}`);
};

// Import Excel (GET form)
exports.importExcelForm = (req, res) => {
  const teacher = req.user;
  res.render('teacher/import-excel', { user: teacher });
};

// Import Excel (POST)
exports.importExcel = async (req, res) => {
  if (!req.file) return res.status(400).send('No file uploaded');
  const { termId, subjectId } = req.body;
  const teacher = req.user;
  const subject = await Subject.findById(subjectId);
  if (!subject) return res.status(400).send('Invalid subject');
  const students = await Student.find({ classId: teacher.teacherClass, schoolId: teacher.schoolId });

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(req.file.path);
  const worksheet = workbook.getWorksheet(1);
  const rows = worksheet.getRows();

  // Assume first row is headers, find column indices
  const headerRow = rows[0].values;
  const nameColIndex = headerRow.findIndex(h => h && h.toString().toLowerCase().includes('name'));
  const marksColIndex = headerRow.findIndex(h => h && h.toString().toLowerCase().includes('mark'));
  const remarksColIndex = headerRow.findIndex(h => h && h.toString().toLowerCase().includes('remark'));

  if (nameColIndex === -1 || marksColIndex === -1) {
    return res.status(400).send('Excel must have columns "Student Name" and "Marks"');
  }

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const studentName = row.getCell(nameColIndex).value;
    const marksObtained = parseFloat(row.getCell(marksColIndex).value);
    const remarks = remarksColIndex !== -1 ? row.getCell(remarksColIndex).value || '' : '';

    if (!studentName || isNaN(marksObtained)) continue;
    const student = students.find(s => s.name.toLowerCase() === studentName.toString().toLowerCase());
    if (student) {
      // Delete existing result for this student, term, subject
      await Result.deleteMany({ studentId: student._id, termId, subjectId: subject._id });
      await Result.create({
        studentId: student._id,
        termId,
        subjectId: subject._id,
        marksObtained,
        remarks: remarks.toString()
      });
    }
  }
  res.redirect('/teacher/results-entry');
};

// Download Excel template with student names for a specific subject and term
exports.downloadTemplate = async (req, res) => {
  const { termId, subjectId } = req.query;
  const teacher = req.user;
  const assignedClass = await Class.findById(teacher.teacherClass);
  const students = await Student.find({ classId: teacher.teacherClass, schoolId: teacher.schoolId });
  const subject = await Subject.findById(subjectId);
  
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Template');
  
  // Headers
  worksheet.addRow(['Student Name', 'Student Number', `Marks (${subject ? subject.name : 'Subject'})`, 'Remarks']);
  worksheet.getRow(1).font = { bold: true };
  
  // Fill student names
  students.forEach(s => {
    worksheet.addRow([s.name, s.studentNumber, '', '']);
  });
  
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=template_${subject ? subject.name : 'subject'}_term.xlsx`);
  await workbook.xlsx.write(res);
  res.end();
};

// Download analysis Excel
exports.downloadAnalysis = async (req, res) => {
  const { termId } = req.query;
  const teacher = req.user;
  const students = await Student.find({ classId: teacher.teacherClass, schoolId: teacher.schoolId });
  const subjects = await Subject.find();
  
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Analysis');
  
  // Header
  const headerRow = ['Rank', 'Student Name', 'Student Number'];
  subjects.forEach(sub => headerRow.push(sub.name));
  headerRow.push('Total', 'Percentage', 'Grade');
  worksheet.addRow(headerRow);
  worksheet.getRow(1).font = { bold: true };
  
  // Calculate data
  let analysis = [];
  for (let student of students) {
    let total = 0, maxTotal = 0;
    let marksRow = [];
    for (let sub of subjects) {
      const result = await Result.findOne({ studentId: student._id, termId, subjectId: sub._id });
      const obtained = result ? result.marksObtained : 0;
      marksRow.push(obtained);
      total += obtained;
      maxTotal += sub.maxMarks;
    }
    const percentage = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
    let grade = 'F';
    if (percentage >= 80) grade = 'A';
    else if (percentage >= 60) grade = 'B';
    else if (percentage >= 40) grade = 'C';
    analysis.push({ student, marksRow, total, percentage, grade });
  }
  analysis.sort((a,b) => b.percentage - a.percentage);
  
  // Write rows
  analysis.forEach((item, idx) => {
    const row = [idx+1, item.student.name, item.student.studentNumber, ...item.marksRow, item.total, item.percentage.toFixed(2), item.grade];
    worksheet.addRow(row);
  });
  
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=analysis_term_${termId}.xlsx`);
  await workbook.xlsx.write(res);
  res.end();
};

// View Results Analysis
exports.resultsAnalysis = async (req, res) => {
  const teacher = req.user;
  const assignedClass = await Class.findById(teacher.teacherClass);
  const students = await Student.find({ classId: teacher.teacherClass });
  const subjects = await Subject.find();
  const terms = await Term.find({ schoolId: teacher.schoolId });
  const { termId } = req.query;
  let analysis = [];
  if (termId) {
    for (let student of students) {
      let total = 0, maxTotal = 0;
      for (let sub of subjects) {
        const result = await Result.findOne({ studentId: student._id, termId, subjectId: sub._id });
        const obtained = result ? result.marksObtained : 0;
        total += obtained;
        maxTotal += sub.maxMarks;
      }
      const percentage = maxTotal ? (total / maxTotal) * 100 : 0;
      let grade = 'F';
      if (percentage >= 80) grade = 'A';
      else if (percentage >= 60) grade = 'B';
      else if (percentage >= 40) grade = 'C';
      analysis.push({ student: student.name, total, percentage, grade });
    }
    analysis.sort((a,b) => b.percentage - a.percentage);
  }
  res.render('teacher/analysis', { analysis, termId, terms, assignedClass, user: teacher });
};

// Download Excel template for a specific subject and term
exports.downloadTemplate = async (req, res) => {
  try {
    const { termId, subjectId } = req.query;
    const teacher = req.user;
    const assignedClass = await Class.findById(teacher.teacherClass);
    if (!assignedClass) return res.status(400).send('No class assigned');
    const students = await Student.find({ classId: teacher.teacherClass, schoolId: teacher.schoolId });
    const subject = await Subject.findById(subjectId);
    if (!subject) return res.status(400).send('Subject not found');

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');

    // Headers
    worksheet.addRow(['Student Name', 'Student Number', `Marks (Max: ${subject.maxMarks})`, 'Remarks']);
    worksheet.getRow(1).font = { bold: true };

    // Data rows
    for (let student of students) {
      worksheet.addRow([student.name, student.studentNumber, '', '']);
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=marks_template_${subject.name}_term${termId}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).send('Error generating template');
  }
};

// Download analysis as Excel
exports.downloadAnalysis = async (req, res) => {
  try {
    const { termId } = req.query;
    const teacher = req.user;
    const students = await Student.find({ classId: teacher.teacherClass, schoolId: teacher.schoolId });
    const subjects = await Subject.find();

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Analysis');

    // Header
    const headerRow = ['Student Name', 'Student Number'];
    subjects.forEach(s => headerRow.push(s.name));
    headerRow.push('Total Obtained', 'Total Max', 'Percentage', 'Grade');
    worksheet.addRow(headerRow);
    worksheet.getRow(1).font = { bold: true };

    // Data rows
    for (let student of students) {
      const row = [student.name, student.studentNumber];
      let totalObtained = 0, totalMax = 0;
      for (let sub of subjects) {
        const result = await Result.findOne({ studentId: student._id, termId, subjectId: sub._id });
        const obtained = result ? result.marksObtained : 0;
        row.push(obtained);
        totalObtained += obtained;
        totalMax += sub.maxMarks;
      }
      const percentage = totalMax ? (totalObtained / totalMax) * 100 : 0;
      let grade = 'F';
      if (percentage >= 80) grade = 'A';
      else if (percentage >= 60) grade = 'B';
      else if (percentage >= 40) grade = 'C';
      row.push(totalObtained, totalMax, percentage.toFixed(2), grade);
      worksheet.addRow(row);
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=analysis_term_${termId}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).send('Error generating analysis');
  }
};