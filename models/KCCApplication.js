const mongoose = require('mongoose');

const kccApplicationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  farmerName: {
    type: String,
    required: true,
    trim: true
  },
  aadhaar: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    district: String,
    pincode: String
  },
  landSize: {
    type: Number,
    required: true,
    min: 0
  },
  landDocuments: [{
    type: String
  }],
  bankDetails: {
    accountNumber: String,
    ifsc: String,
    bankName: String
  },
  loanAmount: {
    type: Number,
    required: true,
    min: 0
  },
  purpose: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'under_review', 'approved', 'rejected'],
    default: 'pending'
  },
  remarks: {
    type: String,
    trim: true
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  reviewedAt: {
    type: Date
  }
});

module.exports = mongoose.model('KCCApplication', kccApplicationSchema);

