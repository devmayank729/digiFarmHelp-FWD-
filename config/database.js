// ============================================
// MySQL Connection
// Handles connection, error handling, and reconnection
// ============================================

const mysql = require('mysql2/promise');
require('dotenv').config();

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root@123',
  database: process.env.DB_NAME || 'digifarmhelp',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
};

let pool = null;

// ============================================
// Connect to MySQL
// ============================================
async function connectDB() {
  try {
    // First, connect without database to create it if it doesn't exist
    const tempConnection = await mysql.createConnection({
      host: DB_CONFIG.host,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password
    });

    // Create database if it doesn't exist
    await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\``);
    await tempConnection.end();

    // Now create connection pool with database
    pool = mysql.createPool(DB_CONFIG);
    
    // Test connection
    const connection = await pool.getConnection();
    console.log('✅ MySQL connected successfully');
    console.log(`   Database: ${DB_CONFIG.database}`);
    console.log(`   Host: ${DB_CONFIG.host}`);
    connection.release();

    // Initialize tables
    await initializeTables();
    
  } catch (error) {
    console.error('\n❌ MySQL connection failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('\n🔍 Connection Refused - This usually means:');
      console.error('   • MySQL server is not running');
      console.error('   • Wrong host or port');
      console.error('   • Firewall blocking connection');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('\n🔍 Access Denied - This usually means:');
      console.error('   • Username or password is incorrect');
      console.error('   • User does not have permission to access database');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error('\n🔍 Database Error - This usually means:');
      console.error('   • Database does not exist');
      console.error('   • User does not have permission to create database');
    }
    
    console.error('\n📋 Please check:');
    console.error('1. MySQL server is running');
    console.error('2. Username and password are correct');
    console.error('3. Database user has proper permissions');
    console.error('4. MySQL is accessible on the specified host\n');
    process.exit(1);
  }
}

// ============================================
// Initialize Database Tables
// ============================================
async function initializeTables() {
  const connection = await pool.getConnection();
  
  try {
    // Users table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(20),
        password VARCHAR(255) NOT NULL,
        role ENUM('farmer', 'labour', 'labour_agency', 'service_provider', 'admin') DEFAULT 'farmer',
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        location_district VARCHAR(100),
        location_pincode VARCHAR(20),
        isVerified BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_role (role),
        INDEX idx_location (location_state, location_city)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Products table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sellerId INT,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100),
        price DECIMAL(10, 2) NOT NULL,
        quantity INT DEFAULT 0,
        unit VARCHAR(50),
        imageUrl VARCHAR(500),
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        sellerType ENUM('company', 'farmer', 'merchant') DEFAULT 'farmer',
        isAvailable BOOLEAN DEFAULT TRUE,
        isApproved BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (sellerId) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_seller (sellerId),
        INDEX idx_category (category),
        INDEX idx_sellerType (sellerType),
        INDEX idx_available (isAvailable, isApproved)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Crop Listings table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS crop_listings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        farmerId INT NOT NULL,
        cropName VARCHAR(255) NOT NULL,
        cropType VARCHAR(100),
        quantity DECIMAL(10, 2) NOT NULL,
        unit VARCHAR(50) DEFAULT 'kg',
        pricePerUnit DECIMAL(10, 2) NOT NULL,
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        description TEXT,
        harvestDate DATE,
        isAvailable BOOLEAN DEFAULT TRUE,
        isApproved BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (farmerId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_farmer (farmerId),
        INDEX idx_cropType (cropType),
        INDEX idx_available (isAvailable, isApproved)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Livestock table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS livestock (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sellerId INT NOT NULL,
        animalType VARCHAR(100) NOT NULL,
        breed VARCHAR(255),
        age INT,
        weight DECIMAL(10, 2),
        price DECIMAL(10, 2) NOT NULL,
        description TEXT,
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        healthStatus VARCHAR(100),
        vaccinationStatus VARCHAR(100),
        isAvailable BOOLEAN DEFAULT TRUE,
        isApproved BOOLEAN DEFAULT TRUE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (sellerId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_seller (sellerId),
        INDEX idx_animalType (animalType),
        INDEX idx_available (isAvailable, isApproved)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Labour Requirements table (NEW: Farmers post work requirements)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS labour_requirements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        farmerId INT NOT NULL,
        workType VARCHAR(255) NOT NULL,
        description TEXT,
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        location_district VARCHAR(100),
        requiredWorkers INT DEFAULT 1,
        pricePerDay DECIMAL(10, 2) NOT NULL,
        startDate DATE,
        endDate DATE,
        status ENUM('open', 'filled', 'completed', 'cancelled') DEFAULT 'open',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (farmerId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_farmer (farmerId),
        INDEX idx_status (status),
        INDEX idx_location (location_state, location_city)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Labour Applications table (NEW: Labours apply to requirements)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS labour_applications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        requirementId INT NOT NULL,
        labourId INT NOT NULL,
        status ENUM('pending', 'accepted', 'rejected', 'completed') DEFAULT 'pending',
        appliedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (requirementId) REFERENCES labour_requirements(id) ON DELETE CASCADE,
        FOREIGN KEY (labourId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_requirement (requirementId),
        INDEX idx_labour (labourId),
        INDEX idx_status (status),
        UNIQUE KEY unique_application (requirementId, labourId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Job Postings table (for labour work opportunities)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS job_postings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        farmerId INT NOT NULL,
        workType VARCHAR(255) NOT NULL,
        description TEXT,
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        location_district VARCHAR(100),
        location_pincode VARCHAR(20),
        requiredLabourCount INT DEFAULT 1,
        minWage DECIMAL(10, 2),
        actualWage DECIMAL(10, 2) NOT NULL,
        duration INT DEFAULT 1,
        startDate DATE,
        status ENUM('open', 'filled', 'completed', 'cancelled') DEFAULT 'open',
        applications TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (farmerId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_farmer (farmerId),
        INDEX idx_status (status),
        INDEX idx_location (location_state, location_city)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Legacy Labour table (keep for backward compatibility, but deprecated)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS labour (
        id INT AUTO_INCREMENT PRIMARY KEY,
        labourerId INT NOT NULL,
        skills TEXT,
        experienceYears INT,
        dailyWage DECIMAL(10, 2),
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        availability VARCHAR(50) DEFAULT 'available',
        isVerified BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (labourerId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_labourer (labourerId),
        INDEX idx_verified (isVerified)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Labour Agencies table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS labour_agencies (
        id INT AUTO_INCREMENT PRIMARY KEY,
        agencyId INT NOT NULL,
        agencyName VARCHAR(255) NOT NULL,
        description TEXT,
        services TEXT,
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        contactPhone VARCHAR(20),
        isVerified BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (agencyId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_agency (agencyId),
        INDEX idx_verified (isVerified)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Service Requirements table (NEW: Farmers post service needs)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS service_requirements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        farmerId INT NOT NULL,
        serviceType VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        location_district VARCHAR(100),
        recommendedWorkers INT,
        recommendedPrice DECIMAL(10, 2),
        farmerPrice DECIMAL(10, 2) NOT NULL,
        workerCount INT NOT NULL DEFAULT 1,
        workMode ENUM('individual', 'team') DEFAULT 'individual',
        teamMembers TEXT,
        status ENUM('open', 'filled', 'completed', 'cancelled') DEFAULT 'open',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (farmerId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_farmer (farmerId),
        INDEX idx_status (status),
        INDEX idx_serviceType (serviceType),
        INDEX idx_location (location_state, location_city)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Service Applications table (NEW: Workers apply to service requirements)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS service_applications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        requirementId INT NOT NULL,
        workerId INT NOT NULL,
        workMode ENUM('individual', 'team') DEFAULT 'individual',
        teamMembers TEXT,
        status ENUM('pending', 'accepted', 'rejected', 'completed') DEFAULT 'pending',
        appliedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (requirementId) REFERENCES service_requirements(id) ON DELETE CASCADE,
        FOREIGN KEY (workerId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_requirement (requirementId),
        INDEX idx_worker (workerId),
        INDEX idx_status (status),
        UNIQUE KEY unique_service_application (requirementId, workerId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Legacy Services table (keep for backward compatibility, but deprecated)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS services (
        id INT AUTO_INCREMENT PRIMARY KEY,
        providerId INT NOT NULL,
        serviceType VARCHAR(100) NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        pricing DECIMAL(10, 2) NOT NULL,
        unit VARCHAR(50) DEFAULT 'per service',
        location_city VARCHAR(100),
        location_state VARCHAR(100),
        availability VARCHAR(50) DEFAULT 'available',
        isApproved BOOLEAN DEFAULT TRUE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (providerId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_provider (providerId),
        INDEX idx_serviceType (serviceType),
        INDEX idx_available (availability, isApproved)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // KCC Applications table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS kcc_applications (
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

    // IoT Devices table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS iot_devices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        deviceName VARCHAR(255) NOT NULL,
        deviceId VARCHAR(255),
        deviceType VARCHAR(100),
        location VARCHAR(255),
        status VARCHAR(50) DEFAULT 'active',
        lastReading JSON,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user (userId),
        INDEX idx_status (status),
        INDEX idx_deviceId (deviceId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Government Schemes table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS govt_schemes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        eligibility TEXT,
        benefits TEXT,
        applicationLink VARCHAR(500),
        category VARCHAR(100),
        location_state VARCHAR(100),
        location_district VARCHAR(100),
        isActive BOOLEAN DEFAULT TRUE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category (category),
        INDEX idx_active (isActive),
        INDEX idx_location_state (location_state)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Orders table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        buyerId INT NOT NULL,
        productId INT,
        cropId INT,
        productType ENUM('product', 'crop', 'livestock') NOT NULL,
        productName VARCHAR(255) NOT NULL,
        quantity DECIMAL(10, 2) NOT NULL,
        unit VARCHAR(50),
        pricePerUnit DECIMAL(10, 2) NOT NULL,
        totalAmount DECIMAL(10, 2) NOT NULL,
        sellerType ENUM('company', 'farmer', 'merchant') DEFAULT 'farmer',
        sellerId INT,
        deliveryAddress TEXT,
        pickupLocation VARCHAR(500),
        paymentMethod VARCHAR(50),
        paymentStatus VARCHAR(50) DEFAULT 'pending',
        orderStatus VARCHAR(50) DEFAULT 'pending',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (buyerId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (productId) REFERENCES products(id) ON DELETE SET NULL,
        FOREIGN KEY (cropId) REFERENCES crop_listings(id) ON DELETE SET NULL,
        INDEX idx_buyer (buyerId),
        INDEX idx_product (productId),
        INDEX idx_crop (cropId),
        INDEX idx_status (orderStatus, paymentStatus)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Order tracking table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS order_tracking (
        id INT AUTO_INCREMENT PRIMARY KEY,
        orderId INT NOT NULL,
        status VARCHAR(50) NOT NULL,
        description TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (orderId) REFERENCES orders(id) ON DELETE CASCADE,
        INDEX idx_order (orderId),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Add missing columns to existing tables (for migrations)
    try {
      // Check and add location columns to users table if they don't exist
      const [userTables] = await connection.query(`
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = ? 
        AND TABLE_NAME = 'users'
      `, [DB_CONFIG.database]);
      
      if (userTables.length > 0) {
        const [userColumns] = await connection.query(`
          SELECT COLUMN_NAME 
          FROM INFORMATION_SCHEMA.COLUMNS 
          WHERE TABLE_SCHEMA = ? 
          AND TABLE_NAME = 'users' 
          AND COLUMN_NAME IN ('location_city', 'location_state', 'location_district', 'location_pincode')
        `, [DB_CONFIG.database]);
        
        const existingColumns = userColumns.map(col => col.COLUMN_NAME);
        
        if (!existingColumns.includes('location_city')) {
          await connection.query(`ALTER TABLE users ADD COLUMN location_city VARCHAR(100) AFTER role`);
          console.log('✅ Added location_city column to users table');
        }
        if (!existingColumns.includes('location_state')) {
          await connection.query(`ALTER TABLE users ADD COLUMN location_state VARCHAR(100) AFTER location_city`);
          console.log('✅ Added location_state column to users table');
        }
        if (!existingColumns.includes('location_district')) {
          await connection.query(`ALTER TABLE users ADD COLUMN location_district VARCHAR(100) AFTER location_state`);
          console.log('✅ Added location_district column to users table');
        }
        if (!existingColumns.includes('location_pincode')) {
          await connection.query(`ALTER TABLE users ADD COLUMN location_pincode VARCHAR(20) AFTER location_district`);
          console.log('✅ Added location_pincode column to users table');
        }
        
        // Add location index if it doesn't exist
        try {
          const [indexes] = await connection.query(`
            SELECT INDEX_NAME 
            FROM INFORMATION_SCHEMA.STATISTICS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'users' 
            AND INDEX_NAME = 'idx_location'
          `, [DB_CONFIG.database]);
          
          if (indexes.length === 0) {
            await connection.query(`
              CREATE INDEX idx_location ON users (location_state, location_city)
            `);
            console.log('✅ Added location index to users table');
          }
        } catch (idxError) {
          // Index might already exist, ignore
          console.log('ℹ️  Location index check:', idxError.message);
        }
      }
      
      // Check if iot_devices table exists
      const [tables] = await connection.query(`
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = ? 
        AND TABLE_NAME = 'iot_devices'
      `, [DB_CONFIG.database]);
      
      if (tables.length > 0) {
        // Table exists, check if deviceId column exists
        const [columns] = await connection.query(`
          SELECT COLUMN_NAME 
          FROM INFORMATION_SCHEMA.COLUMNS 
          WHERE TABLE_SCHEMA = ? 
          AND TABLE_NAME = 'iot_devices' 
          AND COLUMN_NAME = 'deviceId'
        `, [DB_CONFIG.database]);
        
        if (columns.length === 0) {
          // Add deviceId column
          await connection.query(`
            ALTER TABLE iot_devices 
            ADD COLUMN deviceId VARCHAR(255) AFTER deviceName
          `);
          
          // Add index if it doesn't exist
          try {
            await connection.query(`
              CREATE INDEX idx_deviceId ON iot_devices (deviceId)
            `);
          } catch (idxError) {
            // Index might already exist, ignore
          }
          
          console.log('✅ Added deviceId column to iot_devices table');
        }
      }
      
      // Add rental columns to products table if they don't exist
      const [productTables] = await connection.query(`
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = ? 
        AND TABLE_NAME = 'products'
      `, [DB_CONFIG.database]);
      
      if (productTables.length > 0) {
        const [productColumns] = await connection.query(`
          SELECT COLUMN_NAME 
          FROM INFORMATION_SCHEMA.COLUMNS 
          WHERE TABLE_SCHEMA = ? 
          AND TABLE_NAME = 'products' 
          AND COLUMN_NAME IN ('isRental', 'rentalPrice', 'hasOperator', 'operatorPrice')
        `, [DB_CONFIG.database]);
        
        const existingProductColumns = productColumns.map(col => col.COLUMN_NAME);
        
        if (!existingProductColumns.includes('isRental')) {
          await connection.query(`ALTER TABLE products ADD COLUMN isRental BOOLEAN DEFAULT FALSE AFTER sellerType`);
          console.log('✅ Added isRental column to products table');
        }
        if (!existingProductColumns.includes('rentalPrice')) {
          await connection.query(`ALTER TABLE products ADD COLUMN rentalPrice DECIMAL(10, 2) AFTER isRental`);
          console.log('✅ Added rentalPrice column to products table');
        }
        if (!existingProductColumns.includes('hasOperator')) {
          await connection.query(`ALTER TABLE products ADD COLUMN hasOperator BOOLEAN DEFAULT FALSE AFTER rentalPrice`);
          console.log('✅ Added hasOperator column to products table');
        }
        if (!existingProductColumns.includes('operatorPrice')) {
          await connection.query(`ALTER TABLE products ADD COLUMN operatorPrice DECIMAL(10, 2) AFTER hasOperator`);
          console.log('✅ Added operatorPrice column to products table');
        }
      }
    } catch (migrationError) {
      // Migration error - log but don't fail
      console.log('ℹ️  Migration check:', migrationError.message);
    }

    console.log('✅ Database tables initialized');
    
    // Populate database with sample data
    await populateSampleData();
  } catch (error) {
    console.error('❌ Error initializing tables:', error);
    throw error;
  } finally {
    connection.release();
  }
}

// ============================================
// Populate Database with Sample Data
// ============================================
async function populateSampleData() {
  const connection = await pool.getConnection();
  
  try {
    console.log('🌱 Populating database with sample data...');
    
    // Check if data already exists
    const [existingUsers] = await connection.query('SELECT COUNT(*) as count FROM users');
    if (existingUsers[0].count > 0) {
      console.log('ℹ️  Sample data already exists, skipping population');
      return;
    }

    // Insert sample users (3 users)
    const usersData = [
      ['Rajesh Kumar', 'rajesh.farmer@email.com', '9876543210', '$2b$10$hashedpassword1', 'farmer', 'Delhi', 'Delhi', 'North Delhi', '110001', true],
      ['Priya Sharma', 'priya.labour@email.com', '9876543211', '$2b$10$hashedpassword2', 'labour', 'Mumbai', 'Maharashtra', 'Mumbai Suburban', '400001', true],
      ['Admin User', 'admin@digifarmhelp.com', '9876543212', '$2b$10$hashedpassword3', 'admin', 'Delhi', 'Delhi', 'Central Delhi', '110002', true]
    ];

    for (const user of usersData) {
      await connection.query(`
        INSERT INTO users (name, email, phone, password, role, location_city, location_state, location_district, location_pincode, isVerified) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, user);
    }
    console.log('✅ Inserted sample users');

    // Insert sample products (3 products)
    const productsData = [
      [1, 'Tractor', 'Powerful tractor for farming operations', 'Machinery', 500000.00, 5, 'unit', 'tractor.jpg', 'Delhi', 'Delhi', 'company', true, true],
      [1, 'Fertilizer', 'High-quality NPK fertilizer', 'Fertilizer', 1200.00, 100, 'bags', 'fertilizer.jpg', 'Delhi', 'Delhi', 'farmer', true, true],
      [1, 'Pesticide Spray', 'Effective pesticide for crop protection', 'Pesticide', 2500.00, 20, 'bottles', 'pesticide.jpg', 'Delhi', 'Delhi', 'farmer', true, true]
    ];

    for (const product of productsData) {
      await connection.query(`
        INSERT INTO products (sellerId, name, description, category, price, quantity, unit, imageUrl, location_city, location_state, sellerType, isAvailable, isApproved) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, product);
    }
    console.log('✅ Inserted sample products');

    // Insert sample crop listings (3 crops)
    const cropsData = [
      [1, 'Wheat', 'Grain', 1000.00, 'kg', 25.00, 'Delhi', 'Delhi', 'High-quality wheat harvest', '2024-12-15', true, true],
      [1, 'Rice', 'Grain', 800.00, 'kg', 30.00, 'Delhi', 'Delhi', 'Premium basmati rice', '2024-11-20', true, true],
      [1, 'Tomatoes', 'Vegetable', 500.00, 'kg', 15.00, 'Delhi', 'Delhi', 'Fresh organic tomatoes', '2024-12-10', true, true]
    ];

    for (const crop of cropsData) {
      await connection.query(`
        INSERT INTO crop_listings (farmerId, cropName, cropType, quantity, unit, pricePerUnit, location_city, location_state, description, harvestDate, isAvailable, isApproved) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, crop);
    }
    console.log('✅ Inserted sample crop listings');

    // Insert sample livestock (3 animals)
    const livestockData = [
      [1, 'Cow', 'Jersey', 4, 450.00, 150000.00, 'Healthy milking cow', 'Delhi', 'Delhi', 'Excellent', 'Vaccinated', true, true],
      [1, 'Buffalo', 'Murrah', 5, 550.00, 180000.00, 'High milk yielding buffalo', 'Delhi', 'Delhi', 'Good', 'Vaccinated', true, true],
      [1, 'Goat', 'Boer', 2, 35.00, 25000.00, 'Meat goat breed', 'Delhi', 'Delhi', 'Excellent', 'Vaccinated', true, true]
    ];

    for (const animal of livestockData) {
      await connection.query(`
        INSERT INTO livestock (sellerId, animalType, breed, age, weight, price, description, location_city, location_state, healthStatus, vaccinationStatus, isAvailable, isApproved) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, animal);
    }
    console.log('✅ Inserted sample livestock');

    // Insert sample labour requirements (3 requirements)
    const labourReqData = [
      [1, 'Harvesting', 'Need experienced harvesters for wheat crop', 'Delhi', 'Delhi', 'North Delhi', 10, 300.00, '2024-12-20', '2024-12-25', 'open'],
      [1, 'Ploughing', 'Tractor ploughing service required', 'Delhi', 'Delhi', 'North Delhi', 2, 500.00, '2024-12-15', '2024-12-16', 'open'],
      [1, 'Irrigation', 'Need workers for irrigation setup', 'Delhi', 'Delhi', 'North Delhi', 5, 250.00, '2024-12-18', '2024-12-22', 'open']
    ];

    for (const req of labourReqData) {
      await connection.query(`
        INSERT INTO labour_requirements (farmerId, workType, description, location_city, location_state, location_district, requiredWorkers, pricePerDay, startDate, endDate, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, req);
    }
    console.log('✅ Inserted sample labour requirements');

    // Insert sample job postings (3 postings)
    const jobPostingsData = [
      [1, 'Farm Hand', 'General farm work including planting and maintenance', 'Delhi', 'Delhi', 'North Delhi', '110001', 3, 250.00, 300.00, 30, '2024-12-20', 'open'],
      [1, 'Harvester', 'Experienced harvesters needed for tomato harvest', 'Delhi', 'Delhi', 'North Delhi', '110001', 5, 200.00, 250.00, 15, '2024-12-15', 'open'],
      [1, 'Tractor Operator', 'Need skilled tractor operator for ploughing', 'Delhi', 'Delhi', 'North Delhi', '110001', 1, 400.00, 450.00, 7, '2024-12-18', 'open']
    ];

    for (const job of jobPostingsData) {
      await connection.query(`
        INSERT INTO job_postings (farmerId, workType, description, location_city, location_state, location_district, location_pincode, requiredLabourCount, minWage, actualWage, duration, startDate, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, job);
    }
    console.log('✅ Inserted sample job postings');

    // Insert sample labour profiles (3 profiles)
    const labourData = [
      [2, 'Harvesting, Planting, Irrigation', 5, 300.00, 'Mumbai', 'Maharashtra', 'available', true],
      [2, 'Farm Maintenance, Animal Care', 3, 250.00, 'Mumbai', 'Maharashtra', 'available', true],
      [2, 'Tractor Operation, Repair', 7, 400.00, 'Mumbai', 'Maharashtra', 'available', true]
    ];

    for (const labour of labourData) {
      await connection.query(`
        INSERT INTO labour (labourerId, skills, experienceYears, dailyWage, location_city, location_state, availability, isVerified) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, labour);
    }
    console.log('✅ Inserted sample labour profiles');

    // Insert sample labour agencies (3 agencies - but we only have 3 users, so using user 2 as agency)
    const agenciesData = [
      [2, 'AgriLabour Solutions', 'Professional agricultural labour services', 'Harvesting, Planting, Irrigation, Farm Maintenance', 'Mumbai', 'Maharashtra', '9876543211', true],
      [2, 'FarmHands Agency', 'Reliable farm workers for all agricultural needs', 'Seasonal Work, Equipment Operation, Pest Control', 'Mumbai', 'Maharashtra', '9876543211', true],
      [2, 'GreenField Labour', 'Specialized farming labour services', 'Irrigation, Harvesting, Crop Maintenance', 'Mumbai', 'Maharashtra', '9876543211', true]
    ];

    for (const agency of agenciesData) {
      await connection.query(`
        INSERT INTO labour_agencies (agencyId, agencyName, description, services, location_city, location_state, contactPhone, isVerified) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, agency);
    }
    console.log('✅ Inserted sample labour agencies');

    // Insert sample service requirements (3 requirements)
    const serviceReqData = [
      [1, 'Pest Control', 'Need pest control service for wheat crop', 'Delhi', 'Delhi', 'North Delhi', 2, 1500.00, 2000.00, 2, 'individual', null, 'open'],
      [1, 'Soil Testing', 'Professional soil testing and analysis required', 'Delhi', 'Delhi', 'North Delhi', 1, 800.00, 1000.00, 1, 'individual', null, 'open'],
      [1, 'Equipment Repair', 'Tractor repair and maintenance needed', 'Delhi', 'Delhi', 'North Delhi', 1, 2000.00, 2500.00, 1, 'individual', null, 'open']
    ];

    for (const req of serviceReqData) {
      await connection.query(`
        INSERT INTO service_requirements (farmerId, serviceType, description, location_city, location_state, location_district, recommendedWorkers, recommendedPrice, farmerPrice, workerCount, workMode, teamMembers, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, req);
    }
    console.log('✅ Inserted sample service requirements');

    // Insert sample services (3 services)
    const servicesData = [
      [2, 'Pest Control', 'Organic Pest Control Service', 'Safe and effective pest control using organic methods', 1500.00, 'per acre', 'Mumbai', 'Maharashtra', 'available', true],
      [2, 'Soil Testing', 'Comprehensive Soil Analysis', 'Complete soil testing including pH, nutrients, and recommendations', 800.00, 'per sample', 'Mumbai', 'Maharashtra', 'available', true],
      [2, 'Equipment Repair', 'Farm Equipment Maintenance', 'Repair and maintenance of tractors and farming equipment', 2000.00, 'per service', 'Mumbai', 'Maharashtra', 'available', true]
    ];

    for (const service of servicesData) {
      await connection.query(`
        INSERT INTO services (providerId, serviceType, name, description, pricing, unit, location_city, location_state, availability, isApproved) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, service);
    }
    console.log('✅ Inserted sample services');

    // Insert sample KCC applications (3 applications)
    const kccData = [
      [1, 'Rajesh Kumar', '123456789012', '9876543210', '123 Farm Road', 'Delhi', 'Delhi', 'North Delhi', '110001', 5.5, '1234567890', 'SBIN0001234', 'State Bank of India', 200000.00, 'Purchase of farming equipment and seeds', 'approved'],
      [1, 'Rajesh Kumar', '234567890123', '9876543210', '123 Farm Road', 'Delhi', 'Delhi', 'North Delhi', '110001', 3.2, '2345678901', 'HDFC0002345', 'HDFC Bank', 150000.00, 'Irrigation system installation', 'pending'],
      [1, 'Rajesh Kumar', '345678901234', '9876543210', '123 Farm Road', 'Delhi', 'Delhi', 'North Delhi', '110001', 2.8, '3456789012', 'ICIC0003456', 'ICICI Bank', 100000.00, 'Fertilizer and pesticide purchase', 'under_review']
    ];

    for (const kcc of kccData) {
      await connection.query(`
        INSERT INTO kcc_applications (applicantId, farmerName, aadhaar, phone, address_street, address_city, address_state, address_district, address_pincode, landSize, bank_accountNumber, bank_ifsc, bank_bankName, loanAmount, purpose, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, kcc);
    }
    console.log('✅ Inserted sample KCC applications');

    // Insert sample IoT devices (3 devices)
    const iotData = [
      [1, 'Smart Irrigation Controller', 'IRR-001', 'Irrigation', 'Field A, Delhi Farm', 'active', '{"moisture": 45, "temperature": 28, "lastUpdate": "2024-12-10T10:00:00Z"}'],
      [1, 'Weather Station', 'WTH-001', 'Weather', 'Main Farm, Delhi', 'active', '{"temperature": 32, "humidity": 65, "rainfall": 0, "lastUpdate": "2024-12-10T10:00:00Z"}'],
      [1, 'Soil Moisture Sensor', 'SOIL-001', 'Soil', 'Farm Field, Delhi', 'active', '{"moisture": 52, "ph": 6.8, "lastUpdate": "2024-12-10T10:00:00Z"}']
    ];

    for (const device of iotData) {
      await connection.query(`
        INSERT INTO iot_devices (userId, deviceName, deviceId, deviceType, location, status, lastReading) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, device);
    }
    console.log('✅ Inserted sample IoT devices');

    // Insert sample government schemes (3 schemes)
    const schemesData = [
      ['PM Kisan Samman Nidhi', 'Direct income support to farmers', 'Small and marginal farmers with landholding', '₹6000 per year in three installments', 'https://pmkisan.gov.in', 'Income Support', 'Delhi', 'All Districts', true],
      ['Pradhan Mantri Fasal Bima Yojana', 'Crop insurance scheme', 'All farmers growing notified crops', 'Risk coverage for crop loss due to natural calamities', 'https://pmfby.gov.in', 'Insurance', 'Delhi', 'All Districts', true],
      ['Soil Health Card Scheme', 'Soil testing and recommendations', 'All farmers', 'Free soil testing and fertilizer recommendations', 'https://soilhealth.dac.gov.in', 'Soil Health', 'Delhi', 'North Delhi', true]
    ];

    for (const scheme of schemesData) {
      await connection.query(`
        INSERT INTO govt_schemes (title, description, eligibility, benefits, applicationLink, category, location_state, location_district, isActive) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, scheme);
    }
    console.log('✅ Inserted sample government schemes');

    // Insert sample orders (3 orders)
    const ordersData = [
      [2, 1, null, 'product', 'Tractor', 1.00, 'unit', 500000.00, 500000.00, 'company', 1, '123 Labour Colony, Mumbai', 'Field A, Delhi', 'online', 'completed', 'delivered'],
      [2, null, 1, 'crop', 'Wheat', 50.00, 'kg', 25.00, 1250.00, 'farmer', 1, '456 Worker Street, Mumbai', 'Farm B, Delhi', 'cash', 'paid', 'pending'],
      [2, 2, null, 'product', 'Fertilizer', 10.00, 'bags', 1200.00, 12000.00, 'farmer', 1, '123 Labour Colony, Mumbai', 'Farm A, Delhi', 'online', 'paid', 'shipped']
    ];

    for (const order of ordersData) {
      await connection.query(`
        INSERT INTO orders (buyerId, productId, cropId, productType, productName, quantity, unit, pricePerUnit, totalAmount, sellerType, sellerId, deliveryAddress, pickupLocation, paymentMethod, paymentStatus, orderStatus) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, order);
    }
    console.log('✅ Inserted sample orders');

    // Insert sample order tracking (3 tracking entries per order = 9 total)
    const trackingData = [
      [1, 'ordered', 'Order placed successfully'],
      [1, 'confirmed', 'Order confirmed by seller'],
      [1, 'shipped', 'Order shipped from seller location'],
      [1, 'delivered', 'Order delivered to buyer'],
      [2, 'ordered', 'Order placed successfully'],
      [2, 'confirmed', 'Order confirmed by seller'],
      [3, 'ordered', 'Order placed successfully'],
      [3, 'confirmed', 'Order confirmed by seller'],
      [3, 'shipped', 'Order shipped from seller location']
    ];

    for (const track of trackingData) {
      await connection.query(`
        INSERT INTO order_tracking (orderId, status, description) 
        VALUES (?, ?, ?)
      `, track);
    }
    console.log('✅ Inserted sample order tracking');

    console.log('🎉 Sample data population completed successfully!');
    
  } catch (error) {
    console.error('❌ Error populating sample data:', error);
    throw error;
  } finally {
    connection.release();
  }
}

// ============================================
// Get Database Pool
// ============================================
function getPool() {
  if (!pool) {
    throw new Error('Database pool not initialized. Call connectDB() first.');
  }
  return pool;
}

// ============================================
// Graceful Shutdown
// ============================================
function handleShutdownSignal(signal) {
  return async () => {
    try {
      console.log(`Received ${signal} - shutting down database pool`);
      if (pool) {
        await pool.end();
        console.log('MySQL connection pool closed');
      }
    } catch (e) {
      console.error('Error during pool shutdown:', e && e.stack ? e.stack : e);
    } finally {
      // Exit with 0 for graceful shutdown
      process.exit(0);
    }
  };
}

process.on('SIGINT', handleShutdownSignal('SIGINT'));
process.on('SIGTERM', handleShutdownSignal('SIGTERM'));

module.exports = { connectDB, getPool };
