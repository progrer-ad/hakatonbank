const { Asset, AssetAssignment, Employee, Branch, sequelize } = require('../models');
const { Op } = require('sequelize');
const logger = require('../config/logger');

const getDashboardStats = async (req, res) => {
  try {
    const totalAssets = await Asset.count();
    const assignedAssets = await Asset.count({ where: { status: 'ASSIGNED' } });
    const inRepairAssets = await Asset.count({ where: { status: 'IN_REPAIR' } });
    const lostAssets = await Asset.count({ where: { status: 'LOST' } });

    // Monthly trends (Last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyStats = await Asset.findAll({
      attributes: [
        [sequelize.fn('DATE_FORMAT', sequelize.col('purchase_date'), '%Y-%m'), 'month'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      where: {
        purchase_date: { [Op.gte]: sixMonthsAgo }
      },
      group: [sequelize.fn('DATE_FORMAT', sequelize.col('purchase_date'), '%Y-%m')],
      order: [[sequelize.fn('DATE_FORMAT', sequelize.col('purchase_date'), '%Y-%m'), 'ASC']]
    });

    // Group by category
    const countByCategory = await Asset.findAll({
      attributes: ['category', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['category']
    });

    // Group by status
    const countByStatus = await Asset.findAll({
      attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['status']
    });

    // Branch distribution
    const branchDistribution = await Branch.findAll({
      attributes: [
        'name',
        [sequelize.fn('COUNT', sequelize.col('AssetAssignments.id')), 'assetCount']
      ],
      include: [{
        model: AssetAssignment,
        attributes: [],
        where: { returned_at: null },
        required: false
      }],
      group: ['Branch.id', 'Branch.name'],
      subQuery: false
    });

    // Recent assignments
    const recentAssignments = await AssetAssignment.findAll({
      limit: 5,
      order: [['created_at', 'DESC']],
      include: [Asset, Employee]
    });

    res.json({
      summary: {
        total: totalAssets,
        assigned: assignedAssets,
        inRepair: inRepairAssets,
        lost: lostAssets
      },
      monthlyStats,
      byCategory: countByCategory,
      byStatus: countByStatus,
      branchDistribution,
      recentAssignments
    });
  } catch (error) {
    logger.error('Error fetching dashboard stats: %o', error);
    res.status(500).json({ message: 'Error fetching dashboard stats' });
  }
};

module.exports = { getDashboardStats };
