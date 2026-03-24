const { Asset, Employee, Department, AssetAssignment } = require('../models');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');
const logger = require('../config/logger');

// Ensure directories exist
const uploadsDir = path.join(process.cwd(), 'uploads');
const qrDir = path.join(process.cwd(), 'public/qr');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(qrDir)) fs.mkdirSync(qrDir, { recursive: true });

const exportAssets = async (req, res) => {
  try {
    const { format } = req.query; // 'xlsx' or 'pdf'
    const assets = await Asset.findAll({ include: [{ model: AssetAssignment, include: [Employee] }] });

    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Assets');

      worksheet.columns = [
        { header: 'ID', key: 'id', width: 36 },
        { header: 'Name', key: 'name', width: 30 },
        { header: 'Category', key: 'category', width: 15 },
        { header: 'Serial Number', key: 'serial_number', width: 20 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Purchase Date', key: 'purchase_date', width: 20 }
      ];

      assets.forEach(asset => {
        const data = asset.get({ plain: true });
        // Clean up data for Excel if needed
        worksheet.addRow({
          id: data.id,
          name: data.name,
          category: data.category,
          serial_number: data.serial_number,
          status: data.status,
          purchase_date: data.purchase_date
        });
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=assets.xlsx');
      await workbook.xlsx.write(res);
      res.end();
    } else if (format === 'pdf') {
      const doc = new PDFDocument();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=assets.pdf');
      doc.pipe(res);

      doc.fontSize(20).text('Antigravity AI Agent - Asset Report', { align: 'center' });
      doc.moveDown();

      assets.forEach(asset => {
        doc.fontSize(12).text(`- ${asset.name} (${asset.serial_number}) - ${asset.status}`);
      });

      doc.end();
    } else {
      res.status(400).json({ message: 'Invalid format. Use xlsx or pdf.' });
    }
  } catch (error) {
    logger.error('Error exporting assets: %o', error);
    res.status(500).json({ message: 'Error exporting assets' });
  }
};

const generateBulkQR = async (req, res) => {
  try {
    const assets = await Asset.findAll({ where: { status: 'REGISTERED' } });
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=bulk-qr.pdf');
    doc.pipe(res);

    doc.fontSize(20).text('Antigravity AI - Bulk Asset QR Labels', { align: 'center' });
    doc.moveDown(2);

    let x = 50;
    let y = 150;
    const itemWidth = 150;
    const itemHeight = 180;

    for (const asset of assets) {
      if (asset.qr_code_url) {
        const qrPath = path.join(process.cwd(), asset.qr_code_url.replace(/^\//, ''));
        
        if (fs.existsSync(qrPath)) {
          try {
            doc.image(qrPath, x, y, { width: 100 });
          } catch (e) {
            logger.error('Error adding QR image to PDF: %o', e);
            doc.fontSize(8).text('[Image Error]', x, y + 50, { width: 100, align: 'center' });
          }
        } else {
          logger.warn(`QR file not found: ${qrPath}`);
          doc.fontSize(8).text('[Fayl topilmadi]', x, y + 50, { width: 100, align: 'center' });
        }

        doc.fontSize(8).text(asset.name.slice(0, 20), x, y + 110, { width: 100, align: 'center' });
        doc.fontSize(6).text(asset.serial_number, x, y + 125, { width: 100, align: 'center' });

        x += itemWidth;
        if (x + itemWidth > 550) {
          x = 50;
          y += itemHeight;
        }
        if (y + itemHeight > 750) {
          doc.addPage();
          x = 50;
          y = 50;
        }
      }
    }

    doc.end();
  } catch (error) {
    logger.error('Error generating bulk QR: %o', error);
    res.status(500).json({ message: 'Error generating bulk QR' });
  }
};

const generateSingleQR = async (req, res) => {
  try {
    const asset = await Asset.findByPk(req.params.id);
    if (!asset || !asset.qr_code_url) return res.status(404).json({ message: 'Asset or QR not found' });

    const doc = new PDFDocument({ size: [200, 250], margin: 10 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=qr-${asset.serial_number}.pdf`);
    doc.pipe(res);

    const qrPath = path.join(process.cwd(), asset.qr_code_url.replace(/^\//, ''));
    if (fs.existsSync(qrPath)) {
      try {
        doc.image(qrPath, 50, 20, { width: 100 });
      } catch (qrError) {
        logger.error('Error adding single QR image: %o', qrError);
        doc.fontSize(10).text('Rasm yuklashda xatolik', 10, 50, { align: 'center', width: 180 });
      }
    } else {
      logger.warn(`Single QR file not found: ${qrPath}`);
      doc.fontSize(10).text('QR kod fayli topilmadi', 10, 50, { align: 'center', width: 180 });
    }
    
    doc.fontSize(10).text(asset.name.slice(0, 25), 10, 130, { align: 'center', width: 180 });
    doc.fontSize(8).text(asset.serial_number, 10, 150, { align: 'center', width: 180 });

    doc.end();
  } catch (error) {
    logger.error('Error generating single QR: %o', error);
    res.status(500).json({ message: 'Error generating single QR' });
  }
};

const exportBranchAssets = async (req, res) => {
  try {
    const { id } = req.params;
    const { format } = req.query;
    const branch = await Branch.findByPk(id);
    if (!branch) return res.status(404).json({ message: 'Branch not found' });

    const assets = await Asset.findAll({
      include: [
        {
          model: AssetAssignment,
          where: { branch_id: id, returned_at: null },
          required: true,
          include: [Employee, Department]
        }
      ]
    });

    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Branch Assets');

      worksheet.columns = [
        { header: 'ID', key: 'id', width: 36 },
        { header: 'Asset Name', key: 'name', width: 30 },
        { header: 'Category', key: 'category', width: 15 },
        { header: 'Serial Number', key: 'serial_number', width: 20 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Custodian', key: 'custodian', width: 25 },
        { header: 'Department', key: 'department', width: 20 }
      ];

      assets.forEach(asset => {
        const assignment = asset.AssetAssignments[0];
        worksheet.addRow({
          id: asset.id,
          name: asset.name,
          category: asset.category,
          serial_number: asset.serial_number,
          status: asset.status,
          custodian: assignment.Employee?.full_name || 'N/A',
          department: assignment.Department?.name || 'N/A'
        });
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=${branch.name.replace(/\s+/g, '_')}_assets.xlsx`);
      await workbook.xlsx.write(res);
      res.end();
    } else if (format === 'pdf') {
      const doc = new PDFDocument();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${branch.name.replace(/\s+/g, '_')}_assets.pdf`);
      doc.pipe(res);

      doc.fontSize(20).text(`Asset Report - ${branch.name}`, { align: 'center' });
      doc.moveDown();

      assets.forEach(asset => {
        const assignment = asset.AssetAssignments[0];
        doc.fontSize(12).text(`- ${asset.name} (SN: ${asset.serial_number})`);
        doc.fontSize(10).text(`  Status: ${asset.status} | Custodian: ${assignment.Employee?.full_name || 'N/A'}`);
        doc.moveDown(0.5);
      });

      doc.end();
    } else {
      res.status(400).json({ message: 'Invalid format. Use xlsx or pdf.' });
    }
  } catch (error) {
    logger.error('Error exporting branch assets: %o', error);
    res.status(500).json({ message: 'Error exporting branch assets' });
  }
};

module.exports = { exportAssets, generateBulkQR, generateSingleQR, exportBranchAssets };
