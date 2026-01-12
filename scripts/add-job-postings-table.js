// ============================================
// Add Job Postings Table to Database
// Run this script to add the job_postings table
// ============================================

const { connectDB, getPool } = require('../config/database');

async function createJobPostingsTable() {
  // Initialize database connection
  await connectDB();

  const pool = getPool();

  try {
    // Create job_postings table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS job_postings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        farmerId VARCHAR(255) NOT NULL,
        workType VARCHAR(50) NOT NULL,
        description TEXT,
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        location_district VARCHAR(100),
        location_pincode VARCHAR(20),
        requiredLabourCount INT DEFAULT 1,
        minWage DECIMAL(10,2) DEFAULT 0,
        actualWage DECIMAL(10,2) DEFAULT 0,
        duration INT DEFAULT 1,
        startDate DATETIME NOT NULL,
        status ENUM('open', 'assigned', 'in_progress', 'completed', 'cancelled') DEFAULT 'open',
        assignedLabour VARCHAR(255),
        applications JSON,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_farmer (farmerId),
        INDEX idx_status (status),
        INDEX idx_location (location_city, location_state)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ job_postings table created successfully');

  } catch (error) {
    console.error('❌ Error creating job_postings table:', error);
    throw error;
  }
}

// Run the script
if (require.main === module) {
  createJobPostingsTable()
    .then(() => {
      console.log('✅ Database update completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Database update failed:', error);
      process.exit(1);
    });
}

module.exports = { createJobPostingsTable };