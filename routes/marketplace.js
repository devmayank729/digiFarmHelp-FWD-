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

    let query = { isApproved: true, isAvailable: true };
    if (category && category !== 'all') {
      query.category = category;
    }
    if (sellerType && sellerType !== 'all') {
      query.sellerType = sellerType;
    }
    if (search) {
      // For now, we'll handle search in the template
    }

    let products = await ProductStorage.find(query);
    console.log(`Found ${products.length} products`);

    // Format products for display
    const formattedProducts = products.map(p => ({
      ...p,
      id: p._id || p.id,
      sellerName: p.addedBy?.name || 'Unknown Seller',
      sellerType: p.sellerType || 'farmer'
    }));

    // Sort by price (optional)
    formattedProducts.sort((a, b) => a.price - b.price);

    res.render('marketplace-buy', {
      user: req.session.user,
      products: formattedProducts.slice(0, parseInt(limit)),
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

// Products API - Unified endpoint for all products (company + farmer crops)
router.get('/api/products', async (req, res) => {
  try {
    const { category, sellerType, search, limit = 50 } = req.query;

    console.log('🔍 Products API called with:', { category, sellerType, search, limit });

    let allProducts = [];

    // Get company products (seeds, fertilizers, IoT devices)
    if (!sellerType || sellerType === 'all' || sellerType === 'company') {
      try {
        const productQuery = { isApproved: true, isAvailable: true };
        if (category && category !== 'all' && category !== 'crop') {
          productQuery.category = category;
        }
        if (search) {
          productQuery.name = { $regex: search, $options: 'i' };
        }

        const products = await ProductStorage.find(productQuery);
        console.log(`📦 Found ${products.length} company products`);

        const formattedProducts = products.map(p => ({
          id: p.id || p._id,
          name: p.name,
          category: p.category,
          description: p.description,
          price: p.price,
          quantity: p.quantity,
          unit: p.unit || 'unit',
          sellerType: 'company',
          sellerId: p.addedBy?._id || p.addedBy?.id || p.addedBy,
          sellerName: 'DigiFarmHelp (Company)',
          isCompanyProduct: true,
          deliveryAvailable: true,
          location: 'Online Store'
        }));

        allProducts = allProducts.concat(formattedProducts);
      } catch (error) {
        console.error('❌ Error fetching company products:', error);
      }
    }

    // Get farmer/merchant crops
    if (!sellerType || sellerType === 'all' || sellerType === 'farmer' || sellerType === 'merchant') {
      try {
        const cropQuery = { isApproved: true, isAvailable: true };
        if (category === 'crop' || category === 'all') {
          // Include all crops
        } else if (category && category !== 'all') {
          // Skip crops if specific non-crop category requested
          console.log('⏭️ Skipping crops for category:', category);
        }

        if (search) {
          cropQuery.cropName = { $regex: search, $options: 'i' };
        }

        const crops = await CropListingStorage.find(cropQuery);
        console.log(`🌾 Found ${crops.length} crop listings`);

        const formattedCrops = crops.map(crop => ({
          id: crop.id || crop._id,
          name: crop.cropName,
          category: 'crop',
          description: crop.description || `Fresh ${crop.cropName} from ${crop.location_city || 'local farm'}`,
          price: crop.pricePerUnit,
          quantity: crop.quantity,
          unit: crop.unit || 'kg',
          sellerType: 'farmer',
          sellerId: crop.farmerId?._id || crop.farmerId?.id || crop.farmerId,
          sellerName: crop.farmerId?.name || 'Local Farmer',
          location: `${crop.location_city || ''}, ${crop.location_state || ''}`.trim(),
          deliveryAvailable: false,
          pickupOnly: true
        }));

        allProducts = allProducts.concat(formattedCrops);
      } catch (error) {
        console.error('❌ Error fetching crops:', error);
      }
    }

    // Apply seller type filter
    if (sellerType && sellerType !== 'all') {
      allProducts = allProducts.filter(p => p.sellerType === sellerType);
    }

    // Sort by relevance (company products first, then by price)
    allProducts.sort((a, b) => {
      if (a.sellerType === 'company' && b.sellerType !== 'company') return -1;
      if (b.sellerType === 'company' && a.sellerType !== 'company') return 1;
      return a.price - b.price;
    });

    // Limit results
    const limitedProducts = allProducts.slice(0, parseInt(limit));

    console.log(`✅ Returning ${limitedProducts.length} products`);

    res.json({
      success: true,
      products: limitedProducts,
      total: allProducts.length,
      category: category || 'all',
      sellerType: sellerType || 'all'
    });

  } catch (error) {
    console.error('❌ Products API error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load products',
      products: []
    });
  }
});

// Livestock API
router.get('/api/livestock', async (req, res) => {
  try {
    const { animalType, search, limit = 50 } = req.query;

    console.log('🔍 Livestock API called with:', { animalType, search, limit });

    const query = { isAvailable: true, isApproved: true };

    if (animalType && animalType !== 'all') {
      query.animalType = animalType;
    }

    if (search) {
      query.animalName = { $regex: search, $options: 'i' };
    }

    let livestock = await LivestockStorage.find(query);
    console.log(`🐄 Found ${livestock.length} livestock listings`);

    // Format livestock data
    const formattedLivestock = livestock.map(l => ({
      id: l.id || l._id,
      animalName: l.animalName,
      animalType: l.animalType,
      breed: l.breed,
      age: l.age,
      ageUnit: l.ageUnit || 'months',
      price: l.price,
      description: l.description,
      quantity: l.quantity || 1,
      location: `${l.location?.city || l.city || ''}, ${l.location?.state || l.state || ''}`.trim(),
      sellerId: l.sellerId?._id || l.sellerId?.id || l.sellerId,
      sellerName: l.sellerId?.name || 'Livestock Seller',
      sellerType: 'farmer',
      images: l.images || [],
      healthStatus: l.healthStatus || 'Healthy',
      vaccinationStatus: l.vaccinationStatus || 'Up to date'
    }));

    // Sort by price
    formattedLivestock.sort((a, b) => a.price - b.price);

    // Limit results
    const limitedLivestock = formattedLivestock.slice(0, parseInt(limit));

    console.log(`✅ Returning ${limitedLivestock.length} livestock`);

    res.json({
      success: true,
      livestock: limitedLivestock,
      total: livestock.length,
      animalType: animalType || 'all'
    });

  } catch (error) {
    console.error('❌ Livestock API error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load livestock',
      livestock: []
    });
  }
});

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

// ============================================
// LEGACY ROUTES - Redirect to new structure
// ============================================

// Legacy crop routes - redirect to buy page
router.get('/crops', (req, res) => {
  res.redirect('/marketplace/buy?category=crop');
});

router.get('/crops/create', (req, res) => {
  res.redirect('/marketplace/sell');
});

router.post('/crops/create', (req, res) => {
  res.redirect('/marketplace/sell/create');
});

// Legacy products route - redirect to API
router.get('/products', (req, res) => {
  res.redirect('/marketplace/api/products');
});

module.exports = router;
router.post('/orders', isAuthenticated, async (req, res) => {
  try {
    const { productId, cropId, productType, quantity, pricePerUnit, totalAmount, sellerType, sellerId, deliveryAddress, pickupLocation, paymentMethod, paymentStatus, orderStatus } = req.body;
    
    if (!productType || !quantity || !pricePerUnit || !totalAmount) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    
    // Convert _id to id if needed (for compatibility)
    const productIdNum = productId ? (typeof productId === 'string' && productId.includes('_') ? parseInt(productId.split('_')[1]) : parseInt(productId)) : null;
    const cropIdNum = cropId ? (typeof cropId === 'string' && cropId.includes('_') ? parseInt(cropId.split('_')[1]) : parseInt(cropId)) : null;
    
    // Validate stock availability and update stock
    if (productType === 'product' && productIdNum) {
      const product = await ProductStorage.findById(productIdNum);
      if (!product) {
        console.error('❌ Product not found:', productIdNum);
        return res.status(404).json({ success: false, error: 'Product not found' });
      }
      const qtyNum = parseFloat(quantity);
      if (product.quantity < qtyNum) {
        console.error(`❌ Insufficient stock: requested ${qtyNum}, available ${product.quantity}`);
        return res.status(400).json({ success: false, error: `Only ${product.quantity} ${product.unit} available` });
      }
      // Update stock - use id field
      const oldQuantity = product.quantity;
      const newQuantity = Math.max(0, product.quantity - qtyNum);
      await ProductStorage.update(product.id, {
        quantity: newQuantity
      });
    } else if (productType === 'crop' && cropIdNum) {
      const crop = await CropListingStorage.findById(cropIdNum);
      if (!crop) {
        console.error('❌ Crop not found:', cropIdNum);
        return res.status(404).json({ success: false, error: 'Crop not found' });
      }
      const qtyNum = parseFloat(quantity);
      if (crop.quantity < qtyNum) {
        console.error(`❌ Insufficient stock: requested ${qtyNum}, available ${crop.quantity}`);
        return res.status(400).json({ success: false, error: `Only ${crop.quantity} ${crop.unit} available` });
      }
      // Update stock - use id field
      const oldQuantity = crop.quantity;
      const newQuantity = Math.max(0, crop.quantity - qtyNum);
      await CropListingStorage.update(crop.id, {
        quantity: newQuantity
      });
    } else {
      console.warn('⚠️  No product or crop ID provided for stock update');
    }
    
    // Create order
    const pool = require('../config/database').getPool();
    const [result] = await pool.query(
      `INSERT INTO orders 
       (buyerId, productId, cropId, productType, productName, quantity, unit, pricePerUnit, totalAmount, sellerType, sellerId, deliveryAddress, pickupLocation, paymentMethod, paymentStatus, orderStatus)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.session.user.id,
        productIdNum || null,
        cropIdNum || null,
        productType,
        req.body.productName,
        parseFloat(quantity),
        req.body.unit,
        parseFloat(pricePerUnit),
        parseFloat(totalAmount),
        sellerType,
        sellerId ? parseInt(sellerId) : null,
        deliveryAddress || null,
        pickupLocation || null,
        paymentMethod,
        paymentStatus || 'pending',
        orderStatus || 'pending'
      ]
    );
    
    res.json({ success: true, orderId: result.insertId });
  } catch (error) {
    console.error('❌ Order creation error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ success: false, error: 'Failed to create order: ' + error.message });
  }
});

module.exports = router;
