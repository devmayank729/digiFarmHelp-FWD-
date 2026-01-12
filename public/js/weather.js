// ============================================
// Weather Page Functionality
// Loads and displays weather data and advisories
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
  await getWeatherForUserLocation();
});

// Get weather for user's real-time location
function getWeatherForUserLocation() {
  const statusEl = document.getElementById('locationStatus');
  
  // Check if running on HTTPS (required for geolocation)
  const isSecure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  
  if (!navigator.geolocation) {
    console.log('⚠️  Geolocation not supported, using fallback location: Bengaluru');
    if (statusEl) statusEl.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Geolocation not supported, using Bengaluru';
    loadWeatherData('Bengaluru');
    return;
  }
  
  if (!isSecure) {
    console.log('⚠️  HTTPS required for geolocation, using fallback location: Bengaluru');
    if (statusEl) statusEl.innerHTML = '<i class="fas fa-lock"></i> HTTPS required for location access, using Bengaluru';
    loadWeatherData('Bengaluru');
    return;
  }
  
  if (statusEl) statusEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Detecting your location...';
  
  navigator.geolocation.getCurrentPosition(
    // Success callback
    (position) => {
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const locationQuery = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
      console.log('📍 Using user location coordinates:', locationQuery);
      if (statusEl) statusEl.innerHTML = '<i class="fas fa-map-marker-alt"></i> Using your current location';
      loadWeatherData(null, locationQuery);
    },
    // Error callback
    (error) => {
      let errorMessage = 'location access denied';
      
      switch(error.code) {
        case error.PERMISSION_DENIED:
          errorMessage = 'location permission denied';
          break;
        case error.POSITION_UNAVAILABLE:
          errorMessage = 'location unavailable';
          break;
        case error.TIMEOUT:
          errorMessage = 'location request timeout';
          break;
        default:
          errorMessage = 'location access denied';
          break;
      }
      
      console.log('⚠️  Geolocation error:', error.code, error.message);
      console.log('📍 Using fallback location: Bengaluru');
      if (statusEl) statusEl.innerHTML = `<i class="fas fa-map-marker-alt"></i> Using Bengaluru (${errorMessage})`;
      loadWeatherData('Bengaluru');
    },
    // Options
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000 // 5 minutes
    }
  );
}

async function loadWeatherData(city = null, coordinates = null) {
  try {
    let url = '/weather/api/data';
    if (coordinates) {
      url += `?q=${encodeURIComponent(coordinates)}`;
    } else if (city) {
      url += `?city=${encodeURIComponent(city)}`;
    }
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to load weather data');
    }
    
    const data = await response.json();
    const { weatherData, advisories } = data;

    // Clear any previous error messages
    const existingErrors = document.querySelectorAll('.alert-error');
    existingErrors.forEach(error => error.remove());

    // Update weather display
    if (weatherData) {
      const tempEl = document.querySelector('.weather-temp');
      const conditionEl = document.querySelector('.weather-condition');
      const humidityEl = document.querySelector('.weather-details .weather-item:nth-child(1) .value');
      const rainfallEl = document.querySelector('.weather-details .weather-item:nth-child(2) .value');
      const windEl = document.querySelector('.weather-details .weather-item:nth-child(3) .value');
      const regionEl = document.querySelector('.weather-details .weather-item:nth-child(4) .value');

      if (tempEl) tempEl.textContent = `${weatherData.temperature}°C`;
      if (conditionEl) conditionEl.textContent = weatherData.condition || 'N/A';
      if (humidityEl) humidityEl.textContent = `${weatherData.humidity}%`;
      if (rainfallEl) rainfallEl.textContent = `${weatherData.rainfall} mm`;
      if (windEl) windEl.textContent = `${weatherData.windSpeed} km/h`;
      if (regionEl) regionEl.textContent = weatherData.region || 'N/A';
      
      // Update weather icon based on condition
      const iconEl = document.querySelector('.weather-icon');
      if (iconEl) {
        const condition = (weatherData.condition || '').toLowerCase();
        if (condition.includes('rain')) iconEl.textContent = '🌧️';
        else if (condition.includes('cloud')) iconEl.textContent = '☁️';
        else if (condition.includes('clear') || condition.includes('sun')) iconEl.textContent = '☀️';
        else if (condition.includes('storm')) iconEl.textContent = '⛈️';
        else if (condition.includes('snow')) iconEl.textContent = '❄️';
        else iconEl.textContent = '🌤️';
      }
    }

    // Update advisories
    if (advisories && advisories.length > 0) {
      const advisoriesGrid = document.querySelector('.advisories-grid');
      if (advisoriesGrid) {
        advisoriesGrid.innerHTML = '';
        
        advisories.forEach(advisory => {
          const card = document.createElement('div');
          card.className = `advisory-card advisory-${advisory.type || 'info'}`;
          
          const iconClass = advisory.type === 'warning' ? 'fa-exclamation-triangle' : advisory.type === 'error' ? 'fa-times-circle' : 'fa-info-circle';
          const date = new Date(advisory.date).toLocaleDateString();
          
          card.innerHTML = `
            <div class="advisory-icon"><i class="fas ${iconClass}"></i></div>
            <div class="advisory-content">
              <h3>${advisory.title || 'Advisory'}</h3>
              <p>${advisory.message || ''}</p>
              <span class="advisory-date">${date}</span>
            </div>
          `;
          
          advisoriesGrid.appendChild(card);
        });
      }
    } else {
      const advisoriesGrid = document.querySelector('.advisories-grid');
      if (advisoriesGrid) {
        advisoriesGrid.innerHTML = '<p>No advisories at this time.</p>';
      }
    }
  } catch (error) {
    console.error('Error loading weather data:', error);
    const errorMsg = document.createElement('div');
    errorMsg.className = 'alert alert-error';
    errorMsg.textContent = 'Failed to load weather data. Please try again.';
    document.querySelector('.weather-section')?.prepend(errorMsg);
  }
}

// Load weather for specific city
function loadWeatherForCity() {
  const cityInput = document.getElementById('cityInput');
  const city = cityInput?.value.trim();
  if (city) {
    // Clear any previous error messages
    const existingErrors = document.querySelectorAll('.alert-error');
    existingErrors.forEach(error => error.remove());
    
    // Update status
    const statusEl = document.getElementById('locationStatus');
    if (statusEl) statusEl.innerHTML = `<i class="fas fa-search"></i> Showing weather for: ${city}`;
    
    loadWeatherData(city);
  } else {
    // Show error for empty city input
    const errorMsg = document.createElement('div');
    errorMsg.className = 'alert alert-error';
    errorMsg.textContent = 'Please enter a city name.';
    document.querySelector('.weather-section')?.prepend(errorMsg);
    
    // Remove error after 3 seconds
    setTimeout(() => {
      errorMsg.remove();
    }, 3000);
  }
}

