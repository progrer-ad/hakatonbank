const { sequelize, User, Branch, Department, Employee, Asset, AssetAssignment } = require('../src/models');
const { v4: uuidv4 } = require('uuid');

async function seedRealBranches() {
  try {
    console.log('Clearing existing data for branches demo...');
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await AssetAssignment.destroy({ where: {}, truncate: true });
    await Asset.destroy({ where: {}, truncate: true });
    await Employee.destroy({ where: {}, truncate: true });
    await Department.destroy({ where: {}, truncate: true });
    await Branch.destroy({ where: {}, truncate: true });
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');

    const branchesData = [
      { name: 'Toshkent viloyat boshqarmasi', address: "Toshkent sh., Islom Karimov ko'chasi, 6-uy", phone: '+998 71 212 60 00', status: 'FAOL' },
      { name: 'Samarqand hududiy filiali', address: 'Samarqand sh., Universitet xiyoboni, 2-uy', phone: '+998 66 231 10 10', status: 'FAOL' },
      { name: 'Farg\'ona viloyat boshqarmasi', address: 'Farg\'ona sh., Al-Farg\'oniy ko\'chasi, 19-uy', phone: '+998 73 244 32 32', status: 'FAOL' },
      { name: 'Buxoro mintaqaviy markazi', address: 'Buxoro sh., M.Iqbol ko\'chasi, 11-uy', phone: '+998 65 221 00 11', status: 'NOFAOL' },
      { name: 'Namangan viloyat bo\'limi', address: 'Namangan sh., Do\'stlik ko\'chasi, 5-uy', phone: '+998 69 227 12 12', status: 'FAOL' }
    ];

    for (const bData of branchesData) {
      const branch = await Branch.create(bData);
      
      // Create a "Rahbariyat" department for the manager
      const managementDept = await Department.create({
        name: 'RAHBARIYAT',
        branch_id: branch.id,
        location: '1-qavat, 101-xona'
      });

      // Create Manager for the branch
      const manager = await Employee.create({
        full_name: `Boshliq ${branch.name.split(' ')[0]}`,
        email: `manager_${uuidv4().substring(0,8)}@cbu.uz`,
        position: 'Boshqarma boshlig\'i',
        phone: branch.phone,
        department_id: managementDept.id,
        access_tier: 'MANAGER'
      });

      await branch.update({ manager_id: manager.id });

      // Create some departments
      const depts = ['KASSA MARKAZI', 'IT DEPARTAMENT', 'BUXGALTERIYA', 'XAVFSIZLIK', 'MONITORING'];
      for (const dName of depts) {
        const dept = await Department.create({
          name: dName,
          branch_id: branch.id,
          location: '2-qavat, 204-xona'
        });

        // Add some employees to dept
        for (let i = 1; i <= 3; i++) {
          const emp = await Employee.create({
            full_name: `${dName} Xodimi ${i} (${branch.name.split(' ')[0]})`,
            email: `emp_${uuidv4().substring(0,8)}@cbu.uz`,
            position: 'Mutaxassis',
            department_id: dept.id,
            access_tier: 'STAFF'
          });

          // Assign some assets to employees
          const assetTypes = [
            { name: 'MacBook Pro 14', category: 'IT' },
            { name: 'Ofis stoli L-shape', category: 'OFFICE' },
            { name: 'Samsung 27" Monitor', category: 'IT' }
          ];

          for (const aType of assetTypes) {
            const asset = await Asset.create({
              name: `${aType.name} - ${emp.full_name}`,
              category: aType.category,
              serial_number: `SN-${uuidv4().substring(0,8).toUpperCase()}`,
              status: Math.random() > 0.1 ? 'ASSIGNED' : 'IN_REPAIR',
              purchase_date: new Date(),
              value: 15000000
            });

            await AssetAssignment.create({
              asset_id: asset.id,
              employee_id: emp.id,
              department_id: dept.id,
              branch_id: branch.id,
              assigned_at: new Date()
            });
          }
        }
      }
    }

    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') {
      err.errors.forEach(e => {
        console.error(`VALIDATION ERROR: ${e.path} -> ${e.message} (Value: ${e.value})`);
      });
    } else {
      console.error('Seeding failed:', err);
    }
    process.exit(1);
  }
}

seedRealBranches();
