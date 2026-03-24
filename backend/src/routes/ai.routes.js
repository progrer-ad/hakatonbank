const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.post('/suggest-category', verifyToken, aiController.getCategorySuggestion);

module.exports = router;
