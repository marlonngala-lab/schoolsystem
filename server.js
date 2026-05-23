require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ DB error:', err.message));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Session (memory store – works everywhere)
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback_secret',
  resave: false,
  saveUninitialized: false,
  store: new session.MemoryStore(),
  cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ==================== ROUTES ====================

// Landing page (public)
const landingRoutes = require('./routes/landing');
app.use('/', landingRoutes);

// Authentication
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);

// Super Admin
const superadminRoutes = require('./routes/superadmin');
app.use('/superadmin', superadminRoutes);

// School Admin – only one declaration
const adminRoutes = require('./routes/admin');
app.use('/admin', adminRoutes);

const teacherRoutes = require('./routes/teacher');
const parentRoutes = require('./routes/parent');
app.use('/teacher', teacherRoutes);
app.use('/parent', parentRoutes);

// (Optional: Teacher and parent routes can be added later)

// Catch-all 404 handler
app.use((req, res) => {
  res.status(404).render('error', { message: 'Page not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { message: 'Server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server on http://localhost:${PORT}`));