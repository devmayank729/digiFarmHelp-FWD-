// ============================================
// Add Location Columns to Users Table
// Run this if the migration doesn't work automatically
// Usage: node scripts/add-location-columns.js
// ============================================

const { connectDB, getPool } = require('../config/database');

async function addLocationColumns() {
  try {
    console.log('🔄 Connecting to database...\n');
    await connectDB();
    const pool = getPool();
    const connection = await pool.getConnection();
    
    console.log('🔍 Checking users table columns...\n');
    
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'users' 
      AND COLUMN_NAME IN ('location_city', 'location_state', 'location_district', 'location_pincode')
    `);
    
    const existingColumns = columns.map(col => col.COLUMN_NAME);
    console.log('Existing location columns:', existingColumns);
    
    if (!existingColumns.includes('location_city')) {
      await connection.query(`ALTER TABLE users ADD COLUMN location_city VARCHAR(100) AFTER role`);
      console.log('✅ Added location_city column');
    } else {
      console.log('ℹ️  location_city column already exists');
    }
    
    if (!existingColumns.includes('location_state')) {
      await connection.query(`ALTER TABLE users ADD COLUMN location_state VARCHAR(100) AFTER location_city`);
      console.log('✅ Added location_state column');
    } else {
      console.log('ℹ️  location_state column already exists');
    }
    
    if (!existingColumns.includes('location_district')) {
      await connection.query(`ALTER TABLE users ADD COLUMN location_district VARCHAR(100) AFTER location_state`);
      console.log('✅ Added location_district column');
    } else {
      console.log('ℹ️  location_district column already exists');
    }
    
    if (!existingColumns.includes('location_pincode')) {
      await connection.query(`ALTER TABLE users ADD COLUMN location_pincode VARCHAR(20) AFTER location_district`);
      console.log('✅ Added location_pincode column');
    } else {
      console.log('ℹ️  location_pincode column already exists');
    }
    
    // Add index if it doesn't exist
    try {
      const [indexes] = await connection.query(`
        SELECT INDEX_NAME 
        FROM INFORMATION_SCHEMA.STATISTICS 
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'users' 
        AND INDEX_NAME = 'idx_location'
      `);
      
      if (indexes.length === 0) {
        await connection.query(`
          CREATE INDEX idx_location ON users (location_state, location_city)
        `);
        console.log('✅ Added location index');
      } else {
        console.log('ℹ️  Location index already exists');
      }
    } catch (idxError) {
      console.log('ℹ️  Index check:', idxError.message);
    }
    
    connection.release();
    
    console.log('\n✅ Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
addLocationColumns();

