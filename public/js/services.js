// ============================================
// Services Page Functionality
// Handles loading and displaying farm services
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
  await loadServices();
});

// ============================================
// Load Services Listing
// Fetches and displays available services
// ============================================
async function loadServices() {
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const serviceType = urlParams.get('serviceType') || 'all';
    
    // Use correct API endpoint path (routes are mounted at /api/services, so /api/data becomes /api/services/api/data)
    const apiUrl = `/api/services/api/data${serviceType !== 'all' ? `?serviceType=${serviceType}` : ''}`;
    const response = await fetch(apiUrl);
    
    if (!response.ok) throw new Error('Failed to load services');
    
    const data = await response.json();
    const services = data.services || [];
    const grid = document.querySelector('.services-grid');
    
    if (!grid) {
      console.error('Services grid not found');
      return;
    }

    grid.innerHTML = '';

    if (services.length === 0) {
      grid.innerHTML = '<div class="empty-state"><p>No services available in this category.</p></div>';
      return;
    }

    services.forEach(service => {
      const provider = service.providerId || {};
      const location = service.location || {};
      const card = document.createElement('div');
      card.className = 'service-card';
      card.innerHTML = `
        <div class="service-header">
          <h3>${service.name || 'Unknown Service'}</h3>
          <span class="service-type">${service.serviceType || 'N/A'}</span>
        </div>
        <div class="service-info">
          <p>${service.description || ''}</p>
          <p><strong>Price:</strong> ₹${service.pricing || 0}/${service.unit || 'service'}</p>
          <p><strong>Location:</strong> ${location.city || ''}, ${location.state || ''}</p>
          <p><strong>Availability:</strong> <span class="availability-${service.availability || 'available'}">${service.availability || 'Available'}</span></p>
          ${provider.name ? `
            <p><strong>Provider:</strong> ${provider.name}</p>
            ${provider.phone ? `<p><strong>Contact:</strong> ${provider.phone}</p>` : ''}
          ` : ''}
        </div>
        <button class="btn btn-primary btn-block" onclick="bookService('${provider.phone || ''}', '${provider.name || ''}', '${service.name || ''}')">Book Service</button>
      `;
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading services:', error);
    const grid = document.querySelector('.services-grid');
    if (grid) {
      grid.innerHTML = '<div class="empty-state"><p>Unable to load services. Please try again later.</p></div>';
    }
  }
}

// ============================================
// Book Service Utility
// Displays provider contact information
// ============================================
function bookService(phone, name, serviceName) {
  if (phone) {
    alert(`Contact ${name || 'Provider'} for ${serviceName || 'Service'}: ${phone}`);
  } else {
    alert('Contact information not available');
  }
}

