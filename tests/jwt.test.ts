import { describe, it, expect } from '@jest/globals';
import {
  createAgentJWT,
  verifyAgentJWT,
  extractBearerToken,
} from '../src/jwt/index';

describe('JWT Functions', () => {
  const testSecret = 'test-secret-key';
  const testIssuer = 'did:web:test.example.com';
  const testDid = 'did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK';

  describe('createAgentJWT', () => {
    it('should create a valid JWT', async () => {
      const jwt = await createAgentJWT(testDid, testSecret, testIssuer);

      expect(typeof jwt).toBe('string');
      expect(jwt.split('.')).toHaveLength(3); // header.payload.signature
    });

    it('should include correct claims', async () => {
      const jwt = await createAgentJWT(testDid, testSecret, testIssuer, 900);
      const payload = await verifyAgentJWT(jwt, testSecret, testIssuer);

      expect(payload.sub).toBe(testDid);
      expect(payload.iss).toBe(testIssuer);
      expect(payload.scope).toBe('agent:auth');
      expect(payload.iat).toBeDefined();
      expect(payload.exp).toBeDefined();
      expect(payload.exp).toBeGreaterThan(payload.iat);
    });

    it('should respect expiration time', async () => {
      const expiresIn = 10; // 10 seconds
      const jwt = await createAgentJWT(testDid, testSecret, testIssuer, expiresIn);
      const payload = await verifyAgentJWT(jwt, testSecret, testIssuer);

      expect(payload.exp - payload.iat).toBe(expiresIn);
    });
  });

  describe('verifyAgentJWT', () => {
    it('should verify valid JWT', async () => {
      const jwt = await createAgentJWT(testDid, testSecret, testIssuer);
      const payload = await verifyAgentJWT(jwt, testSecret, testIssuer);

      expect(payload.sub).toBe(testDid);
    });

    it('should reject JWT with wrong secret', async () => {
      const jwt = await createAgentJWT(testDid, testSecret, testIssuer);

      await expect(
        verifyAgentJWT(jwt, 'wrong-secret', testIssuer)
      ).rejects.toThrow();
    });

    it('should reject JWT with wrong issuer', async () => {
      const jwt = await createAgentJWT(testDid, testSecret, testIssuer);

      await expect(
        verifyAgentJWT(jwt, testSecret, 'did:web:wrong.example.com')
      ).rejects.toThrow();
    });

    it('should reject malformed JWT', async () => {
      await expect(
        verifyAgentJWT('invalid.jwt.token', testSecret, testIssuer)
      ).rejects.toThrow();
    });
  });

  describe('extractBearerToken', () => {
    it('should extract token from valid Bearer header', () => {
      const token = 'eyJhbGciOiJIUzI1NiJ9.test.signature';
      const authHeader = `Bearer ${token}`;

      const extracted = extractBearerToken(authHeader);
      expect(extracted).toBe(token);
    });

    it('should return null for missing header', () => {
      const extracted = extractBearerToken(undefined);
      expect(extracted).toBeNull();
    });

    it('should return null for invalid format', () => {
      const extracted = extractBearerToken('InvalidFormat token');
      expect(extracted).toBeNull();
    });

    it('should return null for missing token', () => {
      const extracted = extractBearerToken('Bearer');
      expect(extracted).toBeNull();
    });
  });
});
