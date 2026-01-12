const mongoose = require('mongoose');

const labourSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  aadhaar: {
    type: String,
    required: true,
    trim: true
  },
  skills: [{
    type: String,
    enum: ['harvest', 'sow', 'plough', 'irrigation', 'pipeline', 'pruning', 'spraying', 'other']
  }],
  workRadius: {
    type: Number, // in km
    default: 10
  },
  dailyRate: {
    type: Number,
    min: 0
  },
  bankDetails: {
    accountNumber: String,
    ifsc: String,
    bankName: String,
    upi: String
  },
  location: {
    city: String,
    state: String,
    district: String,
    pincode: String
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
  totalJobs: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Labour', labourSchema);

