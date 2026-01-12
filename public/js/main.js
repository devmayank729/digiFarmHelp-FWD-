// ============================================
// Main JavaScript for DigiFarmHelp
// Handles theme toggle and global utilities
// ============================================

// ============================================
// Dark Mode / Light Mode Toggle Logic
// Persistent using localStorage, no flickering
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  const themeToggle = document.getElementById('themeToggle');
  
  // Load saved theme from localStorage immediately to prevent flickering
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.body.className = `theme-${savedTheme}`;
  if (themeToggle) {
    themeToggle.checked = savedTheme === 'dark';
  }

  // Theme toggle handler
  if (themeToggle) {
    themeToggle.addEventListener('change', (e) => {
      const theme = e.target.checked ? 'dark' : 'light';
      document.body.className = `theme-${theme}`;
      localStorage.setItem('theme', theme);
      
      // Sync with server (optional, for session persistence)
      fetch('/api/toggle-theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme })
      }).catch(err => console.error('Theme sync error:', err));
    });
  }
});

// ============================================
// Form Validation Utility
// ============================================
function validateForm(formId) {
  const form = document.getElementById(formId);
  if (!form) return false;

  const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
  let isValid = true;

  inputs.forEach(input => {
    if (!input.value.trim()) {
      isValid = false;
      input.style.borderColor = 'var(--error)';
    } else {
      input.style.borderColor = '';
    }
  });

  return isValid;
}

// ============================================
// Auto-dismiss Alert Messages
// ============================================
setTimeout(() => {
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    alert.style.opacity = '0';
    setTimeout(() => alert.remove(), 300);
  });
}, 5000);

// ============================================
// Smooth Scroll for Anchor Links
// ============================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  });
});

// ============================================
// Mobile Menu Toggle (if needed)
// ============================================
function toggleMobileMenu() {
  const navMenu = document.querySelector('.nav-menu');
  if (navMenu) {
    navMenu.classList.toggle('mobile-open');
  }
}

