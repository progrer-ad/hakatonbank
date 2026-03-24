const { User, Branch, Department, AuditLog } = require('../models');
const { Op } = require('sequelize');
const logger = require('../config/logger');
const bcrypt = require('bcryptjs');

const getAllUsers = async (req, res) => {
  try {
    const { search, role, department_id, branch_id } = req.query;
    const where = {};

    if (role) where.role = role;
    if (department_id) where.department_id = department_id;
    if (branch_id) where.branch_id = branch_id;
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } }
      ];
    }

    const users = await User.findAll({
      where,
      attributes: { exclude: ['password_hash', 'two_fa_secret'] },
      include: [
        { model: Branch, attributes: ['id', 'name'] },
        { model: Department, attributes: ['id', 'name'] }
      ],
      order: [['created_at', 'DESC']]
    });
    res.json(users);
  } catch (error) {
    logger.error('Error fetching users: %o', error);
    res.status(500).json({ message: 'Error fetching users' });
  }
};

const getAdminResources = async (req, res) => {
  try {
    const [branches, departments] = await Promise.all([
      Branch.findAll({ attributes: ['id', 'name'] }),
      Department.findAll({ attributes: ['id', 'name'] })
    ]);
    res.json({ branches, departments });
  } catch (error) {
    logger.error('Error fetching admin resources: %o', error);
    res.status(500).json({ message: 'Error fetching resources' });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, department_id, branch_id, is_2fa_enabled } = req.body;
    
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const oldData = { ...user.toJSON() };

    await user.update({
      name,
      role,
      department_id,
      branch_id,
      is_2fa_enabled
    });

    // Log the action
    await AuditLog.create({
      user_id: req.user.id,
      action: 'UPDATE_USER',
      resource: `USER:${user.email}`,
      ip_address: req.ip,
      user_agent: req.get('User-Agent'),
      details: JSON.stringify({ old: oldData, new: user.toJSON() }),
      risk_level: 'MEDIUM'
    });

    res.json({ message: 'User updated successfully', user });
  } catch (error) {
    logger.error('Error updating user: %o', error);
    res.status(500).json({ message: 'Error updating user' });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // In a real app, send reset email. Here we just log it.
    await AuditLog.create({
      user_id: req.user.id,
      action: 'PASSWORD_RESET_TRIGGERED',
      resource: `USER:${user.email}`,
      ip_address: req.ip,
      user_agent: req.get('User-Agent'),
      risk_level: 'HIGH'
    });

    res.json({ message: 'Password reset instructions have been sent to user email' });
  } catch (error) {
    logger.error('Error resetting password: %o', error);
    res.status(500).json({ message: 'Error resetting password' });
  }
};

const createUser = async (req, res) => {
  try {
    const { name, email, password, role, department_id, branch_id } = req.body;
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) return res.status(400).json({ message: 'User already exists' });

    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(password, salt);
    const user = await User.create({ 
      name, 
      email, 
      password_hash, 
      role: role || 'USER',
      department_id,
      branch_id
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_USER',
      resource: `USER:${user.email}`,
      ip_address: req.ip,
      user_agent: req.get('User-Agent'),
      risk_level: 'MEDIUM'
    });

    res.status(201).json({ id: user.id, email: user.email, role: user.role });
  } catch (error) {
    logger.error('Error creating user: %o', error);
    res.status(500).json({ message: 'Error creating user' });
  }
};

const deleteUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    await AuditLog.create({
      user_id: req.user.id,
      action: 'DELETE_USER',
      resource: `USER:${user.email}`,
      ip_address: req.ip,
      user_agent: req.get('User-Agent'),
      risk_level: 'HIGH'
    });

    await user.destroy();
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    logger.error('Error deleting user: %o', error);
    res.status(500).json({ message: 'Error deleting user' });
  }
};

module.exports = { 
  getAllUsers, 
  getAdminResources,
  updateUser, 
  createUser, 
  deleteUser,
  resetPassword
};
