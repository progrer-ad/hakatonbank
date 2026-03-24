const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Asset = sequelize.define('Asset', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  category: {
    type: DataTypes.ENUM('HARDWARE', 'SOFTWARE', 'NETWORK', 'SECURITY', 'SERVER', 'FURNITURE', 'OTHER'),
    defaultValue: 'HARDWARE'
  },
  serial_number: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  status: {
    type: DataTypes.ENUM('REGISTERED', 'ASSIGNED', 'IN_REPAIR', 'LOST', 'WRITTEN_OFF'),
    defaultValue: 'REGISTERED'
  },
  image_url: {
    type: DataTypes.STRING,
    allowNull: true
  },
  purchase_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  qr_code_url: {
    type: DataTypes.STRING,
    allowNull: true
  },
  risk_score: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  price: {
    type: DataTypes.DECIMAL(20, 2),
    allowNull: true,
    defaultValue: 0
  }
}, {
  timestamps: true,
  paranoid: true, // soft delete
  underscored: true
});

module.exports = Asset;
