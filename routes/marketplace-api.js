// ============================================
// Marketplace API Routes (Proper Backend - Frontend Separation)
// Returns JSON only, no HTML rendering
// ============================================
const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated } = require('../middlewares/auth');
const { ProductStorage, CropListingStorage, LivestockStorage } = require('../data/storage');

console.log('🔧 Loading marketplace-api.js routes...');

// ============================================
// INPUT VALIDATION HELPERS
// ============================================
function validatePaginationParams(limit, offset) {
  const parsedLimit = Math.min(Math.max(parseInt(limit) || 20, 1), 100); // Max 100 items per page
  const parsedOffset = Math.max(parseInt(offset) || 0, 0);
  return { limit: parsedLimit, offset: parsedOffset };
}

function sanitizeSearchQuery(search) {
  if (!search || typeof search !== 'string') return null;
  const trimmed = search.trim();
  return trimmed.length > 0 && trimmed.length <= 100 ? trimmed : null;
}

// Test route to verify marketplace-api is loaded
router.get('/test', (req, res) => {
  console.log('📌 Test endpoint called!');
  return res.json({ success: true, message: 'Marketplace API is loaded!' });
});

// ============================================
// PRODUCTS API
// ============================================

/**
 * GET /api/marketplace/products
 * Retrieves all available products with filtering
 * Query params: category, status, limit, offset, search
 * Returns: { success: boolean, data: [], total: number, message: string }
 */
router.get('/products', async (req, res) => {
  try {
    // If the browser explicitly requests HTML (via Accept header),
    // serve the products HTML page which will fetch this API.
    const accept = (req.get('accept') || '').toLowerCase();
    if (accept.includes('text/html')) {
      return res.sendFile(path.join(__dirname, '..', 'public', 'html', 'marketplace-products.html'));
    }
    const { category, status = 'available', limit, offset, search } = req.query;

    // Validate pagination
    const { limit: validLimit, offset: validOffset } = validatePaginationParams(limit, offset);

    // Validate and sanitize search
    const sanitizedSearch = sanitizeSearchQuery(search);

    // Build query filter
    let query = { isApproved: true };
    
    if (status === 'available') {
      query.isAvailable = true;
    } else if (status === 'sold') {
      query.isAvailable = false;
    }

    if (category && category !== 'all' && typeof category === 'string') {
      query.category = category.trim();
    }

    // Fetch products from database
    let products = await ProductStorage.find(query);

    // Apply search filter on client-side if needed
    if (sanitizedSearch) {
      products = products.filter(p => {
        const searchLower = sanitizedSearch.toLowerCase();
        return (p.name && p.name.toLowerCase().includes(searchLower)) ||
               (p.description && p.description.toLowerCase().includes(searchLower));
      });
    }

    const total = products.length;

    // Paginate results
    const paginatedProducts = products.slice(validOffset, validOffset + validLimit);

    // Format response with required fields
    // Strongly-typed, consistent response fields
    const formattedProducts = paginatedProducts.map(product => {
      const priceNum = parseFloat(product.price) || 0;
      const qtyNum = parseInt(product.quantity) || 0;
      const sellerId = product.addedBy?.id || product.sellerId || null;
      return {
        id: String(product._id || product.id || ''),
        name: String(product.name || 'Unnamed Product'),
        description: String(product.description || ''),
        price: Number(priceNum),
        quantity: Number(qtyNum),
        unit: String(product.unit || 'pcs'),
        category: String(product.category || 'General'),
        image: String(product.image || '/images/default-product.jpg'),
        sellerName: String(product.addedBy?.name || 'Anonymous Seller'),
        sellerId: sellerId === null ? null : (Number(sellerId) || sellerId),
        sellerType: String(product.sellerType || 'farmer'),
        location: product.location || 'Not specified',
        rating: Number(product.rating || 0),
        reviews: Number(product.reviews || 0),
        createdAt: product.createdAt ? new Date(product.createdAt).toISOString() : null,
        isAvailable: product.isAvailable === true
      };
    });

    const hasMore = (validOffset + validLimit) < total;
    const baseUrl = req.protocol + '://' + req.get('host') + req.path;
    const buildLink = (newOffset) => {
      const q = { ...req.query, limit: validLimit, offset: newOffset };
      const params = new URLSearchParams(q).toString();
      return `${baseUrl}?${params}`;
    };

    // Prevent sensitive caching of dynamic data
    res.set('Cache-Control', 'no-store');

    return res.status(200).json({
      success: true,
      data: formattedProducts,
      meta: {
        total: Number(total),
        limit: validLimit,
        offset: validOffset,
        hasMore
      },
      links: {
        self: req.originalUrl,
        next: hasMore ? buildLink(validOffset + validLimit) : null,
        prev: validOffset > 0 ? buildLink(Math.max(0, validOffset - validLimit)) : null
      },
      message: `Retrieved ${formattedProducts.length} products`,
      timestamp: new Date().toISOString()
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
 * GET /api/marketplace/products/:id
 * Retrieves a single product by ID
 */
router.get('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ID format
    if (!id || typeof id !== 'string') {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid product ID'
      });
    }

    const product = await ProductStorage.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Product not found'
      });
    }

    const sellerId = product.addedBy?.id || product.sellerId || null;
    const formatted = {
      id: String(product._id || product.id || ''),
      name: String(product.name || 'Unnamed Product'),
      description: String(product.description || ''),
      price: Number(parseFloat(product.price) || 0),
      quantity: Number(parseInt(product.quantity) || 0),
      unit: String(product.unit || 'pcs'),
      category: String(product.category || 'General'),
      image: String(product.image || '/images/default-product.jpg'),
      sellerName: String(product.addedBy?.name || 'Anonymous Seller'),
      sellerId: sellerId === null ? null : (Number(sellerId) || sellerId),
      sellerType: String(product.sellerType || 'farmer'),
      location: product.location || 'Not specified',
      rating: Number(product.rating || 0),
      reviews: Number(product.reviews || 0),
      createdAt: product.createdAt ? new Date(product.createdAt).toISOString() : null,
      isAvailable: product.isAvailable === true
    };

    res.set('Cache-Control', 'no-store');
    return res.status(200).json({
      success: true,
      data: formatted,
      message: 'Product retrieved successfully',
      timestamp: new Date().toISOString()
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
 * POST /api/marketplace/products
 * Creates a new product (requires authentication)
 */
router.post('/products', isAuthenticated, async (req, res) => {
  try {
    const { name, description, price, quantity, category, location, image, unit } = req.body;

    // Validation
    if (!name || !price || !quantity || !category) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Missing required fields: name, price, quantity, category'
      });
    }

    // Validate data types and values
    const parsedPrice = parseFloat(price);
    const parsedQuantity = parseInt(quantity);

    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Price must be a positive number'
      });
    }

    if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Quantity must be a positive integer'
      });
    }

    if (name.length > 255 || name.length < 3) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Product name must be between 3 and 255 characters'
      });
    }

    const newProduct = {
      name: name.trim(),
      description: description ? description.trim() : '',
      price: parsedPrice,
      quantity: parsedQuantity,
      unit: unit || 'pcs',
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
      rating: 0,
      reviews: 0
    };

    const savedProduct = await ProductStorage.create(newProduct);

    return res.status(201).json({
      success: true,
      data: {
        id: savedProduct._id || savedProduct.id,
        ...newProduct,
        createdAt: savedProduct.createdAt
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
 * GET /api/marketplace/crops
 * Retrieves all available crop listings
 */
router.get('/crops', async (req, res) => {
  try {
    const { limit, offset, search } = req.query;

    // Validate pagination
    const { limit: validLimit, offset: validOffset } = validatePaginationParams(limit, offset);
    const sanitizedSearch = sanitizeSearchQuery(search);

    let query = { isApproved: true, isAvailable: true };

    // Fetch crops from database
    let crops = await CropListingStorage.find(query);

    // Apply search filter on client-side if needed
    if (sanitizedSearch) {
      crops = crops.filter(c => {
        const searchLower = sanitizedSearch.toLowerCase();
        return (c.cropName && c.cropName.toLowerCase().includes(searchLower)) ||
               (c.description && c.description.toLowerCase().includes(searchLower));
      });
    }

    const total = crops.length;
    const paginatedCrops = crops.slice(validOffset, validOffset + validLimit);

    const formattedCrops = paginatedCrops.map(crop => ({
      id: crop._id || crop.id,
      cropName: crop.cropName || 'Unknown Crop',
      quantity: crop.quantity || 0,
      unit: crop.unit || 'kg',
      pricePerUnit: crop.pricePerUnit || 0,
      description: crop.description || '',
      image: crop.image || '/images/default-crop.jpg',
      farmerName: crop.farmerId?.name || 'Anonymous Farmer',
      farmerId: crop.farmerId?.id || crop.farmerId,
      location: crop.location || {},
      quality: crop.quality || 'Good',
      createdAt: crop.createdAt,
      isAvailable: crop.isAvailable === true
    }));

    return res.status(200).json({
      success: true,
      data: formattedCrops,
      total: total,
      limit: validLimit,
      offset: validOffset,
      hasMore: (validOffset + validLimit) < total,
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
 * GET /api/marketplace/livestock
 * Retrieves all available livestock listings
 */
router.get('/livestock', async (req, res) => {
  try {
    const { limit, offset, search } = req.query;

    // Validate pagination
    const { limit: validLimit, offset: validOffset } = validatePaginationParams(limit, offset);
    const sanitizedSearch = sanitizeSearchQuery(search);

    let query = { isApproved: true, isAvailable: true };

    // Fetch livestock from database
    let livestock = await LivestockStorage.find(query);

    // Apply search filter on client-side if needed
    if (sanitizedSearch) {
      livestock = livestock.filter(l => {
        const searchLower = sanitizedSearch.toLowerCase();
        return (l.animalName && l.animalName.toLowerCase().includes(searchLower)) ||
               (l.breed && l.breed.toLowerCase().includes(searchLower)) ||
               (l.description && l.description.toLowerCase().includes(searchLower));
      });
    }

    const total = livestock.length;
    const paginatedLivestock = livestock.slice(validOffset, validOffset + validLimit);

    const formattedLivestock = paginatedLivestock.map(item => ({
      id: item._id || item.id,
      animalName: item.animalName || 'Unknown Animal',
      breed: item.breed || 'Unknown Breed',
      quantity: item.quantity || 1,
      pricePerUnit: item.pricePerUnit || 0,
      description: item.description || '',
      image: item.image || '/images/default-livestock.jpg',
      sellerName: item.addedBy?.name || 'Anonymous Seller',
      sellerId: item.addedBy?.id || item.sellerId,
      location: item.location || {},
      age: item.age || 'Unknown',
      healthStatus: item.healthStatus || 'Good',
      createdAt: item.createdAt,
      isAvailable: item.isAvailable === true
    }));

    return res.status(200).json({
      success: true,
      data: formattedLivestock,
      total: total,
      limit: validLimit,
      offset: validOffset,
      hasMore: (validOffset + validLimit) < total,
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
