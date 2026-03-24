const express = require('express');
const router = express.Router();
const auditController = require('../controllers/audit.controller');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

router.get('/logs', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), auditController.getAuditLogs);
router.get('/stats', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), auditController.getAuditStats);
router.get('/download-pdf', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), auditController.downloadAuditPDF);

module.exports = router;
