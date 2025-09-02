const MockRedisClient = require('./redis-mock');
require('dotenv').config({ path: 'config.env' });

let client;
let usingMockRedis = false;

// Function to create mock Redis client
function createMockClient() {
  console.log('🔄 Using Mock Redis for development...');
  console.log('💡 To use real Redis, start it with: docker run -d -p 6379:6379 redis:alpine');
  console.log('✅ Mock Redis Client Ready');
  usingMockRedis = true;
  const mockClient = new MockRedisClient();
  mockClient.connect();
  return mockClient;
}

// Try to use real Redis, fall back to mock if not available
async function initializeRedis() {
  // Only use mock if explicitly set
  if (process.env.USE_MOCK_REDIS === 'true') {
    console.log('🔧 Mock Redis explicitly requested');
    return createMockClient();
  }

  try {
    const redis = require('redis');
    let redisClient = null;
    
    try {
      redisClient = redis.createClient({
        socket: {
          host: process.env.REDIS_HOST || 'localhost',
          port: process.env.REDIS_PORT || 6379,
          connectTimeout: 3000,
        },
        password: process.env.REDIS_PASSWORD,
        // Retry strategy for reconnection attempts
        retry_strategy: function(options) {
          if (options.error && options.error.code === 'ECONNREFUSED') {
            console.warn('⚠️  Redis server refused connection, switching to mock');
            return createMockClient();
          }
          if (options.total_retry_time > 5000) {
            console.warn('⚠️  Redis retry time exceeded, switching to mock');
            return createMockClient();
          }
          if (options.attempt > 3) {
            console.warn('⚠️  Redis max retries exceeded, switching to mock');
            return createMockClient();
          }
          // Retry after 1 second
          return 1000;
        }
      });

      // Set up error handler before connecting
      redisClient.on('error', (err) => {
        if (!usingMockRedis) {
          console.warn('⚠️  Redis error occurred:', err.message);
          if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
            console.warn('⚠️  Redis connection failed, switching to mock client');
            client = createMockClient();
          }
        }
      });

      redisClient.on('connect', () => {
        console.log('✅ Connected to Redis');
      });

      redisClient.on('ready', () => {
        console.log('✅ Redis client ready');
      });

      redisClient.on('reconnecting', () => {
        console.log('🔄 Attempting to reconnect to Redis...');
      });

      // Try to connect with timeout
      const connectPromise = redisClient.connect();
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout')), 3000)
      );
      
      await Promise.race([connectPromise, timeoutPromise]);
      console.log('✅ Redis connection established');
      
      // Test the connection with a ping
      await redisClient.ping();
      console.log('✅ Redis ping successful');
      
      return redisClient;
      
    } catch (connectError) {
      console.warn('⚠️  Redis connection failed:', connectError.message);
      if (redisClient) {
        try {
          await redisClient.quit();
        } catch (e) {
          // Ignore quit errors
        }
      }
      return createMockClient();
    }

  } catch (error) {
    console.warn('⚠️  Redis module error:', error.message);
    return createMockClient();
  }
}

// Initialize Redis client
if (!client) {
  console.log('🚀 Initializing Redis client...');
  
  // Try to connect to real Redis first
  initializeRedis().then(redisClient => {
    client = redisClient;
    if (!usingMockRedis) {
      console.log('✅ Successfully connected to real Redis');
    }
  }).catch(error => {
    console.warn('⚠️  Redis initialization failed:', error.message);
    if (!client) {
      console.log('⚠️  Falling back to mock Redis');
      client = createMockClient();
    }
  });
}

module.exports = client;
