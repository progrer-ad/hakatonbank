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
    console.log('Starting manual migration for Department table...');
    
    // Check if columns exist
    const [results] = await sequelize.query("DESCRIBE departments");
    const columns = results.map(r => r.Field);
    
    if (!columns.includes('parent_id')) {
      await sequelize.query("ALTER TABLE departments ADD COLUMN parent_id CHAR(36) BINARY NULL AFTER manager_id");
      console.log('Added parent_id column');
    }
    
    if (!columns.includes('location')) {
      await sequelize.query("ALTER TABLE departments ADD COLUMN location VARCHAR(255) NULL AFTER parent_id");
      console.log('Added location column');
    }

    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
