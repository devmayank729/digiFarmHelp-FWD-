const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated, hasRole } = require('../middlewares/auth');

// Crop Recommendation page - serve HTML
router.get('/recommend', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'crop-recommend.html'));
});

// Crop Recommendation API
router.post('/recommend', isAuthenticated, async (req, res) => {
  try {
    const { landSize, soilType, waterAvailability, location } = req.body;

    // Enhanced recommendation logic
    const recommendations = [];
    
    // Always provide recommendations based on soil and water
    if (waterAvailability === 'poor') {
      // Drought-resistant crops
      recommendations.push({
        crop: 'Millet',
        profitPotential: 'Medium',
        sustainability: 'Drought-resistant crop, requires minimal water',
        season: 'Kharif'
      });
      recommendations.push({
        crop: 'Pulses (Chickpea, Pigeon Pea)',
        profitPotential: 'Medium',
        sustainability: 'Low water requirement, nitrogen-fixing',
        season: 'Rabi'
      });
      recommendations.push({
        crop: 'Sorghum (Jowar)',
        profitPotential: 'Medium-High',
        sustainability: 'Drought-tolerant, good for dry regions',
        season: 'Kharif'
      });
    } else if (soilType === 'black' && waterAvailability === 'good') {
      // Black soil with good water
      recommendations.push({
        crop: 'Cotton',
        profitPotential: 'Very High',
        sustainability: 'Ideal for black soil, high market value',
        season: 'Kharif'
      });
      recommendations.push({
        crop: 'Wheat',
        profitPotential: 'High',
        sustainability: 'Excellent for black soil with good water',
        season: 'Rabi'
      });
      recommendations.push({
        crop: 'Soybean',
        profitPotential: 'High',
        sustainability: 'Well-suited for black soil',
        season: 'Kharif'
      });
    } else if (soilType === 'red' && waterAvailability === 'moderate') {
      // Red soil with moderate water
      recommendations.push({
        crop: 'Groundnut',
        profitPotential: 'Medium-High',
        sustainability: 'Suitable for red soil, oil-rich crop',
        season: 'Kharif'
      });
      recommendations.push({
        crop: 'Ragi (Finger Millet)',
        profitPotential: 'Medium',
        sustainability: 'Drought-resistant, good for moderate water',
        season: 'Kharif'
      });
      recommendations.push({
        crop: 'Maize',
        profitPotential: 'Medium-High',
        sustainability: 'Adaptable to red soil with moderate water',
        season: 'Kharif'
      });
    } else if (soilType === 'alluvial' && waterAvailability === 'good') {
      // Alluvial soil with good water
      recommendations.push({
        crop: 'Rice',
        profitPotential: 'High',
        sustainability: 'Ideal for alluvial soil with good water',
        season: 'Kharif'
      });
      recommendations.push({
        crop: 'Sugarcane',
        profitPotential: 'Very High',
        sustainability: 'Needs consistent water supply, high yield',
        season: 'Year-round'
      });
      recommendations.push({
        crop: 'Wheat',
        profitPotential: 'High',
        sustainability: 'Excellent for alluvial soil',
        season: 'Rabi'
      });
    } else if (waterAvailability === 'good') {
      // Good water, any soil
      recommendations.push({
        crop: 'Rice',
        profitPotential: 'High',
        sustainability: 'Requires good water availability',
        season: 'Kharif'
      });
      recommendations.push({
        crop: 'Sugarcane',
        profitPotential: 'Very High',
        sustainability: 'Needs consistent water supply',
        season: 'Year-round'
      });
      recommendations.push({
        crop: 'Vegetables (Tomato, Onion)',
        profitPotential: 'High',
        sustainability: 'High-value crops with good water',
        season: 'Year-round'
      });
    } else if (waterAvailability === 'moderate') {
      // Moderate water
      recommendations.push({
        crop: 'Maize',
        profitPotential: 'Medium-High',
        sustainability: 'Good for moderate water availability',
        season: 'Kharif'
      });
      recommendations.push({
        crop: 'Pulses',
        profitPotential: 'Medium',
        sustainability: 'Moderate water requirement',
        season: 'Rabi'
      });
      recommendations.push({
        crop: 'Oilseeds (Sunflower, Mustard)',
        profitPotential: 'Medium-High',
        sustainability: 'Suitable for moderate water',
        season: 'Rabi'
      });
    } else {
      // Default recommendations
      recommendations.push({
        crop: 'Mixed Cropping (Cereals + Pulses)',
        profitPotential: 'Medium-High',
        sustainability: 'Diversified farming reduces risk',
        season: 'Year-round'
      });
      recommendations.push({
        crop: 'Vegetables',
        profitPotential: 'High',
        sustainability: 'Short duration, multiple harvests',
        season: 'Year-round'
      });
    }

    res.json({ recommendations, formData: { landSize, soilType, waterAvailability, location } });
  } catch (error) {
    console.error('Crop recommendation error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

module.exports = router;

