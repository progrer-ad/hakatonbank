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

async function checkIndexes() {
  try {
    console.log('Checking indexes on users table...');
    const [results] = await sequelize.query("SHOW INDEX FROM users");
    console.log('Indexes found:');
    results.forEach(r => {
      console.log(`- ${r.Key_name} (${r.Column_name}) - Unique: ${r.Non_unique === 0}`);
    });
    console.log(`Total index entries: ${results.length}`);
    process.exit(0);
  } catch (err) {
    console.error('Failed to check indexes:', err);
    process.exit(1);
  }
}

checkIndexes();
