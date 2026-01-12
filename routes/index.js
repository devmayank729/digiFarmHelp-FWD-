const express = require('express');
const router = express.Router();
const path = require('path');

// Home page - serve HTML (this route is handled in app.js directly)
// This router is for other index routes if needed
router.get('/index.html', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'index.html'));
});

module.exports = router;

