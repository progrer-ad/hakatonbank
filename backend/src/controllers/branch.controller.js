const { Branch } = require('../models');
const logger = require('../config/logger');

const getAllBranches = async (req, res) => {
  try {
    const { Employee, AssetAssignment, Department } = require('../models');
    const branches = await Branch.findAll({
      include: [
        {
          model: Department,
          include: [
            {
              model: Employee,
              attributes: ['id']
            },
            {
              model: AssetAssignment,
              where: { returned_at: null },
              required: false,
              attributes: ['id']
            }
          ]
        }
      ]
    });

    const result = branches.map(branch => {
      const data = branch.toJSON();
      let totalEmps = 0;
      let totalAssets = 0;
      
      data.Departments.forEach(dept => {
        totalEmps += dept.Employees ? dept.Employees.length : 0;
        totalAssets += dept.AssetAssignments ? dept.AssetAssignments.length : 0;
      });

      data.employeesCount = totalEmps;
      data.assetsCount = totalAssets;
      delete data.Departments;
      return data;
    });

    res.json(result);
  } catch (error) {
    logger.error('Error fetching branches: %o', error);
    res.status(500).json({ message: 'Error fetching branches' });
  }
};

const getBranchById = async (req, res) => {
  try {
    const { Employee, AssetAssignment, Asset, Department } = require('../models');
    const branch = await Branch.findByPk(req.params.id, {
      include: [
        { model: Employee, as: 'Manager', required: false }, // Note: Need a manager association or manual fetch
        {
          model: Department,
          include: [
            {
              model: Employee,
              include: [
                {
                  model: AssetAssignment,
                  where: { returned_at: null },
                  required: false,
                  include: [Asset]
                }
              ]
            }
          ]
        }
      ]
    });

    if (!branch) return res.status(404).json({ message: 'Branch not found' });

    // Try to fetch manager if association is not set up
    let manager = branch.Manager;
    if (!manager && branch.manager_id) {
      manager = await Employee.findByPk(branch.manager_id);
    }

    const branchData = branch.toJSON();
    
    // Aggregates
    let totalEmployees = 0;
    const categoryCounts = {};
    const statusCounts = { ISHCHI: 0, TAMIRDA: 0 };
    const departmentsList = [];

    branchData.Departments.forEach(dept => {
      departmentsList.push({ id: dept.id, name: dept.name });
      if (dept.Employees) {
        dept.Employees.forEach(emp => {
          totalEmployees++;
          if (emp.AssetAssignments) {
            emp.AssetAssignments.forEach(ass => {
              const cat = ass.Asset?.category || 'Boshqa';
              categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
              
              if (ass.Asset?.status === 'ASSIGNED') statusCounts.ISHCHI++;
              else if (ass.Asset?.status === 'IN_REPAIR') statusCounts.TAMIRDA++;
            });
          }
        });
      }
    });

    res.json({
      ...branchData,
      Manager: manager,
      stats: {
        totalEmployees,
        categoryCounts,
        statusCounts,
        departmentsList
      }
    });
  } catch (error) {
    logger.error('Error fetching branch details: %o', error);
    res.status(500).json({ message: 'Error fetching branch details' });
  }
};

const createBranch = async (req, res) => {
  try {
    const { name, address, phone, status, manager_id } = req.body;
    const branch = await Branch.create({ name, address, phone, status, manager_id });
    res.status(201).json(branch);
  } catch (error) {
    logger.error('Error creating branch: %o', error);
    res.status(500).json({ message: 'Error creating branch' });
  }
};

const updateBranch = async (req, res) => {
  try {
    const branch = await Branch.findByPk(req.params.id);
    if (!branch) return res.status(404).json({ message: 'Branch not found' });
    
    const { name, address, phone, status, manager_id } = req.body;
    await branch.update({ name, address, phone, status, manager_id });
    res.json(branch);
  } catch (error) {
    logger.error('Error updating branch: %o', error);
    res.status(500).json({ message: 'Error updating branch' });
  }
};

const deleteBranch = async (req, res) => {
  try {
    const branch = await Branch.findByPk(req.params.id);
    if (!branch) return res.status(404).json({ message: 'Branch not found' });
    await branch.destroy();
    res.json({ message: 'Branch deleted successfully' });
  } catch (error) {
    logger.error('Error deleting branch: %o', error);
    res.status(500).json({ message: 'Error deleting branch' });
  }
};

module.exports = {
  getAllBranches,
  getBranchById,
  createBranch,
  updateBranch,
  deleteBranch
};
