const express = require('express');
const router = express.Router();
const path = require('path');
const { isAuthenticated, hasRole } = require('../middlewares/auth');
const { LabourStorage, JobPostingStorage, UserStorage } = require('../data/storage');

// Helper function to calculate labour requirements
function calculateLabourRequirements(workType, description) {
  const requirements = {
    'harvest': { labourCount: 2, minWage: 300 },
    'sow': { labourCount: 1, minWage: 250 },
    'plough': { labourCount: 1, minWage: 400 },
    'irrigation': { labourCount: 1, minWage: 200 },
    'pipeline': { labourCount: 1, minWage: 350 },
    'pruning': { labourCount: 1, minWage: 250 },
    'spraying': { labourCount: 1, minWage: 200 },
    'other': { labourCount: 1, minWage: 300 }
  };
  
  return requirements[workType] || requirements['other'];
}

// Labour main page - serve HTML
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'labour.html'));
});

// Work as labour - smart redirect based on registration status
router.get('/work-as-labour', async (req, res) => {
  try {
    // Check if user is logged in
    if (!req.session.user) {
      return res.redirect('/login.html');
    }
    
    // Check if user is already registered as labour
    const existing = await LabourStorage.find({ labourerId: req.session.user.id });
    if (existing.length > 0) {
      // Already registered, go directly to jobs page
      return res.redirect('/labour.html');
    }
    
    // Not registered, show registration form
    res.redirect('/labour/register');
  } catch (error) {
    console.error('Work as labour error:', error);
    res.redirect('/labour/register'); // Default to registration on error
  }
});

// Labour API
router.get('/api/data', async (req, res) => {
  try {
    console.log('Fetching job data...');
    // Temporarily get all jobs instead of just open ones
    let jobs = await JobPostingStorage.findAll();
    console.log('Found all jobs:', jobs.length);
    
    if (jobs.length > 0) {
      console.log('First job details:');
      console.log('- ID:', jobs[0]._id);
      console.log('- Work Type:', jobs[0].workType);
      console.log('- Status:', jobs[0].status);
      console.log('- Farmer ID:', jobs[0].farmerId);
      console.log('- Location:', jobs[0].location_city, jobs[0].location_state);
    }
    
    // Filter for open jobs
    jobs = jobs.filter(job => job.status === 'open');
    console.log('Filtered open jobs:', jobs.length);
    
    jobs = jobs.slice(0, 20);

    // Populate farmerId
    jobs = jobs.map(job => {
      // Create location object
      job.location = {
        city: job.location_city,
        state: job.location_state,
        district: job.location_district,
        pincode: job.location_pincode
      };
      
      // Remove the separate location fields
      delete job.location_city;
      delete job.location_state;
      delete job.location_district;
      delete job.location_pincode;
      
      if (job.farmerId && typeof job.farmerId === 'object') {
        job.farmerId = { 
          name: job.farmerId.name || '', 
          phone: job.farmerId.phone || '' 
        };
      }
      return job;
    });

    res.json({ 
      jobs,
      debug: {
        totalJobsFound: jobs.length,
        apiWorking: true
      }
    });
  } catch (error) {
    console.error('Labour API error:', error);
    res.status(500).json({ error: 'An error occurred.' });
  }
});

// Post job - serve HTML
router.get('/post-job', isAuthenticated, async (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'html', 'labour-post-job.html'));
});

// Calculate requirements API
router.post('/api/calculate-requirements', isAuthenticated, async (req, res) => {
  try {
    const { workType } = req.body;
    const requirements = calculateLabourRequirements(workType);
    res.json(requirements);
  } catch (error) {
    console.error('Calculate requirements error:', error);
    res.status(500).json({ error: 'Failed to calculate requirements' });
  }
});

// Post job handler
router.post('/post-job', isAuthenticated, async (req, res) => {
  try {
    const { workType, description, city, state, district, pincode, actualWage, duration, startDate } = req.body;
    
    const requirements = calculateLabourRequirements(workType, description);
    const minWage = requirements.minWage;
    const requiredLabourCount = requirements.labourCount;
    
    // Ensure actual wage is at least min wage
    const finalWage = Math.max(parseFloat(actualWage) || 0, minWage);
    
    const jobData = {
      farmerId: req.session.user.id,
      workType,
      description,
      location: { city, state, district, pincode },
      requiredLabourCount,
      minWage,
      actualWage: finalWage,
      duration: parseInt(duration),
      startDate: new Date(startDate),
      status: 'open'
    };

    console.log('User session:', req.session.user);
    console.log('Creating job with data:', {
      farmerId: req.session.user.id,
      workType,
      description,
      location: { city, state, district, pincode },
      requiredLabourCount,
      actualWage: finalWage,
      duration: parseInt(duration),
      startDate: new Date(startDate),
      status: 'open'
    });
    await JobPostingStorage.create(jobData);
    console.log('Job created successfully');
    res.json({ success: true, redirect: '/labour.html' });
  } catch (error) {
    console.error('Post job error:', error);
    res.status(500).json({ success: false, error: 'Failed to post job' });
  }
});

// Register as labour - serve HTML
router.get('/register', async (req, res) => {
  try {
    // Check if user is logged in
    if (!req.session.user) {
      return res.redirect('/login.html');
    }
    
    const existing = await LabourStorage.find({ labourerId: req.session.user.id });
    if (existing.length > 0) {
      return res.redirect('/labour.html');
    }
    res.sendFile(path.join(__dirname, '..', 'public', 'html', 'labour-register.html'));
  } catch (error) {
    console.error('Labour register error:', error);
    res.sendFile(path.join(__dirname, '..', 'public', 'html', 'error.html'));
  }
});

// Register as labour - handle form submission
router.post('/register', async (req, res) => {
  try {
    // Check if user is logged in
    if (!req.session.user) {
      return res.status(401).json({ success: false, error: 'Please login first' });
    }
    
    // Map form fields to database fields
    const labourData = {
      labourerId: req.session.user.id,
      skills: req.body.skills || [], // This will be an array from checkboxes
      dailyWage: parseFloat(req.body.dailyRate) || 0,
      location_city: req.body.location?.city || req.body.city || '',
      location_state: req.body.location?.state || req.body.state || '',
      availability: 'available',
      isVerified: false
    };

    // Handle skills as array if it's a single value
    if (!Array.isArray(labourData.skills)) {
      labourData.skills = [labourData.skills].filter(Boolean);
    }

    // Convert skills array to JSON string for storage
    labourData.skills = JSON.stringify(labourData.skills);

    await LabourStorage.create(labourData);
    res.redirect('/labour.html');
  } catch (error) {
    console.error('Labour registration error:', error);
    res.redirect('/labour/register?error=registration_failed');
  }
});

// Apply for job
router.post('/api/apply/:jobId', async (req, res) => {
  try {
    // Check if user is logged in
    if (!req.session.user) {
      return res.status(401).json({ error: 'Please login first' });
    }
    
    const jobId = parseInt(req.params.jobId);
    const labourId = req.session.user.id;
    
    // Check if user is registered as labour
    const labourCheck = await LabourStorage.find({ labourerId: labourId });
    if (labourCheck.length === 0) {
      return res.status(403).json({ error: 'Please register as labour first' });
    }
    
    const job = await JobPostingStorage.findById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    if (job.status !== 'open') {
      return res.status(400).json({ error: 'Job is not open for applications' });
    }
    
    // Check if already applied
    const existingApplication = job.applications.find(app => app.labourId.toString() === labourId.toString());
    if (existingApplication) {
      return res.status(400).json({ error: 'Already applied for this job' });
    }
    
    // Add application
    job.applications.push({
      labourId,
      appliedAt: new Date(),
      status: 'pending'
    });
    
    await JobPostingStorage.update(jobId, { applications: job.applications });
    res.json({ success: true, message: 'Application submitted successfully' });
  } catch (error) {
    console.error('Apply job error:', error);
    res.status(500).json({ error: 'Failed to apply for job' });
  }
});

// Get my jobs (for farmers)
router.get('/api/my-jobs', isAuthenticated, async (req, res) => {
  try {
    const jobs = await JobPostingStorage.find({ farmerId: req.session.user.id });
    res.json({ jobs });
  } catch (error) {
    console.error('My jobs error:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// Get my applications (for labour)
router.get('/api/my-applications', async (req, res) => {
  try {
    // Check if user is logged in
    if (!req.session.user) {
      return res.status(401).json({ error: 'Please login first' });
    }
    
    // Check if user is registered as labour
    const labourCheck = await LabourStorage.find({ labourerId: req.session.user.id });
    if (labourCheck.length === 0) {
      return res.json({ applications: [] });
    }
    
    const jobs = await JobPostingStorage.findAll();
    const myApplications = jobs.filter(job => 
      job.applications.some(app => app.labourId.toString() === req.session.user.id.toString())
    );
    res.json({ applications: myApplications });
  } catch (error) {
    console.error('My applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// Check if user is registered as labour
router.get('/api/check-labour-registration', async (req, res) => {
  try {
    // Check if user is logged in
    if (!req.session.user) {
      return res.json({ registered: false });
    }
    
    const existing = await LabourStorage.find({ labourerId: req.session.user.id });
    res.json({ registered: existing.length > 0 });
  } catch (error) {
    console.error('Check labour registration error:', error);
    res.status(500).json({ registered: false });
  }
});

// Debug endpoint to check jobs in database
router.get('/api/debug-jobs', async (req, res) => {
  try {
    const allJobs = await JobPostingStorage.findAll();
    const openJobs = await JobPostingStorage.find({ status: 'open' });
    
    res.json({
      totalJobs: allJobs.length,
      openJobs: openJobs.length,
      sampleJob: allJobs[0] || null,
      allJobs: allJobs.slice(0, 5)
    });
  } catch (error) {
    console.error('Debug jobs error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
