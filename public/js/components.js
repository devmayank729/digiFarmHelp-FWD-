// ============================================
// Component Loader System
// Dynamically loads header and footer components
// ============================================

// ============================================
// Component Loading Function
// Loads news strip, header and footer HTML dynamically
// ============================================
async function loadComponents() {
  // Load news strip (above header)
  const newsStripContainer = document.getElementById('news-strip-container');
  if (newsStripContainer) {
    try {
      const newsStripResponse = await fetch('/html/components/news-strip.html');
      const newsStripHTML = await newsStripResponse.text();
      newsStripContainer.innerHTML = newsStripHTML;
    } catch (error) {
      console.error('Error loading news strip:', error);
    }
  }

  // Load header
  const headerResponse = await fetch('/html/components/header.html');
  const headerHTML = await headerResponse.text();
  const headerContainer = document.getElementById('header-container');
  if (headerContainer) {
    headerContainer.innerHTML = headerHTML;
    updateHeader();
  }

  // Load footer
  const footerResponse = await fetch('/html/components/footer.html');
  const footerHTML = await footerResponse.text();
  const footerContainer = document.getElementById('footer-container');
  if (footerContainer) {
    footerContainer.innerHTML = footerHTML;
  }
}

// ============================================
// Header Update Logic
// Updates navigation based on user authentication state
// Shows LOGIN when not logged in, LOGOUT + Dashboard when logged in
// ============================================
async function updateHeader() {
  try {
    const response = await fetch('/api/user');
    const data = await response.json();
    
    const loginLink = document.getElementById('login-link');
    const logoutLink = document.getElementById('logout-link');
    const dashboardLink = document.getElementById('dashboard-link');
    const adminLink = document.getElementById('admin-link');
    
    if (data.user) {
      // User is logged in - show LOGOUT and Dashboard, hide LOGIN
      if (loginLink) loginLink.style.display = 'none';
      if (logoutLink) {
        logoutLink.style.display = 'inline-block';
        logoutLink.href = '/auth/logout';
        // Remove old event listeners by replacing the element
        const oldLogoutLink = logoutLink;
        const newLogoutLink = oldLogoutLink.cloneNode(true);
        oldLogoutLink.parentNode.replaceChild(newLogoutLink, oldLogoutLink);
        // Add click handler to new element
        document.getElementById('logout-link').addEventListener('click', async (e) => {
          e.preventDefault();
          try {
            const response = await fetch('/api/auth/logout', { method: 'POST' });
            const result = await response.json();
            if (result.success) {
              window.location.href = result.redirect || '/';
            } else {
              window.location.href = '/auth/logout';
            }
          } catch (error) {
            window.location.href = '/auth/logout';
          }
        });
      }
      
      // Show appropriate dashboard link based on role
      if (data.user.role === 'admin') {
        // Admin: show Admin Dashboard link, hide regular dashboard
        if (adminLink) {
          adminLink.style.display = 'inline-block';
        }
        if (dashboardLink) {
          dashboardLink.style.display = 'none';
        }
      } else {
        // Regular user: show Dashboard link, hide admin dashboard
        if (dashboardLink) {
          dashboardLink.style.display = 'inline-block';
          dashboardLink.href = '/dashboard';
          dashboardLink.textContent = 'Dashboard';
        }
        if (adminLink) {
          adminLink.style.display = 'none';
        }
      }
    } else {
      // User not logged in - show LOGIN, hide LOGOUT and Dashboard
      if (loginLink) {
        loginLink.style.display = 'inline-block';
        loginLink.textContent = 'LOGIN';
      }
      if (logoutLink) logoutLink.style.display = 'none';
      if (dashboardLink) dashboardLink.style.display = 'none';
    }
    
    // Update theme from localStorage
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.body.className = `theme-${savedTheme}`;
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
      themeToggle.checked = savedTheme === 'dark';
    }
  } catch (error) {
    console.error('Error loading user data:', error);
    // On error, show login by default
    const loginLink = document.getElementById('login-link');
    const logoutLink = document.getElementById('logout-link');
    const dashboardLink = document.getElementById('dashboard-link');
    const adminLink = document.getElementById('admin-link');
    if (loginLink) loginLink.style.display = 'inline-block';
    if (logoutLink) logoutLink.style.display = 'none';
    if (dashboardLink) dashboardLink.style.display = 'none';
    if (adminLink) adminLink.style.display = 'none';
  }
}

// Load components when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadComponents);
} else {
  loadComponents();
}

