const express = require('express');
const router = express.Router();
const path = require('path');
const axios = require('axios');
const { isAuthenticated } = require('../middlewares/auth');
const WeatherAPIClient = require('../weather-api');
require('dotenv').config();

// Weather & Advisory page - serve HTML
router.get('/', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'weather.html'));
});

router.get('/weather.html', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'weather.html'));
});

// Weather API - Integrated with WeatherAPI.com
router.get('/api/data', isAuthenticated, async (req, res) => {
  try {
    let location = req.query.q || req.query.city || req.query.location;
    
    // If no location provided, try to get from logged-in user's location
    if (!location && req.session && req.session.user) {
      try {
        const { UserStorage } = require('../data/storage');
        const user = await UserStorage.findById(req.session.user.id);
        if (user && user.location_city) {
          location = user.location_city;
          console.log(`📍 Using user location: ${location}`);
        }
      } catch (err) {
        console.log('Could not fetch user location:', err.message);
      }
    }
    
    // Default location
    if (!location) {
      location = 'Bangalore';
      console.log(`📍 Using default location: ${location}`);
    }
    
    // Fix common location name issues (only for city names, not coordinates)
    if (!location.includes(',')) {
      location = location.trim();
      if (location.toLowerCase() === 'banglore') {
        location = 'Bangalore';
        console.log('📍 Corrected location from "banglore" to "Bangalore"');
      }
    }
    
    // WeatherAPI.com API Key
    const API_KEY = process.env.WEATHER_API_KEY;
    if (!API_KEY) {
      return res.status(500).json({ error: 'Weather API key not configured' });
    }
    
    const weatherClient = new WeatherAPIClient(API_KEY);
    
    // Get current weather data
    const weatherData = await weatherClient.getCurrent(location);
    
    // Format the data for frontend
    const formattedData = {
      temperature: Math.round(weatherData.current.temp_c),
      humidity: weatherData.current.humidity,
      rainfall: weatherData.current.precip_mm,
      windSpeed: Math.round(weatherData.current.wind_kph),
      condition: weatherData.current.condition.text,
      description: weatherData.current.condition.text,
      region: `${weatherData.location.name}, ${weatherData.location.region}`,
      pressure: weatherData.current.pressure_mb,
      feelsLike: Math.round(weatherData.current.feelslike_c),
      visibility: weatherData.current.vis_km
    };
    
    console.log('✅ Weather data fetched from WeatherAPI.com');

    // Generate smart advisories based on weather data
    const advisories = [];
    
    // Temperature-based advisories
    if (formattedData.temperature > 35) {
      advisories.push({
        type: 'warning',
        title: 'High Temperature Alert',
        message: 'Temperature is very high. Ensure adequate irrigation and shade for crops.',
        date: new Date()
      });
    } else if (formattedData.temperature < 15) {
      advisories.push({
        type: 'warning',
        title: 'Low Temperature Alert',
        message: 'Temperature is low. Protect sensitive crops from cold damage.',
        date: new Date()
      });
    }

    // Rainfall-based advisories
    if (formattedData.rainfall > 10) {
      advisories.push({
        type: 'info',
        title: 'Rainfall Expected',
        message: 'Significant rainfall expected. Adjust irrigation schedule accordingly.',
        date: new Date()
      });
    } else if (formattedData.rainfall === 0 && formattedData.humidity < 40) {
      advisories.push({
        type: 'warning',
        title: 'Low Humidity & No Rain',
        message: 'Low humidity and no rainfall. Consider irrigation to maintain soil moisture.',
        date: new Date()
      });
    }

    // Wind-based advisories
    if (formattedData.windSpeed > 30) {
      advisories.push({
        type: 'warning',
        title: 'High Wind Speed',
        message: 'High wind speeds detected. Secure crops and equipment.',
        date: new Date()
      });
    }

    // Default advisories if none generated
    if (advisories.length === 0) {
      advisories.push({
        type: 'info',
        title: 'Favorable Weather Conditions',
        message: 'Weather conditions are favorable for farming activities.',
        date: new Date()
      });
      advisories.push({
        type: 'info',
        title: 'Power Schedule',
        message: 'Agricultural power supply: 6 AM - 10 AM, 6 PM - 10 PM',
        date: new Date()
      });
    }

    res.json({ weatherData: formattedData, advisories });
  } catch (error) {
    console.error('Weather error:', error);
    
    // Provide fallback data when API fails
    let fallbackData = {
      temperature: 25,
      humidity: 60,
      rainfall: 0,
      windSpeed: 10,
      condition: 'Partly Cloudy',
      region: location || 'Unknown Location',
      pressure: 1013,
      feelsLike: 25,
      visibility: 10
    };
    
    // Try to provide more specific fallback based on error type
    if (error.message && error.message.includes('No matching location')) {
      console.log('⚠️  Location not found, using fallback data');
      fallbackData.condition = 'Location Not Found';
      fallbackData.region = 'Please enter a valid city name';
    } else if (error.message && error.message.includes('API key')) {
      console.log('⚠️  API key issue, using fallback data');
      fallbackData.condition = 'API Configuration Error';
    } else {
      console.log('⚠️  Weather API error, using fallback data');
    }
    
    // Generate basic advisories for fallback data
    const advisories = [
      {
        type: 'info',
        title: 'Weather Service Temporarily Unavailable',
        message: 'Using estimated weather conditions. Please try entering a different city name.',
        date: new Date()
      },
      {
        type: 'info',
        title: 'Power Schedule',
        message: 'Agricultural power supply: 6 AM - 10 AM, 6 PM - 10 PM',
        date: new Date()
      }
    ];
    
    res.json({ weatherData: fallbackData, advisories });
  }
});

module.exports = router;

