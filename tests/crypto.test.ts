import { describe, it, expect } from '@jest/globals';
import {
  didKeyToPublicKey,
  verifySignature,
  base64UrlEncode,
  base64UrlDecode,
  generateNonce,
} from '../src/crypto/index';
import * as ed25519 from '@noble/ed25519';
import { createHash } from 'crypto';

// Configure ed25519
ed25519.etc.sha512Sync = (...m) =>
  createHash('sha512').update(Buffer.concat(m)).digest();

describe('Crypto Functions', () => {
  describe('base64UrlEncode / base64UrlDecode', () => {
    it('should encode and decode correctly', () => {
      const data = new Uint8Array([1, 2, 3, 4, 5]);
      const encoded = base64UrlEncode(data);
      const decoded = base64UrlDecode(encoded);

      expect(decoded).toEqual(data);
    });

    it('should handle URL-safe characters', () => {
      const data = new Uint8Array([255, 254, 253]);
      const encoded = base64UrlEncode(data);

      expect(encoded).not.toContain('+');
      expect(encoded).not.toContain('/');
      expect(encoded).not.toContain('=');
    });

    it('should decode with padding', () => {
      const encoded = 'AQIDBA'; // No padding
      const decoded = base64UrlDecode(encoded);

      expect(decoded).toBeInstanceOf(Uint8Array);
      expect(decoded.length).toBeGreaterThan(0);
    });
  });

  describe('generateNonce', () => {
    it('should generate a nonce of default length', () => {
      const nonce = generateNonce();

      expect(typeof nonce).toBe('string');
      expect(nonce.length).toBeGreaterThan(0);
    });

    it('should generate different nonces', () => {
      const nonce1 = generateNonce();
      const nonce2 = generateNonce();

      expect(nonce1).not.toBe(nonce2);
    });

    it('should generate nonce of specified length', () => {
      const nonce = generateNonce(16);
      const decoded = base64UrlDecode(nonce);

      expect(decoded.length).toBe(16);
    });
  });

  describe('didKeyToPublicKey', () => {
    it('should extract public key from valid DID', () => {
      const did = 'did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK';
      const publicKey = didKeyToPublicKey(did);

      expect(publicKey).toBeInstanceOf(Uint8Array);
      expect(publicKey.length).toBe(32);
    });

    it('should throw error for invalid DID format', () => {
      expect(() => didKeyToPublicKey('invalid-did')).toThrow(
        'Only did:key DIDs are supported'
      );
    });

    it('should throw error for non-z prefix', () => {
      expect(() => didKeyToPublicKey('did:key:abc123')).toThrow();
    });
  });

  describe('verifySignature', () => {
    it('should verify valid signature', async () => {
      // Generate a key pair for testing
      const privateKey = ed25519.utils.randomPrivateKey();
      const publicKey = await ed25519.getPublicKey(privateKey);

      const message = new TextEncoder().encode('test message');
      const signature = await ed25519.sign(message, privateKey);

      const isValid = await verifySignature(message, signature, publicKey);
      expect(isValid).toBe(true);
    });

    it('should reject invalid signature', async () => {
      const privateKey = ed25519.utils.randomPrivateKey();
      const publicKey = await ed25519.getPublicKey(privateKey);

      const message = new TextEncoder().encode('test message');
      const wrongMessage = new TextEncoder().encode('wrong message');
      const signature = await ed25519.sign(message, privateKey);

      const isValid = await verifySignature(wrongMessage, signature, publicKey);
      expect(isValid).toBe(false);
    });

    it('should reject signature with wrong public key', async () => {
      const privateKey1 = ed25519.utils.randomPrivateKey();
      const privateKey2 = ed25519.utils.randomPrivateKey();
      const publicKey2 = await ed25519.getPublicKey(privateKey2);

      const message = new TextEncoder().encode('test message');
      const signature = await ed25519.sign(message, privateKey1);

      const isValid = await verifySignature(message, signature, publicKey2);
      expect(isValid).toBe(false);
    });
  });
});
