const express = require('express');
const router = express.Router();
const assetController = require('../controllers/asset.controller');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const auditLogger = require('../middleware/audit.middleware');

router.get('/', verifyToken, assetController.getAllAssets);
router.post('/', 
  verifyToken, 
  requireRole('ADMIN', 'SUPER_ADMIN'), 
  upload.single('image'), 
  auditLogger('CREATE', 'ASSET'),
  assetController.createAsset
);

router.get('/:id', verifyToken, assetController.getAssetById);

router.patch('/:id/status', 
  verifyToken, 
  requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'), 
  auditLogger('UPDATE_STATUS', 'ASSET'),
  assetController.updateAssetStatus
);

router.post('/:id/assign', 
  verifyToken, 
  requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'), 
  assetController.assignAsset
);

router.post('/:id/return', 
  verifyToken, 
  requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'), 
  assetController.returnAsset
);

router.delete('/:id', 
  verifyToken, 
  requireRole('ADMIN', 'SUPER_ADMIN'), 
  assetController.deleteAsset
);

router.put('/:id',
  verifyToken,
  requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
  upload.single('image'),
  assetController.updateAsset
);

router.get('/:id/history', verifyToken, assetController.getAssetHistory);
router.get('/:id/qr-pdf', verifyToken, assetController.downloadAssetQR);
router.get('/history/all', verifyToken, assetController.getAllHistory);
router.get('/verify/:token', assetController.verifyAssetByToken);

module.exports = router;
