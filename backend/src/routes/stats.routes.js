const express = require('express');
const router = express.Router();
const statsController = require('../controllers/stats.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.get('/dashboard', verifyToken, statsController.getDashboardStats);

module.exports = router;
