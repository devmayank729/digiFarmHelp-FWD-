const mongoose = require('mongoose');

const farmerProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  aadhaar: {
    type: String,
    trim: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    district: String
  },
  landSize: {
    type: Number, // in acres
    default: 0
  },
  soilType: {
    type: String,
    enum: ['black', 'red', 'alluvial', 'laterite', 'mountain', 'desert', 'other']
  },
  waterAvailability: {
    type: String,
    enum: ['good', 'moderate', 'poor']
  },
  bankDetails: {
    accountNumber: String,
    ifsc: String,
    bankName: String,
    upi: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('FarmerProfile', farmerProfileSchema);

