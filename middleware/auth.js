const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes – verify JWT token from cookie
exports.protect = async (req, res, next) => {
  let token;
  if (req.cookies.token) {
    token = req.cookies.token;
  }
  if (!token) {
    return res.redirect('/login?msg=Please log in');
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) {
      return res.redirect('/login?msg=User not found');
    }
    next();
  } catch (err) {
    return res.redirect('/login?msg=Invalid or expired session');
  }
};

// Role-based access control
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).render('error', { message: 'Access denied. You do not have permission.' });
    }
    next();
  };
};