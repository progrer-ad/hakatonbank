const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AssetAssignment = sequelize.define('AssetAssignment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  asset_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  employee_id: {
    type: DataTypes.UUID,
    allowNull: true
  },
  department_id: {
    type: DataTypes.UUID,
    allowNull: true
  },
  branch_id: {
    type: DataTypes.UUID,
    allowNull: true
  },
  assigned_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'assigned_at'
  },
  returned_at: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'returned_at'
  }
}, {
  timestamps: true,
  underscored: true
});

module.exports = AssetAssignment;
