/**
 * Example: Server with Custom Protected Routes
 *
 * Shows how to add custom protected routes using the authenticate middleware.
 */

import express from 'express';
import {
  createAuthRoute,
  createVerifyRoute,
  authenticate,
  MemoryAdapter,
  AuthenticatedRequest,
} from '../src';

const config = {
  jwtSecret: process.env.JWT_SECRET || 'change-this-in-production',
  jwtIssuer: 'did:web:example.com',
  jwtExpiresIn: 900, // 15 minutes
  challengeExpiresIn: 120, // 2 minutes
  audience: 'my-app',
  domain: 'example.com',
  adapter: new MemoryAdapter(),
};

const app = express();
app.use(express.json());

// Add DID authentication routes
app.use(createAuthRoute(config));
app.use(createVerifyRoute(config));

// Create auth middleware
const auth = authenticate(config.jwtSecret, config.jwtIssuer);

// Custom protected routes
app.get('/api/user/profile', auth, (req: AuthenticatedRequest, res) => {
  const { did, scope } = req.auth!;

  res.json({
    did,
    scope,
    name: 'Agent Name',
    createdAt: '2024-01-15T10:30:00Z',
  });
});

app.get('/api/user/permissions', auth, (req: AuthenticatedRequest, res) => {
  const { did } = req.auth!;

  res.json({
    did,
    permissions: ['read', 'write', 'delete'],
    roles: ['agent', 'admin'],
  });
});

app.post('/api/actions/execute', auth, (req: AuthenticatedRequest, res) => {
  const { did } = req.auth!;
  const { action, params } = req.body;

  console.log(`Agent ${did} executing action: ${action}`);

  res.json({
    success: true,
    action,
    params,
    executedBy: did,
    executedAt: new Date().toISOString(),
  });
});

// Optional: Different auth for admin routes
app.get('/api/admin/stats', auth, (req: AuthenticatedRequest, res) => {
  const { did } = req.auth!;

  // You could add additional authorization checks here
  // e.g., check if the DID has admin permissions in your database

  res.json({
    totalUsers: 100,
    activeUsers: 75,
    requests24h: 1234,
    requestedBy: did,
  });
});

const port = 3000;

app.listen(port, () => {
  console.log(`
  ✅ Custom Routes Server is running on port ${port}

  📡 Auth Endpoints:
     POST http://localhost:${port}/auth
     POST http://localhost:${port}/verify

  🔒 Protected Endpoints:
     GET  http://localhost:${port}/api/user/profile
     GET  http://localhost:${port}/api/user/permissions
     POST http://localhost:${port}/api/actions/execute
     GET  http://localhost:${port}/api/admin/stats

  💡 All protected endpoints require:
     Authorization: Bearer <jwt>
  `);
});
