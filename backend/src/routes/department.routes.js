const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/department.controller');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

router.get('/', verifyToken, departmentController.getAllDepartments);
router.get('/:id', verifyToken, departmentController.getDepartmentById);
router.post('/', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), departmentController.createDepartment);
router.put('/:id', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), departmentController.updateDepartment);

module.exports = router;
