const mongoose = require('mongoose');

const livestockSchema = new mongoose.Schema({
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  animalType: {
    type: String,
    enum: ['cow', 'buffalo', 'goat', 'sheep', 'chicken', 'other'],
    required: true
  },
  breed: {
    type: String,
    required: true,
    trim: true
  },
  age: {
    type: Number,
    required: true,
    min: 0
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  milkProduction: {
    perDay: { type: Number, default: 0 }, // in liters
    unit: { type: String, default: 'liters' }
  },
  lactationCount: {
    type: Number,
    default: 0
  },
  lactationMonth: {
    type: Number,
    min: 0,
    max: 12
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
  isAvailable: {
    type: Boolean,
    default: true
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

module.exports = mongoose.model('Livestock', livestockSchema);

