const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config({ path: 'config.env' });

const logger = require('./config/logger');
const jobsRouter = require('./routes/jobs-simple');
const { router: sseRouter } = require('./routes/sse-simple');

const app = express();
const PORT = process.env.PORT || 3001;

console.log('🚀 Starting AI Job Queue Demo Server (No Redis Required)...');

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for SSE
}));

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    mode: 'demo',
    message: 'AI Job Queue Demo Server (No Redis Required)',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
app.use('/api/jobs', jobsRouter);
app.use('/api/sse', sseRouter);

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Start server
app.listen(PORT, () => {
  console.log('✅ Demo server running successfully!');
  logger.info(`Demo server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📱 Frontend: http://localhost:3000`);
  console.log(`🔧 Backend: http://localhost:${PORT}`);
  console.log(`❤️  Health: http://localhost:${PORT}/health`);
  console.log('');
  // console.log('🎉 No Redis required - using in-memory job simulation!');
});

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Shutting down demo server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Shutting down demo server...');
  process.exit(0);
});

module.exports = app;
