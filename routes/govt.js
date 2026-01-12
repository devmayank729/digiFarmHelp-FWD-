const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated } = require('../middlewares/auth');
const { GovtSchemeStorage, KCCApplicationStorage } = require('../data/storage');

// Govt Schemes listing - serve HTML
router.get('/schemes', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'govt-schemes.html'));
});

// Govt Schemes API - Filter by user location if available
router.get('/api/schemes', async (req, res) => {
  try {
    // Get all active schemes, or all schemes if none are marked active
    let schemes = await GovtSchemeStorage.find({ isActive: true });
    
    // If no active schemes found, get all schemes (for initialization)
    if (schemes.length === 0) {
      schemes = await GovtSchemeStorage.findAll();
      console.log(`Found ${schemes.length} total schemes (including inactive)`);
    }
    
    // Filter by user location if user is logged in and has location
    if (req.session && req.session.user) {
      const user = req.session.user;
      // Get user details with location
      const { UserStorage } = require('../data/storage');
      const fullUser = await UserStorage.findById(user.id);
      
      if (fullUser && fullUser.location_state) {
        // Filter schemes by state (if schemes have location field)
        // For now, return all schemes but prioritize by location
        schemes = schemes.map(scheme => ({
          ...scheme,
          isLocal: scheme.location_state === fullUser.location_state || 
                   scheme.location_state === null || 
                   scheme.location_state === undefined
        }));
        // Sort: local schemes first
        schemes.sort((a, b) => {
          if (a.isLocal && !b.isLocal) return -1;
          if (!a.isLocal && b.isLocal) return 1;
          return 0;
        });
      }
    }
    
    console.log(`Returning ${schemes.length} government schemes`);
    res.json({ schemes });
  } catch (error) {
    console.error('Schemes error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

// KCC Loan page - render EJS
router.get('/kcc', isAuthenticated, (req, res) => {
  res.render('kcc', {
    user: req.session.user,
    error: null
  });
});

// KCC Application
router.post('/kcc/apply', isAuthenticated, async (req, res) => {
  try {
    console.log('🔍 KCC Application received:', {
      body: req.body,
      session: req.session?.user ? { id: req.session.user.id, name: req.session.user.name } : 'No session',
      headers: req.headers
    });

    const applicationData = {
      userId: req.session.user.id,
      ...req.body,
      landSize: parseFloat(req.body.landSize),
      loanAmount: parseFloat(req.body.loanAmount)
    };

    console.log('📝 Processed application data:', applicationData);

    const application = await KCCApplicationStorage.create(applicationData);
    console.log('✅ KCC Application created:', application);

    res.json({ success: true, applicationId: application._id, redirect: '/govt/kcc/status' });
  } catch (error) {
    console.error('❌ KCC application error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ success: false, error: 'Application failed: ' + error.message });
  }
});

// KCC Application Status - serve HTML
router.get('/kcc/status', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'kcc-status.html'));
});

// KCC Status API
router.get('/api/kcc/status', isAuthenticated, async (req, res) => {
  try {
    const applications = await KCCApplicationStorage.find({ userId: req.session.user.id });
    
    // Sort by submittedAt (most recent first)
    applications.sort((a, b) => {
      const dateA = a.submittedAt ? new Date(a.submittedAt) : new Date(a.createdAt || 0);
      const dateB = b.submittedAt ? new Date(b.submittedAt) : new Date(b.createdAt || 0);
      return dateB - dateA;
    });
    
    res.json({ applications });
  } catch (error) {
    console.error('KCC status error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

module.exports = router;
