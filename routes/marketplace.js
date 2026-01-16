// ============================================
// Marketplace Routes - Redesigned
// Clean API structure for products, crops, and livestock
// ============================================
const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated } = require('../middlewares/auth');
const { ProductStorage, CropListingStorage, LivestockStorage, UserStorage } = require('../data/storage');

// ============================================
// PAGE ROUTES - Serve HTML
// ============================================

// Marketplace home
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'marketplace.html'));
});

// Buy Products page
router.get('/buy', async (req, res) => {
  try {
    const { category, sellerType, search, limit = 50 } = req.query;

    console.log('🔍 Buy page called with:', { category, sellerType, search, limit });

    let allProducts = [];

    // Fetch crops if category is 'crop' or 'all'
    if (!category || category === 'all' || category === 'crop') {
      try {
        let cropQuery = { isApproved: true, isAvailable: true };
        if (search) {
          cropQuery.cropName = { $regex: search, $options: 'i' };
        }
        const crops = await CropListingStorage.find(cropQuery);
        console.log(`🌾 Found ${crops.length} crops`);

        const formattedCrops = crops.map(crop => ({
          ...crop,
          id: crop._id || crop.id,
          name: crop.cropName,
          category: 'crop',
          price: crop.pricePerUnit,
          sellerName: crop.farmerId?.name || 'Local Farmer',
          sellerId: crop.farmerId?.id || crop.farmerId,
          sellerType: 'farmer'
        }));

        allProducts = allProducts.concat(formattedCrops);
      } catch (error) {
        console.error('❌ Error fetching crops:', error);
      }
    }

    // Fetch products if category is not 'crop' or 'all'
    if (!category || category === 'all' || (category !== 'crop')) {
      try {
        let productQuery = { isApproved: true, isAvailable: true };
        if (category && category !== 'all' && category !== 'crop') {
          productQuery.category = category;
        }
        if (search) {
          productQuery.name = { $regex: search, $options: 'i' };
        }

        const products = await ProductStorage.find(productQuery);
        console.log(`📦 Found ${products.length} products`);

        const formattedProducts = products.map(p => ({
          ...p,
          id: p._id || p.id,
          sellerName: p.addedBy?.name || 'Unknown Seller',
          sellerId: p.addedBy?.id || p.addedBy,
          sellerType: p.sellerType || 'farmer'
        }));

        allProducts = allProducts.concat(formattedProducts);
      } catch (error) {
        console.error('❌ Error fetching products:', error);
      }
    }

    // Sort by price
    allProducts.sort((a, b) => a.price - b.price);

    res.render('marketplace-buy', {
      user: req.session.user,
      products: allProducts.slice(0, parseInt(limit)),
      category: category || 'all',
      sellerType: sellerType || 'all',
      search: search || '',
      error: null
    });
  } catch (error) {
    console.error('Buy page error:', error);
    res.render('marketplace-buy', {
      user: req.session.user,
      products: [],
      category: 'all',
      sellerType: 'all',
      search: '',
      error: 'Failed to load products'
    });
  }
});

// Sell Products page
router.get('/sell', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  res.render('marketplace-sell', {
    user: req.session.user,
    error: null
  });
});

// Livestock Market page
router.get('/livestock', async (req, res) => {
  try {
    const { animalType = 'all', search, limit = 50 } = req.query;

    let query = {};
    if (animalType !== 'all') {
      query.animalType = animalType;
    }

    let livestock = await LivestockStorage.find(query);
    console.log(`🐄 Found ${livestock.length} livestock listings before filtering`);

    // Handle search filtering in JavaScript since MySQL storage doesn't support regex
    if (search) {
      const searchLower = search.toLowerCase();
      livestock = livestock.filter(item =>
        (item.breed && item.breed.toLowerCase().includes(searchLower)) ||
        (item.description && item.description.toLowerCase().includes(searchLower)) ||
        (item.animalType && item.animalType.toLowerCase().includes(searchLower))
      );
    }

    // Format livestock data
    const formattedLivestock = livestock.map(l => ({
      ...l,
      id: l._id || l.id,
      sellerName: l.sellerId?.name || 'Livestock Seller',
      sellerPhone: l.sellerId?.phone || 'N/A',
      location: `${l.location_city || ''}, ${l.location_state || ''}`.trim() || 'N/A'
    }));

    formattedLivestock.sort((a, b) => a.price - b.price);
    const limitedLivestock = formattedLivestock.slice(0, parseInt(limit));

    res.render('marketplace-livestock', {
      user: req.session.user,
      livestock: limitedLivestock,
      animalType,
      search: search || '',
      error: null
    });
  } catch (error) {
    console.error('Livestock page error:', error);
    res.render('marketplace-livestock', {
      user: req.session.user,
      livestock: [],
      animalType: 'all',
      search: '',
      error: 'Failed to load livestock listings'
    });
  }
});

// ============================================
// API ROUTES - JSON responses
// ============================================
// CREATE LISTING ROUTES
// ============================================

// Create product listing page
router.get('/sell/create', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'marketplace-sell.html'));
});

// Create livestock listing page
router.get('/livestock/create', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'marketplace-livestock-create.html'));
});

// Create crops listing page
router.get('/crops/create', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'marketplace-crops-create.html'));
});

// ============================================
// POST ROUTES - Handle form submissions
// ============================================

// Create product listing
router.post('/sell/create', isAuthenticated, async (req, res) => {
  try {
    const productData = {
      name: req.body.name,
      category: req.body.category,
      description: req.body.description,
      price: parseFloat(req.body.price),
      quantity: parseInt(req.body.quantity),
      unit: req.body.unit || 'unit',
      sellerType: 'company', // Since this is from sell page
      addedBy: req.session.user.id,
      isApproved: true, // Auto-approve for now
      isAvailable: true
    };

    const product = await ProductStorage.create(productData);

    res.json({
      success: true,
      message: 'Product listed successfully!',
      productId: product._id,
      redirect: '/marketplace/sell'
    });

  } catch (error) {
    console.error('❌ Product creation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create product listing'
    });
  }
});

// Create livestock listing
router.post('/livestock/create', isAuthenticated, async (req, res) => {
  try {
    const livestockData = {
      animalName: req.body.animalName,
      animalType: req.body.animalType,
      breed: req.body.breed,
      age: parseInt(req.body.age),
      ageUnit: req.body.ageUnit || 'months',
      price: parseFloat(req.body.price),
      quantity: parseInt(req.body.quantity) || 1,
      description: req.body.description,
      location: {
        city: req.body.city,
        state: req.body.state
      },
      sellerId: req.session.user.id,
      healthStatus: req.body.healthStatus || 'Healthy',
      vaccinationStatus: req.body.vaccinationStatus || 'Up to date',
      isApproved: true, // Auto-approve for now
      isAvailable: true
    };

    const livestock = await LivestockStorage.create(livestockData);

    res.json({
      success: true,
      message: 'Livestock listed successfully!',
      livestockId: livestock._id,
      redirect: '/marketplace/livestock'
    });

  } catch (error) {
    console.error('❌ Livestock creation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create livestock listing'
    });
  }
});

// Create crops listing
router.post('/crops/create', isAuthenticated, async (req, res) => {
  try {
    const cropData = {
      cropName: req.body.cropName,
      quantity: parseInt(req.body.quantity),
      unit: req.body.unit || 'kg',
      pricePerUnit: parseFloat(req.body.pricePerUnit),
      description: req.body.description,
      location_city: req.body.city,
      location_state: req.body.state,
      farmerId: req.session.user.id,
      isApproved: true, // Auto-approve for now
      isAvailable: true
    };

    const crop = await CropListingStorage.create(cropData);

    res.json({
      success: true,
      message: 'Crop listed successfully!',
      cropId: crop._id,
      redirect: '/marketplace/buy?category=crop'
    });

  } catch (error) {
    console.error('❌ Crop creation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create crop listing'
    });
  }
});

// ============================================
// LEGACY ROUTES - Redirect to new structure
// ============================================

// Legacy crop routes - redirect to API
router.get('/crops', (req, res) => {
  res.redirect('/marketplace/buy?category=crop');
});

// Legacy products route - serve products page (was redirecting to API)
router.get('/products', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'marketplace-products.html'));
});

// ============================================
// ORDER CREATION API - For marketplace purchases
// ============================================
router.post('/api/create-order', isAuthenticated, async (req, res) => {
  try {
    const { productId, quantity, totalAmount, deliveryAddress, paymentMethod, paymentStatus } = req.body;
    
    if (!productId || !quantity || !totalAmount) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: productId, quantity, totalAmount'
      });
    }

    const qtyNum = parseInt(quantity);
    let product = null;
    let productType = 'product';

    // Try to find product in ProductStorage
    try {
      product = await ProductStorage.findById(productId);
      productType = 'product';
    } catch (e) {
      // Try to find in CropListingStorage
      product = await CropListingStorage.findById(productId);
      productType = 'crop';
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    // Check if enough stock
    if (product.quantity < qtyNum) {
      return res.status(400).json({
        success: false,
        error: `Insufficient stock. Available: ${product.quantity}, Requested: ${qtyNum}`
      });
    }

    // Create order record
    const pool = require('../config/database').getPool();
    const pricePerUnit = productType === 'crop' ? product.pricePerUnit : (product.price || 0);
    const unit = product.unit || 'unit';
    const sellerId = productType === 'crop' ? product.farmerId : (product.addedBy?.id || null);
    const sellerType = product.sellerType || 'farmer';
    
    const [orderResult] = await pool.query(
      `INSERT INTO orders 
       (buyerId, productId, productType, productName, quantity, unit, pricePerUnit, totalAmount, sellerType, sellerId, deliveryAddress, paymentMethod, paymentStatus, orderStatus, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        req.session.user.id,
        productId,
        productType,
        productType === 'crop' ? product.cropName : (product.name || 'Product'),
        qtyNum,
        unit,
        pricePerUnit,
        totalAmount,
        sellerType,
        sellerId,
        deliveryAddress || 'Not specified',
        paymentMethod || 'card',
        paymentStatus || 'completed',
        'confirmed'
      ]
    );

    // Reduce stock quantity
    const newQuantity = product.quantity - qtyNum;
    if (productType === 'product') {
      await ProductStorage.update(productId, { quantity: newQuantity, isAvailable: newQuantity > 0 });
    } else {
      await CropListingStorage.update(productId, { quantity: newQuantity, isAvailable: newQuantity > 0 });
    }

    console.log(`✅ Order created: ${orderResult.insertId} | Product: ${productId} | Qty: ${qtyNum} | Stock reduced to: ${newQuantity}`);

    res.json({
      success: true,
      orderId: orderResult.insertId,
      message: 'Order placed successfully',
      stockReduced: qtyNum,
      remainingStock: newQuantity
    });

  } catch (error) {
    console.error('❌ Order creation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create order: ' + error.message
    });
  }
});

module.exports = router;

module.exports = router;
