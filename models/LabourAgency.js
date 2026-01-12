const mongoose = require('mongoose');

const labourAgencySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  agencyName: {
    type: String,
    required: true,
    trim: true
  },
  services: [{
    type: String
  }],
  manpower: {
    type: Number,
    default: 0
  },
  tools: [{
    type: String
  }],
  operationRegion: {
    cities: [String],
    states: [String],
    districts: [String]
  },
  pricing: {
    type: Map,
    of: Number // Admin-controlled pricing
  },
  contact: {
    phone: String,
    email: String,
    address: String
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('LabourAgency', labourAgencySchema);

