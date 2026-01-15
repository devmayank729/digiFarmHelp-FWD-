// ============================================
// MySQL Connection - MUST complete before routes
// ============================================
const { connectDB } = require('./config/database');

const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
require('dotenv').config();

const app = express();

// Set EJS as view engine for server-side rendering
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Configuration from .env
const SESSION_SECRET = process.env.SESSION_SECRET || 'digifarmhelp-secret-key-change-in-production';
const PORT = process.env.PORT || 3500;


// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // Set to true in production with HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Serve static files from public directory (includes HTML files in public/html/)
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint to get current user session (delegated to auth router)
app.get('/api/user', (req, res) => {
  res.json({
    user: req.session.user || null,
    currentTheme: req.session.theme || 'light'
  });
});

app.get('/api/debug', (req, res) => {
  res.json({ ok: true });
});

// Route handlers for HTML files (without .html extension)
app.get('/login.html', (req, res) => {
  if (req.session.user) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'login.html'));
});

app.get('/register.html', (req, res) => {
  if (req.session.user) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'register.html'));
});

// Additional routes for direct access
app.get('/marketplace.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'html', 'marketplace.html'));
});

app.get('/services.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'html', 'services.html'));
});

app.get('/labour.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'html', 'labour.html'));
});

app.get('/dashboard.html', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  // Redirect admin to admin dashboard
  if (req.session.user.role === 'admin') {
    return res.redirect('/admin');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'dashboard.html'));
});

app.get('/dashboard', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  // Redirect admin to admin dashboard
  if (req.session.user.role === 'admin') {
    return res.redirect('/admin');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'dashboard.html'));
});

// Additional HTML route handlers
app.get('/admin.html', (req, res) => {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.redirect('/login.html');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'admin.html'));
});

app.get('/marketplace.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'html', 'marketplace.html'));
});

app.get('/iot.html', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login.html');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'iot.html'));
});

app.get('/iot-pump-remote.html', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'iot-pump-remote.html'));
});

app.get('/weather.html', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'weather.html'));
});

app.get('/labour.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'html', 'labour.html'));
});

app.get('/services.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'html', 'services.html'));
});

app.get('/govt-schemes.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'html', 'govt-schemes.html'));
});

app.get('/kcc.html', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'kcc.html'));
});

app.get('/kcc-status.html', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'kcc-status.html'));
});

app.get('/crop-recommend.html', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  res.sendFile(path.join(__dirname, 'public', 'html', 'crop-recommend.html'));
});

// API Routes (loaded after database connection in startServer)
// app.use('/api/auth', require('./routes/auth'));
// ... routes moved to startServer after DB connection

// Catch-all and error handler moved to startServer after routes

// ============================================
// Port Cleanup Utility (Permanent Fix for EADDRINUSE)
// ============================================
async function killProcessOnPort(port) {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      // Windows: Use netstat and taskkill
      exec(`netstat -ano | findstr :${port}`, (error, stdout) => {
        if (error || !stdout.trim()) {
          resolve(false); // Port is free
          return;
        }
        
        // Extract PIDs from netstat output
        const lines = stdout.trim().split('\n');
        const pids = new Set();
        
        lines.forEach(line => {
          const parts = line.trim().split(/\s+/);
          const pid = parts[parts.length - 1];
          if (pid && /^\d+$/.test(pid)) {
            pids.add(pid);
          }
        });
        
        if (pids.size === 0) {
          resolve(false);
          return;
        }
        
        // Kill all processes on this port
        const killPromises = Array.from(pids).map(pid => {
          return new Promise((resolveKill) => {
            exec(`taskkill /F /PID ${pid}`, (error) => {
              resolveKill(!error);
            });
          });
        });
        
        Promise.all(killPromises).then(() => {
          console.log(`✅ Cleared port ${port} (killed ${pids.size} process(es))`);
          setTimeout(resolve, 1000); // Wait 1 second for port to be released
        });
      });
    } else {
      // Unix/Linux/Mac: Use lsof and kill
      exec(`lsof -ti:${port}`, (error, stdout) => {
        if (error || !stdout.trim()) {
          resolve(false);
          return;
        }
        
        const pids = stdout.trim().split('\n');
        const killPromises = pids.map(pid => {
          return new Promise((resolveKill) => {
            exec(`kill -9 ${pid}`, (error) => {
              resolveKill(!error);
            });
          });
        });
        
        Promise.all(killPromises).then(() => {
          console.log(`✅ Cleared port ${port} (killed ${pids.length} process(es))`);
          setTimeout(resolve, 1000);
        });
      });
    }
  });
}

// ============================================
// Start Server After MySQL Connection
// ============================================
async function startServer() {
  try {
    // Clean up any processes on the port BEFORE starting
    console.log(`Checking port ${PORT}...`);
    // await killProcessOnPort(PORT);
    
    // Connect to MySQL FIRST
    await connectDB();
    console.log('✅ MySQL connection established');

    // API Routes (loaded after database connection)
    console.log('📍 Registering API routes...');
    app.use('/api/auth', require('./routes/auth'));
    app.use('/api/dashboard', require('./routes/dashboard'));
    console.log('📍 About to register /api/marketplace');
    app.use('/api/marketplace', require('./routes/marketplace-api'));
    console.log('📍 Successfully registered /api/marketplace');
    app.use('/api/iot', require('./routes/iot'));
    app.use('/api/weather', require('./routes/weather'));
    app.use('/api/crop', require('./routes/crop'));
    app.use('/api/labour', require('./routes/labour'));
    app.use('/api/services', require('./routes/services'));
    app.use('/api/govt', require('./routes/govt'));
    app.use('/api/admin', require('./routes/admin'));
    console.log('✅ All API routes registered successfully');

    // Theme toggle API
    app.post('/api/toggle-theme', (req, res) => {
      const { theme } = req.body;
      if (['light', 'dark'].includes(theme)) {
        req.session.theme = theme;
      }
      res.json({ success: true });
    });

    // Regular Routes (serve HTML pages)
    app.use('/', require('./routes/index'));
    app.use('/auth', require('./routes/auth'));
    app.use('/dashboard', require('./routes/dashboard'));
    app.use('/marketplace', require('./routes/marketplace'));
    app.use('/iot', require('./routes/iot'));
    app.use('/weather', require('./routes/weather'));
    app.use('/crop', require('./routes/crop'));
    app.use('/labour', require('./routes/labour'));
    app.use('/services', require('./routes/services'));
    app.use('/govt', require('./routes/govt'));
    app.use('/admin', require('./routes/admin'));

    // Serve HTML files for routes (fallback)
    app.get('*', (req, res, next) => {
      // Skip API routes
      if (req.path.startsWith('/api/')) {
        return next();
      }
      
      // Skip static files
      if (req.path.startsWith('/css/') || req.path.startsWith('/js/') || req.path.startsWith('/images/')) {
        return next();
      }
      
      // Try to serve HTML file
      let htmlFile;
      if (req.path === '/' || req.path === '') {
        htmlFile = 'index.html';
      } else {
        htmlFile = req.path.replace(/\/$/, '') + '.html';
      }
      
      const htmlPath = path.join(__dirname, 'public', 'html', htmlFile);
      
      if (fs.existsSync(htmlPath)) {
        return res.sendFile(htmlPath);
      }
      
      // 404 error
      next();
    });

    // Error handling - serve 404 page
    app.use((req, res) => {
      res.status(404).sendFile(path.join(__dirname, 'public', 'html', 'error.html'));
    });

    // Initialize default admin and sample data AFTER connection
    const { initDefaultAdmin, initSampleData } = require('./data/init');
    try {
      await initDefaultAdmin();
      // await initSampleData(); // Temporarily disabled
      console.log('✅ Default admin initialized (sample data skipped)');
    } catch (error) {
      console.error('⚠️  Error initializing data:', error.message);
      // Don't exit - continue with server startup
    }

    // Start HTTP server AFTER MySQL is ready with error handling
    const server = app.listen(PORT, () => {
      console.log(`✅ DigiFarmHelp server running on port ${PORT}`);
      console.log(`   Open http://localhost:${PORT} in your browser`);
    });
    
    // Handle EADDRINUSE error (permanent solution)
    server.on('error', async (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`\n⚠️  Port ${PORT} is still in use. Attempting to clear it...`);
        await killProcessOnPort(PORT);
        console.log('🔄 Retrying server start in 2 seconds...');
        setTimeout(() => {
          const retryServer = app.listen(PORT, () => {
            console.log(`✅ DigiFarmHelp server running on port ${PORT}`);
            console.log(`   Open http://localhost:${PORT} in your browser`);
          });
          
          retryServer.on('error', (retryError) => {
            if (retryError.code === 'EADDRINUSE') {
              console.error(`\n❌ Port ${PORT} is still in use after cleanup attempt.`);
              console.error('Please manually stop the process using this port:');
              if (process.platform === 'win32') {
                console.error(`   Run: netstat -ano | findstr :${PORT}`);
                console.error(`   Then: taskkill /F /PID <PID>`);
              } else {
                console.error(`   Run: lsof -ti:${PORT} | xargs kill -9`);
              }
              process.exit(1);
            } else {
              console.error('❌ Server error:', retryError.message);
              process.exit(1);
            }
          });
        }, 2000);
      } else {
        console.error('❌ Server error:', error.message);
        process.exit(1);
      }
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    console.error('\nPlease check:');
    console.error('1. Your MySQL database is running');
    console.error('2. Your database credentials are correct in .env file');
    console.error('3. Your MySQL server is accessible');
    console.error('4. Your internet connection is working (if using remote DB)');
    process.exit(1);
  }
}

// Start the server
startServer();

