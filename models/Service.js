const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  providerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  serviceType: {
    type: String,
    enum: ['borewell_digging', 'borewell_repair', 'cold_storage', 'equipment_rental', 'equipment_repair', 'other'],
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  location: {
    city: String,
    state: String,
    district: String,
    pincode: String
  },
  pricing: {
    type: Number, // Platform-controlled pricing
    required: true,
    min: 0
  },
  unit: {
    type: String,
    default: 'per service'
  },
  availability: {
    type: String,
    enum: ['available', 'busy', 'unavailable'],
    default: 'available'
  },
  contact: {
    phone: String,
    email: String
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

module.exports = mongoose.model('Service', serviceSchema);

