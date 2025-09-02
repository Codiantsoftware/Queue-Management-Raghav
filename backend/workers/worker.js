const { Worker } = require('bullmq');
const redis = require('../config/redis');
const logger = require('../config/logger');
const { JOB_TYPES } = require('../queues/jobQueue');
const axios = require('axios');

// Mock AI processing functions
async function processTextGeneration(data, job) {
  const { prompt, brand, model = 'gpt-3.5-turbo' } = data.payload;
  
  logger.info(`Processing text generation for brand: ${brand}`);
  
  // Simulate processing with progress updates
  for (let i = 0; i <= 100; i += 20) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    // Check if job was cancelled during processing
    const currentState = await job.getState();
    // Check Redis cancellation flag for immediate detection
    const redisClient = redis;
    const isCancelled = await redisClient.get(`job:${job.id}:cancelled`);
    logger.info(`Job ${job.id} cancellation check: state=${currentState}, cancelled=${isCancelled}`);
    
    if (currentState === 'cancelled' || isCancelled === 'true') {
      logger.info(`Job ${job.id} detected as cancelled, stopping processing`);
      // Clean up cancellation flag
      await redisClient.del(`job:${job.id}:cancelled`);
      throw new Error('Job was cancelled during processing');
    }
    // Update progress
    await job.updateProgress(i);
  }
  
  // Mock result
  return {
    text: `Generated text for "${prompt}" using ${model} for ${brand}`,
    model,
    tokensUsed: 150,
    processingTime: '5s'
  };
}

async function processImageGeneration(data, job) {
  const { prompt, brand, style = 'realistic', size = '1024x1024' } = data.payload;
  
  logger.info(`Processing image generation for brand: ${brand}`);
  
  // Simulate processing with progress updates
  for (let i = 0; i <= 100; i += 25) {
    await new Promise(resolve => setTimeout(resolve, 1500));
    // Check if job was cancelled during processing
    const currentState = await job.getState();
    // Check Redis cancellation flag for immediate detection
    const redisClient = redis;
    const isCancelled = await redisClient.get(`job:${job.id}:cancelled`);
    logger.info(`Job ${job.id} cancellation check: state=${currentState}, cancelled=${isCancelled}`);
    
    if (currentState === 'cancelled' || isCancelled === 'true') {
      logger.info(`Job ${job.id} detected as cancelled, stopping processing`);
      // Clean up cancellation flag
      await redisClient.del(`job:${job.id}:cancelled`);
      throw new Error('Job was cancelled during processing');
    }
    // Update progress
    await job.updateProgress(i);
  }
  
  // Mock result
  return {
    imageUrl: `https://example.com/generated-image-${Date.now()}.png`,
    prompt,
    style,
    size,
    processingTime: '6s'
  };
}

async function processVideoGeneration(data, job) {
  const { prompt, brand, duration = 30, quality = 'HD' } = data.payload;
  
  logger.info(`Processing video generation for brand: ${brand}`);
  
  // Simulate longer processing with progress updates
  for (let i = 0; i <= 100; i += 10) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    // Check if job was cancelled during processing
    const currentState = await job.getState();
    // Check Redis cancellation flag for immediate detection
    const redisClient = redis;
    const isCancelled = await redisClient.get(`job:${job.id}:cancelled`);
    logger.info(`Job ${job.id} cancellation check: state=${currentState}, cancelled=${isCancelled}`);
    
    if (currentState === 'cancelled' || isCancelled === 'true') {
      logger.info(`Job ${job.id} detected as cancelled, stopping processing`);
      // Clean up cancellation flag
      await redisClient.del(`job:${job.id}:cancelled`);
      throw new Error('Job was cancelled during processing');
    }
    // Update progress
    await job.updateProgress(i);
  }
  
  // Mock result
  return {
    videoUrl: `https://example.com/generated-video-${Date.now()}.mp4`,
    prompt,
    duration,
    quality,
    processingTime: '20s'
  };
}

async function processModelFinetuning(data, job) {
  const { dataset, brand, baseModel = 'gpt-3.5-turbo', epochs = 3 } = data.payload;
  
  logger.info(`Processing model fine-tuning for brand: ${brand}`);
  
  // Simulate fine-tuning with progress updates
  for (let epoch = 1; epoch <= epochs; epoch++) {
    for (let step = 0; step <= 100; step += 10) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      // Check if job was cancelled during processing
      const currentState = await job.getState();
      if (currentState === 'cancelled') {
        throw new Error('Job was cancelled during processing');
      }
      // Progress: (epoch - 1) * 100 + step / epochs
      const progress = Math.floor(((epoch - 1) * 100 + step) / epochs);
      await job.updateProgress(progress);
    }
  }
  
  const result = {
    modelId: `ft-${brand}-${Date.now()}`,
    baseModel,
    epochs,
    dataset: dataset.name,
    accuracy: 0.95,
    processingTime: '30s'
  };
  
  // Send webhook for fine-tuning completion
  if (data.webhookUrl) {
    try {
      await axios.post(data.webhookUrl, {
        jobId: data.jobId,
        brand: data.brand,
        type: 'model-finetuning',
        status: 'completed',
        result
      });
      logger.info(`Webhook sent for job ${data.jobId}`);
    } catch (error) {
      logger.error(`Failed to send webhook for job ${data.jobId}:`, error);
    }
  }
  
  return result;
}

// Job processors map
const processors = {
  [JOB_TYPES.TEXT_GENERATION]: processTextGeneration,
  [JOB_TYPES.IMAGE_GENERATION]: processImageGeneration,
  [JOB_TYPES.VIDEO_GENERATION]: processVideoGeneration,
  [JOB_TYPES.MODEL_FINETUNING]: processModelFinetuning,
};

// Create workers for each job type
const workers = {};

Object.values(JOB_TYPES).forEach(jobType => {
  workers[jobType] = new Worker(jobType, async (job) => {
    const { data } = job;
    
    try {
      logger.info(`Starting job ${job.id} (${jobType}) for brand: ${data.brand}`);
      
      // Update progress to 0%
      await job.updateProgress(0);
      
      // Process the job
      const processor = processors[jobType];
      if (!processor) {
        throw new Error(`No processor found for job type: ${jobType}`);
      }
      
      // Add job ID to data for webhook
      data.jobId = job.id;
      
      const result = await processor(data, job);
      
      // Update progress to 100%
      await job.updateProgress(100);
      
      logger.info(`Completed job ${job.id} (${jobType}) for brand: ${data.brand}`);
      return result;
      
    } catch (error) {
      logger.error(`Failed job ${job.id} (${jobType}):`, error);
      throw error;
    }
  }, {
    connection: redis,
    concurrency: 5,
  });

  // Worker event listeners
  workers[jobType].on('completed', (job, result) => {
    logger.info(`Job completed: ${job.id} (${jobType})`);
  });

  workers[jobType].on('failed', (job, err) => {
    logger.error(`Job failed: ${job.id} (${jobType})`, err);
  });

  workers[jobType].on('progress', (job, progress) => {
    logger.info(`Job progress: ${job.id} (${jobType}) - ${progress}%`);
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Shutting down workers...');
  
  await Promise.all(
    Object.values(workers).map(worker => worker.close())
  );
  
  process.exit(0);
});

logger.info('Workers started for all job types');

module.exports = { workers, processors };
