import { describe, it, expect, beforeEach } from '@jest/globals';
import { MemoryAdapter } from '../src/adapters/memory';
import { Challenge } from '../src/types';

describe('MemoryAdapter', () => {
  let adapter: MemoryAdapter;

  beforeEach(() => {
    adapter = new MemoryAdapter();
  });

  const createTestChallenge = (id: string = 'test-id'): Challenge => ({
    id,
    did: 'did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK',
    nonce: 'test-nonce-' + id,
    expiresAt: new Date(Date.now() + 120000), // 2 minutes from now
    used: false,
    createdAt: new Date(),
  });

  describe('createChallenge', () => {
    it('should store a challenge', async () => {
      const challenge = createTestChallenge();
      await adapter.createChallenge(challenge);

      const retrieved = await adapter.getChallenge(challenge.id);
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(challenge.id);
    });

    it('should store multiple challenges', async () => {
      const challenge1 = createTestChallenge('id1');
      const challenge2 = createTestChallenge('id2');

      await adapter.createChallenge(challenge1);
      await adapter.createChallenge(challenge2);

      const retrieved1 = await adapter.getChallenge('id1');
      const retrieved2 = await adapter.getChallenge('id2');

      expect(retrieved1?.id).toBe('id1');
      expect(retrieved2?.id).toBe('id2');
    });
  });

  describe('getChallenge', () => {
    it('should retrieve stored challenge', async () => {
      const challenge = createTestChallenge();
      await adapter.createChallenge(challenge);

      const retrieved = await adapter.getChallenge(challenge.id);

      expect(retrieved).toEqual(challenge);
    });

    it('should return null for non-existent challenge', async () => {
      const retrieved = await adapter.getChallenge('non-existent');
      expect(retrieved).toBeNull();
    });

    it('should preserve challenge properties', async () => {
      const challenge = createTestChallenge();
      await adapter.createChallenge(challenge);

      const retrieved = await adapter.getChallenge(challenge.id);

      expect(retrieved?.did).toBe(challenge.did);
      expect(retrieved?.nonce).toBe(challenge.nonce);
      expect(retrieved?.used).toBe(challenge.used);
      expect(retrieved?.expiresAt).toEqual(challenge.expiresAt);
      expect(retrieved?.createdAt).toEqual(challenge.createdAt);
    });
  });

  describe('markChallengeUsed', () => {
    it('should mark challenge as used', async () => {
      const challenge = createTestChallenge();
      await adapter.createChallenge(challenge);

      await adapter.markChallengeUsed(challenge.id);

      const retrieved = await adapter.getChallenge(challenge.id);
      expect(retrieved?.used).toBe(true);
    });

    it('should not affect other challenges', async () => {
      const challenge1 = createTestChallenge('id1');
      const challenge2 = createTestChallenge('id2');

      await adapter.createChallenge(challenge1);
      await adapter.createChallenge(challenge2);

      await adapter.markChallengeUsed('id1');

      const retrieved1 = await adapter.getChallenge('id1');
      const retrieved2 = await adapter.getChallenge('id2');

      expect(retrieved1?.used).toBe(true);
      expect(retrieved2?.used).toBe(false);
    });

    it('should handle marking non-existent challenge', async () => {
      // Should not throw
      await expect(
        adapter.markChallengeUsed('non-existent')
      ).resolves.not.toThrow();
    });
  });

  describe('cleanupExpired', () => {
    it('should remove expired challenges', async () => {
      const expiredChallenge = createTestChallenge('expired');
      expiredChallenge.expiresAt = new Date(Date.now() - 1000); // 1 second ago

      const validChallenge = createTestChallenge('valid');

      await adapter.createChallenge(expiredChallenge);
      await adapter.createChallenge(validChallenge);

      await adapter.cleanupExpired();

      const retrievedExpired = await adapter.getChallenge('expired');
      const retrievedValid = await adapter.getChallenge('valid');

      expect(retrievedExpired).toBeNull();
      expect(retrievedValid).toBeDefined();
    });

    it('should remove multiple expired challenges', async () => {
      const expired1 = createTestChallenge('exp1');
      expired1.expiresAt = new Date(Date.now() - 1000);

      const expired2 = createTestChallenge('exp2');
      expired2.expiresAt = new Date(Date.now() - 2000);

      const valid = createTestChallenge('valid');

      await adapter.createChallenge(expired1);
      await adapter.createChallenge(expired2);
      await adapter.createChallenge(valid);

      await adapter.cleanupExpired();

      expect(await adapter.getChallenge('exp1')).toBeNull();
      expect(await adapter.getChallenge('exp2')).toBeNull();
      expect(await adapter.getChallenge('valid')).toBeDefined();
    });

    it('should handle empty storage', async () => {
      await expect(adapter.cleanupExpired()).resolves.not.toThrow();
    });
  });
});
