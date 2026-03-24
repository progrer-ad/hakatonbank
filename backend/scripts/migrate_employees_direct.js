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
    console.log('Starting manual migration for Employee table...');
    
    // Check if columns exist
    const [results] = await sequelize.query("DESCRIBE employees");
    const columns = results.map(r => r.Field);
    
    if (!columns.includes('phone')) {
      await sequelize.query("ALTER TABLE employees ADD COLUMN phone VARCHAR(255) NULL AFTER position");
      console.log('Added phone column');
    }
    
    if (!columns.includes('access_tier')) {
      await sequelize.query("ALTER TABLE employees ADD COLUMN access_tier VARCHAR(255) NULL DEFAULT 'Tier 1' AFTER phone");
      console.log('Added access_tier column');
    }

    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
