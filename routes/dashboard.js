const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated } = require('../middlewares/auth');
const { IoTDeviceStorage } = require('../data/storage');

// Dashboard home - serve HTML (redirect admin to admin dashboard)
router.get('/', isAuthenticated, (req, res) => {
  if (req.session.user && req.session.user.role === 'admin') {
    return res.redirect('/admin');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'dashboard.html'));
});

// API endpoint for dashboard data
router.get('/api/data', isAuthenticated, async (req, res) => {
  try {
    const user = req.session.user;
    let profile = null;
    let deviceCount = 0;

    if (user.role === 'farmer') {
      const devices = await IoTDeviceStorage.find({ userId: user.id });
      deviceCount = devices.length;
    }

    res.json({
      user,
      profile,
      deviceCount
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'An error occurred while loading dashboard.' });
  }
});

module.exports = router;
