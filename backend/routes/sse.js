const express = require('express');
const { queues } = require('../queues/jobQueue');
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

// Set up queue event listeners for real-time updates
Object.entries(queues).forEach(([jobType, queue]) => {
  // Job added
  queue.on('added', (job) => {
    if (job.data.brand) {
      broadcastJobUpdate(job.data.brand, {
        id: job.id,
        type: jobType,
        status: 'waiting',
        brand: job.data.brand,
        createdAt: job.timestamp,
        progress: 0
      });
    }
  });

  // Job started
  queue.on('active', (job) => {
    if (job.data.brand) {
      broadcastJobUpdate(job.data.brand, {
        id: job.id,
        type: jobType,
        status: 'active',
        brand: job.data.brand,
        progress: job.progress || 0
      });
    }
  });

  // Job progress
  queue.on('progress', (job, progress) => {
    if (job.data.brand) {
      broadcastJobUpdate(job.data.brand, {
        id: job.id,
        type: jobType,
        status: 'active',
        brand: job.data.brand,
        progress: progress
      });
    }
  });

  // Job completed
  queue.on('completed', (job, result) => {
    if (job.data.brand) {
      broadcastJobUpdate(job.data.brand, {
        id: job.id,
        type: jobType,
        status: 'completed',
        brand: job.data.brand,
        progress: 100,
        result: result,
        finishedAt: new Date().toISOString()
      });
    }
  });

  // Job failed
  queue.on('failed', (job, err) => {
    if (job.data.brand) {
      broadcastJobUpdate(job.data.brand, {
        id: job.id,
        type: jobType,
        status: 'failed',
        brand: job.data.brand,
        error: err.message,
        failedAt: new Date().toISOString()
      });
    }
  });

  // Job removed (cancelled)
  queue.on('removed', (job) => {
    if (job.data.brand) {
      broadcastJobUpdate(job.data.brand, {
        id: job.id,
        type: jobType,
        status: 'cancelled',
        brand: job.data.brand,
        cancelledAt: new Date().toISOString()
      });
    }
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
