// Simple job queue without BullMQ for development/demo
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');
const redisClient = require('../config/redis');

// Redis cache keys
const REDIS_KEYS = {
  JOB: (jobId) => `job:${jobId}`,
  BRAND_JOBS: (brand) => `brand:${brand}:jobs`,
};

// Redis cache TTL (in seconds)
const CACHE_TTL = 3600; // 1 hour

// Helper function to get job from Redis cache
async function getJobFromCache(jobId) {
  try {
    const cachedJob = await redisClient.get(REDIS_KEYS.JOB(jobId));
    return cachedJob ? JSON.parse(cachedJob) : null;
  } catch (error) {
    logger.error('Redis cache error:', error);
    return null;
  }
}

// Helper function to set job in Redis cache
async function setJobInCache(jobId, jobData) {
  try {
    await redisClient.set(REDIS_KEYS.JOB(jobId), JSON.stringify(jobData));
  } catch (error) {
    logger.error('Redis cache error:', error);
  }
}

// Helper function to invalidate job cache
async function invalidateJobCache(jobId) {
  try {
    await redisClient.del(REDIS_KEYS.JOB(jobId));
  } catch (error) {
    logger.error('Redis cache error:', error);
  }
}

// Job types
const JOB_TYPES = {
  TEXT_GENERATION: 'text-generation',
  IMAGE_GENERATION: 'image-generation',
  VIDEO_GENERATION: 'video-generation',
  MODEL_FINETUNING: 'model-finetuning'
};

// In-memory storage for jobs
const jobs = new Map();
const brandJobs = new Map();

// Event emitter for job updates
const EventEmitter = require('events');
const jobEmitter = new EventEmitter();

// Job creation function
async function createJob(type, brand, payload, options = {}) {
  try {
    const jobId = uuidv4();
    const job = {
      id: jobId,
      type,
      brand,
      payload,
      status: 'waiting',
      progress: 0,
      createdAt: new Date().toISOString(),
      priority: options.priority || 0,
      webhookUrl: options.webhookUrl,
      ...options
    };

    // Store job in memory
    jobs.set(jobId, job);
    
    // Add to brand's job list in memory
    const brandJobList = brandJobs.get(brand) || [];
    brandJobList.unshift(jobId);
    brandJobs.set(brand, brandJobList);

    logger.info(`Job created: ${jobId} (${type}) for brand: ${brand}`);
    
    // Emit job added event
    jobEmitter.emit('job-added', job);
    
    // Simulate job processing after a short delay
    setTimeout(() => processJobSimulation(jobId), 1000);
    
    return { id: jobId, name: `${type}-job`, data: job };
  } catch (error) {
    logger.error('Error creating job:', error);
    throw error;
  }
}

// Simulate job processing
async function processJobSimulation(jobId) {
  const job = jobs.get(jobId);
  if (!job) return;

  try {
    // Update to active
    job.status = 'active';
    await invalidateJobCache(jobId); // Invalidate cache on status change
    jobEmitter.emit('job-active', job);

    // Start processing from beginning
    await continueJobProcessing(jobId, 0);

  } catch (error) {
    job.status = 'failed';
    job.error = error.message;
    job.failedAt = new Date().toISOString();
    
    await invalidateJobCache(jobId); // Invalidate cache on status change
    jobEmitter.emit('job-failed', job, error);
    logger.error(`Job failed: ${jobId} (${job.type})`, error);
  }
}

// Continue job processing from current progress
async function continueJobProcessing(jobId, startProgress = null) {
  const job = jobs.get(jobId);
  if (!job) return;

  try {
    // Use current progress or provided start progress
    const currentProgress = startProgress !== null ? startProgress : job.progress;
    
    // Simulate progress updates from current position
    for (let progress = currentProgress; progress <= 100; progress += 20) {
      // Check if job was cancelled during processing
      if (job.status === 'cancelled') {
        logger.info(`Job ${jobId} detected as cancelled, stopping processing`);
        jobEmitter.emit('job-cancelled', job);
        return; // Exit processing immediately
      }
      
      // Check if job was paused during processing
      if (job.status === 'paused') {
        logger.info(`Job ${jobId} detected as paused, stopping processing`);
        return; // Exit processing, will be resumed by playJob
      }
      
      job.progress = progress;
      // Job is already updated in memory since we're working with the reference
      jobEmitter.emit('job-progress', job, progress);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Complete the job
    job.status = 'completed';
    job.progress = 100;
    job.finishedAt = new Date().toISOString();
    job.result = generateMockResult(job.type, job.payload);

    await invalidateJobCache(jobId); // Invalidate cache on status change
    jobEmitter.emit('job-completed', job, job.result);
    logger.info(`Job completed: ${jobId} (${job.type})`);

  } catch (error) {
    job.status = 'failed';
    job.error = error.message;
    job.failedAt = new Date().toISOString();
    
    jobEmitter.emit('job-failed', job, error);
    logger.error(`Job failed: ${jobId} (${job.type})`, error);
  }
}

// Generate mock results
function generateMockResult(type, payload) {
  switch (type) {
    case JOB_TYPES.TEXT_GENERATION:
      return {
        text: `Generated text for "${payload.prompt}" using ${payload.model || 'gpt-3.5-turbo'}`,
        model: payload.model || 'gpt-3.5-turbo',
        tokensUsed: 150,
        processingTime: '5s'
      };
    
    case JOB_TYPES.IMAGE_GENERATION:
      return {
        imageUrl: `https://example.com/generated-image-${Date.now()}.png`,
        prompt: payload.prompt,
        style: payload.style || 'realistic',
        size: payload.size || '1024x1024',
        processingTime: '6s'
      };
    
    case JOB_TYPES.VIDEO_GENERATION:
      return {
        videoUrl: `https://example.com/generated-video-${Date.now()}.mp4`,
        prompt: payload.prompt,
        duration: payload.duration || 30,
        quality: payload.quality || 'HD',
        processingTime: '20s'
      };
    
    case JOB_TYPES.MODEL_FINETUNING:
      return {
        modelId: `ft-${payload.brand}-${Date.now()}`,
        baseModel: payload.baseModel || 'gpt-3.5-turbo',
        epochs: payload.epochs || 3,
        dataset: payload.dataset?.name || 'training-data',
        accuracy: 0.95,
        processingTime: '30s'
      };
    
    default:
      return { message: 'Job completed successfully' };
  }
}

// Get job status
async function getJobStatus(type, jobId) {
  try {
    // Try to get from Redis cache first
    const cachedJob = await getJobFromCache(jobId);
    if (cachedJob) {
      logger.info(`Job ${jobId} found in cache`);
      return cachedJob;
    }

    // If not in cache, get from memory
    const job = jobs.get(jobId);
    if (!job) return null;

    const jobStatus = {
      id: job.id,
      type: job.type,
      data: job,
      progress: job.progress,
      state: job.status,
      createdAt: job.createdAt,
      processedOn: job.status === 'active' ? Date.now() : null,
      finishedOn: job.finishedAt ? new Date(job.finishedAt).getTime() : null,
      failedReason: job.error,
      returnvalue: job.result,
    };

    // Cache the job status
    await setJobInCache(jobId, jobStatus);
    logger.info(`Job ${jobId} cached in Redis`);

    return jobStatus;
  } catch (error) {
    logger.error('Error getting job status:', error);
    throw error;
  }
}

// Cancel job
async function cancelJob(type, jobId) {
  try {
    const job = jobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    job.status = 'cancelled';
    job.cancelledAt = new Date().toISOString();
    
    await invalidateJobCache(jobId); // Invalidate cache on status change
    jobEmitter.emit('job-cancelled', job);
    logger.info(`Job cancelled: ${jobId}`);
    return true;
  } catch (error) {
    logger.error('Error cancelling job:', error);
    throw error;
  }
}

// Pause job
async function pauseJob(type, jobId) {
  try {
    const job = jobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    logger.info(`Attempting to pause job ${jobId} - current status: ${job.status}`);

    if (job.status !== 'active') {
      throw new Error(`Cannot pause job in state: ${job.status}`);
    }

    job.status = 'paused';
    job.pausedAt = new Date().toISOString();
    
    await invalidateJobCache(jobId); // Invalidate cache on status change
    jobEmitter.emit('job-paused', job);
    logger.info(`Job paused successfully: ${jobId}`);
    return true;
  } catch (error) {
    logger.error('Error pausing job:', error);
    throw error;
  }
}

// Resume/Play job
async function playJob(type, jobId) {
  try {
    const job = jobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    logger.info(`Attempting to resume job ${jobId} - current status: ${job.status}`);

    if (job.status !== 'paused') {
      throw new Error(`Cannot resume job in state: ${job.status}`);
    }

    job.status = 'active';
    job.resumedAt = new Date().toISOString();
    
    await invalidateJobCache(jobId); // Invalidate cache on status change
    jobEmitter.emit('job-resumed', job);
    logger.info(`Job resumed successfully: ${jobId}`);
    
    // Continue processing from current progress
    setTimeout(() => continueJobProcessing(jobId), 100);
    
    return true;
  } catch (error) {
    logger.error('Error resuming job:', error);
    throw error;
  }
}

// Retry job
async function retryJob(type, jobId) {
  try {
    const job = jobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    job.status = 'waiting';
    job.progress = 0;
    delete job.error;
    delete job.failedAt;
    
    await invalidateJobCache(jobId); // Invalidate cache on status change
    
    // Restart processing
    setTimeout(() => processJobSimulation(jobId), 1000);
    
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
    const jobIds = brandJobs.get(brand) || [];
    const jobList = [];
    
    // Get jobs from cache or memory
    for (const jobId of jobIds.slice(0, limit)) {
      // Try to get from Redis cache first
      
      let jobStatus = await getJobFromCache(jobId);
      
      // If not in cache, get from memory and cache it
      if (!jobStatus) {
        const job = jobs.get(jobId);
        if (job) {
          jobStatus = {
            id: job.id,
            type: job.type,
            data: job,
            progress: job.progress,
            state: job.status,
            createdAt: job.createdAt,
            processedOn: job.status === 'active' ? Date.now() : null,
            finishedOn: job.finishedAt ? new Date(job.finishedAt).getTime() : null,
            failedReason: job.error,
            returnvalue: job.result,
          };
          await setJobInCache(jobId, jobStatus);
          logger.info(`Job ${jobId} cached in Redis`);
        }
      }
      
      if (jobStatus) {
        jobList.push(jobStatus);
      }
    }
    
    return jobList;
  } catch (error) {
    logger.error('Error getting jobs by brand:', error);
    throw error;
  }
}

module.exports = {
  JOB_TYPES,
  createJob,
  getJobStatus,
  cancelJob,
  pauseJob,
  playJob,
  retryJob,
  getJobsByBrand,
  jobEmitter, // For SSE events
};
