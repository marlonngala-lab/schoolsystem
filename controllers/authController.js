const User = require('../models/User');
const Student = require('../models/Student');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');

// Generate JWT token
const sendTokenResponse = (user, res, redirectUrl) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

  const options = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    httpOnly: true,
  };

  res.cookie('token', token, options);

  if (redirectUrl) {
    return res.redirect(redirectUrl);
  }
  return token;
};

// @desc    Login user (any role)
// @route   POST /auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      return res.render('login', { error: 'Please provide email and password', email: '' });
    }
    const user = await User.findOne({ email });
    if (!user) {
      console.log(`Login failed: user ${email} not found`);
      return res.render('login', { error: 'Invalid credentials', email });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    console.log(`Login attempt for ${email}: password match = ${isMatch}`);
    if (!isMatch) {
      return res.render('login', { error: 'Invalid credentials', email });
    }
    if (!user.isActive) {
      return res.render('login', { error: 'Account deactivated. Contact admin.', email });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });

    let redirectUrl = '/dashboard';
    if (user.role === 'superadmin') redirectUrl = '/superadmin/dashboard';
    else if (user.role === 'admin') redirectUrl = '/admin/dashboard';
    else if (user.role === 'teacher') redirectUrl = '/teacher/dashboard';
    else if (user.role === 'parent') redirectUrl = '/parent/dashboard';

    res.redirect(redirectUrl);
  } catch (err) {
    console.error(err);
    res.render('login', { error: 'Server error', email: req.body.email });
  }
};

// @desc    Logout user
// @route   GET /auth/logout
exports.logout = (req, res) => {
  res.clearCookie('token');
  req.session.destroy();
  res.redirect('/');   // ← redirect to landing page instead of login
};

// @desc    Parent registration (only parents can register themselves)
// @route   POST /auth/register/parent
exports.registerParent = async (req, res) => {
  const { fullName, email, phone, password, confirmPassword } = req.body;

  if (password !== confirmPassword) {
    return res.render('register', { error: 'Passwords do not match', fullName, email, phone });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.render('register', { error: 'Email already registered', fullName, email, phone });
    }

    const parent = await User.create({
      fullName,
      email,
      password,
      phone: phone || '',
      role: 'parent',
      isActive: true,
    });

    // Auto login after registration
    sendTokenResponse(parent, res, '/parent/dashboard');
  } catch (err) {
    console.error(err);
    res.render('register', { error: 'Registration failed. Please try again.', fullName, email, phone });
  }
};

// @desc    Forgot password - send reset token email
// @route   POST /auth/forgot-password
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.render('forgot-password', { error: 'No user with that email address' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    // Create reset URL
    const resetUrl = `${req.protocol}://${req.get('host')}/auth/reset-password/${resetToken}`;

    const html = `
      <h3>Password Reset Request</h3>
      <p>You requested a password reset. Click the link below (valid for 10 minutes):</p>
      <a href="${resetUrl}">${resetUrl}</a>
      <p>If you did not request this, ignore this email.</p>
    `;

    await sendEmail({
      email: user.email,
      subject: 'Password Reset',
      html,
    });

    res.render('forgot-password', { success: 'Reset email sent. Check your inbox.' });
  } catch (err) {
    console.error(err);
    res.render('forgot-password', { error: 'Error sending email. Try again later.' });
  }
};

// @desc    Show reset password form
// @route   GET /auth/reset-password/:token
exports.showResetForm = async (req, res) => {
  const resetToken = req.params.token;
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  const user = await User.findOne({
    resetToken: hashedToken,
    resetExpires: { $gt: Date.now() },
  });

  if (!user) {
    return res.render('reset-password', { error: 'Invalid or expired token', token: null });
  }

  res.render('reset-password', { token: resetToken, error: null });
};

// @desc    Reset password
// @route   POST /auth/reset-password/:token
exports.resetPassword = async (req, res) => {
  const resetToken = req.params.token;
  const { password, confirmPassword } = req.body;

  if (password !== confirmPassword) {
    return res.render('reset-password', { error: 'Passwords do not match', token: resetToken });
  }

  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  const user = await User.findOne({
    resetToken: hashedToken,
    resetExpires: { $gt: Date.now() },
  });

  if (!user) {
    return res.render('reset-password', { error: 'Invalid or expired token', token: null });
  }

  user.password = password;
  user.resetToken = undefined;
  user.resetExpires = undefined;
  await user.save();

  res.redirect('/login?msg=Password reset successful. Please log in.');
};