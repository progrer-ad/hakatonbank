const express = require('express');
const router = express.Router();
const assignmentController = require('../controllers/assignment.controller');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');

router.get('/', verifyToken, assignmentController.getAllActiveAssignments);
router.post('/', verifyToken, requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'), assignmentController.createAssignment);

module.exports = router;
