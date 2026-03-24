const { User, Branch, Department, Employee, Asset, sequelize } = require('../src/models');
const bcrypt = require('bcryptjs');

const seed = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection established.');

    // Force sync for fresh start (be careful in production!)
    await sequelize.sync({ force: true });
    console.log('Database synchronized (tables dropped and recreated).');

    // 1. Create Users
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const users = await User.bulkCreate([
      { email: 'superadmin@antigravity.uz', password_hash: hashedPassword, role: 'SUPER_ADMIN', is_verified: true },
      { email: 'admin@antigravity.uz', password_hash: hashedPassword, role: 'ADMIN', is_verified: true },
      { email: 'manager@antigravity.uz', password_hash: hashedPassword, role: 'MANAGER', is_verified: true },
      { email: 'user@antigravity.uz', password_hash: hashedPassword, role: 'USER', is_verified: true }
    ]);
    console.log('Users created.');

    // 2. Create Branches
    const branches = await Branch.bulkCreate([
      { name: 'Toshkent Markaziy Filiali', address: 'Amir Temur ko\'chasi, 15', phone: '+998 71 234-56-78' },
      { name: 'Samarqand Filiali', address: 'Registon ko\'chasi, 1', phone: '+998 66 233-11-22' }
    ]);
    console.log('Branches created.');

    // 3. Create Departments
    const departments = await Department.bulkCreate([
      { name: 'IT Bo\'limi', branch_id: branches[0].id, manager_id: users[1].id },
      { name: 'Moliya Bo\'limi', branch_id: branches[0].id, manager_id: users[2].id },
      { name: 'Kadrlar Bo\'limi', branch_id: branches[1].id, manager_id: users[2].id }
    ]);
    console.log('Departments created.');

    // 4. Create Employees
    const employees = await Employee.bulkCreate([
      { full_name: 'Abdurahmon Abdualiyev', email: 'abdurahmon@antigravity.uz', position: 'Senior Developer', department_id: departments[0].id },
      { full_name: 'Malika Sobirova', email: 'malika@antigravity.uz', position: 'Buxgalter', department_id: departments[1].id },
      { full_name: 'Jasur Ortiqov', email: 'jasur@antigravity.uz', position: 'IT Specialist', department_id: departments[0].id }
    ]);
    console.log('Employees created.');

    // 5. Create Sample Assets with varied dates and prices
    const seedAssets = [
      { name: 'MacBook Pro 16 M3', category: 'IT', serial_number: 'SN-MP16-001', status: 'ASSIGNED', purchase_date: '2024-01-10', price: 35000000 },
      { name: 'MacBook Pro 14 M2', category: 'IT', serial_number: 'SN-MP14-002', status: 'ASSIGNED', purchase_date: '2023-12-05', price: 28000000 },
      { name: 'Dell UltraSharp 27', category: 'IT', serial_number: 'SN-DU27-042', status: 'REGISTERED', purchase_date: '2023-11-15', price: 8500000 },
      { name: 'Cisco Router 2911', category: 'NETWORK', serial_number: 'SN-CISCO-911', status: 'ASSIGNED', purchase_date: '2023-10-20', price: 12000000 },
      { name: 'HP LaserJet Pro', category: 'OFFICE', serial_number: 'SN-HP-LJ-01', status: 'REGISTERED', purchase_date: '2024-02-12', price: 4500000 },
      { name: 'Ergonomik Kreslo', category: 'OFFICE', serial_number: 'SN-CHAIR-11', status: 'REGISTERED', purchase_date: '2023-05-20', price: 2500000 },
      { name: 'APC Smart-UPS', category: 'SECURITY', serial_number: 'SN-APC-UPS', status: 'IN_REPAIR', purchase_date: '2023-08-15', price: 6000000 },
      { name: 'Lenovo ThinkPad X1', category: 'IT', serial_number: 'SN-X1-555', status: 'LOST', purchase_date: '2023-07-01', price: 22000000 }
    ];

    for (const assetData of seedAssets) {
      const asset = await Asset.create(assetData);
      try {
        const { generateAssetQR } = require('../src/utils/qr');
        const qrPath = await generateAssetQR(asset.id);
        await asset.update({ qr_code_url: qrPath });
      } catch (qrErr) {
        console.warn(`Could not generate QR for ${assetData.name}:`, qrErr.message);
      }
    }
    console.log('Sample assets created with varied data.');

    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seed();
