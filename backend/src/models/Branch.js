const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Branch = sequelize.define('Branch', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  address: {
    type: DataTypes.STRING,
    allowNull: true
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('FAOL', 'NOFAOL'),
    defaultValue: 'FAOL'
  },
  manager_id: {
    type: DataTypes.UUID,
    allowNull: true
  }
}, {
  timestamps: true,
  underscored: true
});

module.exports = Branch;
