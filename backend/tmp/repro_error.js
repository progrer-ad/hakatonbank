const { Branch, Department, Employee, AssetAssignment, sequelize } = require('../src/models');
const { Op } = require('sequelize');

async function test() {
  try {
    await sequelize.authenticate();
    console.log('Connection has been established successfully.');

    const branchDistribution = await Branch.findAll({
      attributes: ['name', [sequelize.fn('COUNT', sequelize.col('Departments->Employees->AssetAssignments->asset_id')), 'assetCount']],
      include: [{
        model: Department,
        attributes: [],
        include: [{
          model: Employee,
          attributes: [],
          include: [{
            model: AssetAssignment,
            attributes: [],
            where: { returned_at: null },
            required: false
          }]
        }]
      }],
      group: ['Branch.id', 'Branch.name'],
      subQuery: false,
      logging: console.log
    });

    console.log('Results:', JSON.stringify(branchDistribution, null, 2));
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await sequelize.close();
  }
}

test();
