const mongoose = require('mongoose');

const iotDeviceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  deviceName: {
    type: String,
    required: true,
    trim: true
  },
  deviceId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  deviceType: {
    type: String,
    enum: ['sensor', 'pump', 'sprinkler', 'gateway'],
    required: true
  },
  location: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  sensorData: {
    temperature: { type: Number, default: 0 },
    humidity: { type: Number, default: 0 },
    soilMoisture: { type: Number, default: 0 },
    phLevel: { type: Number, default: 0 },
    lastUpdated: { type: Date, default: Date.now }
  },
  pumpStatus: {
    type: Boolean,
    default: false
  },
  automation: {
    enabled: { type: Boolean, default: false },
    threshold: {
      soilMoisture: { type: Number, default: 30 },
      temperature: { type: Number, default: 35 }
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('IoTDevice', iotDeviceSchema);

