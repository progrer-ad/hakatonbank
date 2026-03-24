const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

router.get('/', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), userController.getAllUsers);
router.get('/resources', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), userController.getAdminResources);
router.post('/', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), userController.createUser);
router.patch('/:id', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), userController.updateUser);
router.post('/:id/reset-password', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), userController.resetPassword);
router.delete('/:id', verifyToken, requireRole('SUPER_ADMIN'), userController.deleteUser);

module.exports = router;
