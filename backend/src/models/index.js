const User = require('./User');
const RefreshToken = require('./RefreshToken');
const Branch = require('./Branch');
const Department = require('./Department');
const Employee = require('./Employee');
const Asset = require('./Asset');
const AssetAssignment = require('./AssetAssignment');
const AssetHistory = require('./AssetHistory');
const AuditLog = require('./AuditLog');
const sequelize = require('../config/database');

// User <-> RefreshToken
User.hasMany(RefreshToken, { foreignKey: 'user_id' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id' });

// Branch <-> Department
Branch.hasMany(Department, { foreignKey: 'branch_id' });
Department.belongsTo(Branch, { foreignKey: 'branch_id' });

// Branch <-> Manager (Employee)
Branch.belongsTo(Employee, { as: 'Manager', foreignKey: 'manager_id' });
Employee.hasOne(Branch, { foreignKey: 'manager_id' });

// Department <-> Employee
Department.hasMany(Employee, { foreignKey: 'department_id' });
Employee.belongsTo(Department, { foreignKey: 'department_id' });

// Asset <-> AssetAssignment
Asset.hasMany(AssetAssignment, { foreignKey: 'asset_id' });
AssetAssignment.belongsTo(Asset, { foreignKey: 'asset_id' });

// Employee <-> AssetAssignment
Employee.hasMany(AssetAssignment, { foreignKey: 'employee_id' });
AssetAssignment.belongsTo(Employee, { foreignKey: 'employee_id' });

// Department <-> AssetAssignment
Department.hasMany(AssetAssignment, { foreignKey: 'department_id' });
AssetAssignment.belongsTo(Department, { foreignKey: 'department_id' });

// Branch <-> AssetAssignment
Branch.hasMany(AssetAssignment, { foreignKey: 'branch_id' });
AssetAssignment.belongsTo(Branch, { foreignKey: 'branch_id' });

// Asset <-> AssetHistory
Asset.hasMany(AssetHistory, { foreignKey: 'asset_id' });
AssetHistory.belongsTo(Asset, { foreignKey: 'asset_id' });

// User <-> AssetHistory (for record who changed what)
User.hasMany(AssetHistory, { foreignKey: 'user_id' });
AssetHistory.belongsTo(User, { foreignKey: 'user_id' });

// User <-> AuditLog
User.hasMany(AuditLog, { foreignKey: 'user_id' });
AuditLog.belongsTo(User, { foreignKey: 'user_id' });

// User <-> Branch / Department
User.belongsTo(Branch, { foreignKey: 'branch_id' });
Branch.hasMany(User, { foreignKey: 'branch_id' });
User.belongsTo(Department, { foreignKey: 'department_id' });
Department.hasMany(User, { foreignKey: 'department_id' });

module.exports = {
  sequelize,
  User,
  RefreshToken,
  Branch,
  Department,
  Employee,
  Asset,
  AssetAssignment,
  AssetHistory,
  AuditLog
};
