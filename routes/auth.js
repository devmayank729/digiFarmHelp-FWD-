const express = require('express');
const router = express.Router();
const path = require('path');
const bcrypt = require('bcryptjs');
const { UserStorage } = require('../data/storage');
const { isAuthenticated } = require('../middlewares/auth');

// Login page - serve HTML
router.get('/login', (req, res) => {
  if (req.session.user) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'login.html'));
});

router.get('/login.html', (req, res) => {
  if (req.session.user) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'login.html'));
});

// Register page - serve HTML
router.get('/register', (req, res) => {
  if (req.session.user) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'register.html'));
});

router.get('/register.html', (req, res) => {
  if (req.session.user) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'register.html'));
});

// Login handler - return JSON
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await UserStorage.findByEmail(email).catch(err => {
      console.warn('User lookup failed (DB?):', err && err.message);
      return null;
    });

    // Dev/admin fallback: if DB lookup failed or user not found, allow env/dev credentials
    const DEV_ADMIN_EMAIL = (process.env.DEV_ADMIN_EMAIL || 'admin@digifarmhelp.com').toLowerCase();
    const DEV_ADMIN_PASSWORD = process.env.DEV_ADMIN_PASSWORD || 'admin123';

    if (!user) {
      // If credentials match the development admin, try to create the admin user in DB (if available),
      // otherwise fall back to an in-memory admin session so admin can access the dashboard.
      if (String(email).toLowerCase() === DEV_ADMIN_EMAIL && password === DEV_ADMIN_PASSWORD) {
        let created = null;
        try {
          created = await UserStorage.create({
            name: 'Admin User',
            email: DEV_ADMIN_EMAIL,
            phone: '0000000000',
            password: DEV_ADMIN_PASSWORD,
            role: 'admin',
            isVerified: true
          });
          console.log('✅ Created fallback admin user in DB');
        } catch (e) {
          console.warn('Could not create admin user in DB, falling back to session-only admin:', e && e.message);
        }

        const sessionUser = created ? created : {
          id: null,
          _id: null,
          name: 'Admin User',
          email: DEV_ADMIN_EMAIL,
          role: 'admin'
        };

        req.session.user = {
          id: sessionUser.id || sessionUser._id || null,
          name: sessionUser.name,
          email: sessionUser.email,
          role: 'admin'
        };

        console.log('✅ Dev admin logged in via fallback credentials');
        return res.json({ success: true, redirect: '/admin' });
      }

      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    req.session.user = {
      id: user.id || user._id, // Use id (MySQL) or _id (for compatibility)
      name: user.name,
      email: user.email,
      role: user.role,
      location_city: user.location_city,
      location_state: user.location_state,
      location_district: user.location_district,
      location_pincode: user.location_pincode
    };

    // Redirect admin to admin dashboard, others to regular dashboard
    const redirectUrl = user.role === 'admin' ? '/admin' : '/dashboard';
    console.log('✅ User logged in:', user.email, 'Role:', user.role);
    res.json({ success: true, redirect: redirectUrl });
  } catch (error) {
    console.error('❌ Login error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'An error occurred: ' + (error.message || 'Please try again.') });
  }
});

// Register handler - return JSON
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword, role } = req.body;

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existingUser = await UserStorage.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const user = await UserStorage.create({
      name,
      email,
      phone,
      password,
      role: role || 'farmer',
      location: req.body.location || {}
    });

    if (!user) {
      return res.status(500).json({ error: 'Failed to create user account' });
    }

    req.session.user = {
      id: user.id || user._id, // Use id (MySQL) or _id (for compatibility)
      name: user.name,
      email: user.email,
      role: user.role,
      location_city: user.location_city,
      location_state: user.location_state,
      location_district: user.location_district,
      location_pincode: user.location_pincode
    };

    console.log('✅ User registered successfully:', user.email);
    res.json({ success: true, redirect: '/' });
  } catch (error) {
    console.error('❌ Registration error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'An error occurred: ' + (error.message || 'Please try again.') });
  }
});

// Logout - GET route for direct navigation
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/');
  });
});

// Logout - POST route for AJAX
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.json({ success: true, redirect: '/' });
  });
});

// User session API endpoint
router.get('/user', (req, res) => {
  res.json({
    user: req.session.user || null,
    currentTheme: req.session.theme || 'light'
  });
});

// ============================================
// Create Admin - Separate Route (Admin Only)
// ============================================
router.get('/create-admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'create-admin.html'));
});

router.post('/create-admin', async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword, adminSecret } = req.body;

    // Verify admin secret (hardcoded for security - change in production)
    const ADMIN_SECRET = process.env.ADMIN_SECRET || 'digifarmhelp-admin-secret-2024';
    if (adminSecret !== ADMIN_SECRET) {
      return res.status(403).json({ error: 'Invalid admin secret. Unauthorized access.' });
    }

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existingUser = await UserStorage.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const admin = await UserStorage.create({
      name,
      email,
      phone: phone || '0000000000',
      password,
      role: 'admin',
      isVerified: true
    });

    if (!admin) {
      return res.status(500).json({ error: 'Failed to create admin account' });
    }

    console.log('✅ Admin created successfully:', admin.email);
    res.json({ 
      success: true, 
      message: 'Admin account created successfully',
      email: admin.email
    });
  } catch (error) {
    console.error('❌ Admin creation error:', error);
    res.status(500).json({ error: 'An error occurred: ' + (error.message || 'Please try again.') });
  }
});

module.exports = router;

