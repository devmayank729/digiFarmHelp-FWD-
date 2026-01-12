const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated, isAdmin } = require('../middlewares/auth');
const { 
  UserStorage, 
  ProductStorage, 
  CropListingStorage, 
  LivestockStorage, 
  LabourStorage, 
  LabourAgencyStorage, 
  KCCApplicationStorage,
  GovtSchemeStorage
} = require('../data/storage');

// Admin dashboard - serve HTML
router.get('/', isAuthenticated, isAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'admin.html'));
});

// Admin dashboard API
router.get('/api/stats', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const stats = {
      totalUsers: await UserStorage.count(),
      farmers: await UserStorage.count({ role: 'farmer' }),
      labourers: await UserStorage.count({ role: 'labour' }),
      pendingProducts: await ProductStorage.count({ isApproved: false }),
      pendingCrops: await CropListingStorage.count({ isApproved: false }),
      pendingLivestock: await LivestockStorage.count({ isApproved: false }),
      pendingKCC: await KCCApplicationStorage.count({ status: 'pending' })
    };

    res.json({ stats });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

// User management - serve HTML
router.get('/users', isAuthenticated, isAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'admin-users.html'));
});

// Users API
router.get('/api/users', isAuthenticated, isAdmin, async (req, res) => {
  try {
    let users = await UserStorage.findAll();
    
    // Sort by createdAt (most recent first)
    users.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
      const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
      return dateB - dateA;
    });
    
    users = users.slice(0, 100);
    res.json({ users });
  } catch (error) {
    console.error('Users API error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

// Product approval - serve HTML
router.get('/products', isAuthenticated, isAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'admin-products.html'));
});

// Products API
router.get('/api/products', isAuthenticated, isAdmin, async (req, res) => {
  try {
    let products = await ProductStorage.find({ isApproved: false });
    
    // Sort by createdAt (most recent first)
    products.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
      const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
      return dateB - dateA;
    });
    
    // Populate addedBy field (already populated by Mongoose populate, but ensure format)
    products = products.map(p => {
      if (p.addedBy && typeof p.addedBy === 'object') {
        p.addedBy = { 
          name: p.addedBy.name || '', 
          email: p.addedBy.email || '' 
        };
      }
      return p;
    });
    
    res.json({ products });
  } catch (error) {
    console.error('Products API error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

router.post('/products/:id/approve', isAuthenticated, isAdmin, async (req, res) => {
  try {
    await ProductStorage.update(req.params.id, { isApproved: true });
    res.json({ success: true });
  } catch (error) {
    console.error('Product approval error:', error);
    res.status(500).json({ success: false, error: 'Approval failed' });
  }
});

// Crop approval - serve HTML
router.get('/crops', isAuthenticated, isAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'admin-crops.html'));
});

// Crops API
router.get('/api/crops', isAuthenticated, isAdmin, async (req, res) => {
  try {
    let crops = await CropListingStorage.find({ isApproved: false });
    
    // Sort by createdAt (most recent first)
    crops.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
      const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
      return dateB - dateA;
    });
    
    // Populate farmerId field (already populated by Mongoose populate, but ensure format)
    crops = crops.map(c => {
      if (c.farmerId && typeof c.farmerId === 'object') {
        c.farmerId = { 
          name: c.farmerId.name || '', 
          email: c.farmerId.email || '' 
        };
      }
      return c;
    });
    
    res.json({ crops });
  } catch (error) {
    console.error('Crops API error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

router.post('/crops/:id/approve', isAuthenticated, isAdmin, async (req, res) => {
  try {
    await CropListingStorage.update(req.params.id, { isApproved: true });
    res.json({ success: true });
  } catch (error) {
    console.error('Crop approval error:', error);
    res.status(500).json({ success: false, error: 'Approval failed' });
  }
});

// Livestock approval - serve HTML
router.get('/livestock', isAuthenticated, isAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'admin-livestock.html'));
});

// Livestock API
router.get('/api/livestock', isAuthenticated, isAdmin, async (req, res) => {
  try {
    let livestock = await LivestockStorage.find({ isApproved: false });
    
    // Sort by createdAt (most recent first)
    livestock.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
      const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
      return dateB - dateA;
    });
    
    // Populate sellerId field (already populated by Mongoose populate, but ensure format)
    livestock = livestock.map(l => {
      if (l.sellerId && typeof l.sellerId === 'object') {
        l.sellerId = { 
          name: l.sellerId.name || '', 
          email: l.sellerId.email || '' 
        };
      }
      return l;
    });
    
    res.json({ livestock });
  } catch (error) {
    console.error('Livestock API error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

router.post('/livestock/:id/approve', isAuthenticated, isAdmin, async (req, res) => {
  try {
    await LivestockStorage.update(req.params.id, { isApproved: true });
    res.json({ success: true });
  } catch (error) {
    console.error('Livestock approval error:', error);
    res.status(500).json({ success: false, error: 'Approval failed' });
  }
});

// Labour verification - serve HTML
router.get('/labour', isAuthenticated, isAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'admin-labour.html'));
});

// Labour API
router.get('/api/labour', isAuthenticated, isAdmin, async (req, res) => {
  try {
    let labourers = await LabourStorage.find({ isVerified: false });
    let agencies = await LabourAgencyStorage.find({ isVerified: false });
    
    // Sort by createdAt (most recent first)
    labourers.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
      const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
      return dateB - dateA;
    });
    
    agencies.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
      const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
      return dateB - dateA;
    });

    // Populate userId fields (already populated by Mongoose populate, but ensure format)
    labourers = labourers.map(l => {
      if (l.userId && typeof l.userId === 'object') {
        l.userId = { 
          name: l.userId.name || '', 
          email: l.userId.email || '' 
        };
      }
      return l;
    });

    agencies = agencies.map(a => {
      if (a.userId && typeof a.userId === 'object') {
        a.userId = { 
          name: a.userId.name || '', 
          email: a.userId.email || '' 
        };
      }
      return a;
    });

    res.json({ labourers, agencies });
  } catch (error) {
    console.error('Labour API error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

router.post('/labour/:id/verify', isAuthenticated, isAdmin, async (req, res) => {
  try {
    await LabourStorage.update(req.params.id, { isVerified: true });
    res.json({ success: true });
  } catch (error) {
    console.error('Labour verification error:', error);
    res.status(500).json({ success: false, error: 'Verification failed' });
  }
});

router.post('/labour/agency/:id/verify', isAuthenticated, isAdmin, async (req, res) => {
  try {
    await LabourAgencyStorage.update(req.params.id, { isVerified: true });
    res.json({ success: true });
  } catch (error) {
    console.error('Agency verification error:', error);
    res.status(500).json({ success: false, error: 'Verification failed' });
  }
});

// KCC Applications - serve HTML
router.get('/kcc', isAuthenticated, isAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'admin-kcc.html'));
});

// KCC Applications API
router.get('/api/kcc', isAuthenticated, isAdmin, async (req, res) => {
  try {
    let applications = await KCCApplicationStorage.findAll();
    
    // Sort by submittedAt or createdAt (most recent first)
    applications.sort((a, b) => {
      const dateA = a.submittedAt ? new Date(a.submittedAt) : (a.createdAt ? new Date(a.createdAt) : new Date(0));
      const dateB = b.submittedAt ? new Date(b.submittedAt) : (b.createdAt ? new Date(b.createdAt) : new Date(0));
      return dateB - dateA;
    });
    
    // Populate userId field (already populated by Mongoose populate, but ensure format)
    applications = applications.map(a => {
      if (a.userId && typeof a.userId === 'object') {
        a.userId = { 
          name: a.userId.name || '', 
          email: a.userId.email || '', 
          phone: a.userId.phone || '' 
        };
      }
      return a;
    });
    
    res.json({ applications });
  } catch (error) {
    console.error('KCC API error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

router.post('/kcc/:id/update-status', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { status, remarks } = req.body;
    await KCCApplicationStorage.update(req.params.id, {
      status,
      remarks,
      reviewedAt: new Date().toISOString()
    });
    res.json({ success: true });
  } catch (error) {
    console.error('KCC status update error:', error);
    res.status(500).json({ success: false, error: 'Update failed' });
  }
});

// User Management APIs
router.get('/api/users/:id', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const user = await UserStorage.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

router.put('/api/users/:id', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const updates = req.body;
    // Don't allow password updates through this endpoint
    delete updates.password;
    const user = await UserStorage.update(req.params.id, updates);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ success: true, user });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Update failed' });
  }
});

router.delete('/api/users/:id', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const user = await UserStorage.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    // Don't allow deleting admin users
    if (user.role === 'admin') {
      return res.status(403).json({ error: 'Cannot delete admin users' });
    }
    // Delete user (cascade will handle related records)
    const pool = require('../config/database').getPool();
    await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Delete failed' });
  }
});

// Govt Scheme Management
router.get('/schemes', isAuthenticated, isAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'admin-schemes.html'));
});

router.get('/api/schemes', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const schemes = await GovtSchemeStorage.findAll();
    res.json({ schemes });
  } catch (error) {
    console.error('Schemes API error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

router.post('/api/schemes', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const scheme = await GovtSchemeStorage.create(req.body);
    res.json({ success: true, scheme });
  } catch (error) {
    console.error('Create scheme error:', error);
    res.status(500).json({ success: false, error: 'Creation failed' });
  }
});

router.put('/api/schemes/:id', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const scheme = await GovtSchemeStorage.update(req.params.id, req.body);
    if (!scheme) {
      return res.status(404).json({ error: 'Scheme not found' });
    }
    res.json({ success: true, scheme });
  } catch (error) {
    console.error('Update scheme error:', error);
    res.status(500).json({ error: 'Update failed' });
  }
});

router.delete('/api/schemes/:id', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const pool = require('../config/database').getPool();
    await pool.query('DELETE FROM govt_schemes WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Delete scheme error:', error);
    res.status(500).json({ error: 'Delete failed' });
  }
});

// Company Products Management
router.get('/company-products', isAuthenticated, isAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'admin-company-products.html'));
});

router.get('/api/company-products', isAuthenticated, isAdmin, async (req, res) => {
  try {
    console.log('Fetching company products...');
    // Temporarily get all products
    const allProducts = await ProductStorage.findAll();
    console.log('All products in database:', allProducts.length);
    console.log('Sample product:', JSON.stringify(allProducts[0], null, 2));
    
    const products = await ProductStorage.find({ sellerType: 'company' });
    console.log('Found company products:', products.length);
    console.log('Company products:', JSON.stringify(products.slice(0, 2), null, 2));
    res.json({ products });
  } catch (error) {
    console.error('Company products API error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

router.post('/api/company-products', isAuthenticated, isAdmin, async (req, res) => {
  try {
    // Company can only sell: IoT devices, seeds, fertilizers (not crops)
    const allowedCategories = ['iot_device', 'seed', 'fertilizer', 'pesticide', 'equipment', 'other'];
    const category = req.body.category || 'other';
    
    if (!allowedCategories.includes(category)) {
      return res.status(400).json({ success: false, error: 'Company can only sell IoT devices, seeds, fertilizers, and equipment. Not crops.' });
    }
    
    const productData = {
      ...req.body,
      sellerType: 'company',
      sellerId: null, // Company products don't have a seller
      isApproved: true,
      isAvailable: true
    };
    const product = await ProductStorage.create(productData);
    res.json({ success: true, product });
  } catch (error) {
    console.error('Create company product error:', error);
    res.status(500).json({ success: false, error: 'Creation failed' });
  }
});

router.put('/api/company-products/:id', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const product = await ProductStorage.update(req.params.id, req.body);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ success: true, product });
  } catch (error) {
    console.error('Update company product error:', error);
    res.status(500).json({ error: 'Update failed' });
  }
});

router.delete('/api/company-products/:id', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const pool = require('../config/database').getPool();
    await pool.query('DELETE FROM products WHERE id = ? AND sellerType = "company"', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Delete company product error:', error);
    res.status(500).json({ error: 'Delete failed' });
  }
});

module.exports = router;
