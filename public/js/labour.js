// ============================================
// Labour Page Functionality
// Handles loading and displaying job postings
// ============================================

document.addEventListener('DOMContentLoaded', function() {
  console.log('Labour page DOM loaded');
  initializeLabourPage();
});

// ============================================
// Initialize Labour Page
// ============================================
async function initializeLabourPage() {
  try {
    console.log('Initializing labour page...');

    // Setup action buttons first
    setupActionButtons();

    // Then load jobs
    await loadJobs();

    console.log('Labour page initialized successfully');
  } catch (error) {
    console.error('Failed to initialize labour page:', error);
    showError('Failed to load labour page');
  }
}

// ============================================
// Setup Action Buttons based on user role
// ============================================
function setupActionButtons() {
  console.log('Setting up action buttons');
  const actionButtons = document.getElementById('action-buttons');

  if (!actionButtons) {
    console.error('Action buttons container not found');
    return;
  }

  actionButtons.innerHTML = `
    <a href="/labour/post-job" class="btn btn-primary">Post a Job</a>
    <a href="/labour/register" class="btn btn-secondary">Register as Labour</a>
    <button class="btn btn-secondary" onclick="showMyJobs()">My Job Postings</button>
    <button class="btn btn-secondary" onclick="showMyApplications()">My Applications</button>
  `;

  console.log('Action buttons set up');
}

// ============================================
// Load Job Postings
// Fetches and displays available job postings
// ============================================
async function loadJobs() {
  console.log('Loading jobs...');

  const jobsGrid = document.getElementById('jobs-grid');
  if (!jobsGrid) {
    console.error('Jobs grid container not found');
    return;
  }

  // Show loading state
  jobsGrid.innerHTML = '<div class="loading-state"><p>Loading job postings...</p></div>';

  try {
    // Get current user first
    console.log('Fetching user data...');
    const userResponse = await fetch('/api/user');

    if (!userResponse.ok) {
      throw new Error(`User API failed: ${userResponse.status}`);
    }

    const userData = await userResponse.json();
    const currentUser = userData.user;
    console.log('User data:', currentUser);

    // Fetch job data
    console.log('Fetching job data...');
    const jobsResponse = await fetch('/api/labour/api/data');

    if (!jobsResponse.ok) {
      throw new Error(`Jobs API failed: ${jobsResponse.status}`);
    }

    const data = await jobsResponse.json();
    const jobs = data.jobs || [];

    console.log('Jobs received:', jobs.length);
    console.log('Jobs data:', jobs);

    // Clear loading state and populate jobs
    displayJobs(jobs, currentUser);

  } catch (error) {
    console.error('Error loading jobs:', error);
    showError('Failed to load job postings. Please try again.');
  }
}

// ============================================
// Display Jobs in Grid
// ============================================
function displayJobs(jobs, currentUser) {
  console.log('Displaying jobs:', jobs.length);

  const jobsGrid = document.getElementById('jobs-grid');
  if (!jobsGrid) {
    console.error('Jobs grid not found for display');
    return;
  }

  // Clear any existing content
  jobsGrid.innerHTML = '';

  if (!jobs || jobs.length === 0) {
    jobsGrid.innerHTML = '<div class="empty-state"><p>No job postings available at this time.</p></div>';
    console.log('No jobs to display');
    return;
  }

  // Create job cards
  jobs.forEach((job, index) => {
    console.log(`Creating card for job ${index + 1}:`, job);

    try {
      const jobCard = createJobCard(job, currentUser);
      jobsGrid.appendChild(jobCard);
    } catch (error) {
      console.error(`Error creating card for job ${job._id}:`, error);
    }
  });

  console.log('All job cards created and displayed');
}

// ============================================
// Create Job Card Element
// ============================================
function createJobCard(job, currentUser) {
  // Validate job data
  if (!job || !job._id) {
    console.error('Invalid job data:', job);
    return createErrorCard('Invalid job data');
  }

  const farmer = job.farmerId || {};
  const location = job.location || {};

  // Format date safely
  let startDate = 'Not specified';
  try {
    if (job.startDate) {
      startDate = new Date(job.startDate).toLocaleDateString();
    }
  } catch (error) {
    console.warn('Invalid date format:', job.startDate);
  }

  // Check if user has applied
  const hasApplied = checkIfApplied(job, currentUser);

  // Create card element
  const card = document.createElement('div');
  card.className = 'labour-card';
  card.setAttribute('data-job-id', job._id);

  // Build card HTML
  const statusClass = `status-${job.status || 'unknown'}`;
  const statusText = job.status || 'Unknown';

  card.innerHTML = `
    <div class="labour-header">
      <h3>${escapeHtml(job.workType || 'Job Posting')}</h3>
      <span class="status ${statusClass}">${escapeHtml(statusText)}</span>
    </div>
    <div class="labour-info">
      <p><strong>Work Type:</strong> ${escapeHtml(job.workType || 'N/A')}</p>
      <p><strong>Description:</strong> ${escapeHtml(job.description || 'N/A')}</p>
      <p><strong>Location:</strong> ${escapeHtml(location.city || '')}, ${escapeHtml(location.state || '')}</p>
      <p><strong>Labour Needed:</strong> ${job.requiredLabourCount || 1}</p>
      <p><strong>Wage:</strong> ₹${job.actualWage || 0} per day</p>
      <p><strong>Duration:</strong> ${job.duration || 1} days</p>
      <p><strong>Start Date:</strong> ${escapeHtml(startDate)}</p>
      ${farmer.phone ? `<p><strong>Contact:</strong> ${escapeHtml(farmer.phone)}</p>` : ''}
    </div>
    <div class="labour-actions">
      ${hasApplied ?
        '<button class="btn btn-success btn-block" disabled>Already Applied</button>' :
        `<button class="btn btn-primary btn-block apply-btn" data-job-id="${job._id}" onclick="applyForJob('${job._id}')">Apply Now</button>`
      }
    </div>
  `;

  return card;
}

// ============================================
// Check if User Has Applied for Job
// ============================================
function checkIfApplied(job, currentUser) {
  if (!currentUser || !job.applications || !Array.isArray(job.applications)) {
    return false;
  }

  return job.applications.some(app =>
    app && app.labourId && app.labourId.toString() === currentUser.id.toString()
  );
}

// ============================================
// Create Error Card
// ============================================
function createErrorCard(message) {
  const card = document.createElement('div');
  card.className = 'labour-card error-card';
  card.innerHTML = `
    <div class="labour-header">
      <h3>Error</h3>
      <span class="status status-error">Error</span>
    </div>
    <div class="labour-info">
      <p>${escapeHtml(message)}</p>
    </div>
  `;
  return card;
}

// ============================================
// Show Error Message
// ============================================
function showError(message) {
  const jobsGrid = document.getElementById('jobs-grid');
  if (jobsGrid) {
    jobsGrid.innerHTML = `<div class="empty-state"><p>${escapeHtml(message)}</p></div>`;
  }

  // Also show alert
  alert(message);
}

// ============================================
// HTML Escape Function
// ============================================
function escapeHtml(text) {
  if (text == null) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================
// Apply for Job
// ============================================
async function applyForJob(jobId) {
  if (!jobId) {
    alert('Invalid job ID');
    return;
  }

  try {
    console.log('Applying for job:', jobId);

    const response = await fetch(`/api/labour/api/apply/${jobId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    if (response.ok && data.success) {
      alert('Application submitted successfully!');
      // Reload jobs to update the UI
      await loadJobs();
    } else {
      alert(data.error || 'Failed to apply for job');
    }
  } catch (error) {
    console.error('Error applying for job:', error);
    alert('Failed to apply for job. Please try again.');
  }
}

// ============================================
// Show My Jobs (for farmers)
// ============================================
async function showMyJobs() {
  try {
    console.log('Loading my jobs...');

    const response = await fetch('/api/labour/api/my-jobs');
    if (!response.ok) throw new Error('Failed to load my jobs');

    const data = await response.json();
    const jobs = data.jobs || [];

    const jobsGrid = document.getElementById('jobs-grid');
    if (jobsGrid) {
      jobsGrid.innerHTML = '';

      if (jobs.length === 0) {
        jobsGrid.innerHTML = '<div class="empty-state"><p>You have no job postings.</p></div>';
      } else {
        jobs.forEach(job => {
          const location = job.location || {};
          const startDate = new Date(job.startDate).toLocaleDateString();
          const applicationsCount = job.applications ? job.applications.length : 0;

          const card = document.createElement('div');
          card.className = 'labour-card';
          card.innerHTML = `
            <div class="labour-header">
              <h3>${escapeHtml(job.workType || 'Job')}</h3>
              <span class="status status-${job.status}">${escapeHtml(job.status)}</span>
            </div>
            <div class="labour-info">
              <p><strong>Description:</strong> ${escapeHtml(job.description || 'N/A')}</p>
              <p><strong>Location:</strong> ${escapeHtml(location.city || '')}, ${escapeHtml(location.state || '')}</p>
              <p><strong>Labour Needed:</strong> ${job.requiredLabourCount || 1}</p>
              <p><strong>Wage:</strong> ₹${job.actualWage || 0} per day</p>
              <p><strong>Duration:</strong> ${job.duration || 1} days</p>
              <p><strong>Start Date:</strong> ${escapeHtml(startDate)}</p>
              <p><strong>Applications:</strong> ${applicationsCount}</p>
            </div>
            <button class="btn btn-secondary btn-block" onclick="viewApplications('${job._id}')">View Applications</button>
          `;
          jobsGrid.appendChild(card);
        });
      }
    }
  } catch (error) {
    console.error('Error loading my jobs:', error);
    alert('Failed to load your jobs');
  }
}

// ============================================
// Show My Applications (for labour)
// ============================================
async function showMyApplications() {
  try {
    console.log('Loading my applications...');

    const response = await fetch('/api/labour/api/my-applications');
    if (!response.ok) throw new Error('Failed to load my applications');

    const data = await response.json();
    const applications = data.applications || [];

    const jobsGrid = document.getElementById('jobs-grid');
    if (jobsGrid) {
      jobsGrid.innerHTML = '';

      if (applications.length === 0) {
        jobsGrid.innerHTML = '<div class="empty-state"><p>You have no applications.</p></div>';
      } else {
        applications.forEach(job => {
          const farmer = job.farmerId || {};
          const location = job.location || {};
          const startDate = new Date(job.startDate).toLocaleDateString();
          const myApplication = job.applications.find(app => app.labourId === getCurrentUserId());

          const card = document.createElement('div');
          card.className = 'labour-card';
          card.innerHTML = `
            <div class="labour-header">
              <h3>${escapeHtml(job.workType || 'Job')}</h3>
              <span class="status status-${myApplication ? myApplication.status : 'unknown'}">${escapeHtml(myApplication ? myApplication.status : 'Unknown')}</span>
            </div>
            <div class="labour-info">
              <p><strong>Description:</strong> ${escapeHtml(job.description || 'N/A')}</p>
              <p><strong>Location:</strong> ${escapeHtml(location.city || '')}, ${escapeHtml(location.state || '')}</p>
              <p><strong>Wage:</strong> ₹${job.actualWage || 0} per day</p>
              <p><strong>Duration:</strong> ${job.duration || 1} days</p>
              <p><strong>Start Date:</strong> ${escapeHtml(startDate)}</p>
              <p><strong>Applied:</strong> ${myApplication ? new Date(myApplication.appliedAt).toLocaleDateString() : 'N/A'}</p>
            </div>
          `;
          jobsGrid.appendChild(card);
        });
      }
    }
  } catch (error) {
    console.error('Error loading my applications:', error);
    alert('Failed to load your applications');
  }
}

// ============================================
// Helper function to get current user ID
// ============================================
function getCurrentUserId() {
  // This would need to be implemented to get current user ID from session
  // For now, return null
  return null;
}

// ============================================
// View Applications (placeholder)
// ============================================
function viewApplications(jobId) {
  alert('View applications feature coming soon!');
}

