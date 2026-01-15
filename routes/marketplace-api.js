// ============================================
// Marketplace API Routes (Proper Backend - Frontend Separation)
// Returns JSON only, no HTML rendering
// ============================================
const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middlewares/auth');
const { ProductStorage, CropListingStorage, LivestockStorage } = require('../data/storage');

console.log('🔧 Loading marketplace-api.js routes...');

// Test route to verify marketplace-api is loaded
router.get('/test', (req, res) => {
  console.log('📌 Test endpoint called!');
  return res.json({ success: true, message: 'Marketplace API is loaded!' });
});

// ============================================
// PRODUCTS API
// ============================================

/**
 * GET /api/products
 * Retrieves all available products with filtering
 * Query params: category, status, limit, offset, search
 * Returns: { success: boolean, data: [], total: number, message: string }
 */
router.get('/products', async (req, res) => {
  try {
    const { category, status = 'available', limit = 20, offset = 0, search } = req.query;

    // Build query filter
    let query = { isApproved: true };
    
    if (status === 'available') {
      query.isAvailable = true;
    } else if (status === 'sold') {
      query.isAvailable = false;
    }

    if (category && category !== 'all') {
      query.category = category;
    }

    if (search && search.trim()) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Fetch products from database
    const products = await ProductStorage.find(query);
    const total = products.length;

    // Paginate results
    const paginatedProducts = products.slice(
      parseInt(offset),
      parseInt(offset) + parseInt(limit)
    );

    // Format response with required fields
    const formattedProducts = paginatedProducts.map(product => ({
      id: product._id || product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      quantity: product.quantity,
      category: product.category,
      image: product.image || '/images/default-product.jpg',
      sellerName: product.addedBy?.name || 'Anonymous Seller',
      sellerId: product.addedBy?.id,
      sellerType: product.sellerType || 'farmer',
      location: product.location,
      rating: product.rating || 0,
      reviews: product.reviews || 0,
      dateAdded: product.dateAdded,
      isAvailable: product.isAvailable
    }));

    return res.status(200).json({
      success: true,
      data: formattedProducts,
      total: total,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: (parseInt(offset) + parseInt(limit)) < total,
      message: `Retrieved ${formattedProducts.length} products`
    });

  } catch (error) {
    console.error('❌ Error fetching products:', error);
    return res.status(500).json({
      success: false,
      data: [],
      total: 0,
      message: `Failed to fetch products: ${error.message}`
    });
  }
});

/**
 * GET /api/products/:id
 * Retrieves a single product by ID
 */
router.get('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const product = await ProductStorage.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Product not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: product._id || product.id,
        name: product.name,
        description: product.description,
        price: product.price,
        quantity: product.quantity,
        category: product.category,
        image: product.image || '/images/default-product.jpg',
        sellerName: product.addedBy?.name || 'Anonymous Seller',
        sellerId: product.addedBy?.id,
        sellerType: product.sellerType || 'farmer',
        location: product.location,
        rating: product.rating || 0,
        reviews: product.reviews || 0,
        dateAdded: product.dateAdded,
        isAvailable: product.isAvailable
      },
      message: 'Product retrieved successfully'
    });

  } catch (error) {
    console.error('❌ Error fetching product:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: `Failed to fetch product: ${error.message}`
    });
  }
});

/**
 * POST /api/products
 * Creates a new product (requires authentication)
 */
router.post('/products', isAuthenticated, async (req, res) => {
  try {
    const { name, description, price, quantity, category, location, image } = req.body;

    // Validation
    if (!name || !description || !price || !quantity || !category) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Missing required fields: name, description, price, quantity, category'
      });
    }

    if (price <= 0 || quantity <= 0) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Price and quantity must be positive numbers'
      });
    }

    const newProduct = {
      name: name.trim(),
      description: description.trim(),
      price: parseFloat(price),
      quantity: parseInt(quantity),
      category: category.trim(),
      location: location || 'Not specified',
      image: image || null,
      addedBy: {
        id: req.session.user.id,
        name: req.session.user.name
      },
      sellerType: req.session.user.role || 'farmer',
      isApproved: true,
      isAvailable: true,
      dateAdded: new Date(),
      rating: 0,
      reviews: 0
    };

    const savedProduct = await ProductStorage.create(newProduct);

    return res.status(201).json({
      success: true,
      data: {
        id: savedProduct._id || savedProduct.id,
        ...newProduct
      },
      message: 'Product created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating product:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: `Failed to create product: ${error.message}`
    });
  }
});

// ============================================
// CROPS API
// ============================================

/**
 * GET /api/crops
 * Retrieves all available crop listings
 */
router.get('/crops', async (req, res) => {
  try {
    const { limit = 20, offset = 0, search } = req.query;

    let query = { isApproved: true, isAvailable: true };

    if (search && search.trim()) {
      query.$or = [
        { cropName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const crops = await CropListingStorage.find(query);
    const total = crops.length;

    const paginatedCrops = crops.slice(
      parseInt(offset),
      parseInt(offset) + parseInt(limit)
    );

    const formattedCrops = paginatedCrops.map(crop => ({
      id: crop._id || crop.id,
      cropName: crop.cropName,
      quantity: crop.quantity,
      price: crop.price,
      description: crop.description,
      image: crop.image || '/images/default-crop.jpg',
      sellerName: crop.addedBy?.name || 'Anonymous Farmer',
      sellerId: crop.addedBy?.id,
      location: crop.location,
      quality: crop.quality || 'Good',
      dateAdded: crop.dateAdded,
      isAvailable: crop.isAvailable
    }));

    return res.status(200).json({
      success: true,
      data: formattedCrops,
      total: total,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: (parseInt(offset) + parseInt(limit)) < total,
      message: `Retrieved ${formattedCrops.length} crops`
    });

  } catch (error) {
    console.error('❌ Error fetching crops:', error);
    return res.status(500).json({
      success: false,
      data: [],
      total: 0,
      message: `Failed to fetch crops: ${error.message}`
    });
  }
});

// ============================================
// LIVESTOCK API
// ============================================

/**
 * GET /api/livestock
 * Retrieves all available livestock listings
 */
router.get('/livestock', async (req, res) => {
  try {
    const { limit = 20, offset = 0, search } = req.query;

    let query = { isApproved: true, isAvailable: true };

    if (search && search.trim()) {
      query.$or = [
        { type: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const livestock = await LivestockStorage.find(query);
    const total = livestock.length;

    const paginatedLivestock = livestock.slice(
      parseInt(offset),
      parseInt(offset) + parseInt(limit)
    );

    const formattedLivestock = paginatedLivestock.map(item => ({
      id: item._id || item.id,
      type: item.type,
      breed: item.breed,
      quantity: item.quantity,
      price: item.price,
      description: item.description,
      image: item.image || '/images/default-livestock.jpg',
      sellerName: item.addedBy?.name || 'Anonymous Seller',
      sellerId: item.addedBy?.id,
      location: item.location,
      age: item.age,
      health: item.health || 'Good',
      dateAdded: item.dateAdded,
      isAvailable: item.isAvailable
    }));

    return res.status(200).json({
      success: true,
      data: formattedLivestock,
      total: total,
      limit: parseInt(limit),
      offset: parseInt(offset),
      hasMore: (parseInt(offset) + parseInt(limit)) < total,
      message: `Retrieved ${formattedLivestock.length} livestock items`
    });

  } catch (error) {
    console.error('❌ Error fetching livestock:', error);
    return res.status(500).json({
      success: false,
      data: [],
      total: 0,
      message: `Failed to fetch livestock: ${error.message}`
    });
  }
});

module.exports = router;
