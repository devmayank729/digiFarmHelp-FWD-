// ============================================
// Marketplace Page Functionality
// Handles loading and displaying crops, products, and livestock
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
  // Load crops if on crops page
  if (window.location.pathname.includes('/marketplace/crops') && !window.location.pathname.includes('/create')) {
    await loadCrops();
  }
  
  // Load products if on products page
  if (window.location.pathname.includes('/marketplace/products')) {
    await loadProducts();
  }
  
  // Load livestock if on livestock page
  if (window.location.pathname.includes('/marketplace/livestock') && !window.location.pathname.includes('/create')) {
    await loadLivestock();
  }
});

// ============================================
// Load Crops Listing
// Fetches and displays available crop listings
// ============================================
async function loadCrops() {
  try {
    const response = await fetch('/api/marketplace/crops');
    if (!response.ok) throw new Error('Failed to load crops');
    
    const data = await response.json();
    const crops = data.data || [];
    const grid = document.querySelector('.listings-grid');
    
    if (!grid) return;

    grid.innerHTML = '';

    if (crops.length === 0) {
      grid.innerHTML = '<div class="empty-state"><p>No crop listings available at this time.</p></div>';
      return;
    }

    // Get current user ID for ownership check
    let currentUserId = null;
    try {
      const userResponse = await fetch('/api/user');
      const userData = await userResponse.json();
      if (userData.user && userData.user.id) {
        currentUserId = userData.user.id.toString();
      }
    } catch (err) {
      console.warn('Could not get user ID:', err);
    }
    
    crops.forEach(crop => {
      const farmer = crop.farmerId || {};
      const location = crop.location || {};
      const cropId = crop.id || crop._id;
      const farmerId = farmer.id || farmer._id || (typeof farmer === 'string' ? farmer : null);
      const isOwnCrop = currentUserId && farmerId && (farmerId.toString() === currentUserId.toString());
      
      let actionButtons = '';
      if (isOwnCrop) {
        actionButtons = `<button class="btn btn-secondary" onclick="editCrop('${cropId}')">
          <i class="fas fa-edit"></i> Edit Listing
        </button>`;
      } else {
        actionButtons = `
          <button class="btn btn-primary" onclick="buyCrop('${cropId}', '${crop.cropName}', ${crop.pricePerUnit}, ${crop.quantity})">Buy Now</button>
          <button class="btn btn-secondary" onclick="contactSeller('${farmer.phone || ''}', '${farmer.name || ''}')">Contact Seller</button>
        `;
      }
      
      const card = document.createElement('div');
      card.className = 'listing-card';
      card.innerHTML = `
        <div class="listing-header">
          <h3>${crop.cropName || 'Unknown Crop'}</h3>
          <span class="quality-badge quality-${crop.quality || 'standard'}">${crop.quality || 'standard'}</span>
        </div>
        <div class="listing-info">
          <p><strong>Type:</strong> ${crop.cropType || 'N/A'}</p>
          <p><strong>Quantity:</strong> ${crop.quantity || 0} ${crop.unit || 'kg'}</p>
          <p><strong>Price:</strong> ₹${crop.pricePerUnit || 0}/${crop.unit || 'kg'}</p>
          <p><strong>Location:</strong> ${location.city || crop.location_city || ''}, ${location.state || crop.location_state || ''}</p>
          ${farmer.name ? `
            <p><strong>Seller:</strong> ${farmer.name}</p>
            <p><strong>Contact:</strong> ${farmer.phone || 'N/A'}</p>
          ` : ''}
          ${crop.description ? `<p>${crop.description}</p>` : ''}
        </div>
        <div class="listing-actions">
          ${actionButtons}
        </div>
      `;
      grid.appendChild(card);
    });
    
    // Add edit function
    window.editCrop = function(cropId) {
      if (confirm('Edit crop listing? You will be redirected to the crop creation page where you can update your listing.')) {
        window.location.href = `/marketplace/crops/create?edit=${cropId}`;
      }
    };
  } catch (error) {
    console.error('Error loading crops:', error);
    const grid = document.querySelector('.listings-grid');
    if (grid) {
      grid.innerHTML = '<div class="empty-state"><p>Unable to load crops. Please try again later.</p></div>';
    }
  }
}

// ============================================
// Load Products Listing
// Fetches and displays marketplace products
// ============================================
async function loadProducts() {
  try {
    const response = await fetch('/api/marketplace/products' + window.location.search);
    if (!response.ok) throw new Error('Failed to load products');

    const data = await response.json();
    const products = data.data || [];
    const grid = document.querySelector('.listings-grid') || document.querySelector('.products-grid');
    
    if (!grid) return;

    grid.innerHTML = '';

    if (products.length === 0) {
      grid.innerHTML = '<div class="empty-state"><p>No products available at this time.</p></div>';
      return;
    }

    products.forEach(product => {
      const card = document.createElement('div');
      card.className = 'listing-card';
      const prodId = product.id || product._id || '';
      const qty = product.quantity != null ? product.quantity : (product.stock || 0);
      card.innerHTML = `
        <div class="listing-header">
          <h3>${product.name || 'Unknown Product'}</h3>
          <span class="category-badge">${product.category || 'N/A'}</span>
        </div>
        <div class="listing-info">
          <p><strong>Category:</strong> ${product.category || 'N/A'}</p>
          <p><strong>Price:</strong> ₹${product.price != null ? product.price : 0}/${product.unit || 'unit'}</p>
          <p><strong>Stock:</strong> ${qty} ${product.unit || 'units'}</p>
          ${product.description ? `<p>${product.description}</p>` : ''}
        </div>
        <div class="listing-actions">
          <button class="btn btn-primary" onclick="buyProduct('${prodId}', '${(product.name||'').replace(/'/g, "\\'")}', ${product.price || 0}, ${qty}, '${product.unit || 'unit'}')">Buy Now</button>
        </div>
      `;
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading products:', error);
    const grid = document.querySelector('.listings-grid') || document.querySelector('.products-grid');
    if (grid) {
      grid.innerHTML = '<div class="empty-state"><p>Unable to load products. Please try again later.</p></div>';
    }
  }
}

// ============================================
// Load Livestock Listing
// Fetches and displays livestock for sale
// ============================================
async function loadLivestock() {
  try {
    const response = await fetch('/api/marketplace/livestock');
    if (!response.ok) throw new Error('Failed to load livestock');
    
    const data = await response.json();
    const livestock = data.data || [];
    const grid = document.querySelector('.listings-grid');
    
    if (!grid) return;

    grid.innerHTML = '';

    if (livestock.length === 0) {
      grid.innerHTML = '<div class="empty-state"><p>No livestock listings available at this time.</p></div>';
      return;
    }

    livestock.forEach(item => {
      const seller = item.sellerId || {};
      const location = item.location || {};
      const card = document.createElement('div');
      card.className = 'listing-card';
      card.innerHTML = `
        <div class="listing-header">
          <h3>${item.animalType || 'Unknown'} - ${item.breed || 'N/A'}</h3>
        </div>
        <div class="listing-info">
          <p><strong>Breed:</strong> ${item.breed || 'N/A'}</p>
          <p><strong>Age:</strong> ${item.age || 'N/A'} years</p>
          <p><strong>Price:</strong> ₹${item.price || 0}</p>
          ${item.milkProduction && item.milkProduction.perDay ? `<p><strong>Milk Production:</strong> ${item.milkProduction.perDay} liters/day</p>` : ''}
          <p><strong>Location:</strong> ${location.city || ''}, ${location.state || ''}</p>
          ${seller.name ? `
            <p><strong>Seller:</strong> ${seller.name}</p>
            <p><strong>Contact:</strong> ${seller.phone || 'N/A'}</p>
          ` : ''}
          ${item.description ? `<p>${item.description}</p>` : ''}
        </div>
        <div class="listing-actions">
          <button class="btn btn-primary" onclick="contactSeller('${seller.phone || ''}', '${seller.name || ''}')">Contact Seller</button>
        </div>
      `;
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading livestock:', error);
    const grid = document.querySelector('.listings-grid');
    if (grid) {
      grid.innerHTML = '<div class="empty-state"><p>Unable to load livestock. Please try again later.</p></div>';
    }
  }
}

// ============================================
// Contact Seller Utility
// Displays seller contact information
// ============================================
function contactSeller(phone, name) {
  if (phone) {
    window.location.href = `tel:${phone}`;
  } else {
    alert(`Contact information for ${name || 'seller'} is not available.`);
  }
}

// Buy Product Function
function buyProduct(productId, productName, price, availableQuantity, unit) {
  const quantity = prompt(`Enter quantity to buy (Available: ${availableQuantity} ${unit}):\nPrice: ₹${price}/${unit}`, '1');
  
  if (!quantity || isNaN(quantity) || parseFloat(quantity) <= 0) {
    return;
  }
  
  const qty = parseFloat(quantity);
  if (qty > availableQuantity) {
    alert(`Only ${availableQuantity} ${unit} available.`);
    return;
  }
  
  const totalPrice = qty * price;
  const confirmPurchase = confirm(
    `Purchase Details:\n\n` +
    `Product: ${productName}\n` +
    `Quantity: ${qty} ${unit}\n` +
    `Price per ${unit}: ₹${price}\n` +
    `Total: ₹${totalPrice.toFixed(2)}\n\n` +
    `Proceed with purchase?`
  );
  
  if (confirmPurchase) {
    // In a real application, this would create an order
    alert(`✅ Purchase successful!\n\nOrder Details:\nProduct: ${productName}\nQuantity: ${qty} ${unit}\nTotal: ₹${totalPrice.toFixed(2)}\n\nYou will be contacted by the seller shortly.`);
    
    // Optionally, you could make an API call here to create an order
    // fetch('/marketplace/api/purchase', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ productId, quantity: qty, totalPrice })
    // });
  }
}

// Buy Crop Function
function buyCrop(cropId, cropName, pricePerUnit, availableQuantity) {
  const quantity = prompt(`Enter quantity to buy (Available: ${availableQuantity} kg):\nPrice: ₹${pricePerUnit}/kg`, '1');
  
  if (!quantity || isNaN(quantity) || parseFloat(quantity) <= 0) {
    return;
  }
  
  const qty = parseFloat(quantity);
  if (qty > availableQuantity) {
    alert(`Only ${availableQuantity} kg available.`);
    return;
  }
  
  const totalPrice = qty * pricePerUnit;
  const confirmPurchase = confirm(
    `Purchase Details:\n\n` +
    `Crop: ${cropName}\n` +
    `Quantity: ${qty} kg\n` +
    `Price per kg: ₹${pricePerUnit}\n` +
    `Total: ₹${totalPrice.toFixed(2)}\n\n` +
    `Proceed with purchase?`
  );
  
  if (confirmPurchase) {
    // In a real application, this would create an order
    // For now, we'll just show a success message
    alert(`✅ Purchase successful!\n\nOrder Details:\nCrop: ${cropName}\nQuantity: ${qty} kg\nTotal: ₹${totalPrice.toFixed(2)}\n\nYou will be contacted by the seller shortly.`);
    
    // Optionally, you could make an API call here to create an order
    // fetch('/marketplace/api/purchase', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ cropId, quantity: qty, totalPrice })
    // });
  }
}

