require('dotenv').config();
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    dialect: 'mysql',
    logging: false
  }
);

async function cleanupIndexes() {
  try {
    console.log('Cleaning up indexes on users table...');
    const [results] = await sequelize.query("SHOW INDEX FROM users");
    
    // We want to keep PRIMARY
    const indexesToDrop = results
      .filter(r => r.Key_name !== 'PRIMARY')
      .map(r => r.Key_name);
    
    // Get unique index names (since SHOW INDEX returns one row per column in a composite index)
    const uniqueIndexNames = [...new Set(indexesToDrop)];
    
    console.log(`Found ${uniqueIndexNames.length} indexes to drop.`);
    
    for (const indexName of uniqueIndexNames) {
      try {
        await sequelize.query(`ALTER TABLE users DROP INDEX \`${indexName}\``);
        console.log(`Dropped index: ${indexName}`);
      } catch (e) {
        console.error(`Failed to drop index ${indexName}: ${e.message}`);
      }
    }

    console.log('Cleanup completed. Re-syncing will recreate necessary unique indexes.');
    process.exit(0);
  } catch (err) {
    console.error('Cleanup failed:', err);
    process.exit(1);
  }
}

cleanupIndexes();
