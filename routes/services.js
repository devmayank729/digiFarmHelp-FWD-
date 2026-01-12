const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated } = require('../middlewares/auth');
const { ServiceStorage, UserStorage } = require('../data/storage');

// Services listing - serve HTML with server-side data
router.get('/', async (req, res) => {
  try {
    const { serviceType } = req.query;
    const query = { isApproved: true, availability: 'available' };
    if (serviceType && serviceType !== 'all') query.serviceType = serviceType;

    console.log('🔍 Fetching services with query:', query);
    let services = await ServiceStorage.find(query);
    console.log(`✅ Found ${services.length} services`);
    services = services.slice(0, 50);

    // Format services for display
    services = services.map(s => {
      if (s.providerId && typeof s.providerId === 'object') {
        s.providerId = { 
          name: s.providerId.name || '', 
          phone: s.providerId.phone || '' 
        };
      }
      return s;
    });

    res.render('services', { 
      services, 
      serviceType: serviceType || 'all',
      user: req.session.user || null,
      error: null
    });
  } catch (error) {
    console.error('Services page error:', error);
    res.render('services', { 
      services: [], 
      serviceType: 'all',
      user: req.session.user || null,
      error: 'Failed to load services'
    });
  }
});

// Services API (for AJAX calls if needed)
router.get('/api/data', async (req, res) => {
  try {
    const { serviceType } = req.query;
    const query = { isApproved: true, availability: 'available' };
    if (serviceType && serviceType !== 'all') query.serviceType = serviceType;

    let services = await ServiceStorage.find(query);
    services = services.slice(0, 50);

    // Populate providerId (already populated by Mongoose populate, but ensure format)
    services = services.map(s => {
      if (s.providerId && typeof s.providerId === 'object') {
        // Already populated by Mongoose
        s.providerId = { 
          name: s.providerId.name || '', 
          phone: s.providerId.phone || '' 
        };
      }
      return s;
    });

    res.json({ services, serviceType: serviceType || 'all' });
  } catch (error) {
    console.error('Services error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

// Register service - serve HTML (allow all authenticated users)
router.get('/register', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'services-register.html'));
});

router.post('/register', isAuthenticated, async (req, res) => {
  try {
    // Handle location object properly
    const location = req.body.location || {};
    if (req.body.city) location.city = req.body.city;
    if (req.body.state) location.state = req.body.state;
    
    const serviceData = {
      providerId: req.session.user.id,
      serviceType: req.body.serviceType,
      name: req.body.name,
      description: req.body.description || '',
      pricing: parseFloat(req.body.pricing) || 0,
      unit: req.body.unit || 'per service',
      location: location
    };

    console.log('📝 Registering service:', serviceData);
    const service = await ServiceStorage.create(serviceData);
    console.log('✅ Service registered:', service._id);
    res.json({ success: true, redirect: '/services' });
  } catch (error) {
    console.error('❌ Service registration error:', error);
    res.status(500).json({ success: false, error: 'Registration failed: ' + error.message });
  }
});

module.exports = router;
