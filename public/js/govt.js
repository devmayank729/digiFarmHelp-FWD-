// ============================================
// Government Schemes Page Functionality
// Loads and displays available government schemes
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
  if (window.location.pathname.includes('/govt-schemes') || window.location.pathname.includes('/govt/schemes')) {
    await loadSchemes();
  }

  // KCC Form handling
  const kccForm = document.getElementById('kccForm');
  if (kccForm) {
    kccForm.addEventListener('submit', handleKCCSubmit);
  }
});

async function loadSchemes() {
  try {
    const response = await fetch('/govt/api/schemes');
    if (!response.ok) throw new Error('Failed to load schemes');
    
    const data = await response.json();
    const schemes = data.schemes || [];
    const grid = document.querySelector('.schemes-grid') || document.querySelector('.listings-grid');
    
    if (!grid) {
      console.error('Schemes grid not found');
      return;
    }

    grid.innerHTML = '';

    if (schemes.length === 0) {
      grid.innerHTML = '<div class="empty-state"><p>No government schemes available at this time. Schemes will be loaded automatically when the server initializes.</p></div>';
      console.log('No schemes found. Make sure the server has initialized sample data.');
      return;
    }
    
    console.log(`Loading ${schemes.length} government schemes`);

    schemes.forEach(scheme => {
      const card = document.createElement('div');
      card.className = 'scheme-card';
      
      // Format category badge
      const category = (scheme.category || 'other').charAt(0).toUpperCase() + (scheme.category || 'other').slice(1);
      
      // Format region information
      let regionInfo = '';
      if (scheme.region) {
        if (scheme.region.states && scheme.region.states.length > 0) {
          regionInfo = scheme.region.states.join(', ');
        }
        if (scheme.region.districts && scheme.region.districts.length > 0) {
          regionInfo += scheme.region.districts.length > 0 ? ` - ${scheme.region.districts.join(', ')}` : '';
        }
      }
      
      // Use title (from database) instead of name
      const schemeTitle = scheme.title || scheme.name || 'Unknown Scheme';
      const schemeDescription = scheme.description || 'N/A';
      const schemeEligibility = scheme.eligibility || 'N/A';
      const schemeBenefits = scheme.benefits || 'N/A';
      const applicationLink = scheme.applicationLink || scheme.link || '';
      
      // Location info
      let locationInfo = '';
      if (scheme.location_state) {
        locationInfo = scheme.location_state;
        if (scheme.location_district) {
          locationInfo += `, ${scheme.location_district}`;
        }
      }
      
      card.innerHTML = `
        <div class="scheme-header">
          <h3>${schemeTitle}</h3>
          <span class="category-badge category-${scheme.category || 'other'}">${category}</span>
        </div>
        <div class="scheme-info">
          <p><strong>Description:</strong> ${schemeDescription}</p>
          <p><strong>Eligibility:</strong> ${schemeEligibility}</p>
          <p><strong>Benefits:</strong> ${schemeBenefits}</p>
          ${locationInfo ? `
            <p><strong>Available in:</strong> ${locationInfo}</p>
          ` : ''}
          ${applicationLink ? `
            <a href="${applicationLink}" target="_blank" class="btn btn-primary" style="margin-top: 1rem;">
              <i class="fas fa-external-link-alt"></i> Apply Now / Learn More
            </a>
          ` : ''}
        </div>
      `;
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading schemes:', error);
    const grid = document.querySelector('.schemes-grid') || document.querySelector('.listings-grid');
    if (grid) {
      grid.innerHTML = '<div class="empty-state"><p>Unable to load schemes. Please try again later.</p></div>';
    }
  }
}

// ============================================
// KCC Form Submission
// ============================================
async function handleKCCSubmit(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const data = {};

  // Handle nested objects
  for (let [key, value] of formData.entries()) {
    if (key.includes('[')) {
      const [mainKey, subKey] = key.split('[');
      subKey = subKey.replace(']', '');
      if (!data[mainKey]) data[mainKey] = {};
      data[mainKey][subKey] = value;
    } else {
      data[key] = value;
    }
  }

  // Convert numbers
  if (data.landSize) data.landSize = parseFloat(data.landSize);
  if (data.loanAmount) data.loanAmount = parseFloat(data.loanAmount);

  console.log('Submitting KCC application:', data);

  try {
    const response = await fetch('/govt/kcc/apply', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (result.success) {
      alert('KCC Application submitted successfully!');
      window.location.href = result.redirect || '/govt/kcc/status';
    } else {
      alert('Application failed: ' + (result.error || 'Unknown error'));
    }
  } catch (error) {
    console.error('KCC submission error:', error);
    alert('Failed to submit application. Please try again.');
  }
}

