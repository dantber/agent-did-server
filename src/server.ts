#!/usr/bin/env node

/**
 * Standalone server entry point
 *
 * This file is used when running the server directly:
 * - npm start
 * - node dist/server.js
 *
 * For library usage, import from index.ts instead
 */

import { createServer } from './index';

const port = parseInt(process.env.PORT || '3000', 10);

const app = createServer();

app.listen(port, () => {
  console.log('');
  console.log('🚀 Agent DID Authentication Server');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`   Status:   Running`);
  console.log(`   Port:     ${port}`);
  console.log(`   Issuer:   ${process.env.JWT_ISSUER || 'did:web:localhost'}`);
  console.log('');
  console.log('📡 Endpoints:');
  console.log(`   POST   http://localhost:${port}/auth`);
  console.log(`   POST   http://localhost:${port}/verify`);
  console.log(`   GET    http://localhost:${port}/account`);
  console.log(`   GET    http://localhost:${port}/health`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\nSIGINT signal received: closing server');
  process.exit(0);
});
