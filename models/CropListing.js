const mongoose = require('mongoose');

const cropListingSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cropName: {
    type: String,
    required: true,
    trim: true
  },
  cropType: {
    type: String,
    enum: ['cereal', 'pulse', 'vegetable', 'fruit', 'spice', 'other'],
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  unit: {
    type: String,
    default: 'kg'
  },
  pricePerUnit: {
    type: Number,
    required: true,
    min: 0
  },
  quality: {
    type: String,
    enum: ['organic', 'premium', 'standard'],
    default: 'standard'
  },
  location: {
    city: String,
    state: String,
    district: String,
    pincode: String
  },
  images: [{
    type: String
  }],
  description: {
    type: String,
    trim: true
  },
  harvestDate: {
    type: Date
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  buyerType: {
    type: String,
    enum: ['farmer', 'merchant', 'govt'],
    default: 'farmer'
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('CropListing', cropListingSchema);

