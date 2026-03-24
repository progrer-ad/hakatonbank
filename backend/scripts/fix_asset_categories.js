const mysqli = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
  const connection = await mysqli.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME
  });

  try {
    console.log('1. Adding new values to ENUM...');
    await connection.execute(`
      ALTER TABLE assets 
      MODIFY COLUMN category ENUM('IT', 'NETWORK', 'SECURITY', 'OFFICE', 'SERVER', 'OTHER', 'HARDWARE', 'SOFTWARE', 'FURNITURE')
    `);
    
    console.log('2. Mapping old categories to new ones...');
    await connection.execute("UPDATE assets SET category = 'HARDWARE' WHERE category = 'IT'");
    await connection.execute("UPDATE assets SET category = 'FURNITURE' WHERE category = 'OFFICE'");
    
    console.log('3. Updating assets table category column ENUM (final list)...');
    await connection.execute(`
      ALTER TABLE assets 
      MODIFY COLUMN category ENUM('HARDWARE', 'SOFTWARE', 'NETWORK', 'SECURITY', 'SERVER', 'FURNITURE', 'OTHER') 
      DEFAULT 'HARDWARE'
    `);
    console.log('Migration successful!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await connection.end();
  }
}

migrate();
