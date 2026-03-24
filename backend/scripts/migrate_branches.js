const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    dialect: 'mysql',
    logging: console.log
  }
);

async function migrate() {
  try {
    console.log('Starting manual migration for Branch table...');
    
    // Check if columns exist
    const [results] = await sequelize.query("DESCRIBE branches");
    const columns = results.map(r => r.Field);
    
    if (!columns.includes('status')) {
      await sequelize.query("ALTER TABLE branches ADD COLUMN status ENUM('FAOL', 'NOFAOL') DEFAULT 'FAOL' AFTER phone");
      console.log('Added status column');
    }
    
    if (!columns.includes('manager_id')) {
      await sequelize.query("ALTER TABLE branches ADD COLUMN manager_id CHAR(36) BINARY NULL AFTER status");
      console.log('Added manager_id column');
    }

    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
