// ============================================
// Initialize Default Admin and Sample Data
// Uses MySQL storage
// ============================================

const { 
  CropListingStorage, 
  LivestockStorage, 
  ProductStorage,
  GovtSchemeStorage,
  UserStorage,
  JobPostingStorage
} = require('./storage');

// ============================================
// Initialize Default Admin User
// Creates admin@digifarmhelp.com / admin123 if it doesn't exist
// ============================================
async function initDefaultAdmin() {
  try {
    const adminUser = await UserStorage.findByEmail('admin@digifarmhelp.com');
    
    if (!adminUser) {
      await UserStorage.create({
        name: 'Admin User',
        email: 'admin@digifarmhelp.com',
        phone: '1234567890',
        password: 'admin123', // Password will be hashed by storage layer
        role: 'admin',
        isVerified: true
      });
      console.log('✅ Default admin user created: admin@digifarmhelp.com / admin123');
    } else {
      // Ensure admin password matches expected default for development convenience
      try {
        const bcrypt = require('bcryptjs');
        const matches = await bcrypt.compare('admin123', adminUser.password || '');
        if (!matches) {
          // Update password to default (will be hashed by storage layer)
          await UserStorage.update(adminUser.id || adminUser._id, { password: 'admin123' });
          console.log('🔁 Admin password was reset to default admin123 for development');
        } else {
          console.log('✅ Admin user already exists');
        }
      } catch (e) {
        console.warn('Could not verify/reset admin password:', e && e.message);
      }
    }
  } catch (error) {
    console.error('❌ Error initializing admin:', error.message);
    throw error;
  }
}

// ============================================
// Initialize Sample Data
// Creates sample crops, livestock, products, and schemes if tables are empty
// ============================================
async function initSampleData() {
  try {
    // Get admin user ID for sample data
    const adminUser = await UserStorage.findByEmail('admin@digifarmhelp.com');
    const adminId = adminUser ? adminUser._id : null;

    // Sample crops
    const crops = await CropListingStorage.findAll();
    if (crops.length === 0 && adminId) {
      const sampleCrops = [
        {
          farmerId: adminId,
          cropName: 'Wheat',
          cropType: 'cereal',
          quantity: 500,
          unit: 'kg',
          pricePerUnit: 25,
          quality: 'premium',
          location: { city: 'Bangalore', state: 'Karnataka', district: 'Bangalore Urban', pincode: '560001' },
          description: 'Premium quality wheat, freshly harvested',
          harvestDate: new Date(),
          isApproved: true,
          isAvailable: true
        },
        {
          farmerId: adminId,
          cropName: 'Rice',
          cropType: 'cereal',
          quantity: 1000,
          unit: 'kg',
          pricePerUnit: 30,
          quality: 'organic',
          location: { city: 'Mysore', state: 'Karnataka' },
          description: 'Organic rice, chemical-free',
          harvestDate: new Date(),
          isApproved: true,
          isAvailable: true
        },
        {
          farmerId: adminId,
          cropName: 'Tomatoes',
          cropType: 'vegetable',
          quantity: 200,
          unit: 'kg',
          pricePerUnit: 40,
          quality: 'premium',
          location: { city: 'Hubli', state: 'Karnataka' },
          description: 'Fresh red tomatoes',
          harvestDate: new Date(),
          isApproved: false,
          isAvailable: true
        }
      ];

      for (const crop of sampleCrops) {
        await CropListingStorage.create(crop);
      }
      console.log('✅ Sample crops initialized');
    }

    // Sample livestock
    const livestock = await LivestockStorage.findAll();
    if (livestock.length === 0 && adminId) {
      const sampleLivestock = [
        {
          sellerId: adminId,
          animalType: 'cow',
          breed: 'Holstein Friesian',
          age: 3,
          price: 50000,
          milkProduction: { perDay: 20 },
          location: { city: 'Belgaum', state: 'Karnataka', district: 'Belagavi', pincode: '590001' },
          description: 'Healthy milch cows',
          isApproved: true,
          isAvailable: true
        },
        {
          sellerId: adminId,
          animalType: 'buffalo',
          breed: 'Murrah',
          age: 4,
          price: 60000,
          milkProduction: { perDay: 15 },
          location: { city: 'Mangalore', state: 'Karnataka', district: 'Dakshina Kannada', pincode: '575001' },
          description: 'High milk yielding buffalo',
          isApproved: true,
          isAvailable: true
        },
        {
          sellerId: adminId,
          animalType: 'goat',
          breed: 'Boer',
          age: 1,
          price: 8000,
          location: { city: 'Gulbarga', state: 'Karnataka', district: 'Kalaburagi', pincode: '585101' },
          description: 'Healthy goats for sale',
          isApproved: false,
          isAvailable: true
        }
      ];

      for (const animal of sampleLivestock) {
        await LivestockStorage.create(animal);
      }
      console.log('✅ Sample livestock initialized');
    }

    // Sample products - Create company products (admin only)
    const products = await ProductStorage.findAll();
    if (products.length === 0) {
      // Company products (no sellerId, sellerType: company)
      const companyProducts = [
        {
          sellerId: null,
          sellerType: 'company',
          name: 'IoT Soil Moisture Sensor',
          category: 'iot_device',
          price: 2500,
          unit: 'piece',
          quantity: 100,
          description: 'Advanced soil moisture sensor for smart farming',
          isApproved: true,
          isAvailable: true
        },
        {
          sellerId: null,
          sellerType: 'company',
          name: 'Premium Wheat Seeds',
          category: 'seed',
          price: 150,
          unit: 'kg',
          quantity: 1000,
          description: 'High yield wheat seeds, certified quality',
          isApproved: true,
          isAvailable: true
        },
        {
          sellerId: null,
          sellerType: 'company',
          name: 'NPK Fertilizer',
          category: 'fertilizer',
          price: 800,
          unit: 'bag',
          quantity: 200,
          description: 'Balanced NPK fertilizer, 50kg bag',
          isApproved: true,
          isAvailable: true
        },
        {
          sellerId: null,
          sellerType: 'company',
          name: 'Organic Pesticide',
          category: 'pesticide',
          price: 450,
          unit: 'liter',
          quantity: 150,
          description: 'Eco-friendly organic pesticide',
          isApproved: true,
          isAvailable: true
        }
      ];

      for (const product of companyProducts) {
        await ProductStorage.create(product);
      }
      console.log('✅ Company products initialized');
      
      // Create farmer products if adminId exists
      if (adminId) {
        const farmerProducts = [
          {
            sellerId: adminId,
            sellerType: 'farmer',
            name: 'Urea Fertilizer',
            category: 'fertilizer',
            price: 500,
            unit: 'bag',
            quantity: 50,
            description: 'High quality urea fertilizer, 50kg bag',
            isApproved: true,
            isAvailable: true
          },
          {
            sellerId: adminId,
            sellerType: 'farmer',
            name: 'Wheat Seeds',
            category: 'seed',
            price: 2000,
            unit: 'kg',
            quantity: 100,
            description: 'Certified wheat seeds, high yield variety',
            isApproved: true,
            isAvailable: true
          }
        ];

        for (const product of farmerProducts) {
          await ProductStorage.create(product);
        }
        console.log('✅ Farmer products initialized');
      }
    }

    // Sample job postings
    const jobPostings = await JobPostingStorage.findAll();
    if (jobPostings.length === 0 && adminId) {
      const sampleJobs = [
        {
          farmerId: adminId,
          workType: 'harvest',
          description: 'Need experienced workers for wheat harvesting. Tools will be provided.',
          location: {
            city: 'Bangalore',
            state: 'Karnataka',
            district: 'Bangalore Rural'
          },
          requiredLabourCount: 5,
          actualWage: 350,
          duration: 3,
          startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days from now
          status: 'open',
          applications: []
        },
        {
          farmerId: adminId,
          workType: 'sow',
          description: 'Rice sowing work required. Experience with paddy cultivation preferred.',
          location: {
            city: 'Mysore',
            state: 'Karnataka',
            district: 'Mysore'
          },
          requiredLabourCount: 3,
          actualWage: 300,
          duration: 2,
          startDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 14 days from now
          status: 'open',
          applications: []
        },
        {
          farmerId: adminId,
          workType: 'irrigation',
          description: 'Drip irrigation system installation and maintenance work.',
          location: {
            city: 'Hubli',
            state: 'Karnataka',
            district: 'Dharwad'
          },
          requiredLabourCount: 2,
          actualWage: 400,
          duration: 5,
          startDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 3 days from now
          status: 'open',
          applications: []
        }
      ];

      for (const job of sampleJobs) {
        try {
          await JobPostingStorage.create(job);
          console.log(`✅ Created job posting: ${job.workType}`);
        } catch (error) {
          console.error(`❌ Error creating job posting ${job.workType}:`, error.message);
        }
      }
      console.log('✅ Sample job postings initialized');
    }

    // Karnataka Government Schemes
    const schemes = await GovtSchemeStorage.findAll();
    if (schemes.length === 0) {
      const karnatakaSchemes = [
        {
          title: 'Krishi Bhagya Scheme',
          description: 'Karnataka government scheme for water conservation and farm pond construction. Provides financial assistance for building farm ponds, drip irrigation, and water management systems.',
          eligibility: 'Farmers owning agricultural land in Karnataka, priority to small and marginal farmers',
          benefits: 'Subsidy up to ₹50,000 for farm pond construction, 90% subsidy for drip irrigation systems',
          applicationLink: 'https://raitamitra.karnataka.gov.in',
          category: 'subsidy',
          isActive: true
        },
        {
          title: 'Kisan Credit Card (KCC) - Karnataka',
          description: 'KCC provides credit facility to farmers for their cultivation needs, purchase of agricultural inputs, and other farm-related expenses. Interest subvention available.',
          eligibility: 'Farmers with land ownership, tenant farmers, oral lessees, sharecroppers, and self-help groups',
          benefits: 'Credit limit up to ₹3 lakh at 4% interest rate (with interest subvention), flexible repayment options, crop insurance coverage',
          applicationLink: 'https://www.rbi.org.in',
          category: 'loan',
          isActive: true
        },
        {
          title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
          description: 'Crop insurance scheme providing financial support to farmers in case of crop loss due to natural calamities, pests, and diseases.',
          eligibility: 'All farmers growing notified crops in Karnataka',
          benefits: 'Premium: 2% for Kharif crops, 1.5% for Rabi crops, 5% for commercial/horticultural crops. Remaining premium paid by government. Coverage for yield loss and post-harvest losses.',
          applicationLink: 'https://pmfby.gov.in',
          category: 'insurance',
          isActive: true
        },
        {
          title: 'PM-KISAN Scheme',
          description: 'Direct income support scheme providing ₹6,000 per year to all landholding farmers in three equal installments.',
          eligibility: 'All landholding farmers in Karnataka (excluding institutional landholders)',
          benefits: '₹6,000 per year (₹2,000 per installment) directly transferred to bank account',
          applicationLink: 'https://pmkisan.gov.in',
          category: 'subsidy',
          isActive: true
        },
        {
          title: 'Karnataka Raitha Suraksha Pradhan Mantri Fasal Bima Yojana',
          description: 'State-specific crop insurance scheme providing comprehensive coverage for crop losses due to natural calamities, pests, and diseases.',
          eligibility: 'All farmers in Karnataka growing notified crops',
          benefits: 'Subsidized premium rates, coverage for yield loss, prevented sowing, post-harvest losses, and localized calamities',
          applicationLink: 'https://raitamitra.karnataka.gov.in',
          category: 'insurance',
          isActive: true
        },
        {
          title: 'Karnataka State Organic Farming Policy',
          description: 'Promotes organic farming practices through financial assistance, training, and certification support.',
          eligibility: 'Farmers practicing or willing to practice organic farming in Karnataka',
          benefits: 'Financial assistance for organic inputs, certification support, training programs, market linkages',
          applicationLink: 'https://raitamitra.karnataka.gov.in',
          category: 'subsidy',
          isActive: true
        },
        {
          title: 'Karnataka Micro Irrigation Scheme',
          description: 'Promotes water-efficient irrigation through drip and sprinkler systems with high subsidy rates.',
          eligibility: 'Farmers with agricultural land in Karnataka',
          benefits: '90% subsidy for small and marginal farmers, 75% for other farmers. Maximum subsidy up to ₹1.5 lakh per hectare',
          applicationLink: 'https://raitamitra.karnataka.gov.in',
          category: 'subsidy',
          isActive: true
        },
        {
          title: 'Karnataka Seed Subsidy Scheme',
          description: 'Provides quality seeds to farmers at subsidized rates to improve crop productivity.',
          eligibility: 'All farmers in Karnataka',
          benefits: '50% subsidy on certified seeds, free seeds for certain crops, seed replacement support',
          applicationLink: 'https://raitamitra.karnataka.gov.in',
          category: 'subsidy',
          isActive: true
        }
      ];

      for (const scheme of karnatakaSchemes) {
        await GovtSchemeStorage.create(scheme);
      }
      console.log('✅ Karnataka government schemes initialized');
    }
  } catch (error) {
    console.error('❌ Error initializing sample data:', error.message);
    throw error;
  }
}

module.exports = { initDefaultAdmin, initSampleData };
