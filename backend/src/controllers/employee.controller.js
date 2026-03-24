const { Employee, Department } = require('../models');
const logger = require('../config/logger');

const getAllEmployees = async (req, res) => {
  try {
    const { department_id, branch_id, search } = req.query;
    const { AssetAssignment, Branch } = require('../models');

    const include = [
      { 
        model: Department, 
        attributes: ['id', 'name', 'branch_id'],
        include: [{ model: Branch, attributes: ['id', 'name'] }]
      },
      {
        model: AssetAssignment,
        where: { returned_at: null },
        required: false,
        attributes: ['id']
      }
    ];

    const employees = await Employee.findAll({ include });
    
    // Transform to include asset count
    const result = employees.map((emp) => {
      const data = emp.toJSON();
      data.activeAssetsCount = emp.AssetAssignments ? emp.AssetAssignments.length : 0;
      delete data.AssetAssignments;
      return data;
    });

    res.json(result);
  } catch (error) {
    logger.error('Error fetching employees: %o', error);
    res.status(500).json({ message: 'Error fetching employees' });
  }
};

const getEmployeeById = async (req, res) => {
  try {
    const { AssetAssignment, Asset, Department, Branch } = require('../models');
    const employee = await Employee.findByPk(req.params.id, {
      include: [
        { 
          model: Department, 
          include: [Branch] 
        },
        {
          model: AssetAssignment,
          where: { returned_at: null },
          required: false,
          include: [Asset]
        }
      ]
    });

    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    res.json(employee);
  } catch (error) {
    logger.error('Error fetching employee details: %o', error);
    res.status(500).json({ message: 'Error fetching employee details' });
  }
};

const createEmployee = async (req, res) => {
  try {
    const { full_name, email, department_id, position, phone, access_tier } = req.body;
    const employee = await Employee.create({ 
      full_name, 
      email, 
      department_id, 
      position,
      phone,
      access_tier
    });
    res.status(201).json(employee);
  } catch (error) {
    logger.error('Error creating employee: %o', error);
    res.status(500).json({ message: 'Error creating employee' });
  }
};

const updateEmployee = async (req, res) => {
  try {
    const employee = await Employee.findByPk(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    
    const { full_name, email, department_id, position, phone, access_tier } = req.body;
    await employee.update({ 
      full_name, 
      email, 
      department_id, 
      position,
      phone,
      access_tier
    });
    res.json(employee);
  } catch (error) {
    logger.error('Error updating employee: %o', error);
    res.status(500).json({ message: 'Error updating employee' });
  }
};

const deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findByPk(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    await employee.destroy();
    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    logger.error('Error deleting employee: %o', error);
    res.status(500).json({ message: 'Error deleting employee (might have linked assets)' });
  }
};

module.exports = {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee
};
