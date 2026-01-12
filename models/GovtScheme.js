const mongoose = require('mongoose');

const govtSchemeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  eligibility: {
    type: String,
    required: true
  },
  benefits: {
    type: String,
    required: true
  },
  applicationProcess: {
    type: String,
    required: true
  },
  documentsRequired: [{
    type: String
  }],
  region: {
    states: [String],
    districts: [String]
  },
  category: {
    type: String,
    enum: ['subsidy', 'loan', 'insurance', 'training', 'other']
  },
  link: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('GovtScheme', govtSchemeSchema);

