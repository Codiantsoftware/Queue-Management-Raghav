const express = require('express');
const {
  createJob,
  getJobStatus,
  cancelJob,
  pauseJob,
  playJob,
  retryJob,
  getJobsByBrand,
} = require('../queues/simpleJobQueue');
const {
  validateJobCreation,
  validateJobAction,
  validateBrand,
} = require('../middleware/validation');
const logger = require('../config/logger');

const router = express.Router();

// Create a new job
router.post('/', validateJobCreation, async (req, res) => {
  try {
    const { type, brand, payload, priority, delay, webhookUrl } = req.validatedData;
    
    const job = await createJob(type, brand, payload, {
      priority,
      delay,
      webhookUrl,
    });

    res.status(201).json({
      success: true,
      data: {
        jobId: job.id,
        type,
        brand,
        status: 'created',
        createdAt: new Date().toISOString(),
      }
    });
  } catch (error) {
    logger.error('Error creating job:', error);
    res.status(500).json({
      error: 'Failed to create job',
      message: error.message
    });
  }
});

// Get jobs by brand (MUST come before /:type/:id to avoid conflicts)
router.get('/brand/:brand', validateBrand, async (req, res) => {
  try {
    const brand = req.brand;
    const limit = parseInt(req.query.limit) || 50;
    
    const jobs = await getJobsByBrand(brand, limit);
    
    res.json({
      success: true,
      data: jobs
    });
  } catch (error) {
    logger.error('Error getting jobs by brand:', error);
    res.status(500).json({
      error: 'Failed to get jobs',
      message: error.message
    });
  }
});

// Cancel a job
router.post('/cancel', validateJobAction, async (req, res) => {
  try {
    const { type, jobId } = req.validatedData;
    
    await cancelJob(type, jobId);
    
    res.json({
      success: true,
      message: 'Job cancelled successfully'
    });
  } catch (error) {
    logger.error('Error cancelling job:', error);
    res.status(500).json({
      error: 'Failed to cancel job',
      message: error.message
    });
  }
});

// Pause a job
router.post('/pause', validateJobAction, async (req, res) => {
  try {
    const { type, jobId } = req.validatedData;
    
    await pauseJob(type, jobId);
    
    res.json({
      success: true,
      message: 'Job paused successfully'
    });
  } catch (error) {
    logger.error('Error pausing job:', error);
    res.status(500).json({
      error: 'Failed to pause job',
      message: error.message
    });
  }
});

// Resume/Play a job
router.post('/play', validateJobAction, async (req, res) => {
  try {
    const { type, jobId } = req.validatedData;
    
    await playJob(type, jobId);
    
    res.json({
      success: true,
      message: 'Job resumed successfully'
    });
  } catch (error) {
    logger.error('Error resuming job:', error);
    res.status(500).json({
      error: 'Failed to resume job',
      message: error.message
    });
  }
});

// Retry a job
router.post('/retry', validateJobAction, async (req, res) => {
  try {
    const { type, jobId } = req.validatedData;
    
    await retryJob(type, jobId);
    
    res.json({
      success: true,
      message: 'Job retried successfully'
    });
  } catch (error) {
    logger.error('Error retrying job:', error);
    res.status(500).json({
      error: 'Failed to retry job',
      message: error.message
    });
  }
});

// Get job status (MUST come after specific routes like /brand/:brand)
router.get('/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    
    const jobStatus = await getJobStatus(type, id);
    
    if (!jobStatus) {
      return res.status(404).json({
        error: 'Job not found'
      });
    }

    res.json({
      success: true,
      data: jobStatus
    });
  } catch (error) {
    logger.error('Error getting job status:', error);
    res.status(500).json({
      error: 'Failed to get job status',
      message: error.message
    });
  }
});

module.exports = router;
