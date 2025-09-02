const { Queue, Worker } = require('bullmq');
const redis = require('../config/redis');
const logger = require('../config/logger');

// Job types
const JOB_TYPES = {
  TEXT_GENERATION: 'text-generation',
  IMAGE_GENERATION: 'image-generation',
  VIDEO_GENERATION: 'video-generation',
  MODEL_FINETUNING: 'model-finetuning'
};

// Create queues for each job type
const queues = {};
Object.values(JOB_TYPES).forEach(type => {
  queues[type] = new Queue(type, {
    connection: redis,
    defaultJobOptions: {
      removeOnComplete: 100,
      removeOnFail: 50,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    },
  });
});

// Job creation function
async function createJob(type, brand, payload, options = {}) {
  try {
    if (!queues[type]) {
      throw new Error(`Invalid job type: ${type}`);
    }

    const jobData = {
      type,
      brand,
      payload,
      createdAt: new Date().toISOString(),
      ...options
    };

    const job = await queues[type].add(`${type}-job`, jobData, {
      priority: options.priority || 0,
      delay: options.delay || 0,
    });

    logger.info(`Job created: ${job.id} (${type}) for brand: ${brand}`);
    return job;
  } catch (error) {
    logger.error('Error creating job:', error);
    throw error;
  }
}

// Get job status
async function getJobStatus(type, jobId) {
  try {
    if (!queues[type]) {
      throw new Error(`Invalid job type: ${type}`);
    }

    const job = await queues[type].getJob(jobId);
    if (!job) {
      return null;
    }

    return {
      id: job.id,
      type: job.name,
      data: job.data,
      progress: job.progress,
      state: await job.getState(),
      createdAt: job.timestamp,
      processedOn: job.processedOn,
      finishedOn: job.finishedOn,
      failedReason: job.failedReason,
      returnvalue: job.returnvalue,
    };
  } catch (error) {
    logger.error('Error getting job status:', error);
    throw error;
  }
}

// Cancel job
async function cancelJob(type, jobId) {
  try {
    if (!queues[type]) {
      throw new Error(`Invalid job type: ${type}`);
    }

    const job = await queues[type].getJob(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    // Get current job state
    const state = await job.getState();
    
    // Set cancellation flag in Redis for immediate detection
    const redisClient = redis;
    await redisClient.set(`job:${jobId}:cancelled`, 'true', 'EX', 3600); // Expire in 1 hour
    logger.info(`Set cancellation flag for job ${jobId} in Redis`);
    
    // For waiting or delayed jobs, try to remove them
    if (['waiting', 'delayed'].includes(state)) {
      try {
        await job.remove();
        logger.info(`Job removed from queue: ${jobId}`);
      } catch (removeError) {
        logger.warn(`Could not remove job ${jobId}, but marked as cancelled`);
      }
    } 
    // For active jobs, the cancellation flag will be checked by worker
    else if (state === 'active') {
      logger.info(`Active job ${jobId} marked for cancellation`);
    }
    // If job is already completed or failed, can't cancel
    else {
      throw new Error(`Cannot cancel job in state: ${state}`);
    }
    
    return true;
  } catch (error) {
    logger.error('Error cancelling job:', error);
    throw error;
  }
}

// Retry job
async function retryJob(type, jobId) {
  try {
    if (!queues[type]) {
      throw new Error(`Invalid job type: ${type}`);
    }

    const job = await queues[type].getJob(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    await job.retry();
    logger.info(`Job retried: ${jobId}`);
    return true;
  } catch (error) {
    logger.error('Error retrying job:', error);
    throw error;
  }
}

// Get jobs by brand
async function getJobsByBrand(brand, limit = 50) {
  try {
    const allJobs = [];
    
    for (const [type, queue] of Object.entries(queues)) {
      const jobs = await queue.getJobs(['waiting', 'active', 'completed', 'failed'], 0, limit);
      const brandJobs = jobs.filter(job => job.data.brand === brand);
      
      for (const job of brandJobs) {
        allJobs.push({
          id: job.id,
          type: job.name,
          data: job.data,
          progress: job.progress,
          state: await job.getState(),
          createdAt: job.timestamp,
          processedOn: job.processedOn,
          finishedOn: job.finishedOn,
          failedReason: job.failedReason,
          returnvalue: job.returnvalue,
        });
      }
    }

    return allJobs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } catch (error) {
    logger.error('Error getting jobs by brand:', error);
    throw error;
  }
}

module.exports = {
  JOB_TYPES,
  queues,
  createJob,
  getJobStatus,
  cancelJob,
  retryJob,
  getJobsByBrand,
};
