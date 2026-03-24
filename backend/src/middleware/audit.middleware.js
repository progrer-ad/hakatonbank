const { AuditLog } = require('../models');
const logger = require('../config/logger');

const auditLogger = (action, resource) => {
  return async (req, res, next) => {
    // We'll log AFTER the request finishes to ensure we don't block
    res.on('finish', async () => {
      // Only log if successful or if it's a critical failure we want to track
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          // Determine risk level based on action
          let risk_level = 'LOW';
          if (['DELETE', 'ROLE_CHANGE'].includes(action)) risk_level = 'HIGH';
          else if (['UPDATE', 'CREATE', 'ASSIGN'].includes(action)) risk_level = 'MEDIUM';

          await AuditLog.create({
            user_id: req.user ? req.user.id : null,
            action,
            resource,
            ip_address: req.ip,
            user_agent: req.get('User-Agent'),
            details: req.body ? JSON.stringify(req.body) : null,
            risk_level
          });
        } catch (error) {
          logger.error('Audit Log Error: %o', error);
        }
      }
    });
    next();
  };
};

module.exports = auditLogger;
