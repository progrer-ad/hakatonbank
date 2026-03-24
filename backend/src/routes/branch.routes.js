const express = require('express');
const router = express.Router();
const branchController = require('../controllers/branch.controller');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

router.get('/', verifyToken, branchController.getAllBranches);
router.get('/:id', verifyToken, branchController.getBranchById);
router.post('/', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), branchController.createBranch);
router.patch('/:id', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), branchController.updateBranch);
router.delete('/:id', verifyToken, requireRole('SUPER_ADMIN'), branchController.deleteBranch);

module.exports = router;
