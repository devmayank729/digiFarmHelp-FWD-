// ============================================
// Marketplace Frontend - Vanilla JavaScript
// Proper async/await fetch pattern with error handling
// NO frameworks, NO jQuery, NO Axios
// ============================================

// Configuration
const MARKETPLACE_CONFIG = {
  productsApiEndpoint: '/api/marketplace/products',
  cropsApiEndpoint: '/api/marketplace/crops',
  livestockApiEndpoint: '/api/marketplace/livestock',
  itemsPerPage: 12,
  defaultImage: '/images/default-product.jpg'
};

/**
 * DOM Elements Manager
 * Centralized element selection and caching
 */
const DOM = {
  spinner: null,
  errorContainer: null,
  productGrid: null,
  
  init() {
    this.spinner = document.getElementById('loading-spinner');
    this.errorContainer = document.getElementById('error-message');
    this.productGrid = document.getElementById('product-grid');
  },

  showSpinner() {
    if (this.spinner) {
      this.spinner.style.display = 'flex';
    }
  },

  hideSpinner() {
    if (this.spinner) {
      this.spinner.style.display = 'none';
    }
  },

  showError(message) {
    if (this.errorContainer) {
      this.errorContainer.innerHTML = `
        <div class="error-alert" style="background-color: #fee2e2; color: #991b1b; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px; border-left: 4px solid #dc2626; display: flex; align-items: center; gap: 10px;">
          <i class="fas fa-exclamation-circle" style="font-size: 1.2rem;"></i>
          <span>${message}</span>
        </div>
      `;
      this.errorContainer.style.display = 'block';
    }
  },

  clearError() {
    if (this.errorContainer) {
      this.errorContainer.innerHTML = '';
      this.errorContainer.style.display = 'none';
    }
  },

  clearGrid() {
    if (this.productGrid) {
      this.productGrid.innerHTML = '';
    }
  }
};

/**
 * Fetch Service
 * Handles all API calls with proper error handling
 */
const FetchService = {
  async get(url, options = {}) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || 'API returned unsuccessful response');
      }

      return data;

    } catch (error) {
      console.error('🔴 Fetch error:', error);
      throw new Error(`Failed to fetch data: ${error.message}`);
    }
  },

  async post(url, body = {}, options = {}) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        body: JSON.stringify(body),
        ...options
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || 'API returned unsuccessful response');
      }

      return data;

    } catch (error) {
      console.error('🔴 Post error:', error);
      throw new Error(`Failed to post data: ${error.message}`);
    }
  }
};

/**
 * Product Card Generator
 * Creates HTML card elements for products
 */
class ProductCard {
  constructor(product) {
    this.product = product;
  }

  render() {
    const { id, name, price, image, sellerName, rating, location, quantity, isAvailable } = this.product;

    const stockStatus = isAvailable ? 'In Stock' : 'Out of Stock';
    const stockClass = isAvailable ? 'in-stock' : 'out-of-stock';

    return `
      <div class="product-card" data-product-id="${id}">
        <div class="product-image-wrapper">
          <img 
            src="${image}" 
            alt="${name}" 
            class="product-image"
            onerror="this.src='${MARKETPLACE_CONFIG.defaultImage}'"
          />
          <span class="product-stock-badge ${stockClass}">${stockStatus}</span>
        </div>
        
        <div class="product-info">
          <h3 class="product-name">${this.escapeHtml(name)}</h3>
          
          <div class="product-meta">
            <p class="product-location">
              <i class="fas fa-map-marker-alt"></i> ${this.escapeHtml(location || 'N/A')}
            </p>
            <p class="product-seller">
              <i class="fas fa-user"></i> ${this.escapeHtml(sellerName)}
            </p>
          </div>

          <div class="product-rating">
            <div class="stars">
              ${this.renderStars(rating)}
            </div>
            <span class="rating-text">${rating.toFixed(1)} / 5.0</span>
          </div>

          <div class="product-footer">
            <span class="product-price">₹${price.toFixed(2)}</span>
            <p class="product-quantity">Qty: ${quantity} available</p>
          </div>

          <button class="btn-view-details" onclick="viewProductDetails('${id}')">
            View Details
          </button>
        </div>
      </div>
    `;
  }

  renderStars(rating) {
    let stars = '';
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars += '<i class="fas fa-star" style="color: #fbbf24;"></i>';
      } else if (i === fullStars && hasHalfStar) {
        stars += '<i class="fas fa-star-half-alt" style="color: #fbbf24;"></i>';
      } else {
        stars += '<i class="far fa-star" style="color: #d1d5db;"></i>';
      }
    }

    return stars;
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

/**
 * Main Marketplace Loader
 * Handles product loading with pagination and filtering
 */
const MarketplaceLoader = {
  currentPage: 0,
  totalItems: 0,
  itemsPerPage: MARKETPLACE_CONFIG.itemsPerPage,

  /**
   * Load products from API and render them
   * @param {string} endpoint - API endpoint URL
   * @param {object} filters - Filter parameters
   */
  async loadProducts(endpoint, filters = {}) {
    try {
      // Show loading spinner
      DOM.showSpinner();
      DOM.clearError();
      DOM.clearGrid();

      console.log('📦 Loading products from:', endpoint);

      // Build query string
      const queryParams = new URLSearchParams({
        limit: this.itemsPerPage,
        offset: this.currentPage * this.itemsPerPage,
        ...filters
      });

      const url = `${endpoint}?${queryParams.toString()}`;

      // Fetch data from API
      const response = await FetchService.get(url);

      if (!response.data || response.data.length === 0) {
        DOM.hideSpinner();
        DOM.showError('No products found. Try different filters!');
        return;
      }

      this.totalItems = response.total;

      // Render products
      this.renderProducts(response.data);

      // Hide spinner after rendering
      DOM.hideSpinner();

      console.log(`✅ Successfully loaded ${response.data.length} products`);

    } catch (error) {
      console.error('❌ Error loading products:', error);
      DOM.hideSpinner();
      DOM.showError(error.message || 'Failed to load products. Please try again later.');
    }
  },

  /**
   * Render product cards to DOM
   * @param {array} products - Array of product objects
   */
  renderProducts(products) {
    DOM.clearGrid();

    products.forEach(product => {
      const card = new ProductCard(product);
      const cardElement = document.createElement('div');
      cardElement.innerHTML = card.render();
      DOM.productGrid.appendChild(cardElement.firstElementChild);
    });

    console.log('🎨 Rendered', products.length, 'product cards');
  },

  /**
   * Load next page of products
   */
  loadNextPage(endpoint, filters) {
    const maxPages = Math.ceil(this.totalItems / this.itemsPerPage);
    if (this.currentPage < maxPages - 1) {
      this.currentPage++;
      this.loadProducts(endpoint, filters);
    } else {
      DOM.showError('No more products to load!');
    }
  },

  /**
   * Load previous page of products
   */
  loadPreviousPage(endpoint, filters) {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadProducts(endpoint, filters);
    } else {
      DOM.showError('Already on first page!');
    }
  },

  /**
   * Reset pagination and reload
   */
  resetAndLoad(endpoint, filters) {
    this.currentPage = 0;
    this.loadProducts(endpoint, filters);
  }
};

/**
 * Public API Functions
 * Called from HTML buttons and event listeners
 */

/**
 * Load all products
 */
function loadProducts() {
  console.log('🚀 Initializing product loader...');
  DOM.init();
  MarketplaceLoader.resetAndLoad(MARKETPLACE_CONFIG.productsApiEndpoint);
}

/**
 * Load crops listing
 */
function loadCrops() {
  console.log('🚀 Loading crops...');
  DOM.init();
  MarketplaceLoader.resetAndLoad(MARKETPLACE_CONFIG.cropsApiEndpoint);
}

/**
 * Load livestock listing
 */
function loadLivestock() {
  console.log('🚀 Loading livestock...');
  DOM.init();
  MarketplaceLoader.resetAndLoad(MARKETPLACE_CONFIG.livestockApiEndpoint);
}

/**
 * Search products by query
 */
function searchProducts(query) {
  if (!query || query.trim() === '') {
    DOM.showError('Please enter a search query');
    return;
  }
  DOM.init();
  MarketplaceLoader.resetAndLoad(MARKETPLACE_CONFIG.productsApiEndpoint, { search: query });
}

/**
 * Filter products by category
 */
function filterByCategory(category) {
  DOM.init();
  MarketplaceLoader.resetAndLoad(MARKETPLACE_CONFIG.productsApiEndpoint, { category });
}

/**
 * View product details (can be expanded to show modal)
 */
function viewProductDetails(productId) {
  console.log('📋 Viewing product:', productId);
  // TODO: Implement product detail view
  alert(`Product ID: ${productId}\nFull details page coming soon!`);
}

/**
 * Pagination controls
 */
function nextPage() {
  MarketplaceLoader.loadNextPage(MARKETPLACE_CONFIG.productsApiEndpoint);
}

function previousPage() {
  MarketplaceLoader.loadPreviousPage(MARKETPLACE_CONFIG.productsApiEndpoint);
}

/**
 * Initialize on DOM ready
 */
document.addEventListener('DOMContentLoaded', function() {
  console.log('✅ DOM Content Loaded - Ready for marketplace operations');
  
  // Auto-load products if product-grid exists
  if (document.getElementById('product-grid')) {
    loadProducts();
  }
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    loadProducts,
    loadCrops,
    loadLivestock,
    searchProducts,
    filterByCategory,
    viewProductDetails,
    MarketplaceLoader,
    DOM,
    FetchService
  };
}
