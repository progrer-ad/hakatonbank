const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employee.controller');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

router.get('/', verifyToken, employeeController.getAllEmployees);
router.get('/:id', verifyToken, employeeController.getEmployeeById);
router.post('/', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'), employeeController.createEmployee);
router.patch('/:id', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'), employeeController.updateEmployee);
router.delete('/:id', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), employeeController.deleteEmployee);

module.exports = router;
