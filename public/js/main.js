// ============================================
// Main JavaScript for DigiFarmHelp
// Handles theme toggle and global utilities
// ============================================

// ============================================
// Global Utilities
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  // Theme management removed - using uniform green theme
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

