const mongoose = require('mongoose');

const jobPostingSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  workType: {
    type: String,
    required: true,
    enum: ['harvest', 'sow', 'plough', 'irrigation', 'pipeline', 'pruning', 'spraying', 'other']
  },
  description: {
    type: String,
    required: true
  },
  location: {
    city: String,
    state: String,
    district: String,
    pincode: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  requiredLabourCount: {
    type: Number,
    required: true,
    min: 1
  },
  minWage: {
    type: Number,
    required: true,
    min: 0
  },
  actualWage: {
    type: Number,
    required: true,
    min: 0
  },
  duration: {
    type: Number, // in days
    required: true,
    min: 1
  },
  startDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['open', 'assigned', 'in_progress', 'completed', 'cancelled'],
    default: 'open'
  },
  assignedLabour: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Labour'
  },
  applications: [{
    labourId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Labour'
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending'
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for location-based search
jobPostingSchema.index({ 'location.city': 1, 'location.state': 1 });

module.exports = mongoose.model('JobPosting', jobPostingSchema);