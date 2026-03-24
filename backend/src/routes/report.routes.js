const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

router.get('/export', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'), reportController.exportAssets);
router.get('/branch/:id', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'), reportController.exportBranchAssets);
router.get('/qr-bulk', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), reportController.generateBulkQR);

module.exports = router;
