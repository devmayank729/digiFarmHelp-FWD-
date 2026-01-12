// Check if user is authenticated
exports.isAuthenticated = (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }
  req.session.returnTo = req.originalUrl;
  res.redirect('/login.html');
};

// Check if user has specific role
exports.hasRole = (...roles) => {
  return (req, res, next) => {
    if (req.session && req.session.user && roles.includes(req.session.user.role)) {
      return next();
    }
    res.status(403).sendFile(require('path').join(__dirname, '..', 'public', 'html', 'error.html'));
  };
};

// Check if user is admin
exports.isAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  res.status(403).sendFile(require('path').join(__dirname, '..', 'public', 'html', 'error.html'));
};

