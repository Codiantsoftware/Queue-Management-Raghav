const request = require('supertest');
const app = require('../server');

describe('API Endpoints', () => {
  describe('GET /health', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
    });
  });

  describe('POST /api/jobs', () => {
    it('should create a new job', async () => {
      const jobData = {
        type: 'text-generation',
        brand: 'Brand1',
        payload: {
          prompt: 'Test prompt',
          model: 'gpt-3.5-turbo'
        },
        priority: 5
      };

      const response = await request(app)
        .post('/api/jobs')
        .send(jobData)
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('jobId');
      expect(response.body.data).toHaveProperty('type', 'text-generation');
      expect(response.body.data).toHaveProperty('brand', 'Brand1');
    });

    it('should validate job creation data', async () => {
      const invalidJobData = {
        type: 'invalid-type',
        brand: 'InvalidBrand',
        payload: {}
      };

      await request(app)
        .post('/api/jobs')
        .send(invalidJobData)
        .expect(400);
    });
  });

  describe('GET /api/jobs/brand/:brand', () => {
    it('should get jobs by brand', async () => {
      const response = await request(app)
        .get('/api/jobs/brand/Brand1')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toBeInstanceOf(Array);
    });

    it('should validate brand parameter', async () => {
      await request(app)
        .get('/api/jobs/brand/InvalidBrand')
        .expect(400);
    });
  });
});
