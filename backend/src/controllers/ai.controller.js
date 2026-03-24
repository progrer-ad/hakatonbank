const aiService = require('../services/ai.service');
const logger = require('../config/logger');

const getCategorySuggestion = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });
    
    const category = await aiService.suggestCategory(name, description);
    res.json({ category });
  } catch (error) {
    logger.error('Error in AI category suggestion: %o', error);
    res.status(500).json({ message: 'Error in AI category suggestion' });
  }
};

module.exports = { getCategorySuggestion };
