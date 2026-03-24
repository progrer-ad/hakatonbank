const { Asset, AssetHistory, Employee, User, AssetAssignment, Department, Branch } = require('../models');
const { generateAssetQR } = require('../utils/qr');
const logger = require('../config/logger');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const getAllAssets = async (req, res) => {
  try {
    const { status, category, search, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    const where = {};
    if (status) where.status = status;
    if (category) where.category = category;
    
    // Fuzzy search placeholder (in a real app, use Op.like or full-text search)
    // if (search) { ... }

    const { count, rows } = await Asset.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    });

    res.json({
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      assets: rows
    });
  } catch (error) {
    logger.error('Error fetching assets: %o', error);
    res.status(500).json({ message: 'Error fetching assets' });
  }
};

const createAsset = async (req, res) => {
  try {
    const { name, category, serial_number, purchase_date, branch_id, department_id } = req.body;
    
    const existing = await Asset.findOne({ where: { serial_number } });
    if (existing) {
      return res.status(400).json({ message: 'Asset with this serial number already exists' });
    }

    // Determine initial status: if location is provided, it's ASSIGNED
    const initialStatus = (branch_id || department_id) ? 'ASSIGNED' : 'REGISTERED';

    const asset = await Asset.create({
      name,
      category,
      serial_number,
      purchase_date,
      status: initialStatus,
      image_url: req.file ? `/uploads/${req.file.filename}` : null
    });

    // Generate QR
    const qrPath = await generateAssetQR(asset.id);
    await asset.update({ qr_code_url: qrPath });

    // Handle initial assignment if location provided
    if (branch_id || department_id) {
      await AssetAssignment.create({
        asset_id: asset.id,
        branch_id: branch_id || null,
        department_id: department_id || null,
        assigned_at: new Date()
      });
    }

    // Initial history record
    await AssetHistory.create({
      asset_id: asset.id,
      user_id: req.user.id,
      new_status: initialStatus,
      reason: initialStatus === 'ASSIGNED' ? 'Initial registration with assignment' : 'Initial registration'
    });

    res.status(201).json(asset);
  } catch (error) {
    logger.error('Error creating asset: %o', error);
    
    // Validation errors (Sequelize-level)
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
       return res.status(400).json({ 
         message: 'Ma\'lumotlarni tekshirishda xatolik', 
         details: error.errors.map(e => e.message) 
       });
    }

    // Database errors (SQL-level, like ENUM mismatch)
    if (error.name === 'SequelizeDatabaseError' && error.message.includes('truncated')) {
      return res.status(400).json({ 
        message: 'Kategoriya yoki boshqa ma\'lumotlar formati noto\'g\'ri', 
        details: [error.message]
      });
    }

    res.status(500).json({ message: 'Error creating asset: ' + error.message });
  }
};

const getAssetById = async (req, res) => {
  try {
    const asset = await Asset.findByPk(req.params.id, {
      include: [
        { model: AssetHistory, include: [User] },
        { 
          model: AssetAssignment, 
          include: [
            { model: Employee, attributes: ['id', 'full_name', 'position'] },
            { model: Department, attributes: ['id', 'name'] },
            { model: Branch, attributes: ['id', 'name'] }
          ] 
        }
      ]
    });
    
    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    
    res.json(asset);
  } catch (error) {
    logger.error('Error fetching asset: %o', error);
    res.status(500).json({ message: 'Error fetching asset' });
  }
};

const updateAssetStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;
    
    const asset = await Asset.findByPk(id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    const oldStatus = asset.status;
    
    // Simple state machine validation could be added here
    
    await asset.update({ status });
    
    // If status is no longer ASSIGNED, close any active assignment
    if (status !== 'ASSIGNED') {
      const closedCount = await AssetAssignment.update(
        { returned_at: new Date() },
        { where: { asset_id: id, returned_at: null } }
      );
      if (closedCount[0] > 0) {
        logger.info(`Closed ${closedCount[0]} active assignments for asset ${id} due to status change to ${status}`);
      }
    }

    await AssetHistory.create({
      asset_id: id,
      user_id: req.user.id,
      old_status: oldStatus,
      new_status: status,
      reason
    });

    res.json({ message: 'Asset status updated', asset });
  } catch (error) {
    logger.error('Error updating asset status: %o', error);
    res.status(500).json({ message: 'Error updating asset status' });
  }
};

const assignAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { employee_id, reason } = req.body;
    
    const asset = await Asset.findByPk(id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    if (asset.status === 'ASSIGNED') {
      return res.status(400).json({ message: 'Asset is already assigned' });
    }

    const employee = await Employee.findByPk(employee_id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    await asset.update({ status: 'ASSIGNED' });
    
    await AssetAssignment.create({
      asset_id: id,
      employee_id,
      assigned_at: new Date()
    });

    await AssetHistory.create({
      asset_id: id,
      user_id: req.user.id,
      old_status: asset.status,
      new_status: 'ASSIGNED',
      reason: reason || `Assigned to ${employee.full_name}`
    });

    res.json({ message: 'Asset assigned successfully', asset });
  } catch (error) {
    logger.error('Error assigning asset: %o', error);
    res.status(500).json({ message: 'Error assigning asset' });
  }
};

const returnAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const asset = await Asset.findByPk(id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    if (asset.status !== 'ASSIGNED') {
      return res.status(400).json({ message: 'Asset is not currently assigned' });
    }

    const closedCount = await AssetAssignment.update(
      { returned_at: new Date() },
      { where: { asset_id: id, returned_at: null } }
    );
    
    if (closedCount[0] > 0) {
      logger.info(`Closed ${closedCount[0]} assignments during manual return for asset ${id}`);
    }

    const oldStatus = asset.status;
    await asset.update({ status: 'REGISTERED' });
    
    await AssetHistory.create({
      asset_id: id,
      user_id: req.user.id,
      old_status: oldStatus,
      new_status: 'REGISTERED',
      reason: reason || 'Returned to stock'
    });

    res.json({ message: 'Asset returned successfully', asset });
  } catch (error) {
    logger.error('Error returning asset: %o', error);
    res.status(500).json({ message: 'Error returning asset' });
  }
};

const deleteAsset = async (req, res) => {
  try {
    const asset = await Asset.findByPk(req.params.id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    await asset.destroy(); // paranoid: true makes this a soft delete
    
    res.json({ message: 'Asset deleted (soft delete) successfully' });
  } catch (error) {
    logger.error('Error deleting asset: %o', error);
    res.status(500).json({ message: 'Error deleting asset' });
  }
};

const getAssetHistory = async (req, res) => {
  try {
    const history = await AssetHistory.findAll({
      where: { asset_id: req.params.id },
      include: [{ model: User, attributes: ['id', 'email', 'role'] }],
      order: [['created_at', 'DESC']]
    });
    res.json(history);
  } catch (error) {
    logger.error('Error fetching asset history: %o', error);
    res.status(500).json({ message: 'Error fetching asset history' });
  }
};

const getAllHistory = async (req, res) => {
  try {
    const history = await AssetHistory.findAll({
      include: [
        { model: Asset, attributes: ['id', 'name', 'serial_number'] },
        { model: User, attributes: ['id', 'email', 'role'] }
      ],
      order: [['created_at', 'DESC']],
      limit: 100 // Protection against too many logs
    });
    res.json(history);
  } catch (error) {
    logger.error('Error fetching all history: %o', error);
    res.status(500).json({ message: 'Error fetching history logs' });
  }
};

const updateAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, status, serial_number, purchase_date, branch_id, department_id } = req.body;
    
    const asset = await Asset.findByPk(id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    const oldStatus = asset.status;
    
    await asset.update({
      name: name || asset.name,
      category: category || asset.category,
      status: status || asset.status,
      serial_number: serial_number || asset.serial_number,
      purchase_date: purchase_date || asset.purchase_date,
      image_url: req.file ? `/uploads/${req.file.filename}` : asset.image_url
    });

    // Handle assignment if status set to ASSIGNED
    if (status === 'ASSIGNED' && (branch_id || department_id)) {
      // Check if there's an active assignment
      const activeAssignment = await AssetAssignment.findOne({
        where: { asset_id: id, returned_at: null }
      });

      if (activeAssignment) {
        await activeAssignment.update({
          branch_id: branch_id || activeAssignment.branch_id,
          department_id: department_id || activeAssignment.department_id
        });
      } else {
        await AssetAssignment.create({
          asset_id: id,
          branch_id: branch_id || null,
          department_id: department_id || null,
          assigned_at: new Date()
        });
      }
    }

    if (status && status !== oldStatus) {
      // If status is no longer ASSIGNED, close any active assignment
      if (status !== 'ASSIGNED') {
        const closedCount = await AssetAssignment.update(
          { returned_at: new Date() },
          { where: { asset_id: id, returned_at: null } }
        );
        if (closedCount[0] > 0) {
          logger.info(`Closed ${closedCount[0]} assignments for asset ${id} during general update to ${status}`);
        }
      }

      await AssetHistory.create({
        asset_id: id,
        user_id: req.user.id,
        old_status: oldStatus,
        new_status: status,
        reason: req.body.reason || 'Manual update'
      });
    }

    res.json({ message: 'Asset updated successfully', asset });
  } catch (error) {
    logger.error('Error updating asset: %o', error);
    res.status(500).json({ message: 'Error updating asset' });
  }
};

const verifyAssetByToken = async (req, res) => {
  try {
    const { token } = req.params;
    const asset = await Asset.findOne({ where: { serial_number: token } });
    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    res.json(asset);
  } catch (error) {
    logger.error('Error verifying asset: %o', error);
    res.status(500).json({ message: 'Error verifying asset' });
  }
};

const downloadAssetQR = async (req, res) => {
  try {
    const { id } = req.params;
    const asset = await Asset.findByPk(id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    // 1. Generate QR Code PNG
    const qrPublicPath = await generateAssetQR(id);
    const qrPath = path.join(__dirname, '../../', qrPublicPath);

    // 2. Create PDF
    const doc = new PDFDocument({ size: 'A6', margin: 20 });
    
    // Set headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=QR-${asset.serial_number}.pdf`);

    doc.pipe(res);

    // Add Logo or Title
    doc.fillColor('#006039').fontSize(16).text('Markaziy Bank', { align: 'center' });
    doc.fillColor('#666666').fontSize(10).text('Aktivlarni boshqarish tizimi', { align: 'center' });
    doc.moveDown();

    // Add QR Image
    doc.image(qrPath, {
      fit: [200, 200],
      align: 'center',
      valign: 'center'
    });
    doc.moveDown();

    // Add Asset Info
    doc.fillColor('#000000').fontSize(12).text(asset.name, { align: 'center' });
    doc.fillColor('#888888').fontSize(9).text(`SN: ${asset.serial_number}`, { align: 'center' });
    doc.fontSize(8).text(`Sana: ${new Date().toLocaleDateString('uz-UZ')}`, { align: 'center' });

    doc.end();

  } catch (error) {
    logger.error('Error in QR download: %o', error);
    res.status(500).json({ message: 'QR yaratishda xatolik yuz berdi' });
  }
};

module.exports = {
  getAllAssets,
  createAsset,
  getAssetById,
  updateAssetStatus,
  assignAsset,
  returnAsset,
  deleteAsset,
  updateAsset,
  getAssetHistory,
  getAllHistory,
  verifyAssetByToken,
  downloadAssetQR
};
