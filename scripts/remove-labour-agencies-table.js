// ============================================
// Remove Labour Agencies Table from Database
// Run this script to remove the labour_agencies table
// ============================================

const { connectDB, getPool } = require('../config/database');

async function removeLabourAgenciesTable() {
  // Initialize database connection
  await connectDB();

  const pool = getPool();

  try {
    // Drop labour_agencies table if it exists
    await pool.query('DROP TABLE IF EXISTS labour_agencies');
    console.log('✅ labour_agencies table removed successfully');

  } catch (error) {
    console.error('❌ Error removing labour_agencies table:', error);
    throw error;
  }
}

// Run the script
if (require.main === module) {
  removeLabourAgenciesTable()
    .then(() => {
      console.log('✅ Database cleanup completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Database cleanup failed:', error);
      process.exit(1);
    });
}

module.exports = { removeLabourAgenciesTable };