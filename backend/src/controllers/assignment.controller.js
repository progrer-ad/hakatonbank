const { AssetAssignment, Asset, Employee, Department, Branch, AssetHistory, User } = require('../models');
const logger = require('../config/logger');

const getAllActiveAssignments = async (req, res) => {
  try {
    const { employee_id, department_id, branch_id, search } = req.query;
    
    const where = { returned_at: null };
    if (employee_id) where.employee_id = employee_id;
    if (department_id) where.department_id = department_id;
    if (branch_id) where.branch_id = branch_id;

    const assignments = await AssetAssignment.findAll({
      where,
      include: [
        { 
          model: Asset, 
          attributes: ['id', 'name', 'serial_number', 'category'] 
        },
        { 
          model: Employee, 
          attributes: ['id', 'full_name', 'position'],
          include: [{ model: Department, attributes: ['id', 'name'], include: [Branch] }] 
        },
        {
          model: Department,
          attributes: ['id', 'name'],
          include: [Branch]
        },
        {
          model: Branch,
          attributes: ['id', 'name']
        }
      ],
      order: [['assigned_at', 'DESC']]
    });
    res.json(assignments);
  } catch (error) {
    logger.error('Error fetching active assignments: %o', error);
    res.status(500).json({ message: 'Error fetching active assignments' });
  }
};

const createAssignment = async (req, res) => {
  try {
    const { asset_id, employee_id, department_id, branch_id, notes } = req.body;

    const asset = await Asset.findByPk(asset_id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    if (asset.status === 'ASSIGNED') {
      return res.status(400).json({ message: 'Asset is already assigned' });
    }

    // Validation: At least one target must be provided
    if (!employee_id && !department_id && !branch_id) {
       return res.status(400).json({ message: 'Assignment target (Employee, Department, or Branch) is required' });
    }

    // Create assignment record
    const assignment = await AssetAssignment.create({
      asset_id,
      employee_id: employee_id || null,
      department_id: department_id || null,
      branch_id: branch_id || null,
      assigned_at: new Date()
    });

    // Update asset status
    await asset.update({ status: 'ASSIGNED' });

    // Build history reason based on target
    let targetName = 'Unknown';
    if (employee_id) {
       const emp = await Employee.findByPk(employee_id);
       targetName = emp ? emp.full_name : 'Employee';
    } else if (department_id) {
       const dept = await Department.findByPk(department_id);
       targetName = dept ? `Dept: ${dept.name}` : 'Department';
    } else if (branch_id) {
       const branch = await Branch.findByPk(branch_id);
       targetName = branch ? `Branch: ${branch.name}` : 'Branch';
    }

    // Create history entry
    await AssetHistory.create({
      asset_id,
      user_id: req.user.id,
      old_status: 'REGISTERED',
      new_status: 'ASSIGNED',
      reason: notes || `Assigned to ${targetName}`
    });

    res.status(201).json({ message: 'Assignment created successfully', assignment });
  } catch (error) {
    logger.error('Error creating assignment: %o', error);
    res.status(500).json({ message: 'Error creating assignment' });
  }
};

module.exports = {
  getAllActiveAssignments,
  createAssignment
};
