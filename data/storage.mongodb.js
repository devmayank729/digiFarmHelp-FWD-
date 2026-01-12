// ============================================
// MongoDB Storage Layer
// Replaces JSON file storage with Mongoose models
// Maintains same interface for backward compatibility
// ============================================

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Product = require('../models/Product');
const CropListing = require('../models/CropListing');
const Livestock = require('../models/Livestock');
const Labour = require('../models/Labour');
const LabourAgency = require('../models/LabourAgency');
const KCCApplication = require('../models/KCCApplication');
const IoTDevice = require('../models/IoTDevice');
const Service = require('../models/Service');
const GovtScheme = require('../models/GovtScheme');

// Helper to convert Mongoose doc to plain object
function toPlainObject(doc) {
  if (!doc) return null;
  if (Array.isArray(doc)) {
    return doc.map(d => d.toObject ? d.toObject() : d);
  }
  return doc.toObject ? doc.toObject() : doc;
}

// Helper to build query from object
function buildQuery(queryObj) {
  if (!queryObj || Object.keys(queryObj).length === 0) {
    return {};
  }
  return queryObj;
}

// ============================================
// User Storage
// ============================================
const UserStorage = {
  async findAll() {
    const users = await User.find({}).lean();
    return users.map(u => ({ ...u, _id: u._id.toString() }));
  },

  async findById(id) {
    try {
      const user = await User.findById(id).lean();
      if (!user) return null;
      return { ...user, _id: user._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async findByEmail(email) {
    const user = await User.findOne({ email: email.toLowerCase() }).lean();
    if (!user) return null;
    return { ...user, _id: user._id.toString() };
  },

  async create(userData) {
    // Password hashing is handled by User model's pre-save hook
    // Do NOT hash here to avoid double hashing
    const newUser = new User({
      ...userData,
      email: userData.email.toLowerCase(),
      isVerified: false
    });
    await newUser.save();
    const userObj = newUser.toObject();
    return { ...userObj, _id: userObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const user = await User.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!user) return null;
      return { ...user, _id: user._id.toString() };
    } catch (error) {
      console.error('User update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    return await User.countDocuments(buildQuery(query));
  }
};

// ============================================
// CropListing Storage
// ============================================
const CropListingStorage = {
  async findAll() {
    const crops = await CropListing.find({}).populate('farmerId', 'name email phone').lean();
    return crops.map(c => ({ ...c, _id: c._id.toString() }));
  },

  async findById(id) {
    try {
      const crop = await CropListing.findById(id).populate('farmerId', 'name email phone').lean();
      if (!crop) return null;
      return { ...crop, _id: crop._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const crops = await CropListing.find(buildQuery(query)).populate('farmerId', 'name email phone').lean();
    return crops.map(c => ({ ...c, _id: c._id.toString() }));
  },

  async create(cropData) {
    const newCrop = new CropListing({
      ...cropData,
      isApproved: false,
      isAvailable: true
    });
    await newCrop.save();
    const cropObj = newCrop.toObject();
    return { ...cropObj, _id: cropObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const crop = await CropListing.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!crop) return null;
      return { ...crop, _id: crop._id.toString() };
    } catch (error) {
      console.error('Crop update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    return await CropListing.countDocuments(buildQuery(query));
  }
};

// ============================================
// Product Storage
// ============================================
const ProductStorage = {
  async findAll() {
    const products = await Product.find({}).populate('addedBy', 'name email').lean();
    return products.map(p => ({ ...p, _id: p._id.toString() }));
  },

  async findById(id) {
    try {
      const product = await Product.findById(id).populate('addedBy', 'name email').lean();
      if (!product) return null;
      return { ...product, _id: product._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const products = await Product.find(buildQuery(query)).populate('addedBy', 'name email').lean();
    return products.map(p => ({ ...p, _id: p._id.toString() }));
  },

  async create(productData) {
    const newProduct = new Product({
      ...productData,
      isApproved: false
    });
    await newProduct.save();
    const productObj = newProduct.toObject();
    return { ...productObj, _id: productObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const product = await Product.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!product) return null;
      return { ...product, _id: product._id.toString() };
    } catch (error) {
      console.error('Product update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    return await Product.countDocuments(buildQuery(query));
  }
};

// ============================================
// Livestock Storage
// ============================================
const LivestockStorage = {
  async findAll() {
    const livestock = await Livestock.find({}).populate('sellerId', 'name email phone').lean();
    return livestock.map(l => ({ ...l, _id: l._id.toString() }));
  },

  async findById(id) {
    try {
      const livestock = await Livestock.findById(id).populate('sellerId', 'name email phone').lean();
      if (!livestock) return null;
      return { ...livestock, _id: livestock._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const livestock = await Livestock.find(buildQuery(query)).populate('sellerId', 'name email phone').lean();
    return livestock.map(l => ({ ...l, _id: l._id.toString() }));
  },

  async create(livestockData) {
    const newLivestock = new Livestock({
      ...livestockData,
      isApproved: false
    });
    await newLivestock.save();
    const livestockObj = newLivestock.toObject();
    return { ...livestockObj, _id: livestockObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const livestock = await Livestock.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!livestock) return null;
      return { ...livestock, _id: livestock._id.toString() };
    } catch (error) {
      console.error('Livestock update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    return await Livestock.countDocuments(buildQuery(query));
  }
};

// ============================================
// Labour Storage
// ============================================
const LabourStorage = {
  async findAll() {
    const labour = await Labour.find({}).populate('userId', 'name email phone').lean();
    return labour.map(l => ({ ...l, _id: l._id.toString() }));
  },

  async findById(id) {
    try {
      const labour = await Labour.findById(id).populate('userId', 'name email phone').lean();
      if (!labour) return null;
      return { ...labour, _id: labour._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const labour = await Labour.find(buildQuery(query)).populate('userId', 'name email phone').lean();
    return labour.map(l => ({ ...l, _id: l._id.toString() }));
  },

  async create(labourData) {
    const newLabour = new Labour({
      ...labourData,
      isVerified: false
    });
    await newLabour.save();
    const labourObj = newLabour.toObject();
    return { ...labourObj, _id: labourObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const labour = await Labour.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!labour) return null;
      return { ...labour, _id: labour._id.toString() };
    } catch (error) {
      console.error('Labour update error:', error);
      return null;
    }
  }
};

// ============================================
// LabourAgency Storage
// ============================================
const LabourAgencyStorage = {
  async findAll() {
    const agencies = await LabourAgency.find({}).populate('userId', 'name email phone').lean();
    return agencies.map(a => ({ ...a, _id: a._id.toString() }));
  },

  async findById(id) {
    try {
      const agency = await LabourAgency.findById(id).populate('userId', 'name email phone').lean();
      if (!agency) return null;
      return { ...agency, _id: agency._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const agencies = await LabourAgency.find(buildQuery(query)).populate('userId', 'name email phone').lean();
    return agencies.map(a => ({ ...a, _id: a._id.toString() }));
  },

  async create(agencyData) {
    const newAgency = new LabourAgency({
      ...agencyData,
      isVerified: false
    });
    await newAgency.save();
    const agencyObj = newAgency.toObject();
    return { ...agencyObj, _id: agencyObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const agency = await LabourAgency.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!agency) return null;
      return { ...agency, _id: agency._id.toString() };
    } catch (error) {
      console.error('Agency update error:', error);
      return null;
    }
  }
};

// ============================================
// KCCApplication Storage
// ============================================
const KCCApplicationStorage = {
  async findAll() {
    const applications = await KCCApplication.find({}).populate('userId', 'name email phone').lean();
    return applications.map(a => ({ ...a, _id: a._id.toString() }));
  },

  async findById(id) {
    try {
      const application = await KCCApplication.findById(id).populate('userId', 'name email phone').lean();
      if (!application) return null;
      return { ...application, _id: application._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const applications = await KCCApplication.find(buildQuery(query)).populate('userId', 'name email phone').lean();
    return applications.map(a => ({ ...a, _id: a._id.toString() }));
  },

  async create(applicationData) {
    const newApplication = new KCCApplication({
      ...applicationData,
      status: 'pending'
    });
    await newApplication.save();
    const appObj = newApplication.toObject();
    return { ...appObj, _id: appObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const application = await KCCApplication.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!application) return null;
      return { ...application, _id: application._id.toString() };
    } catch (error) {
      console.error('KCC application update error:', error);
      return null;
    }
  },

  async count(query = {}) {
    return await KCCApplication.countDocuments(buildQuery(query));
  }
};

// ============================================
// IoTDevice Storage
// ============================================
const IoTDeviceStorage = {
  async findAll() {
    const devices = await IoTDevice.find({}).populate('userId', 'name email').lean();
    return devices.map(d => ({ ...d, _id: d._id.toString() }));
  },

  async findById(id) {
    try {
      const device = await IoTDevice.findById(id).populate('userId', 'name email').lean();
      if (!device) return null;
      return { ...device, _id: device._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const devices = await IoTDevice.find(buildQuery(query)).populate('userId', 'name email').lean();
    return devices.map(d => ({ ...d, _id: d._id.toString() }));
  },

  async create(deviceData) {
    const newDevice = new IoTDevice({
      ...deviceData,
      isActive: true,
      sensorData: {
        temperature: 0,
        humidity: 0,
        soilMoisture: 0,
        phLevel: 0,
        lastUpdated: new Date()
      },
      pumpStatus: false,
      automation: {
        enabled: false,
        threshold: {
          soilMoisture: 30,
          temperature: 35
        }
      }
    });
    await newDevice.save();
    const deviceObj = newDevice.toObject();
    return { ...deviceObj, _id: deviceObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const device = await IoTDevice.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!device) return null;
      return { ...device, _id: device._id.toString() };
    } catch (error) {
      console.error('IoT device update error:', error);
      return null;
    }
  }
};

// ============================================
// Service Storage
// ============================================
const ServiceStorage = {
  async findAll() {
    const services = await Service.find({}).populate('providerId', 'name email phone').lean();
    return services.map(s => ({ ...s, _id: s._id.toString() }));
  },

  async findById(id) {
    try {
      const service = await Service.findById(id).populate('providerId', 'name email phone').lean();
      if (!service) return null;
      return { ...service, _id: service._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const services = await Service.find(buildQuery(query)).populate('providerId', 'name email phone').lean();
    return services.map(s => ({ ...s, _id: s._id.toString() }));
  },

  async create(serviceData) {
    const newService = new Service({
      ...serviceData,
      isApproved: false,
      availability: 'available'
    });
    await newService.save();
    const serviceObj = newService.toObject();
    return { ...serviceObj, _id: serviceObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const service = await Service.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!service) return null;
      return { ...service, _id: service._id.toString() };
    } catch (error) {
      console.error('Service update error:', error);
      return null;
    }
  }
};

// ============================================
// GovtScheme Storage
// ============================================
const GovtSchemeStorage = {
  async findAll() {
    const schemes = await GovtScheme.find({}).lean();
    return schemes.map(s => ({ ...s, _id: s._id.toString() }));
  },

  async findById(id) {
    try {
      const scheme = await GovtScheme.findById(id).lean();
      if (!scheme) return null;
      return { ...scheme, _id: scheme._id.toString() };
    } catch (error) {
      return null;
    }
  },

  async find(query = {}) {
    const schemes = await GovtScheme.find(buildQuery(query)).lean();
    return schemes.map(s => ({ ...s, _id: s._id.toString() }));
  },

  async create(schemeData) {
    const newScheme = new GovtScheme({
      ...schemeData,
      isActive: true
    });
    await newScheme.save();
    const schemeObj = newScheme.toObject();
    return { ...schemeObj, _id: schemeObj._id.toString() };
  },

  async update(id, updates) {
    try {
      const scheme = await GovtScheme.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      if (!scheme) return null;
      return { ...scheme, _id: scheme._id.toString() };
    } catch (error) {
      console.error('Govt scheme update error:', error);
      return null;
    }
  }
};

// ============================================
// Populate Helper (for backward compatibility)
// ============================================
function populate(data, field, storage) {
  // Mongoose already handles population via .populate()
  // This is kept for backward compatibility but may not be needed
  return data;
}

module.exports = {
  UserStorage,
  CropListingStorage,
  ProductStorage,
  LivestockStorage,
  LabourStorage,
  LabourAgencyStorage,
  KCCApplicationStorage,
  IoTDeviceStorage,
  ServiceStorage,
  GovtSchemeStorage,
  populate
};

