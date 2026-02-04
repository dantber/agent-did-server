import * as ed25519 from '@noble/ed25519';
import { base58btc } from 'multiformats/bases/base58';
import { createHash, randomBytes } from 'crypto';

/**
 * CRITICAL: Configure sha512 for @noble/ed25519
 * Without this, signature verification will fail with "hashes.sha512 not set"
 *
 * Note: @noble/ed25519 v2.x uses `etc.sha512Sync` while v3.x uses `hashes.sha512`
 * This example uses v2.x for compatibility
 */
ed25519.etc.sha512Sync = (...m) =>
  createHash('sha512').update(Buffer.concat(m)).digest();

/**
 * Extract public key from a did:key DID
 *
 * Format: did:key:z6Mk... where z6Mk is base58btc encoded with multicodec prefix
 *
 * @param did - The DID to extract the public key from
 * @returns The 32-byte Ed25519 public key
 * @throws Error if DID format is invalid
 */
export function didKeyToPublicKey(did: string): Uint8Array {
  if (!did.startsWith('did:key:z')) {
    throw new Error('Only did:key DIDs are supported');
  }

  // Extract the base58btc encoded part after 'did:key:'
  const encoded = did.slice(8);

  // Decode from base58btc
  const decoded = base58btc.decode(encoded);

  // Remove the multicodec prefix (0xed01 for Ed25519)
  // The prefix is 2 bytes: 0xed (Ed25519 codec) + 0x01 (varint length)
  const publicKey = decoded.slice(2);

  if (publicKey.length !== 32) {
    throw new Error(`Invalid public key length: ${publicKey.length}, expected 32`);
  }

  return publicKey;
}

/**
 * Verify an Ed25519 signature
 *
 * @param message - The message that was signed
 * @param signature - The signature to verify
 * @param publicKey - The public key to verify against
 * @returns True if signature is valid
 */
export async function verifySignature(
  message: Uint8Array,
  signature: Uint8Array,
  publicKey: Uint8Array
): Promise<boolean> {
  try {
    return await ed25519.verify(signature, message, publicKey);
  } catch (e) {
    console.error('Signature verification error:', e);
    return false;
  }
}

/**
 * Decode base64url to Uint8Array
 *
 * @param str - Base64url encoded string
 * @returns Decoded bytes
 */
export function base64UrlDecode(str: string): Uint8Array {
  // Add padding if needed
  const padding = 4 - (str.length % 4);
  if (padding !== 4) {
    str += '='.repeat(padding);
  }

  // Replace URL-safe characters
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');

  return new Uint8Array(Buffer.from(base64, 'base64'));
}

/**
 * Encode Uint8Array to base64url
 *
 * @param data - Bytes to encode
 * @returns Base64url encoded string
 */
export function base64UrlEncode(data: Uint8Array): string {
  const base64 = Buffer.from(data).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Generate a secure random nonce
 *
 * @param length - Length in bytes (default: 32)
 * @returns Base64url encoded nonce
 */
export function generateNonce(length: number = 32): string {
  return base64UrlEncode(randomBytes(length));
}
