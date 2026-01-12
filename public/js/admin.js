// ============================================
// Admin Page Functionality
// Handles admin dashboard, approvals, and management
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
  // Check if user is admin
  const userResponse = await fetch('/api/user');
  const userData = await userResponse.json();
  
  if (!userData.user || userData.user.role !== 'admin') {
    window.location.href = '/login.html';
    return;
  }

  // Load admin dashboard stats
  if (document.querySelector('.admin-stats')) {
    loadAdminStats();
  }

  // Load crops for approval
  if (document.querySelector('.approval-grid') && window.location.pathname.includes('/admin/crops')) {
    loadCrops();
  }

  // Load products for approval
  if (document.querySelector('.approval-grid') && window.location.pathname.includes('/admin/products')) {
    loadProducts();
  }

  // Load livestock for approval
  if (document.querySelector('.approval-grid') && window.location.pathname.includes('/admin/livestock')) {
    loadLivestock();
  }

  // Load labour for verification
  if (window.location.pathname.includes('/admin/labour')) {
    loadLabour();
  }

  // Load KCC applications
  if (window.location.pathname.includes('/admin/kcc')) {
    loadKCC();
  }

  // Load users
  if (document.querySelector('.admin-table')) {
    loadUsers();
  }
});

async function loadAdminStats() {
  try {
    const response = await fetch('/admin/api/stats');
    const data = await response.json();
    const stats = data.stats;

    const statCards = document.querySelectorAll('.stat-card h3');
    if (statCards.length >= 7) {
      statCards[0].textContent = stats.totalUsers || 0;
      statCards[1].textContent = stats.farmers || 0;
      statCards[2].textContent = stats.labourers || 0;
      statCards[3].textContent = stats.pendingProducts || 0;
      statCards[4].textContent = stats.pendingCrops || 0;
      statCards[5].textContent = stats.pendingLivestock || 0;
      statCards[6].textContent = stats.pendingKCC || 0;
    }
  } catch (error) {
    console.error('Error loading admin stats:', error);
  }
}

async function loadCrops() {
  try {
    const response = await fetch('/admin/api/crops');
    const data = await response.json();
    const crops = data.crops || [];
    const grid = document.querySelector('.approval-grid');
    
    if (!grid) return;

    grid.innerHTML = '';

    if (crops.length === 0) {
      grid.innerHTML = '<div class="empty-state"><p>No pending crop listings for approval.</p></div>';
      return;
    }

    crops.forEach(crop => {
      const farmer = crop.farmerId || {};
      const location = crop.location || {};
      const card = document.createElement('div');
      card.className = 'approval-card';
      card.innerHTML = `
        <h3>${crop.cropName || 'Unknown Crop'}</h3>
        <p><strong>Type:</strong> ${crop.cropType || 'N/A'}</p>
        <p><strong>Quantity:</strong> ${crop.quantity || 0} ${crop.unit || 'kg'}</p>
        <p><strong>Price:</strong> ₹${crop.pricePerUnit || 0}/${crop.unit || 'kg'}</p>
        <p><strong>Quality:</strong> ${crop.quality || 'standard'}</p>
        <p><strong>Farmer:</strong> ${farmer.name || 'Unknown'} (${farmer.email || 'N/A'})</p>
        <p><strong>Location:</strong> ${location.city || ''}, ${location.state || ''}</p>
        ${crop.description ? `<p><strong>Description:</strong> ${crop.description}</p>` : ''}
        <form action="/admin/crops/${crop._id}/approve" method="POST" style="display: inline;">
          <button type="submit" class="btn btn-primary">Approve</button>
        </form>
      `;
      
      // Handle form submission
      const form = card.querySelector('form');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await approveCrop(crop._id, card);
      });
      
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading crops:', error);
  }
}

async function approveCrop(id, cardElement) {
  try {
    const response = await fetch(`/admin/crops/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    if (data.success) {
      cardElement.style.opacity = '0.5';
      cardElement.querySelector('button').textContent = 'Approved';
      cardElement.querySelector('button').disabled = true;
      setTimeout(() => {
        cardElement.remove();
        if (document.querySelectorAll('.approval-card').length === 0) {
          const grid = document.querySelector('.approval-grid');
          grid.innerHTML = '<div class="empty-state"><p>No pending crop listings for approval.</p></div>';
        }
      }, 1000);
    }
  } catch (error) {
    console.error('Error approving crop:', error);
    alert('Failed to approve crop. Please try again.');
  }
}

async function loadProducts() {
  try {
    const response = await fetch('/admin/api/products');
    const data = await response.json();
    const products = data.products || [];
    const grid = document.querySelector('.approval-grid');
    
    if (!grid) return;

    grid.innerHTML = '';

    if (products.length === 0) {
      grid.innerHTML = '<div class="empty-state"><p>No pending products for approval.</p></div>';
      return;
    }

    products.forEach(product => {
      const addedBy = product.addedBy || {};
      const card = document.createElement('div');
      card.className = 'approval-card';
      card.innerHTML = `
        <h3>${product.name || 'Unknown Product'}</h3>
        <p><strong>Category:</strong> ${product.category || 'N/A'}</p>
        <p><strong>Price:</strong> ₹${product.price || 0}/${product.unit || 'unit'}</p>
        <p><strong>Stock:</strong> ${product.stock || 0}</p>
        <p><strong>Added by:</strong> ${addedBy.name || 'Unknown'} (${addedBy.email || 'N/A'})</p>
        ${product.description ? `<p>${product.description}</p>` : ''}
        <form action="/admin/products/${product._id}/approve" method="POST" style="display: inline;">
          <button type="submit" class="btn btn-primary">Approve</button>
        </form>
      `;
      
      const form = card.querySelector('form');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await approveProduct(product._id, card);
      });
      
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading products:', error);
  }
}

async function approveProduct(id, cardElement) {
  try {
    const response = await fetch(`/admin/products/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    if (data.success) {
      cardElement.style.opacity = '0.5';
      cardElement.querySelector('button').textContent = 'Approved';
      cardElement.querySelector('button').disabled = true;
      setTimeout(() => {
        cardElement.remove();
        if (document.querySelectorAll('.approval-card').length === 0) {
          const grid = document.querySelector('.approval-grid');
          grid.innerHTML = '<div class="empty-state"><p>No pending products for approval.</p></div>';
        }
      }, 1000);
    }
  } catch (error) {
    console.error('Error approving product:', error);
    alert('Failed to approve product. Please try again.');
  }
}

async function loadLivestock() {
  try {
    const response = await fetch('/admin/api/livestock');
    const data = await response.json();
    const livestock = data.livestock || [];
    const grid = document.querySelector('.approval-grid');
    
    if (!grid) return;

    grid.innerHTML = '';

    if (livestock.length === 0) {
      grid.innerHTML = '<div class="empty-state"><p>No pending livestock for approval.</p></div>';
      return;
    }

    livestock.forEach(item => {
      const seller = item.sellerId || {};
      const card = document.createElement('div');
      card.className = 'approval-card';
      card.innerHTML = `
        <h3>${item.animalType || 'Unknown'} - ${item.breed || 'N/A'}</h3>
        <p><strong>Quantity:</strong> ${item.quantity || 0}</p>
        <p><strong>Price:</strong> ₹${item.price || 0}</p>
        <p><strong>Age:</strong> ${item.age || 'N/A'}</p>
        <p><strong>Seller:</strong> ${seller.name || 'Unknown'} (${seller.email || 'N/A'})</p>
        ${item.description ? `<p>${item.description}</p>` : ''}
        <form action="/admin/livestock/${item._id}/approve" method="POST" style="display: inline;">
          <button type="submit" class="btn btn-primary">Approve</button>
        </form>
      `;
      
      const form = card.querySelector('form');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await approveLivestock(item._id, card);
      });
      
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading livestock:', error);
  }
}

async function approveLivestock(id, cardElement) {
  try {
    const response = await fetch(`/admin/livestock/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    if (data.success) {
      cardElement.style.opacity = '0.5';
      cardElement.querySelector('button').textContent = 'Approved';
      cardElement.querySelector('button').disabled = true;
      setTimeout(() => {
        cardElement.remove();
        if (document.querySelectorAll('.approval-card').length === 0) {
          const grid = document.querySelector('.approval-grid');
          grid.innerHTML = '<div class="empty-state"><p>No pending livestock for approval.</p></div>';
        }
      }, 1000);
    }
  } catch (error) {
    console.error('Error approving livestock:', error);
    alert('Failed to approve livestock. Please try again.');
  }
}

async function loadLabour() {
  try {
    const response = await fetch('/admin/api/labour');
    const data = await response.json();
    const labourers = data.labourers || [];
    const agencies = data.agencies || [];
    
    const labourGrid = document.querySelectorAll('.approval-grid')[0];
    const agencyGrid = document.querySelectorAll('.approval-grid')[1];
    
    if (labourGrid) {
      labourGrid.innerHTML = '';
      if (labourers.length === 0) {
        labourGrid.innerHTML = '<p>No pending labourers for verification.</p>';
      } else {
        labourers.forEach(labour => {
          const user = labour.userId || {};
          const card = document.createElement('div');
          card.className = 'approval-card';
          card.innerHTML = `
            <h3>${user.name || 'Unknown'}</h3>
            <p><strong>Aadhaar:</strong> ${labour.aadhaarNumber || 'N/A'}</p>
            <p><strong>Skills:</strong> ${(labour.skills || []).join(', ') || 'N/A'}</p>
            <p><strong>Work Radius:</strong> ${labour.workRadius || 0} km</p>
            <p><strong>Location:</strong> ${labour.location || 'N/A'}</p>
            <form action="/admin/labour/${labour._id}/verify" method="POST" style="display: inline;">
              <button type="submit" class="btn btn-primary">Verify</button>
            </form>
          `;
          
          const form = card.querySelector('form');
          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await verifyLabour(labour._id, card);
          });
          
          labourGrid.appendChild(card);
        });
      }
    }
    
    if (agencyGrid) {
      agencyGrid.innerHTML = '';
      if (agencies.length === 0) {
        agencyGrid.innerHTML = '<p>No pending agencies for verification.</p>';
      } else {
        agencies.forEach(agency => {
          const user = agency.userId || {};
          const card = document.createElement('div');
          card.className = 'approval-card';
          card.innerHTML = `
            <h3>${agency.agencyName || 'Unknown'}</h3>
            <p><strong>Services:</strong> ${(agency.services || []).join(', ') || 'N/A'}</p>
            <p><strong>Manpower:</strong> ${agency.manpower || 0} workers</p>
            <p><strong>Operation Region:</strong> ${agency.operationRegion || 'N/A'}</p>
            <form action="/admin/labour/agency/${agency._id}/verify" method="POST" style="display: inline;">
              <button type="submit" class="btn btn-primary">Verify</button>
            </form>
          `;
          
          const form = card.querySelector('form');
          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await verifyAgency(agency._id, card);
          });
          
          agencyGrid.appendChild(card);
        });
      }
    }
  } catch (error) {
    console.error('Error loading labour:', error);
  }
}

async function verifyLabour(id, cardElement) {
  try {
    const response = await fetch(`/admin/labour/${id}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    if (data.success) {
      cardElement.style.opacity = '0.5';
      cardElement.querySelector('button').textContent = 'Verified';
      cardElement.querySelector('button').disabled = true;
      setTimeout(() => cardElement.remove(), 1000);
    }
  } catch (error) {
    console.error('Error verifying labour:', error);
    alert('Failed to verify labour. Please try again.');
  }
}

async function verifyAgency(id, cardElement) {
  try {
    const response = await fetch(`/admin/labour/agency/${id}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    if (data.success) {
      cardElement.style.opacity = '0.5';
      cardElement.querySelector('button').textContent = 'Verified';
      cardElement.querySelector('button').disabled = true;
      setTimeout(() => cardElement.remove(), 1000);
    }
  } catch (error) {
    console.error('Error verifying agency:', error);
    alert('Failed to verify agency. Please try again.');
  }
}

async function loadKCC() {
  try {
    const response = await fetch('/admin/api/kcc');
    const data = await response.json();
    const applications = data.applications || [];
    const list = document.querySelector('.applications-list');
    
    if (!list) return;

    list.innerHTML = '';

    if (applications.length === 0) {
      list.innerHTML = '<div class="empty-state"><p>No KCC applications found.</p></div>';
      return;
    }

    applications.forEach(app => {
      const user = app.userId || {};
      const date = new Date(app.submittedAt);
      const card = document.createElement('div');
      card.className = 'application-card';
      card.innerHTML = `
        <div class="application-header">
          <h3>Application #${app._id.slice(-6)}</h3>
          <span class="status-badge status-${app.status || 'pending'}">${app.status || 'pending'}</span>
        </div>
        <div class="application-info">
          <p><strong>Farmer:</strong> ${app.farmerName || 'N/A'}</p>
          <p><strong>User:</strong> ${user.name || 'N/A'} (${user.email || 'N/A'})</p>
          <p><strong>Aadhaar:</strong> ${app.aadhaarNumber || 'N/A'}</p>
          <p><strong>Loan Amount:</strong> ₹${app.loanAmount || 0}</p>
          <p><strong>Land Size:</strong> ${app.landSize || 0} acres</p>
          <p><strong>Location:</strong> ${app.location || 'N/A'}, ${app.state || 'N/A'}</p>
          <p><strong>Submitted:</strong> ${date.toLocaleDateString()}</p>
          ${app.remarks ? `<p><strong>Remarks:</strong> ${app.remarks}</p>` : ''}
        </div>
        <form action="/admin/kcc/${app._id}/update-status" method="POST" class="status-form">
          <div class="form-group">
            <label for="status-${app._id}">Status</label>
            <select id="status-${app._id}" name="status" required>
              <option value="pending" ${app.status === 'pending' ? 'selected' : ''}>Pending</option>
              <option value="under_review" ${app.status === 'under_review' ? 'selected' : ''}>Under Review</option>
              <option value="approved" ${app.status === 'approved' ? 'selected' : ''}>Approved</option>
              <option value="rejected" ${app.status === 'rejected' ? 'selected' : ''}>Rejected</option>
            </select>
          </div>
          <div class="form-group">
            <label for="remarks-${app._id}">Remarks</label>
            <textarea id="remarks-${app._id}" name="remarks" rows="2">${app.remarks || ''}</textarea>
          </div>
          <button type="submit" class="btn btn-primary">Update Status</button>
        </form>
      `;
      
      const form = card.querySelector('form');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await updateKCCStatus(app._id, form, card);
      });
      
      list.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading KCC:', error);
  }
}

async function updateKCCStatus(id, formElement, cardElement) {
  try {
    const formData = new FormData(formElement);
    const response = await fetch(`/admin/kcc/${id}/update-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: formData.get('status'),
        remarks: formData.get('remarks')
      })
    });
    
    const data = await response.json();
    if (data.success) {
      const statusBadge = cardElement.querySelector('.status-badge');
      statusBadge.className = `status-badge status-${formData.get('status')}`;
      statusBadge.textContent = formData.get('status');
      alert('Status updated successfully!');
    }
  } catch (error) {
    console.error('Error updating KCC status:', error);
    alert('Failed to update status. Please try again.');
  }
}

async function loadUsers() {
  try {
    const response = await fetch('/admin/api/users');
    const data = await response.json();
    const users = data.users || [];
    const tbody = document.querySelector('.admin-table tbody');
    
    if (!tbody) return;

    tbody.innerHTML = '';

    if (users.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6">No users found.</td></tr>';
      return;
    }

    users.forEach(user => {
      const row = document.createElement('tr');
      const date = new Date(user.createdAt);
      row.innerHTML = `
        <td>${user.name || 'N/A'}</td>
        <td>${user.email || 'N/A'}</td>
        <td>${user.phone || 'N/A'}</td>
        <td><span class="role-badge role-${user.role || 'farmer'}">${user.role || 'farmer'}</span></td>
        <td>${date.toLocaleDateString()}</td>
        <td><span class="status-badge status-${user.isVerified ? 'verified' : 'pending'}">
          ${user.isVerified ? 'Verified' : 'Pending'}
        </span></td>
      `;
      tbody.appendChild(row);
    });
  } catch (error) {
    console.error('Error loading users:', error);
  }
}

