const { Employee, Department, sequelize } = require('../src/models');

const addEmployees = async () => {
  try {
    const depts = await Department.findAll();
    if (depts.length === 0) {
      console.log('No departments found. Please run seed.js first.');
      process.exit(1);
    }

    const sampleEmployees = [
      { 
        full_name: 'Azizbek Karimov', 
        email: 'a.karimov@cbu.uz', 
        position: 'Bosh mutaxassis', 
        department_id: depts[0].id,
        phone: '+998 71 234 45 67',
        access_tier: 'Tier 2'
      },
      { 
        full_name: 'Dilnoza Rahmonova', 
        email: 'd.rahmonova@cbu.uz', 
        position: 'Bosh tahlilchi', 
        department_id: depts[0].id,
        phone: '+998 71 212 90 00',
        access_tier: 'Tier 1'
      },
      { 
        full_name: 'Sardorbek Olimov', 
        email: 's.olimov@cbu.uz', 
        position: 'Tizim administratori', 
        department_id: depts[0].id,
        phone: '+998 90 123 45 67',
        access_tier: 'Tier 3'
      },
      { 
        full_name: 'Zuhra Ikromova', 
        email: 'z.ikromova@cbu.uz', 
        position: 'Kadrlar bo\'yicha menedjer', 
        department_id: depts.length > 2 ? depts[2].id : depts[0].id,
        phone: '+998 93 555 11 22',
        access_tier: 'Tier 1'
      }
    ];

    for (const empData of sampleEmployees) {
      // Check if exists by email
      const [emp, created] = await Employee.findOrCreate({
        where: { email: empData.email },
        defaults: empData
      });
      if (!created) {
        await emp.update(empData);
        console.log(`Updated employee: ${empData.full_name}`);
      } else {
        console.log(`Created employee: ${empData.full_name}`);
      }
    }

    console.log('Sample employees added successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Failed to add employees:', error);
    process.exit(1);
  }
};

addEmployees();
