import request from 'supertest';
import { createServer } from '../src/index.js';
import { MemoryAdapter } from '../src/adapters/memory.js';

describe('Authentication Flow', () => {
  const app = createServer({
    jwtSecret: 'test-secret-key',
    jwtIssuer: 'did:web:test.example.com',
    audience: 'test-audience',
    domain: 'test.example.com',
    adapter: new MemoryAdapter(),
    cors: false, // Disable CORS for testing
  });

  const testDid = 'did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK';

  describe('POST /auth', () => {
    it('should generate a challenge for valid DID', async () => {
      const response = await request(app)
        .post('/auth')
        .send({ did: testDid })
        .expect(200);

      expect(response.body).toHaveProperty('challengeId');
      expect(response.body).toHaveProperty('nonce');
      expect(response.body).toHaveProperty('expiresAt');
      expect(response.body).toHaveProperty('audience', 'test-audience');
      expect(response.body).toHaveProperty('domain', 'test.example.com');
    });

    it('should reject missing DID', async () => {
      const response = await request(app)
        .post('/auth')
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Missing or invalid DID');
    });

    it('should reject invalid DID format', async () => {
      const response = await request(app)
        .post('/auth')
        .send({ did: 'invalid-did' })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Only did:key DIDs are supported');
    });
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('GET /account (protected)', () => {
    it('should reject requests without JWT', async () => {
      const response = await request(app)
        .get('/account')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Authorization');
    });

    it('should reject requests with invalid JWT', async () => {
      const response = await request(app)
        .get('/account')
        .set('Authorization', 'Bearer invalid-jwt-token')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('JWT verification failed');
    });
  });
});
