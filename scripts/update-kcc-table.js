// ============================================
// Update KCC Table Schema
// ============================================

const mysql = require('mysql2/promise');
require('dotenv').config();

async function updateKccTable() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'P1r2a3j4',
    database: process.env.DB_NAME || 'digifarmhelp'
  });

  try {
    console.log('Updating KCC applications table schema...');

    await connection.query('DROP TABLE IF EXISTS kcc_applications');
    console.log('✅ Dropped old kcc_applications table');

    await connection.query(`
      CREATE TABLE kcc_applications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        applicantId INT NOT NULL,
        farmerName VARCHAR(255) NOT NULL,
        aadhaar VARCHAR(20),
        phone VARCHAR(20) NOT NULL,
        address_street VARCHAR(255),
        address_city VARCHAR(100),
        address_state VARCHAR(100),
        address_district VARCHAR(100),
        address_pincode VARCHAR(20),
        landSize DECIMAL(10, 2) NOT NULL,
        bank_accountNumber VARCHAR(50),
        bank_ifsc VARCHAR(20),
        bank_bankName VARCHAR(255),
        loanAmount DECIMAL(12, 2) NOT NULL,
        purpose TEXT,
        status VARCHAR(50) DEFAULT 'pending',
        submittedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        reviewedAt TIMESTAMP NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (applicantId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_applicant (applicantId),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log('✅ Created new kcc_applications table with correct schema');

  } catch (error) {
    console.error('❌ Error updating table:', error);
  } finally {
    await connection.end();
  }
}

updateKccTable();