const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const admin = require('../controllers/adminController');

// All admin routes require authentication and 'admin' role
router.use(protect, authorize('admin'));

// Dashboard
router.get('/dashboard', admin.dashboard);

// Students
router.get('/students', admin.getStudents);
router.post('/students', admin.createStudent);
router.post('/students/delete/:id', admin.deleteStudent);

// Teachers
router.get('/teachers', admin.getTeachers);
router.post('/teachers', admin.createTeacher);
router.post('/teachers/reset/:id', admin.resetTeacherPassword);
router.post('/teachers/delete/:id', admin.deleteTeacher);

// ==================== PARENT ROUTES ====================
router.get('/parents', admin.getParents);
router.post('/parents/create', admin.createParent);
router.post('/parents/link', admin.linkChildToParent);
router.post('/parents/unlink', admin.unlinkChild);
router.post('/parents/reset/:id', admin.resetParentPassword);
router.post('/parents/delete/:id', admin.deleteParent);

// Classes
router.get('/classes', admin.getClasses);
router.post('/classes', admin.createClass);
router.post('/classes/delete/:id', admin.deleteClass);

// Subjects
router.get('/subjects', admin.getSubjects);
router.post('/subjects', admin.createSubject);
router.post('/subjects/delete/:id', admin.deleteSubject);

// Terms
router.get('/terms', admin.getTerms);
router.post('/terms', admin.createTerm);
router.post('/terms/toggle/:id', admin.togglePublish);
router.post('/terms/delete/:id', admin.deleteTerm);

// Results Entry
router.get('/results-entry', admin.enterResults);
router.post('/results-entry', admin.saveResults);

// Results Analysis & Download
router.get('/results-analysis', admin.resultsAnalysis);
router.get('/download-results', admin.downloadExcel);

// Edit Student
router.get('/students/edit/:id', admin.editStudent);
router.post('/students/edit/:id', admin.updateStudent);

// Edit Teacher
router.get('/teachers/edit/:id', admin.editTeacher);
router.post('/teachers/edit/:id', admin.updateTeacher);

// Edit Class
router.get('/classes/edit/:id', admin.editClass);
router.post('/classes/edit/:id', admin.updateClass);

module.exports = router;