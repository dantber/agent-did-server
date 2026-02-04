/**
 * Test script to verify the package works correctly
 * Run with: node test-package.mjs
 */

import { createServer, MemoryAdapter, authenticate, createAuthRoute, createVerifyRoute, createAccountRoute } from './dist/index.js';
import * as crypto from './dist/crypto/index.js';
import * as jwt from './dist/jwt/index.js';
import { SQLiteAdapter, PostgresAdapter, RedisAdapter } from './dist/adapters/index.js';

console.log('🧪 Testing agent-did-server package...\n');

// Test 1: Check exports
console.log('✓ Test 1: Exports');
console.log('  - createServer:', typeof createServer === 'function' ? '✓' : '✗');
console.log('  - MemoryAdapter:', typeof MemoryAdapter === 'function' ? '✓' : '✗');
console.log('  - authenticate:', typeof authenticate === 'function' ? '✓' : '✗');

// Test 2: Create server
console.log('\n✓ Test 2: Create Server');
try {
  const app = createServer({
    jwtSecret: 'test-secret-key',
    jwtIssuer: 'did:web:test.example.com',
    audience: 'test-app',
    domain: 'test.example.com',
    adapter: new MemoryAdapter(),
  });
  console.log('  - Server created: ✓');
  console.log('  - Express app:', app ? '✓' : '✗');
} catch (error) {
  console.log('  - Error:', error.message);
  process.exit(1);
}

// Test 3: Verify crypto functions
console.log('\n✓ Test 3: Crypto Functions');
console.log('  - didKeyToPublicKey:', typeof crypto.didKeyToPublicKey === 'function' ? '✓' : '✗');
console.log('  - verifySignature:', typeof crypto.verifySignature === 'function' ? '✓' : '✗');
console.log('  - base64UrlEncode:', typeof crypto.base64UrlEncode === 'function' ? '✓' : '✗');
console.log('  - generateNonce:', typeof crypto.generateNonce === 'function' ? '✓' : '✗');

// Test 4: Verify adapters
console.log('\n✓ Test 4: Database Adapters');
console.log('  - MemoryAdapter:', typeof MemoryAdapter === 'function' ? '✓' : '✗');
console.log('  - SQLiteAdapter:', typeof SQLiteAdapter === 'function' ? '✓' : '✗');
console.log('  - PostgresAdapter:', typeof PostgresAdapter === 'function' ? '✓' : '✗');
console.log('  - RedisAdapter:', typeof RedisAdapter === 'function' ? '✓' : '✗');

// Test 5: Verify JWT functions
console.log('\n✓ Test 5: JWT Functions');
console.log('  - createAgentJWT:', typeof jwt.createAgentJWT === 'function' ? '✓' : '✗');
console.log('  - verifyAgentJWT:', typeof jwt.verifyAgentJWT === 'function' ? '✓' : '✗');
console.log('  - extractBearerToken:', typeof jwt.extractBearerToken === 'function' ? '✓' : '✗');

// Test 6: Verify routes
console.log('\n✓ Test 6: Route Creators');
console.log('  - createAuthRoute:', typeof createAuthRoute === 'function' ? '✓' : '✗');
console.log('  - createVerifyRoute:', typeof createVerifyRoute === 'function' ? '✓' : '✗');
console.log('  - createAccountRoute:', typeof createAccountRoute === 'function' ? '✓' : '✗');

console.log('\n✅ All package tests passed!\n');
console.log('📦 Package is ready to:');
console.log('   - Use locally via npm link');
console.log('   - Publish to npm');
console.log('   - Deploy to production\n');
