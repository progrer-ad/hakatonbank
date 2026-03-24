const { Department, Branch } = require('../models');
const logger = require('../config/logger');

const getAllDepartments = async (req, res) => {
  try {
    const { branch_id } = req.query;
    const where = branch_id ? { branch_id } : {};
    const departments = await Department.findAll({ 
      where,
      include: [Branch],
      order: [['name', 'ASC']]
    });
    res.json(departments);
  } catch (error) {
    logger.error('Error fetching departments: %o', error);
    res.status(500).json({ message: 'Error fetching departments' });
  }
};

const getDepartmentById = async (req, res) => {
  try {
    const { Employee, AssetAssignment, Asset } = require('../models');
    const department = await Department.findByPk(req.params.id, {
      include: [
        Branch,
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
    });

    if (!department) return res.status(404).json({ message: 'Department not found' });

    // Calculate stats
    const departmentData = department.toJSON();
    let totalAssets = 0;
    let totalValue = 0;

    if (departmentData.Employees) {
      departmentData.Employees.forEach(emp => {
        emp.activeAssignmentsCount = emp.AssetAssignments ? emp.AssetAssignments.length : 0;
        totalAssets += emp.activeAssignmentsCount;
        totalValue += emp.AssetAssignments ? emp.AssetAssignments.reduce((acc, curr) => acc + (curr.Asset?.purchase_price || 0), 0) : 0;
      });
    }

    departmentData.stats = {
      employeesCount: departmentData.Employees ? departmentData.Employees.length : 0,
      assetsCount: totalAssets,
      totalValue: totalValue
    };

    res.json(departmentData);
  } catch (error) {
    logger.error('Error fetching department details: %o', error);
    res.status(500).json({ message: 'Error fetching department details' });
  }
};

const createDepartment = async (req, res) => {
  try {
    const { name, branch_id, manager_id, parent_id, location } = req.body;
    const department = await Department.create({ 
      name, 
      branch_id, 
      manager_id, 
      parent_id, 
      location 
    });
    res.status(201).json(department);
  } catch (error) {
    logger.error('Error creating department: %o', error);
    res.status(500).json({ message: 'Error creating department' });
  }
};

const updateDepartment = async (req, res) => {
  try {
    const { name, manager_id, parent_id, location } = req.body;
    const department = await Department.findByPk(req.params.id);
    if (!department) return res.status(404).json({ message: 'Department not found' });

    await department.update({ name, manager_id, parent_id, location });
    res.json(department);
  } catch (error) {
    logger.error('Error updating department: %o', error);
    res.status(500).json({ message: 'Error updating department' });
  }
};

module.exports = {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment
};
