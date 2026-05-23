const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const parent = require('../controllers/parentController');

router.use(protect, authorize('parent'));

router.get('/dashboard', parent.dashboard);
router.get('/link-child', parent.linkChildForm);
router.post('/link-child', parent.linkChild);
router.get('/view-report', parent.viewReport);
router.get('/print-report', parent.printReport);

module.exports = router;