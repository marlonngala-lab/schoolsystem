const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const teacher = require('../controllers/teacherController');

router.use(protect, authorize('teacher'));

router.get('/dashboard', teacher.dashboard);
router.get('/results-entry', teacher.enterResults);
router.post('/results-entry', teacher.saveResults);
router.get('/import-excel', teacher.importExcelForm);
router.post('/import-excel', upload.single('excelFile'), teacher.importExcel);
router.get('/download-template', teacher.downloadTemplate);   // ✅ new
router.get('/analysis', teacher.resultsAnalysis);
router.get('/download-analysis', teacher.downloadAnalysis);   // ✅ new

module.exports = router;