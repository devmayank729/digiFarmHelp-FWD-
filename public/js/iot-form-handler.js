/**
 * IoT Device Registration Form Handler
 * Vanilla JavaScript - Form Validation & State Management
 * Prevents page reload, preserves user data on error, shows validation messages
 */

// Configuration
const IoTFormConfig = {
  formId: 'iot-register-form',
  apiEndpoint: '/api/iot/devices',
  // Device ID must be alphanumeric (letters, numbers, hyphens, underscores)
  // Example: DEV-001, device_1, PUMP123
  deviceIdRegex: /^[a-zA-Z0-9_-]{3,20}$/,
  deviceIdRegexMessage: 'Device ID must be 3-20 characters (alphanumeric, hyphens, underscores only)',
  
  // Error message styling
  errorClass: 'input-error',
  errorMessageClass: 'field-error-message'
};

/**
 * Form State Manager
 * Handles form data, validation, and error states
 */
const FormStateManager = {
  state: {
    isSubmitting: false,
    errors: {},
    data: {}
  },

  /**
   * Set error for a specific field
   */
  setError(fieldName, message) {
    this.state.errors[fieldName] = message;
    this.displayFieldError(fieldName, message);
  },

  /**
   * Clear error for a specific field
   */
  clearError(fieldName) {
    delete this.state.errors[fieldName];
    this.clearFieldError(fieldName);
  },

  /**
   * Clear all errors
   */
  clearAllErrors() {
    this.state.errors = {};
    this.clearAllFieldErrors();
  },

  /**
   * Check if there are any errors
   */
  hasErrors() {
    return Object.keys(this.state.errors).length > 0;
  },

  /**
   * Display error message below input field
   */
  displayFieldError(fieldName, message) {
    const input = document.getElementById(fieldName);
    if (!input) return;

    // Add error class to input
    input.classList.add(IoTFormConfig.errorClass);
    input.style.borderColor = '#dc2626';

    // Remove existing error message if any
    const existingError = input.parentElement.querySelector(`.${IoTFormConfig.errorMessageClass}`);
    if (existingError) existingError.remove();

    // Create and display error message
    const errorElement = document.createElement('span');
    errorElement.className = IoTFormConfig.errorMessageClass;
    errorElement.style.cssText = `
      color: #dc2626;
      font-size: 0.875rem;
      margin-top: 4px;
      display: block;
      font-weight: 500;
    `;
    errorElement.textContent = message;
    
    input.parentElement.appendChild(errorElement);
  },

  /**
   * Clear error message from field
   */
  clearFieldError(fieldName) {
    const input = document.getElementById(fieldName);
    if (!input) return;

    // Remove error class
    input.classList.remove(IoTFormConfig.errorClass);
    input.style.borderColor = '';

    // Remove error message
    const errorElement = input.parentElement.querySelector(`.${IoTFormConfig.errorMessageClass}`);
    if (errorElement) errorElement.remove();
  },

  /**
   * Clear all field errors
   */
  clearAllFieldErrors() {
    const form = document.getElementById(IoTFormConfig.formId);
    if (!form) return;

    form.querySelectorAll(`input, select, textarea`).forEach(input => {
      input.classList.remove(IoTFormConfig.errorClass);
      input.style.borderColor = '';

      const errorElement = input.parentElement.querySelector(`.${IoTFormConfig.errorMessageClass}`);
      if (errorElement) errorElement.remove();
    });
  }
};

/**
 * Validation Engine
 * Validates individual fields
 */
const ValidationEngine = {
  /**
   * Validate Device ID field
   * Must: not be empty, match regex format
   */
  validateDeviceId(value) {
    const fieldName = 'deviceId';

    // Check if empty
    if (!value || value.trim() === '') {
      FormStateManager.setError(fieldName, 'Device ID is required');
      return false;
    }

    // Check regex format
    if (!IoTFormConfig.deviceIdRegex.test(value)) {
      FormStateManager.setError(fieldName, IoTFormConfig.deviceIdRegexMessage);
      return false;
    }

    // Valid - clear error
    FormStateManager.clearError(fieldName);
    return true;
  },

  /**
   * Validate Device Name field
   */
  validateDeviceName(value) {
    const fieldName = 'deviceName';

    if (!value || value.trim() === '') {
      FormStateManager.setError(fieldName, 'Device Name is required');
      return false;
    }

    if (value.trim().length < 2) {
      FormStateManager.setError(fieldName, 'Device Name must be at least 2 characters');
      return false;
    }

    FormStateManager.clearError(fieldName);
    return true;
  },

  /**
   * Validate Device Type field
   */
  validateDeviceType(value) {
    const fieldName = 'deviceType';

    if (!value || value.trim() === '') {
      FormStateManager.setError(fieldName, 'Device Type is required');
      return false;
    }

    FormStateManager.clearError(fieldName);
    return true;
  },

  /**
   * Validate Location field (optional but if filled, validate)
   */
  validateLocation(value) {
    const fieldName = 'location';

    // Location is optional, but if filled, should be valid
    if (value && value.trim().length > 0 && value.trim().length < 2) {
      FormStateManager.setError(fieldName, 'Location must be at least 2 characters');
      return false;
    }

    FormStateManager.clearError(fieldName);
    return true;
  },

  /**
   * Validate entire form
   */
  validateForm() {
    FormStateManager.clearAllErrors();

    const deviceId = document.getElementById('deviceId')?.value || '';
    const deviceName = document.getElementById('deviceName')?.value || '';
    const deviceType = document.getElementById('deviceType')?.value || '';
    const location = document.getElementById('location')?.value || '';

    const isDeviceIdValid = this.validateDeviceId(deviceId);
    const isDeviceNameValid = this.validateDeviceName(deviceName);
    const isDeviceTypeValid = this.validateDeviceType(deviceType);
    const isLocationValid = this.validateLocation(location);

    // All fields must pass validation
    return isDeviceIdValid && isDeviceNameValid && isDeviceTypeValid && isLocationValid;
  }
};

/**
 * API Service
 * Handles communication with backend
 */
const IoTApiService = {
  /**
   * Register new IoT device
   */
  async registerDevice(formData) {
    try {
      console.log('📤 Sending device registration request:', formData);

      const response = await fetch(IoTFormConfig.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Include cookies for authentication
        body: JSON.stringify(formData)
      });

      console.log('📥 Server response status:', response.status);
      console.log('📥 Content-Type:', response.headers.get('content-type'));

      // Check if response is HTML (error from server)
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('text/html')) {
        throw new Error('Server returned HTML instead of JSON. This usually means:\n• Endpoint not found (404)\n• Authentication required\n• Server error\n\nPlease check the console for details.');
      }

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
          throw new Error(errorData.message || `Server Error: ${response.status}`);
        } catch (e) {
          throw new Error(`HTTP Error: ${response.status} - ${response.statusText}`);
        }
      }

      const result = await response.json();
      console.log('✅ Device registration successful:', result);

      return {
        success: true,
        data: result,
        message: result.message || 'Device registered successfully!'
      };

    } catch (error) {
      console.error('❌ Error registering device:', error);
      return {
        success: false,
        error: error.message || 'Failed to register device. Please try again.'
      };
    }
  }
};

/**
 * UI Controller
 * Manages UI state and user feedback
 */
const UIController = {
  /**
   * Show loading state on submit button
   */
  showLoadingState() {
    const submitBtn = document.querySelector(`#${IoTFormConfig.formId} button[type="submit"]`);
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registering...';
      submitBtn.style.opacity = '0.6';
      submitBtn.style.cursor = 'not-allowed';
    }
  },

  /**
   * Hide loading state on submit button
   */
  hideLoadingState() {
    const submitBtn = document.querySelector(`#${IoTFormConfig.formId} button[type="submit"]`);
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Register Device';
      submitBtn.style.opacity = '1';
      submitBtn.style.cursor = 'pointer';
    }
  },

  /**
   * Show success message (non-blocking alert)
   */
  showSuccessMessage(message) {
    const messageBox = document.createElement('div');
    messageBox.style.cssText = `
      background-color: #dcfce7;
      color: #166534;
      padding: 12px 16px;
      border-radius: 6px;
      margin-bottom: 16px;
      border-left: 4px solid #4a7c2a;
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 500;
      animation: slideDown 0.3s ease-out;
    `;
    messageBox.innerHTML = `
      <i class="fas fa-check-circle" style="font-size: 1.2rem;"></i>
      <span>${message}</span>
    `;

    const form = document.getElementById(IoTFormConfig.formId);
    if (form) {
      form.insertAdjacentElement('beforebegin', messageBox);

      // Auto-remove after 3 seconds
      setTimeout(() => {
        messageBox.style.animation = 'slideUp 0.3s ease-in';
        setTimeout(() => messageBox.remove(), 300);
      }, 3000);
    }
  },

  /**
   * Show error message (non-blocking alert)
   */
  showErrorMessage(message) {
    const messageBox = document.createElement('div');
    messageBox.style.cssText = `
      background-color: #fee2e2;
      color: #991b1b;
      padding: 12px 16px;
      border-radius: 6px;
      margin-bottom: 16px;
      border-left: 4px solid #dc2626;
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 500;
    `;
    messageBox.innerHTML = `
      <i class="fas fa-exclamation-circle" style="font-size: 1.2rem;"></i>
      <span>${message}</span>
    `;

    const form = document.getElementById(IoTFormConfig.formId);
    if (form) {
      // Remove any existing message boxes
      const existingMessages = form.parentElement.querySelectorAll('[style*="fee2e2"]');
      existingMessages.forEach(msg => msg.remove());

      form.insertAdjacentElement('beforebegin', messageBox);

      // Auto-remove after 5 seconds
      setTimeout(() => messageBox.remove(), 5000);
    }
  },

  /**
   * Reset form to initial state
   */
  resetForm() {
    const form = document.getElementById(IoTFormConfig.formId);
    if (form) {
      form.reset();
      FormStateManager.clearAllErrors();
    }
  }
};

/**
 * Form Handler
 * Main form submission handler
 */
const FormHandler = {
  /**
   * Initialize form submission
   */
  init() {
    const form = document.getElementById(IoTFormConfig.formId);
    
    if (!form) {
      console.error('❌ Form not found:', IoTFormConfig.formId);
      return;
    }

    console.log('✅ IoT Device Registration Form initialized');

    // Prevent default form submission
    form.addEventListener('submit', (e) => this.handleSubmit(e));

    // Add real-time validation on field changes
    this.attachFieldValidation();
  },

  /**
   * Attach real-time validation to form fields
   */
  attachFieldValidation() {
    const form = document.getElementById(IoTFormConfig.formId);
    if (!form) return;

    // Device ID - validate on blur and input
    const deviceIdInput = document.getElementById('deviceId');
    if (deviceIdInput) {
      deviceIdInput.addEventListener('blur', (e) => {
        ValidationEngine.validateDeviceId(e.target.value);
      });
      deviceIdInput.addEventListener('input', (e) => {
        if (FormStateManager.state.errors['deviceId']) {
          ValidationEngine.validateDeviceId(e.target.value);
        }
      });
    }

    // Device Name - validate on blur
    const deviceNameInput = document.getElementById('deviceName');
    if (deviceNameInput) {
      deviceNameInput.addEventListener('blur', (e) => {
        ValidationEngine.validateDeviceName(e.target.value);
      });
    }

    // Location - validate on blur
    const locationInput = document.getElementById('location');
    if (locationInput) {
      locationInput.addEventListener('blur', (e) => {
        ValidationEngine.validateLocation(e.target.value);
      });
    }
  },

  /**
   * Handle form submission
   */
  async handleSubmit(event) {
    // CRITICAL: Prevent default form submission (prevents page reload)
    event.preventDefault();

    console.log('📝 Form submission attempted');

    // Prevent double submission
    if (FormStateManager.state.isSubmitting) {
      console.warn('⚠️  Form already submitting, ignoring duplicate request');
      return;
    }

    // Validate form
    if (!ValidationEngine.validateForm()) {
      console.log('❌ Form validation failed');
      UIController.showErrorMessage('Please fix the errors above before submitting.');
      return;
    }

    console.log('✅ Form validation passed');

    // Show loading state
    FormStateManager.state.isSubmitting = true;
    UIController.showLoadingState();

    try {
      // Collect form data
      const formData = {
        deviceId: document.getElementById('deviceId').value.trim(),
        deviceName: document.getElementById('deviceName').value.trim(),
        deviceType: document.getElementById('deviceType').value,
        location: document.getElementById('location').value.trim() || null
      };

      console.log('📦 Collected form data:', formData);

      // Send to backend
      const result = await IoTApiService.registerDevice(formData);

      if (result.success) {
        console.log('✅ Registration successful');

        // Show success message
        UIController.showSuccessMessage(result.message);

        // Reset form
        UIController.resetForm();

        // Close modal (if exists)
        const modal = document.getElementById('deviceModal');
        if (modal) {
          setTimeout(() => {
            modal.style.display = 'none';
          }, 1000);
        }

        // Reload devices list (if function exists)
        if (typeof loadDevices === 'function') {
          console.log('🔄 Reloading devices list...');
          setTimeout(() => loadDevices(), 500);
        }

      } else {
        console.error('❌ Registration failed:', result.error);
        UIController.showErrorMessage(result.error);

        // Keep modal open, keep data visible
        // (FormStateManager already preserves input values)
      }

    } catch (error) {
      console.error('❌ Unexpected error:', error);
      UIController.showErrorMessage('An unexpected error occurred. Please try again.');
    } finally {
      // Hide loading state
      FormStateManager.state.isSubmitting = false;
      UIController.hideLoadingState();
    }
  }
};

// Initialize form when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
  console.log('🚀 Initializing IoT Device Registration Form...');
  FormHandler.init();
});

// Export for use in other scripts if needed
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    FormHandler,
    ValidationEngine,
    IoTApiService,
    UIController,
    FormStateManager
  };
}
