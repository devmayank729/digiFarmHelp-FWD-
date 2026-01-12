// ============================================
// MySQL Storage Layer
// Replaces MongoDB/Mongoose with MySQL
// Maintains same interface for backward compatibility
// ============================================

const { getPool } = require('../config/database');
const bcrypt = require('bcryptjs');

// Helper to build WHERE clause from query object
function buildWhereClause(queryObj) {
  if (!queryObj || Object.keys(queryObj).length === 0) {
    return { sql: '1=1', params: [] };
  }
  
  const conditions = [];
  const params = [];
  
  for (const [key, value] of Object.entries(queryObj)) {
    if (value === null || value === undefined) {
      conditions.push(`${key} IS NULL`);
    } else if (Array.isArray(value)) {
      const placeholders = value.map(() => '?').join(',');
      conditions.push(`${key} IN (${placeholders})`);
      params.push(...value);
    } else if (typeof value === 'boolean') {
      // Handle boolean values (MySQL stores as TINYINT: 1 = true, 0 = false)
      conditions.push(`${key} = ?`);
      params.push(value ? 1 : 0);
    } else {
      conditions.push(`${key} = ?`);
      params.push(value);
    }
  }
  
  return {
    sql: conditions.join(' AND '),
    params
  };
}

// Helper to convert MySQL row to object with _id
function toObject(row) {
  if (!row) return null;
  return { ...row, _id: row.id.toString() };
}

// Helper to populate user data
async function populateUser(userId, fields = 'name email phone') {
  if (!userId) return null;
  const pool = getPool();
  const [rows] = await pool.query('SELECT id, name, email, phone FROM users WHERE id = ?', [userId]);
  if (rows.length === 0) return null;
  const user = rows[0];
  const result = {};
  if (fields.includes('name')) result.name = user.name;
  if (fields.includes('email')) result.email = user.email;
  if (fields.includes('phone')) result.phone = user.phone;
  return result;
}

// ============================================
// User Storage
// ============================================
const UserStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM users ORDER BY createdAt DESC');
    return rows.map(toObject);
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
      return rows.length > 0 ? toObject(rows[0]) : null;
    } catch (error) {
      return null;
    }
  },

  async findByEmail(email) {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
    if (rows.length > 0) {
      const user = toObject(rows[0]);
      // Ensure _id is set for compatibility
      if (!user._id && user.id) {
        user._id = user.id.toString();
      }
      return user;
    }
    return null;
  },

  async create(userData) {
    try {
      const pool = getPool();
      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const location = userData.location || {};
      
      console.log('📝 Creating user:', { 
        name: userData.name, 
        email: userData.email, 
        role: userData.role,
        location: location 
      });
      
      const [result] = await pool.query(
        'INSERT INTO users (name, email, phone, password, role, location_city, location_state, location_district, location_pincode, isVerified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          userData.name,
          userData.email.toLowerCase(),
          userData.phone || null,
          hashedPassword,
          userData.role || 'farmer',
          location.city || null,
          location.state || null,
          location.district || null,
          location.pincode || null,
          userData.isVerified !== undefined ? userData.isVerified : false
        ]
      );
      
      console.log('✅ User created with ID:', result.insertId);
      const user = await this.findById(result.insertId);
      
      if (!user) {
        console.error('❌ Failed to retrieve created user');
        throw new Error('Failed to retrieve created user');
      }
      
      return user;
    } catch (error) {
      console.error('❌ User creation error:', error);
      throw error;
    }
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      // Handle password hashing if password is being updated
      if (updates.password) {
        updates.password = await bcrypt.hash(updates.password, 10);
      }
      
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'location' && typeof value === 'object') {
          // Handle nested location object
          if (value.city !== undefined) {
            fields.push('location_city = ?');
            values.push(value.city);
          }
          if (value.state !== undefined) {
            fields.push('location_state = ?');
            values.push(value.state);
          }
          if (value.district !== undefined) {
            fields.push('location_district = ?');
            values.push(value.district);
          }
          if (value.pincode !== undefined) {
            fields.push('location_pincode = ?');
            values.push(value.pincode);
          }
        } else if (key !== '_id' && key !== 'id') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('User update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`SELECT COUNT(*) as count FROM users WHERE ${where.sql}`, where.params);
    return rows[0].count;
  }
};

// ============================================
// CropListing Storage
// ============================================
const CropListingStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT c.*, u.name as farmer_name, u.email as farmer_email, u.phone as farmer_phone
      FROM crop_listings c
      LEFT JOIN users u ON c.farmerId = u.id
      ORDER BY c.createdAt DESC
    `);
    return rows.map(row => {
      const obj = toObject(row);
      obj.farmerId = {
        _id: row.farmerId?.toString(),
        name: row.farmer_name,
        email: row.farmer_email,
        phone: row.farmer_phone
      };
      return obj;
    });
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT c.*, u.name as farmer_name, u.email as farmer_email, u.phone as farmer_phone
        FROM crop_listings c
        LEFT JOIN users u ON c.farmerId = u.id
        WHERE c.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      const row = rows[0];
      const obj = toObject(row);
      obj.farmerId = {
        _id: row.farmerId?.toString(),
        name: row.farmer_name,
        email: row.farmer_email,
        phone: row.farmer_phone
      };
      return obj;
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`
      SELECT c.*, u.name as farmer_name, u.email as farmer_email, u.phone as farmer_phone
      FROM crop_listings c
      LEFT JOIN users u ON c.farmerId = u.id
      WHERE ${where.sql}
      ORDER BY c.createdAt DESC
    `, where.params);
    return rows.map(row => {
      const obj = toObject(row);
      obj.farmerId = {
        _id: row.farmerId?.toString(),
        name: row.farmer_name,
        email: row.farmer_email,
        phone: row.farmer_phone
      };
      return obj;
    });
  },

  async create(cropData) {
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO crop_listings 
       (farmerId, cropName, cropType, quantity, unit, pricePerUnit, location_city, location_state, description, harvestDate, isAvailable, isApproved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cropData.farmerId,
        cropData.cropName,
        cropData.cropType || 'other',
        cropData.quantity,
        cropData.unit || 'kg',
        cropData.pricePerUnit,
        cropData.location?.city || null,
        cropData.location?.state || null,
        cropData.description || null,
        cropData.harvestDate || null,
        cropData.isAvailable !== undefined ? cropData.isAvailable : true,
        cropData.isApproved !== undefined ? cropData.isApproved : false
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'location' && typeof value === 'object') {
          if (value.city !== undefined) {
            fields.push('location_city = ?');
            values.push(value.city);
          }
          if (value.state !== undefined) {
            fields.push('location_state = ?');
            values.push(value.state);
          }
        } else if (key !== '_id' && key !== 'id' && key !== 'farmerId') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE crop_listings SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('Crop update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`SELECT COUNT(*) as count FROM crop_listings WHERE ${where.sql}`, where.params);
    return rows[0].count;
  }
};

// ============================================
// Product Storage
// ============================================
const ProductStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT p.*, u.name as seller_name, u.email as seller_email
      FROM products p
      LEFT JOIN users u ON p.sellerId = u.id
      ORDER BY p.createdAt DESC
    `);
    return rows.map(row => {
      const obj = toObject(row);
      obj.addedBy = {
        _id: row.sellerId?.toString(),
        name: row.seller_name,
        email: row.seller_email
      };
      return obj;
    });
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT p.*, u.name as seller_name, u.email as seller_email
        FROM products p
        LEFT JOIN users u ON p.sellerId = u.id
        WHERE p.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      const row = rows[0];
      const obj = toObject(row);
      obj.addedBy = {
        _id: row.sellerId?.toString(),
        name: row.seller_name,
        email: row.seller_email
      };
      return obj;
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`
      SELECT p.*, u.name as seller_name, u.email as seller_email
      FROM products p
      LEFT JOIN users u ON p.sellerId = u.id
      WHERE ${where.sql}
      ORDER BY p.createdAt DESC
    `, where.params);
    return rows.map(row => {
      const obj = toObject(row);
      obj.addedBy = {
        _id: row.sellerId?.toString(),
        name: row.seller_name,
        email: row.seller_email
      };
      return obj;
    });
  },

  async create(productData) {
    const pool = getPool();
    
    // Determine seller type if not provided
    let sellerType = productData.sellerType;
    if (!sellerType) {
      // If sellerId is null, it's a company product
      if (!productData.sellerId && !productData.addedBy) {
        sellerType = 'company';
      } else {
        // Check user role to determine if merchant or farmer
        try {
          const { UserStorage } = require('./storage');
          const userId = productData.sellerId || productData.addedBy;
          if (userId) {
            const user = await UserStorage.findById(userId);
            sellerType = user && user.role === 'merchant' ? 'merchant' : 'farmer';
          } else {
            sellerType = 'farmer';
          }
        } catch (err) {
          // If can't determine, default to farmer
          sellerType = 'farmer';
        }
      }
    }
    
    const [result] = await pool.query(
      `INSERT INTO products 
       (sellerId, name, description, category, price, quantity, unit, imageUrl, location_city, location_state, sellerType, isAvailable, isApproved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        productData.sellerId || productData.addedBy || null,
        productData.name,
        productData.description || null,
        productData.category || null,
        productData.price,
        productData.quantity || 0,
        productData.unit || null,
        productData.imageUrl || null,
        productData.location?.city || null,
        productData.location?.state || null,
        sellerType,
        productData.isAvailable !== undefined ? productData.isAvailable : true,
        productData.isApproved !== undefined ? productData.isApproved : false
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'location' && typeof value === 'object') {
          if (value.city !== undefined) {
            fields.push('location_city = ?');
            values.push(value.city);
          }
          if (value.state !== undefined) {
            fields.push('location_state = ?');
            values.push(value.state);
          }
        } else if (key !== '_id' && key !== 'id' && key !== 'sellerId' && key !== 'addedBy') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('Product update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`SELECT COUNT(*) as count FROM products WHERE ${where.sql}`, where.params);
    return rows[0].count;
  }
};

// ============================================
// Livestock Storage
// ============================================
const LivestockStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT l.*, u.name as seller_name, u.email as seller_email, u.phone as seller_phone
      FROM livestock l
      LEFT JOIN users u ON l.sellerId = u.id
      ORDER BY l.createdAt DESC
    `);
    return rows.map(row => {
      const obj = toObject(row);
      obj.sellerId = {
        _id: row.sellerId?.toString(),
        name: row.seller_name,
        email: row.seller_email,
        phone: row.seller_phone
      };
      return obj;
    });
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT l.*, u.name as seller_name, u.email as seller_email, u.phone as seller_phone
        FROM livestock l
        LEFT JOIN users u ON l.sellerId = u.id
        WHERE l.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      const row = rows[0];
      const obj = toObject(row);
      obj.sellerId = {
        _id: row.sellerId?.toString(),
        name: row.seller_name,
        email: row.seller_email,
        phone: row.seller_phone
      };
      return obj;
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`
      SELECT l.*, u.name as seller_name, u.email as seller_email, u.phone as seller_phone
      FROM livestock l
      LEFT JOIN users u ON l.sellerId = u.id
      WHERE ${where.sql}
      ORDER BY l.createdAt DESC
    `, where.params);
    return rows.map(row => {
      const obj = toObject(row);
      obj.sellerId = {
        _id: row.sellerId?.toString(),
        name: row.seller_name,
        email: row.seller_email,
        phone: row.seller_phone
      };
      return obj;
    });
  },

  async create(livestockData) {
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO livestock 
       (sellerId, animalType, breed, age, weight, price, description, location_city, location_state, healthStatus, vaccinationStatus, isAvailable, isApproved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        livestockData.sellerId,
        livestockData.animalType,
        livestockData.breed || null,
        livestockData.age || null,
        livestockData.weight || null,
        livestockData.price,
        livestockData.description || null,
        livestockData.location?.city || null,
        livestockData.location?.state || null,
        livestockData.healthStatus || null,
        livestockData.vaccinationStatus || null,
        livestockData.isAvailable !== undefined ? livestockData.isAvailable : true,
        livestockData.isApproved !== undefined ? livestockData.isApproved : true
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'location' && typeof value === 'object') {
          if (value.city !== undefined) {
            fields.push('location_city = ?');
            values.push(value.city);
          }
          if (value.state !== undefined) {
            fields.push('location_state = ?');
            values.push(value.state);
          }
        } else if (key !== '_id' && key !== 'id' && key !== 'sellerId') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE livestock SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('Livestock update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`SELECT COUNT(*) as count FROM livestock WHERE ${where.sql}`, where.params);
    return rows[0].count;
  }
};

// ============================================
// Labour Storage
// ============================================
const LabourStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT l.*, u.name as labourer_name, u.email as labourer_email, u.phone as labourer_phone
      FROM labour l
      LEFT JOIN users u ON l.labourerId = u.id
      ORDER BY l.createdAt DESC
    `);
    return rows.map(row => {
      const obj = toObject(row);
      obj.userId = {
        _id: row.labourerId?.toString(),
        name: row.labourer_name,
        email: row.labourer_email,
        phone: row.labourer_phone
      };
      return obj;
    });
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT l.*, u.name as labourer_name, u.email as labourer_email, u.phone as labourer_phone
        FROM labour l
        LEFT JOIN users u ON l.labourerId = u.id
        WHERE l.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      const row = rows[0];
      const obj = toObject(row);
      obj.userId = {
        _id: row.labourerId?.toString(),
        name: row.labourer_name,
        email: row.labourer_email,
        phone: row.labourer_phone
      };
      // Parse skills JSON
      if (obj.skills) {
        try {
          obj.skills = JSON.parse(obj.skills);
        } catch (e) {
          obj.skills = [];
        }
      } else {
        obj.skills = [];
      }
      return obj;
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    let sql = where.sql;
    // Fix ambiguous columns
    sql = sql.replace(/\bisVerified\b/g, 'l.isVerified');
    const [rows] = await pool.query(`
      SELECT l.*, u.name as labourer_name, u.email as labourer_email, u.phone as labourer_phone
      FROM labour l
      LEFT JOIN users u ON l.labourerId = u.id
      WHERE ${sql}
      ORDER BY l.createdAt DESC
    `, where.params);
    return rows.map(row => {
      const obj = toObject(row);
      obj.userId = {
        _id: row.labourerId?.toString(),
        name: row.labourer_name,
        email: row.labourer_email,
        phone: row.labourer_phone
      };
      // Parse skills JSON
      if (obj.skills) {
        try {
          obj.skills = JSON.parse(obj.skills);
        } catch (e) {
          obj.skills = [];
        }
      } else {
        obj.skills = [];
      }
      return obj;
    });
  },

  async create(labourData) {
    const pool = getPool();
    
    // Ensure skills is a JSON string
    let skills = labourData.skills;
    if (Array.isArray(skills)) {
      skills = JSON.stringify(skills);
    } else if (typeof skills === 'string' && !skills.startsWith('[')) {
      skills = JSON.stringify([skills]);
    }
    
    const [result] = await pool.query(
      `INSERT INTO labour 
       (labourerId, skills, experienceYears, dailyWage, location_city, location_state, availability, isVerified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        labourData.labourerId || labourData.userId,
        skills,
        labourData.experienceYears || null,
        labourData.dailyWage || labourData.dailyRate || null,
        labourData.location_city || labourData.location?.city || null,
        labourData.location_state || labourData.location?.state || null,
        labourData.availability || 'available',
        labourData.isVerified !== undefined ? labourData.isVerified : false
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'location' && typeof value === 'object') {
          if (value.city !== undefined) {
            fields.push('location_city = ?');
            values.push(value.city);
          }
          if (value.state !== undefined) {
            fields.push('location_state = ?');
            values.push(value.state);
          }
        } else if (key !== '_id' && key !== 'id' && key !== 'labourerId' && key !== 'userId') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE labour SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('Labour update error:', error);
      return null;
    }
  }
};

// ============================================
// LabourAgency Storage
// ============================================
const LabourAgencyStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT la.*, u.name as agency_user_name, u.email as agency_user_email, u.phone as agency_user_phone
      FROM labour_agencies la
      LEFT JOIN users u ON la.agencyId = u.id
      ORDER BY la.createdAt DESC
    `);
    return rows.map(row => {
      const obj = toObject(row);
      obj.userId = {
        _id: row.agencyId?.toString(),
        name: row.agency_user_name,
        email: row.agency_user_email,
        phone: row.agency_user_phone
      };
      return obj;
    });
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT la.*, u.name as agency_user_name, u.email as agency_user_email, u.phone as agency_user_phone
        FROM labour_agencies la
        LEFT JOIN users u ON la.agencyId = u.id
        WHERE la.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      const row = rows[0];
      const obj = toObject(row);
      obj.userId = {
        _id: row.agencyId?.toString(),
        name: row.agency_user_name,
        email: row.agency_user_email,
        phone: row.agency_user_phone
      };
      return obj;
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`
      SELECT la.*, u.name as agency_user_name, u.email as agency_user_email, u.phone as agency_user_phone
      FROM labour_agencies la
      LEFT JOIN users u ON la.agencyId = u.id
      WHERE ${where.sql}
      ORDER BY la.createdAt DESC
    `, where.params);
    return rows.map(row => {
      const obj = toObject(row);
      obj.userId = {
        _id: row.agencyId?.toString(),
        name: row.agency_user_name,
        email: row.agency_user_email,
        phone: row.agency_user_phone
      };
      return obj;
    });
  },

  async create(agencyData) {
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO labour_agencies 
       (agencyId, agencyName, description, services, location_city, location_state, contactPhone, isVerified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        agencyData.agencyId || agencyData.userId,
        agencyData.agencyName || agencyData.name,
        agencyData.description || null,
        agencyData.services || null,
        agencyData.location?.city || null,
        agencyData.location?.state || null,
        agencyData.contactPhone || null,
        agencyData.isVerified !== undefined ? agencyData.isVerified : false
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'location' && typeof value === 'object') {
          if (value.city !== undefined) {
            fields.push('location_city = ?');
            values.push(value.city);
          }
          if (value.state !== undefined) {
            fields.push('location_state = ?');
            values.push(value.state);
          }
        } else if (key !== '_id' && key !== 'id' && key !== 'agencyId' && key !== 'userId') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE labour_agencies SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('Agency update error:', error);
      return null;
    }
  }
};

// ============================================
// JobPosting Storage
// ============================================
const JobPostingStorage = {
  async findAll() {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT jp.*, u.name as farmer_name, u.email as farmer_email, u.phone as farmer_phone
        FROM job_postings jp
        LEFT JOIN users u ON CAST(jp.farmerId AS UNSIGNED) = u.id
        ORDER BY jp.createdAt DESC
      `);
      return rows.map(row => {
        const obj = toObject(row);
        obj.farmerId = {
          _id: row.farmerId?.toString(),
          name: row.farmer_name,
          email: row.farmer_email,
          phone: row.farmer_phone
        };
        if (row.applications) {
          try {
            // Handle both string and already parsed JSON
            if (typeof row.applications === 'string') {
              obj.applications = JSON.parse(row.applications);
            } else {
              obj.applications = row.applications;
            }
          } catch (e) {
            console.error('Error parsing applications JSON in findAll:', e, 'Raw value:', row.applications);
            obj.applications = [];
          }
        } else {
          obj.applications = [];
        }
        return obj;
      });
    } catch (error) {
      console.error('Error in JobPostingStorage.findAll:', error);
      return [];
    }
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT jp.*, u.name as farmer_name, u.email as farmer_email, u.phone as farmer_phone
        FROM job_postings jp
        LEFT JOIN users u ON CAST(jp.farmerId AS UNSIGNED) = u.id
        WHERE jp.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      const row = rows[0];
      const obj = toObject(row);
      obj.farmerId = {
        _id: row.farmerId?.toString(),
        name: row.farmer_name,
        email: row.farmer_email,
        phone: row.farmer_phone
      };
      if (row.applications) {
        try {
          // Handle both string and already parsed JSON
          if (typeof row.applications === 'string') {
            obj.applications = JSON.parse(row.applications);
          } else {
            obj.applications = row.applications;
          }
        } catch (e) {
          console.error('Error parsing applications JSON in findById:', e, 'Raw value:', row.applications);
          obj.applications = [];
        }
      } else {
        obj.applications = [];
      }
      return obj;
    } catch (error) {
      console.error('Error in JobPostingStorage.findById:', error);
      return null;
    }
  },

  async find(query = {}) {
    try {
      const pool = getPool();
      const where = buildWhereClause(query);
      const [rows] = await pool.query(`
        SELECT jp.*, u.name as farmer_name, u.email as farmer_email, u.phone as farmer_phone
        FROM job_postings jp
        LEFT JOIN users u ON CAST(jp.farmerId AS UNSIGNED) = u.id
        WHERE ${where.sql}
        ORDER BY jp.createdAt DESC
      `, where.params);
      return rows.map(row => {
        const obj = toObject(row);
        obj.farmerId = {
          _id: row.farmerId?.toString(),
          name: row.farmer_name,
          email: row.farmer_email,
          phone: row.farmer_phone
        };
        if (row.applications) {
          try {
            // Handle both string and already parsed JSON
            if (typeof row.applications === 'string') {
              obj.applications = JSON.parse(row.applications);
            } else {
              obj.applications = row.applications;
            }
          } catch (e) {
            console.error('Error parsing applications JSON in find:', e, 'Raw value:', row.applications);
            obj.applications = [];
          }
        } else {
          obj.applications = [];
        }
        return obj;
      });
    } catch (error) {
      console.error('Error in JobPostingStorage.find:', error);
      return [];
    }
  },

  async create(jobData) {
    const pool = getPool();
    const applicationsJson = JSON.stringify(jobData.applications || []);
    const [result] = await pool.query(
      `INSERT INTO job_postings 
       (farmerId, workType, description, location_city, location_state, location_district, location_pincode, requiredLabourCount, minWage, actualWage, duration, startDate, status, applications)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        jobData.farmerId,
        jobData.workType,
        jobData.description,
        jobData.location?.city || null,
        jobData.location?.state || null,
        jobData.location?.district || null,
        jobData.location?.pincode || null,
        jobData.requiredLabourCount,
        jobData.minWage,
        jobData.actualWage,
        jobData.duration,
        jobData.startDate,
        jobData.status || 'open',
        applicationsJson
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'location' && typeof value === 'object') {
          if (value.city !== undefined) {
            fields.push('location_city = ?');
            values.push(value.city);
          }
          if (value.state !== undefined) {
            fields.push('location_state = ?');
            values.push(value.state);
          }
          if (value.district !== undefined) {
            fields.push('location_district = ?');
            values.push(value.district);
          }
          if (value.pincode !== undefined) {
            fields.push('location_pincode = ?');
            values.push(value.pincode);
          }
        } else if (key === 'applications') {
          fields.push('applications = ?');
          values.push(JSON.stringify(value));
        } else if (key !== '_id' && key !== 'id' && key !== 'farmerId') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE job_postings SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('JobPosting update error:', error);
      return null;
    }
  }
};

// ============================================
// KCCApplication Storage
// ============================================
const KCCApplicationStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT k.*, u.name as applicant_name, u.email as applicant_email, u.phone as applicant_phone
      FROM kcc_applications k
      LEFT JOIN users u ON k.applicantId = u.id
      ORDER BY k.createdAt DESC
    `);
    return rows.map(row => {
      const obj = toObject(row);
      obj.userId = {
        _id: row.applicantId?.toString(),
        name: row.applicant_name,
        email: row.applicant_email,
        phone: row.applicant_phone
      };
      // Reconstruct nested objects
      obj.address = {
        street: row.address_street,
        city: row.address_city,
        state: row.address_state,
        district: row.address_district,
        pincode: row.address_pincode
      };
      obj.bankDetails = {
        accountNumber: row.bank_accountNumber,
        ifsc: row.bank_ifsc,
        bankName: row.bank_bankName
      };
      return obj;
    });
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT k.*, u.name as applicant_name, u.email as applicant_email, u.phone as applicant_phone
        FROM kcc_applications k
        LEFT JOIN users u ON k.applicantId = u.id
        WHERE k.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      const row = rows[0];
      const obj = toObject(row);
      obj.userId = {
        _id: row.applicantId?.toString(),
        name: row.applicant_name,
        email: row.applicant_email,
        phone: row.applicant_phone
      };
      // Reconstruct nested objects
      obj.address = {
        street: row.address_street,
        city: row.address_city,
        state: row.address_state,
        district: row.address_district,
        pincode: row.address_pincode
      };
      obj.bankDetails = {
        accountNumber: row.bank_accountNumber,
        ifsc: row.bank_ifsc,
        bankName: row.bank_bankName
      };
      return obj;
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`
      SELECT k.*, u.name as applicant_name, u.email as applicant_email, u.phone as applicant_phone
      FROM kcc_applications k
      LEFT JOIN users u ON k.applicantId = u.id
      WHERE ${where.sql}
      ORDER BY k.createdAt DESC
    `, where.params);
    return rows.map(row => {
      const obj = toObject(row);
      obj.userId = {
        _id: row.applicantId?.toString(),
        name: row.applicant_name,
        email: row.applicant_email,
        phone: row.applicant_phone
      };
      // Reconstruct nested objects
      obj.address = {
        street: row.address_street,
        city: row.address_city,
        state: row.address_state,
        district: row.address_district,
        pincode: row.address_pincode
      };
      obj.bankDetails = {
        accountNumber: row.bank_accountNumber,
        ifsc: row.bank_ifsc,
        bankName: row.bank_bankName
      };
      return obj;
    });
  },

  async create(applicationData) {
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO kcc_applications 
       (applicantId, farmerName, aadhaar, phone, address_street, address_city, address_state, address_district, address_pincode, landSize, bank_accountNumber, bank_ifsc, bank_bankName, loanAmount, purpose, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        applicationData.userId,
        applicationData.farmerName,
        applicationData.aadhaar,
        applicationData.phone,
        applicationData.address?.street || null,
        applicationData.address?.city || null,
        applicationData.address?.state || null,
        applicationData.address?.district || null,
        applicationData.address?.pincode || null,
        applicationData.landSize,
        applicationData.bankDetails?.accountNumber || null,
        applicationData.bankDetails?.ifsc || null,
        applicationData.bankDetails?.bankName || null,
        applicationData.loanAmount,
        applicationData.purpose || null,
        'pending'
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key !== '_id' && key !== 'id' && key !== 'applicantId' && key !== 'userId') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE kcc_applications SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('KCC application update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`SELECT COUNT(*) as count FROM kcc_applications WHERE ${where.sql}`, where.params);
    return rows[0].count;
  }
};

// ============================================
// IoTDevice Storage
// ============================================
const IoTDeviceStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT d.*, u.name as user_name, u.email as user_email
      FROM iot_devices d
      LEFT JOIN users u ON d.userId = u.id
      ORDER BY d.createdAt DESC
    `);
    return rows.map(row => {
      const obj = toObject(row);
      obj.userId = {
        _id: row.userId?.toString(),
        name: row.user_name,
        email: row.user_email
      };
      // Parse JSON fields
      if (row.lastReading) {
        try {
          obj.lastReading = typeof row.lastReading === 'string' ? JSON.parse(row.lastReading) : row.lastReading;
        } catch (e) {
          obj.lastReading = null;
        }
      }
      return obj;
    });
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT d.*, u.name as user_name, u.email as user_email
        FROM iot_devices d
        LEFT JOIN users u ON d.userId = u.id
        WHERE d.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      const row = rows[0];
      const obj = toObject(row);
      obj.userId = {
        _id: row.userId?.toString(),
        name: row.user_name,
        email: row.user_email
      };
      if (row.lastReading) {
        try {
          obj.lastReading = typeof row.lastReading === 'string' ? JSON.parse(row.lastReading) : row.lastReading;
        } catch (e) {
          obj.lastReading = null;
        }
      }
      return obj;
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`
      SELECT d.*, u.name as user_name, u.email as user_email
      FROM iot_devices d
      LEFT JOIN users u ON d.userId = u.id
      WHERE ${where.sql}
      ORDER BY d.createdAt DESC
    `, where.params);
    return rows.map(row => {
      const obj = toObject(row);
      obj.userId = {
        _id: row.userId?.toString(),
        name: row.user_name,
        email: row.user_email
      };
      if (row.lastReading) {
        try {
          obj.lastReading = typeof row.lastReading === 'string' ? JSON.parse(row.lastReading) : row.lastReading;
        } catch (e) {
          obj.lastReading = null;
        }
      }
      return obj;
    });
  },

  async create(deviceData) {
    const pool = getPool();
    const lastReading = deviceData.sensorData ? JSON.stringify({
      temperature: deviceData.sensorData.temperature || 0,
      humidity: deviceData.sensorData.humidity || 0,
      soilMoisture: deviceData.sensorData.soilMoisture || 0,
      phLevel: deviceData.sensorData.phLevel || 0,
      lastUpdated: new Date()
    }) : null;
    
    const [result] = await pool.query(
      `INSERT INTO iot_devices 
       (userId, deviceName, deviceId, deviceType, location, status, lastReading)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        deviceData.userId,
        deviceData.deviceName,
        deviceData.deviceId || null,
        deviceData.deviceType || null,
        deviceData.location || null,
        deviceData.status || 'active',
        lastReading
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'lastReading') {
          // Handle lastReading as JSON string
          const data = typeof value === 'string' ? JSON.parse(value) : value;
          fields.push('lastReading = ?');
          values.push(JSON.stringify({
            temperature: data.temperature || 0,
            humidity: data.humidity || 0,
            soilMoisture: data.soilMoisture || 0,
            phLevel: data.phLevel || 0,
            lastUpdated: data.lastUpdated || new Date().toISOString()
          }));
        } else if (key === 'sensorData') {
          // Handle sensorData object
          fields.push('lastReading = ?');
          values.push(JSON.stringify({
            temperature: value.temperature || 0,
            humidity: value.humidity || 0,
            soilMoisture: value.soilMoisture || 0,
            phLevel: value.phLevel || 0,
            lastUpdated: value.lastUpdated || new Date().toISOString()
          }));
        } else if (key !== '_id' && key !== 'id' && key !== 'userId') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE iot_devices SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('IoT device update error:', error);
      return null;
    }
  }
};

// ============================================
// Service Storage
// ============================================
const ServiceStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT s.*, u.name as provider_name, u.email as provider_email, u.phone as provider_phone
      FROM services s
      LEFT JOIN users u ON s.providerId = u.id
      ORDER BY s.createdAt DESC
    `);
    return rows.map(row => {
      const obj = toObject(row);
      obj.providerId = {
        _id: row.providerId?.toString(),
        name: row.provider_name,
        email: row.provider_email,
        phone: row.provider_phone
      };
      return obj;
    });
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query(`
        SELECT s.*, u.name as provider_name, u.email as provider_email, u.phone as provider_phone
        FROM services s
        LEFT JOIN users u ON s.providerId = u.id
        WHERE s.id = ?
      `, [id]);
      if (rows.length === 0) return null;
      const row = rows[0];
      const obj = toObject(row);
      obj.providerId = {
        _id: row.providerId?.toString(),
        name: row.provider_name,
        email: row.provider_email,
        phone: row.provider_phone
      };
      return obj;
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`
      SELECT s.*, u.name as provider_name, u.email as provider_email, u.phone as provider_phone
      FROM services s
      LEFT JOIN users u ON s.providerId = u.id
      WHERE ${where.sql}
      ORDER BY s.createdAt DESC
    `, where.params);
    return rows.map(row => {
      const obj = toObject(row);
      obj.providerId = {
        _id: row.providerId?.toString(),
        name: row.provider_name,
        email: row.provider_email,
        phone: row.provider_phone
      };
      return obj;
    });
  },

  async create(serviceData) {
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO services 
       (providerId, serviceType, name, description, pricing, unit, location_city, location_state, availability, isApproved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        serviceData.providerId,
        serviceData.serviceType,
        serviceData.name,
        serviceData.description || null,
        serviceData.pricing,
        serviceData.unit || 'per service',
        serviceData.location?.city || null,
        serviceData.location?.state || null,
        serviceData.availability || 'available',
        serviceData.isApproved !== undefined ? serviceData.isApproved : true
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'location' && typeof value === 'object') {
          if (value.city !== undefined) {
            fields.push('location_city = ?');
            values.push(value.city);
          }
          if (value.state !== undefined) {
            fields.push('location_state = ?');
            values.push(value.state);
          }
        } else if (key !== '_id' && key !== 'id' && key !== 'providerId') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE services SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('Service update error:', error);
      return null;
    }
  }
};

// ============================================
// GovtScheme Storage
// ============================================
const GovtSchemeStorage = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM govt_schemes ORDER BY createdAt DESC');
    return rows.map(toObject);
  },

  async findById(id) {
    try {
      const pool = getPool();
      const [rows] = await pool.query('SELECT * FROM govt_schemes WHERE id = ?', [id]);
      return rows.length > 0 ? toObject(rows[0]) : null;
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const pool = getPool();
    const where = buildWhereClause(query);
    const [rows] = await pool.query(`SELECT * FROM govt_schemes WHERE ${where.sql} ORDER BY createdAt DESC`, where.params);
    return rows.map(toObject);
  },

  async create(schemeData) {
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO govt_schemes 
       (title, description, eligibility, benefits, applicationLink, category, isActive)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        schemeData.title,
        schemeData.description || null,
        schemeData.eligibility || null,
        schemeData.benefits || null,
        schemeData.applicationLink || null,
        schemeData.category || null,
        schemeData.isActive !== undefined ? schemeData.isActive : true
      ]
    );
    return await this.findById(result.insertId);
  },

  async update(id, updates) {
    try {
      const pool = getPool();
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        if (key !== '_id' && key !== 'id') {
          fields.push(`${key} = ?`);
          values.push(value);
        }
      }
      
      if (fields.length === 0) return await this.findById(id);
      
      values.push(id);
      await pool.query(`UPDATE govt_schemes SET ${fields.join(', ')} WHERE id = ?`, values);
      return await this.findById(id);
    } catch (error) {
      console.error('Govt scheme update error:', error);
      return null;
    }
  }
};

// ============================================
// Populate Helper (for backward compatibility)
// ============================================
function populate(data, field, storage) {
  // MySQL handles population via JOINs in queries
  // This is kept for backward compatibility
  return data;
}

module.exports = {
  UserStorage,
  CropListingStorage,
  ProductStorage,
  LivestockStorage,
  LabourStorage,
  JobPostingStorage,
  KCCApplicationStorage,
  IoTDeviceStorage,
  ServiceStorage,
  GovtSchemeStorage,
  populate
};
