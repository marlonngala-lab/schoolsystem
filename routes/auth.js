const express = require('express');
const router = express.Router();
const {
  login,
  logout,
  registerParent,
  forgotPassword,
  showResetForm,
  resetPassword,
} = require('../controllers/authController');

// Login & Logout
router.get('/login', (req, res) => {
  res.render('login', { error: req.query.msg || null, email: '' });
});
router.post('/login', login);
router.get('/logout', logout);

// Parent Registration
router.get('/register/parent', (req, res) => {
  res.render('register', { error: null, fullName: '', email: '', phone: '' });
});
router.post('/register/parent', registerParent);

// Forgot Password
router.get('/forgot-password', (req, res) => {
  res.render('forgot-password', { error: null, success: null });
});
router.post('/forgot-password', forgotPassword);

// Reset Password
router.get('/reset-password/:token', showResetForm);
router.post('/reset-password/:token', resetPassword);

module.exports = router;