/**
 * WeatherAPI.com Node.js API Client
 * A robust client for interacting with WeatherAPI.com services
 */
class WeatherAPIClient {
  /**
   * @param {string} apiKey - WeatherAPI.com API key (can be loaded from process.env.WEATHER_API_KEY)
   */
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'http://api.weatherapi.com/v1';
  }

  /**
   * Get current weather data for a location
   * @param {string} q - Location query (city name, zip code, coordinates, etc.)
   * @returns {Promise<Object>} Current weather data
   * @throws {Error} If the API request fails or location is not found
   */
  async getCurrent(q) {
    const url = `${this.baseURL}/current.json?key=${this.apiKey}&q=${encodeURIComponent(q)}`;
    const response = await fetch(url);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorCode = errorData.error?.code || response.status;
      const errorMessage = errorData.error?.message || `HTTP ${response.status}`;
      throw new Error(`WeatherAPI Error ${errorCode}: ${errorMessage}`);
    }

    return await response.json();
  }

  /**
   * Get weather forecast for a location
   * @param {string} q - Location query (city name, zip code, coordinates, etc.)
   * @param {number} days - Number of days to forecast (1-10)
   * @returns {Promise<Object>} Forecast weather data
   * @throws {Error} If the API request fails or location is not found
   */
  async getForecast(q, days = 1) {
    const url = `${this.baseURL}/forecast.json?key=${this.apiKey}&q=${encodeURIComponent(q)}&days=${days}`;
    const response = await fetch(url);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorCode = errorData.error?.code || response.status;
      const errorMessage = errorData.error?.message || `HTTP ${response.status}`;
      throw new Error(`WeatherAPI Error ${errorCode}: ${errorMessage}`);
    }

    return await response.json();
  }

  /**
   * Search for locations
   * @param {string} q - Search query (city name, partial name, etc.)
   * @returns {Promise<Array>} Array of location objects
   * @throws {Error} If the API request fails
   */
  async search(q) {
    const url = `${this.baseURL}/search.json?key=${this.apiKey}&q=${encodeURIComponent(q)}`;
    const response = await fetch(url);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorCode = errorData.error?.code || response.status;
      const errorMessage = errorData.error?.message || `HTTP ${response.status}`;
      throw new Error(`WeatherAPI Error ${errorCode}: ${errorMessage}`);
    }

    return await response.json();
  }
}

module.exports = WeatherAPIClient;