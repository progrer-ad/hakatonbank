const logger = require('../config/logger');

const suggestCategory = async (name, description) => {
  try {
    // In a real app, calls Claude/OpenAI API
    // For now, let's use a simple rule-based mock
    const text = (name + ' ' + (description || '')).toLowerCase();
    
    if (text.includes('laptop') || text.includes('monitor') || text.includes('keyboard')) return 'IT';
    if (text.includes('router') || text.includes('switch') || text.includes('access point')) return 'NETWORK';
    if (text.includes('camera') || text.includes('biometric')) return 'SECURITY';
    if (text.includes('chair') || text.includes('table') || text.includes('desk')) return 'OFFICE';
    if (text.includes('server') || text.includes('storage') || text.includes('ups')) return 'SERVER';
    
    return 'OTHER';
  } catch (error) {
    logger.error('AI Suggestion Error: %o', error);
    return 'OTHER';
  }
};

const calculateRiskScore = (asset) => {
  let score = 0;
  const ageInYears = (new Date() - new Date(asset.purchase_date)) / (1000 * 60 * 60 * 24 * 365);
  
  if (ageInYears > 3) score += 30;
  if (ageInYears > 5) score += 40;
  
  // repairs would be factor if we had repair count
  // score += (asset.repair_count || 0) * 10;
  
  return Math.min(score, 100);
};

module.exports = { suggestCategory, calculateRiskScore };
