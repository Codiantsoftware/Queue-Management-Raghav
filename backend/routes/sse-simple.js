const express = require('express');
const { jobEmitter } = require('../queues/simpleJobQueue');
const logger = require('../config/logger');

const router = express.Router();

// Store SSE connections
const connections = new Map();

// SSE endpoint for real-time job updates
router.get('/events/:brand', (req, res) => {
  const { brand } = req.params;
  
  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Cache-Control',
  });

  // Generate unique connection ID
  const connectionId = `${brand}-${Date.now()}-${Math.random()}`;
  
  // Store connection
  connections.set(connectionId, { res, brand });
  
  // Send initial connection message
  res.write(`data: ${JSON.stringify({
    type: 'connected',
    message: `Connected to job updates for ${brand}`,
    timestamp: new Date().toISOString()
  })}\n\n`);

  // Send heartbeat every 30 seconds
  const heartbeat = setInterval(() => {
    if (connections.has(connectionId)) {
      res.write(`data: ${JSON.stringify({
        type: 'heartbeat',
        timestamp: new Date().toISOString()
      })}\n\n`);
    }
  }, 30000);

  // Handle client disconnect
  req.on('close', () => {
    clearInterval(heartbeat);
    connections.delete(connectionId);
    logger.info(`SSE connection closed for brand: ${brand}`);
  });

  logger.info(`SSE connection established for brand: ${brand}`);
});

// Function to broadcast job updates to connected clients
function broadcastJobUpdate(brand, jobData) {
  const message = {
    type: 'job-update',
    data: jobData,
    timestamp: new Date().toISOString()
  };

  // Send to all connections for this brand
  for (const [connectionId, connection] of connections.entries()) {
    if (connection.brand === brand) {
      try {
        connection.res.write(`data: ${JSON.stringify(message)}\n\n`);
      } catch (error) {
        logger.error(`Failed to send SSE message to ${connectionId}:`, error);
        connections.delete(connectionId);
      }
    }
  }
}

// Set up job event listeners for real-time updates
jobEmitter.on('job-added', (job) => {
  broadcastJobUpdate(job.brand, {
    id: job.id,
    type: job.type,
    status: 'waiting',
    brand: job.brand,
    createdAt: job.createdAt,
    progress: 0
  });
});

jobEmitter.on('job-active', (job) => {
  broadcastJobUpdate(job.brand, {
    id: job.id,
    type: job.type,
    status: 'active',
    brand: job.brand,
    progress: job.progress || 0
  });
});

jobEmitter.on('job-progress', (job, progress) => {
  broadcastJobUpdate(job.brand, {
    id: job.id,
    type: job.type,
    status: 'active',
    brand: job.brand,
    progress: progress
  });
});

jobEmitter.on('job-completed', (job, result) => {
  broadcastJobUpdate(job.brand, {
    id: job.id,
    type: job.type,
    status: 'completed',
    brand: job.brand,
    progress: 100,
    result: result,
    finishedAt: job.finishedAt
  });
});

jobEmitter.on('job-failed', (job, error) => {
  broadcastJobUpdate(job.brand, {
    id: job.id,
    type: job.type,
    status: 'failed',
    brand: job.brand,
    error: error.message,
    failedAt: job.failedAt
  });
});

jobEmitter.on('job-cancelled', (job) => {
  broadcastJobUpdate(job.brand, {
    id: job.id,
    type: job.type,
    status: 'cancelled',
    brand: job.brand,
    cancelledAt: job.cancelledAt
  });
});

jobEmitter.on('job-paused', (job) => {
  broadcastJobUpdate(job.brand, {
    id: job.id,
    type: job.type,
    status: 'paused',
    brand: job.brand,
    progress: job.progress,
    pausedAt: job.pausedAt
  });
});

jobEmitter.on('job-resumed', (job) => {
  broadcastJobUpdate(job.brand, {
    id: job.id,
    type: job.type,
    status: 'active',
    brand: job.brand,
    progress: job.progress,
    resumedAt: job.resumedAt
  });
});

// Get connection stats
router.get('/stats', (req, res) => {
  const stats = {
    totalConnections: connections.size,
    connectionsByBrand: {}
  };

  for (const connection of connections.values()) {
    if (!stats.connectionsByBrand[connection.brand]) {
      stats.connectionsByBrand[connection.brand] = 0;
    }
    stats.connectionsByBrand[connection.brand]++;
  }

  res.json(stats);
});

module.exports = { router, broadcastJobUpdate };
