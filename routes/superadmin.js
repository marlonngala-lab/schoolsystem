const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const superadmin = require('../controllers/superadminController');

router.use(protect, authorize('superadmin'));

// ========== STATIC ROUTES FIRST (no :id parameter) ==========
router.get('/dashboard', superadmin.dashboard);
router.get('/schools', superadmin.getSchools);
router.post('/schools', superadmin.createSchool);
router.post('/schools/update-logos', superadmin.updateSchoolLogos);      // static before :id
router.post('/schools/delete-image', superadmin.deleteImage);            // static before :id
router.get('/landing-editor', superadmin.getLandingEditor);
router.post('/landing-editor/:id', superadmin.updateLandingInfo);
router.get('/events', superadmin.getEvents);
router.post('/events', upload.single('eventImage'), superadmin.createEvent);
router.post('/events/delete/:id', superadmin.deleteEvent);
router.get('/grading', superadmin.getGrading);
router.post('/grading', superadmin.updateGrading);
router.get('/school-admins', superadmin.getSchoolAdmins);
router.post('/school-admins', superadmin.createSchoolAdmin);
router.post('/school-admins/reset/:id', superadmin.resetAdminPassword);
router.post('/school-admins/delete/:id', superadmin.deleteSchoolAdmin);

// ========== DYNAMIC ROUTES WITH :id ==========
router.post('/schools/:id', superadmin.updateSchool);
router.post('/schools/delete/:id', superadmin.deleteSchool);
router.post('/schools/:id/logo', upload.single('logo'), superadmin.uploadLogo);
router.post('/schools/:id/sliding', upload.single('sliding'), superadmin.uploadSlidingImage);
// Signature uploads
router.post('/schools/:id/principal-signature', upload.single('signature'), superadmin.uploadPrincipalSignature);
router.post('/schools/:id/teacher-signature', upload.single('signature'), superadmin.uploadTeacherSignature);
router.post('/schools/delete-signature', superadmin.deleteSignature);

module.exports = router;