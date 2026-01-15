// ============================================
// IoT Routes
// Handles IoT device registration, control, and data updates
// ============================================
const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated } = require('../middlewares/auth');
const { IoTDeviceStorage } = require('../data/storage');

// IoT Dashboard - serve HTML
router.get('/', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'iot.html'));
});

// IoT Pump Remote Control - serve HTML
router.get('/pump-remote', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'iot-pump-remote.html'));
});

router.get('/iot-pump-remote.html', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'iot-pump-remote.html'));
});

// IoT Devices API
router.get('/api/devices', isAuthenticated, async (req, res) => {
  try {
    const devices = await IoTDeviceStorage.find({ userId: req.session.user.id });
    res.json({ devices });
  } catch (error) {
    console.error('IoT error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

// Register new device
router.post('/register', isAuthenticated, async (req, res) => {
  try {
    const { deviceName, deviceId, deviceType, location } = req.body;
    
    console.log('📝 Registering IoT device:', { deviceName, deviceId, deviceType, location });
    
    const device = await IoTDeviceStorage.create({
      userId: req.session.user.id,
      deviceName,
      deviceId,
      deviceType,
      location
    });

    console.log('✅ IoT device registered:', device._id);
    res.json({ success: true, device });
  } catch (error) {
    console.error('❌ Device registration error:', error);
    res.status(500).json({ success: false, error: 'Registration failed: ' + error.message });
  }
});

// Register new device via /devices endpoint (for form handler)
router.post('/devices', isAuthenticated, async (req, res) => {
  try {
    const { deviceName, deviceId, deviceType, location } = req.body;
    
    // Validation
    if (!deviceName || !deviceId || !deviceType || !location) {
      return res.status(400).json({ 
        success: false, 
        message: 'All fields are required: deviceName, deviceId, deviceType, location' 
      });
    }
    
    console.log('📝 Registering IoT device:', { deviceName, deviceId, deviceType, location });
    
    const device = await IoTDeviceStorage.create({
      userId: req.session.user.id,
      deviceName,
      deviceId,
      deviceType,
      location,
      status: 'active'
    });

    console.log('✅ IoT device registered:', device._id || device.id);
    res.status(200).json({ 
      success: true, 
      message: 'Device registered successfully!',
      data: device 
    });
  } catch (error) {
    console.error('❌ Device registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Registration failed: ' + error.message 
    });
  }
});

// Update device data (mock)
router.post('/update-data/:deviceId', isAuthenticated, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { temperature, humidity, soilMoisture, phLevel } = req.body;

    const device = await IoTDeviceStorage.findById(deviceId);
    if (!device) {
      return res.json({ success: false, error: 'Device not found' });
    }
    
    // Check if user owns the device
    const userId = typeof device.userId === 'object' ? device.userId._id : device.userId;
    if (userId !== req.session.user.id) {
      return res.json({ success: false, error: 'Unauthorized' });
    }

    await IoTDeviceStorage.update(deviceId, {
      lastReading: JSON.stringify({
        temperature: temperature || 0,
        humidity: humidity || 0,
        soilMoisture: soilMoisture || 0,
        phLevel: phLevel || 0,
        lastUpdated: new Date().toISOString()
      })
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Data update error:', error);
    res.json({ success: false, error: error.message });
  }
});

// Toggle pump
router.post('/toggle-pump/:deviceId', isAuthenticated, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const device = await IoTDeviceStorage.findById(deviceId);

    if (!device) {
      return res.json({ success: false, error: 'Device not found' });
    }
    
    // Check if user owns the device
    const userId = typeof device.userId === 'object' ? device.userId._id : device.userId;
    if (userId !== req.session.user.id) {
      return res.json({ success: false, error: 'Unauthorized' });
    }

    const updated = await IoTDeviceStorage.update(deviceId, {
      pumpStatus: !device.pumpStatus
    });

    res.json({ success: true, pumpStatus: updated ? updated.pumpStatus : !device.pumpStatus });
  } catch (error) {
    console.error('Pump toggle error:', error);
    res.json({ success: false, error: error.message });
  }
});

// Toggle automation
router.post('/toggle-automation/:deviceId', isAuthenticated, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const device = await IoTDeviceStorage.findById(deviceId);

    if (!device) {
      return res.json({ success: false, error: 'Device not found' });
    }
    
    // Check if user owns the device
    const userId = typeof device.userId === 'object' ? device.userId._id : device.userId;
    if (userId !== req.session.user.id) {
      return res.json({ success: false, error: 'Unauthorized' });
    }

    const updated = await IoTDeviceStorage.update(deviceId, {
      automation: {
        ...device.automation,
        enabled: !device.automation.enabled
      }
    });

    res.json({ success: true, automationEnabled: updated ? updated.automation.enabled : !device.automation.enabled });
  } catch (error) {
    console.error('Automation toggle error:', error);
    res.json({ success: false, error: error.message });
  }
});

module.exports = router;
