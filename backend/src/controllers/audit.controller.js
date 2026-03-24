const { AuditLog, User, RefreshToken, sequelize } = require('../models');
const { Op } = require('sequelize');
const logger = require('../config/logger');
const PDFDocument = require('pdfkit');

const getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, user_id, action, resource, search, risk_level } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (user_id) where.user_id = user_id;
    if (action) where.action = action;
    if (resource) where.resource = resource;
    if (risk_level) where.risk_level = risk_level;
    if (search) {
      where[Op.or] = [
        { action: { [Op.like]: `%${search}%` } },
        { resource: { [Op.like]: `%${search}%` } },
        { ip_address: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows } = await AuditLog.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']],
      include: [{
        model: User,
        attributes: ['email', 'role']
      }]
    });

    res.json({
      total: count,
      pages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      logs: rows
    });
  } catch (error) {
    logger.error('Error fetching audit logs: %o', error);
    res.status(500).json({ message: 'Error fetching audit logs' });
  }
};

const getAuditStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // 1. Bugungi harakatlar
    const actionsToday = await AuditLog.count({
      where: { created_at: { [Op.gte]: today } }
    });
    
    const actionsYesterday = await AuditLog.count({
      where: { 
        created_at: { 
          [Op.gte]: yesterday,
          [Op.lt]: today
        } 
      }
    });

    const actionTrend = actionsYesterday === 0 ? '+100%' : `${(((actionsToday - actionsYesterday) / actionsYesterday) * 100).toFixed(1)}%`;

    // 2. Muvaffaqiyatsiz urinishlar
    const failedLogins = await AuditLog.count({
      where: {
        action: 'LOGIN_FAILURE',
        created_at: { [Op.gte]: today }
      }
    });

    // 3. Noodatiy faoliyat (Risk level HIGH)
    const anomalies = await AuditLog.count({
      where: {
        risk_level: 'HIGH',
        created_at: { [Op.gte]: today }
      }
    });

    // 4. Faol sessiyalar
    const activeSessions = await RefreshToken.count({
      where: {
        is_revoked: false,
        expires_at: { [Op.gt]: new Date() }
      }
    });

    res.json({
      actionsToday,
      actionTrend,
      failedLogins,
      anomalies,
      activeSessions
    });
  } catch (error) {
    logger.error('Error fetching audit stats: %o', error);
    res.status(500).json({ message: 'Error fetching audit stats' });
  }
};

const downloadAuditPDF = async (req, res) => {
  try {
    const logs = await AuditLog.findAll({
      limit: 100,
      order: [['created_at', 'DESC']],
      include: [User]
    });

    const doc = new PDFDocument({ margin: 30, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=audit-report.pdf');

    doc.pipe(res);

    // Header
    doc.fontSize(20).text('Audit Jurnali Hisoboti', { align: 'center' });
    doc.fontSize(10).text(`Yaratilgan vaqt: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown();

    // Table Header
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Vaqt', 30, doc.y, { width: 120, continued: true });
    doc.text('Foydalanuvchi', { width: 150, continued: true });
    doc.text('Amal', { width: 100, continued: true });
    doc.text('Resurs', { width: 100, continued: true });
    doc.text('Risk', { width: 50 });
    doc.moveDown(0.5);
    doc.font('Helvetica');

    // Logs
    logs.forEach(log => {
      if (doc.y > 750) doc.addPage();
      const userEmail = log.User?.email || 'Tizim';
      
      const startY = doc.y;
      doc.text(new Date(log.created_at).toLocaleString(), 30, startY, { width: 120 });
      doc.text(userEmail, 150, startY, { width: 150 });
      doc.text(log.action, 300, startY, { width: 100 });
      doc.text(log.resource, 400, startY, { width: 100 });
      doc.text(log.risk_level, 500, startY, { width: 50 });
      doc.moveDown();
    });

    doc.end();
  } catch (error) {
    logger.error('Error generating PDF: %o', error);
    res.status(500).json({ message: 'Error generating PDF' });
  }
};

module.exports = {
  getAuditLogs,
  getAuditStats,
  downloadAuditPDF
};
