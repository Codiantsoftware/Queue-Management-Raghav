const fs = require('fs');
const path = require('path');

// Mock Redis client for development when Redis is not available
class MockRedisClient {
  constructor() {
    this.data = new Map();
    this.connected = false;
    this.subscribers = new Map();
    // Use a shared file for cross-process communication (cancellation flags)
    this.sharedDataFile = path.join(__dirname, '../../.mock-redis-shared.json');
    this.loadSharedData();
  }

  async connect() {
    console.log('Using Mock Redis Client (Redis not available)');
    this.connected = true;
    return Promise.resolve();
  }

  async disconnect() {
    this.connected = false;
    return Promise.resolve();
  }

  loadSharedData() {
    try {
      if (fs.existsSync(this.sharedDataFile)) {
        const data = JSON.parse(fs.readFileSync(this.sharedDataFile, 'utf8'));
        Object.entries(data).forEach(([key, value]) => {
          this.data.set(key, value);
        });
      }
    } catch (error) {
      // Ignore file read errors
    }
  }

  saveSharedData() {
    try {
      const data = Object.fromEntries(this.data);
      fs.writeFileSync(this.sharedDataFile, JSON.stringify(data, null, 2));
    } catch (error) {
      // Ignore file write errors
    }
  }

  async set(key, value) {
    this.data.set(key, value);
    // For cancellation flags, save to shared file for cross-process communication
    if (key.includes(':cancelled')) {
      this.saveSharedData();
    }
    return 'OK';
  }

  async get(key) {
    // For cancellation flags, reload from shared file for cross-process communication
    if (key.includes(':cancelled')) {
      this.loadSharedData();
    }
    return this.data.get(key) || null;
  }

  async del(key) {
    const deleted = this.data.delete(key);
    // For cancellation flags, save to shared file for cross-process communication
    if (key.includes(':cancelled')) {
      this.saveSharedData();
    }
    return deleted ? 1 : 0;
  }

  async exists(key) {
    return this.data.has(key) ? 1 : 0;
  }

  async keys(pattern) {
    const keys = Array.from(this.data.keys());
    if (pattern === '*') return keys;
    
    // Simple pattern matching
    const regex = new RegExp(pattern.replace('*', '.*'));
    return keys.filter(key => regex.test(key));
  }

  async flushAll() {
    this.data.clear();
    return 'OK';
  }

  async publish(channel, message) {
    const subscribers = this.subscribers.get(channel) || [];
    subscribers.forEach(callback => {
      try {
        callback(message, channel);
      } catch (error) {
        console.error('Mock Redis publish error:', error);
      }
    });
    return subscribers.length;
  }

  async subscribe(channel, callback) {
    if (!this.subscribers.has(channel)) {
      this.subscribers.set(channel, []);
    }
    this.subscribers.get(channel).push(callback);
  }

  async unsubscribe(channel, callback) {
    const subscribers = this.subscribers.get(channel) || [];
    const index = subscribers.indexOf(callback);
    if (index > -1) {
      subscribers.splice(index, 1);
    }
  }

  // BullMQ specific methods
  async eval(script, numKeys, ...args) {
    // Mock implementation for BullMQ scripts
    return 'OK';
  }

  async multi() {
    return {
      exec: async () => [[null, 'OK']],
      set: () => this,
      get: () => this,
      del: () => this,
      zadd: () => this,
      zrem: () => this,
      zrange: () => this,
      hset: () => this,
      hget: () => this,
      hdel: () => this,
      lpush: () => this,
      rpop: () => this,
      llen: () => this,
    };
  }

  // Additional Redis methods that BullMQ might use
  async zadd(key, score, member) {
    return 1;
  }

  async zrem(key, member) {
    return 1;
  }

  async zrange(key, start, stop) {
    return [];
  }

  async zrangebyscore(key, min, max) {
    return [];
  }

  async zcard(key) {
    return 0;
  }

  async hset(key, field, value) {
    const hash = this.data.get(key) || {};
    hash[field] = value;
    this.data.set(key, hash);
    return 1;
  }

  async hget(key, field) {
    const hash = this.data.get(key);
    return hash ? hash[field] : null;
  }

  async hgetall(key) {
    return this.data.get(key) || {};
  }

  async hdel(key, field) {
    const hash = this.data.get(key);
    if (hash && hash[field]) {
      delete hash[field];
      return 1;
    }
    return 0;
  }

  async lpush(key, ...values) {
    const list = this.data.get(key) || [];
    list.unshift(...values);
    this.data.set(key, list);
    return list.length;
  }

  async rpop(key) {
    const list = this.data.get(key);
    return list && list.length > 0 ? list.pop() : null;
  }

  async llen(key) {
    const list = this.data.get(key);
    return list ? list.length : 0;
  }

  async brpop(key, timeout) {
    return null; // Mock implementation
  }

  async blpop(key, timeout) {
    return null; // Mock implementation
  }

  get isOpen() {
    return this.connected;
  }

  get isReady() {
    return this.connected;
  }

  on(event, callback) {
    // Mock event handlers
    if (event === 'connect') {
      setTimeout(callback, 100);
    }
  }
}

module.exports = MockRedisClient;
