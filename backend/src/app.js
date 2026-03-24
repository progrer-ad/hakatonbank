const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const passport = require('./config/passport');
const logger = require('./config/logger');
const authRoutes = require('./routes/auth.routes');
const assetRoutes = require('./routes/asset.routes');
const branchRoutes = require('./routes/branch.routes');
const departmentRoutes = require('./routes/department.routes');
const employeeRoutes = require('./routes/employee.routes');
const assignmentRoutes = require('./routes/assignment.routes');
const statsRoutes = require('./routes/stats.routes');
const reportRoutes = require('./routes/report.routes');
const userRoutes = require('./routes/user.routes');
const aiRoutes = require('./routes/ai.routes');
const auditRoutes = require('./routes/audit.routes');
const { apiRateLimiter } = require('./middleware/rateLimiter');
const { verifyToken, requireRole } = require('./middleware/auth.middleware');
require('dotenv').config();

const app = express();
const fs = require('fs');
const path = require('path');

app.use((req, res, next) => {
  try {
    fs.appendFileSync(path.join(__dirname, 'request_log.txt'), `${new Date().toISOString()} ${req.method} ${req.url}\n`);
  } catch (e) {}
  next();
});

// Middleware
app.use(helmet({
  contentSecurityPolicy: false, 
  crossOriginResourcePolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'app.antirisk.uz API is running' });
});

app.get('/api/test', (req, res) => {
  res.json({ message: 'Test OK' });
});

// Routes
app.use('/api', apiRateLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
const auditController = require('./controllers/audit.controller');
app.use('/api/audit/logs', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), auditController.getAuditLogs);
app.use('/api/audit/stats', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), auditController.getAuditStats);
app.use('/api/audit/download-pdf', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), auditController.downloadAuditPDF);
app.use('/api/ai', aiRoutes);

// Serve uploads and public files
const staticOptions = {
  setHeaders: (res) => {
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  }
};
app.use('/uploads', express.static('uploads', staticOptions));
app.use('/public', express.static('public', staticOptions));
app.use('/qr', express.static('public/qr', staticOptions)); // Fallback for legacy paths

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('GLOBAL ERROR:', err.stack); // Critical: Show in terminal
  logger.error(err.stack);
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: err.message, // Always show message for debugging
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

module.exports = app;
