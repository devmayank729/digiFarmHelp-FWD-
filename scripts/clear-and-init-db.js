// ============================================
// Clear Database and Reinitialize
// Run this script to clear all data and start fresh
// ============================================

const { connectDB, getPool } = require('../config/database');
const { initDefaultAdmin, initSampleData } = require('../data/init');

async function clearAndInit() {
  try {
    console.log('🔄 Connecting to database...');
    await connectDB();
    const pool = getPool();
    const connection = await pool.getConnection();
    
    console.log('🗑️  Clearing all data...');
    
    // Delete all data from tables (in correct order to respect foreign keys)
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    
    await connection.query('DELETE FROM orders');
    await connection.query('DELETE FROM iot_devices');
    await connection.query('DELETE FROM kcc_applications');
    await connection.query('DELETE FROM services');
    await connection.query('DELETE FROM labour');
    await connection.query('DELETE FROM labour_agencies');
    await connection.query('DELETE FROM livestock');
    await connection.query('DELETE FROM crop_listings');
    await connection.query('DELETE FROM products');
    await connection.query('DELETE FROM govt_schemes');
    await connection.query('DELETE FROM users WHERE role != "admin"'); // Keep admin user
    
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    
    console.log('✅ Database cleared');
    
    // Reinitialize admin and sample data
    console.log('🔄 Initializing fresh data...');
    await initDefaultAdmin();
    await initSampleData();
    
    console.log('✅ Database reinitialized with fresh sample data');
    
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

clearAndInit();

