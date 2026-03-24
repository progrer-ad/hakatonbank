const { Branch, Department, Employee, AssetAssignment, Asset, sequelize } = require('../src/models');

const seedHierarchy = async () => {
  try {
    const branches = await Branch.findAll();
    if (branches.length === 0) {
      console.log('No branches found. Please run seed.js first.');
      process.exit(1);
    }

    const branchId = branches[0].id;

    // 1. Create Main IT Department
    const itDept = await Department.create({
      name: 'IT Departamenti',
      branch_id: branchId,
      location: 'B-blok, 4-qavat'
    });

    // 2. Create Sub-departments
    const softwareDept = await Department.create({
      name: 'Dasturiy ta\'minot bo\'limi',
      branch_id: branchId,
      parent_id: itDept.id,
      location: 'B-blok, 4-qavat, 402-xona'
    });

    const networkDept = await Department.create({
      name: 'Tarmoq infratuzilmasi',
      branch_id: branchId,
      parent_id: itDept.id,
      location: 'B-blok, 3-qavat, Server xonasi'
    });

    // 3. Create Other Departments
    await Department.create({
      name: 'Moliyaviy nazorat',
      branch_id: branchId,
      location: 'A-blok, 2-qavat'
    });

    await Department.create({
      name: 'Xavfsizlik bo\'limi',
      branch_id: branchId,
      location: 'C-blok, 1-qavat'
    });

    // 4. Assign some employees to these departments
    const emps = await Employee.findAll({ limit: 4 });
    if (emps.length >= 3) {
      await emps[0].update({ department_id: softwareDept.id });
      await emps[1].update({ department_id: networkDept.id });
      await emps[2].update({ department_id: itDept.id });
    }

    console.log('Hierarchical departments seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Failed to seed hierarchy:', error);
    process.exit(1);
  }
};

seedHierarchy();
