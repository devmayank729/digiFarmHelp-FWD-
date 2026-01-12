// ============================================
// Database Reset Script
// Clears all data and reinitializes with sample data
// Usage: node scripts/reset-database.js
// ============================================

const { connectDB, getPool } = require('../config/database');
const { initDefaultAdmin, initSampleData } = require('../data/init');

async function resetDatabase() {
  try {
    console.log('🔄 Starting database reset...\n');
    
    // Connect to database
    await connectDB();
    const pool = getPool();
    const connection = await pool.getConnection();
    
    console.log('🗑️  Clearing existing data...\n');
    
    // Delete all data from tables (in correct order to respect foreign keys)
    const tables = [
      'orders',
      'kcc_applications',
      'services',
      'labour_agencies',
      'labour',
      'livestock',
      'crop_listings',
      'products',
      'iot_devices',
      'govt_schemes',
      'users'
    ];
    
    // Disable foreign key checks temporarily
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    
    for (const table of tables) {
      try {
        await connection.query(`DELETE FROM ${table}`);
        console.log(`   ✅ Cleared ${table}`);
      } catch (error) {
        console.log(`   ⚠️  Could not clear ${table}: ${error.message}`);
      }
    }
    
    // Re-enable foreign key checks
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    
    console.log('\n✅ All data cleared\n');
    console.log('📦 Initializing default data...\n');
    
    // Initialize admin user
    await initDefaultAdmin();
    
    // Initialize sample data
    await initSampleData();
    
    connection.release();
    
    console.log('\n✅ Database reset completed successfully!');
    console.log('\n📋 Default credentials:');
    console.log('   Admin: admin@digifarmhelp.com / admin123');
    console.log('\n💡 You can now start the server and test the application.');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Database reset failed:', error);
    process.exit(1);
  }
}

// Run the reset
resetDatabase();

