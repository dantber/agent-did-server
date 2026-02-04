# Integration Guide

This guide shows how to integrate `agent-did-server` into existing applications.

## Table of Contents

- [Express.js](#expressjs)
- [Next.js](#nextjs)
- [Fastify](#fastify)
- [Existing Auth Systems](#existing-auth-systems)
- [Frontend Integration](#frontend-integration)

---

## Express.js

### Add to Existing Express App

```typescript
import express from 'express';
import {
  createAuthRoute,
  createVerifyRoute,
  authenticate,
  SQLiteAdapter,
} from 'agent-did-server';

const app = express();
app.use(express.json());

// Your existing routes
app.get('/api/public', (req, res) => {
  res.json({ message: 'Public endpoint' });
});

// Configure DID authentication
const didAuthConfig = {
  jwtSecret: process.env.JWT_SECRET!,
  jwtIssuer: process.env.JWT_ISSUER!,
  audience: 'my-app',
  domain: 'example.com',
  adapter: new SQLiteAdapter('./data/challenges.db'),
};

// Add DID auth routes
app.use(createAuthRoute(didAuthConfig));
app.use(createVerifyRoute(didAuthConfig));

// Protect your existing routes
const didAuth = authenticate(didAuthConfig.jwtSecret, didAuthConfig.jwtIssuer);

app.get('/api/protected', didAuth, (req, res) => {
  const { did } = req.auth!;
  res.json({ message: 'Protected data', user: did });
});

app.listen(3000);
```

### Custom Route Prefixes

```typescript
import { Router } from 'express';

// Mount auth routes under /api/auth
const authRouter = Router();
authRouter.use('/auth', createAuthRoute(config));
authRouter.use('/verify', createVerifyRoute(config));

app.use('/api', authRouter);

// Routes:
// POST /api/auth/auth
// POST /api/auth/verify
```

---

## Next.js

### API Routes

Create API routes for authentication:

**`app/api/did-auth/route.ts`:**
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createAuthRoute } from 'agent-did-server';
import { config } from '@/lib/did-config';

// Convert Express route to Next.js API route
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { did } = body;

  // Use the auth logic from agent-did-server
  // (You may need to adapt the Express route to Next.js format)
  // Or use the underlying functions directly
}
```

**Alternative: Use Express in Next.js API Route**

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import express from 'express';
import { createAuthRoute, createVerifyRoute } from 'agent-did-server';
import { config } from '@/lib/did-config';

// Create mini Express app for DID auth
const authApp = express();
authApp.use(express.json());
authApp.use(createAuthRoute(config));
authApp.use(createVerifyRoute(config));

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  authApp(req as any, res as any);
}
```

### Middleware for Protected Routes

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { verifyAgentJWT } from 'agent-did-server';

export async function middleware(request: NextRequest) {
  const token = request.headers.get('authorization')?.split(' ')[1];

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const payload = await verifyAgentJWT(
      token,
      process.env.JWT_SECRET!,
      process.env.JWT_ISSUER!
    );

    // Add DID to request headers for downstream handlers
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-did', payload.sub);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
}

export const config = {
  matcher: ['/api/protected/:path*'],
};
```

---

## Fastify

### Plugin Integration

```typescript
import Fastify from 'fastify';
import { verifyAgentJWT } from 'agent-did-server';

const fastify = Fastify();

// DID auth decorator
fastify.decorateRequest('auth', null);

// Auth preHandler
fastify.addHook('preHandler', async (request, reply) => {
  const routesRequiringAuth = ['/api/protected'];

  if (!routesRequiringAuth.some((route) => request.url.startsWith(route))) {
    return;
  }

  const authHeader = request.headers.authorization;
  if (!authHeader) {
    reply.code(401).send({ error: 'Unauthorized' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = await verifyAgentJWT(
      token,
      process.env.JWT_SECRET!,
      process.env.JWT_ISSUER!
    );

    request.auth = {
      did: payload.sub,
      scope: payload.scope,
      issuer: payload.iss,
      issuedAt: payload.iat,
      expiresAt: payload.exp,
    };
  } catch (error) {
    reply.code(401).send({ error: 'Invalid token' });
  }
});

// Protected route
fastify.get('/api/protected', async (request, reply) => {
  return { message: 'Protected data', user: request.auth.did };
});

fastify.listen({ port: 3000 });
```

---

## Existing Auth Systems

### Dual Authentication

Support both DID auth and your existing auth system:

```typescript
import { authenticate as didAuthenticate } from 'agent-did-server';
import { jwtAuthenticate as existingAuth } from './your-auth';

// Middleware that tries both auth methods
function multiAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Try DID auth first
  didAuthenticate(jwtSecret, jwtIssuer)(req, res, (err) => {
    if (!err && req.auth) {
      // DID auth succeeded
      return next();
    }

    // Try existing auth
    existingAuth(req, res, (err) => {
      if (err) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      next();
    });
  });
}

app.get('/api/data', multiAuth, (req, res) => {
  // Works with both auth methods
  const userId = req.auth?.did || req.user?.id;
  res.json({ data: 'protected', user: userId });
});
```

### Migration Strategy

Gradually migrate from existing auth to DID auth:

```typescript
// Phase 1: Add DID auth alongside existing auth
app.post('/auth/did', createAuthRoute(config));
app.post('/auth/existing', existingAuthHandler);

// Phase 2: Support both in protected routes
app.get('/api/data', multiAuth, handler);

// Phase 3: Deprecate old auth (after migration period)
app.get('/api/data', didAuthenticate(...), handler);
```

---

## Frontend Integration

### React Hook

```typescript
import { useState } from 'react';

interface AuthResult {
  jwt: string;
  expiresAt: string;
}

export function useDIDAuth(apiUrl: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function authenticate(did: string): Promise<AuthResult | null> {
    setLoading(true);
    setError(null);

    try {
      // 1. Request challenge
      const challengeRes = await fetch(`${apiUrl}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ did }),
      });

      if (!challengeRes.ok) {
        throw new Error('Failed to get challenge');
      }

      const { challengeId, nonce, audience, domain } = await challengeRes.json();

      // 2. Sign challenge (using agent-did CLI or your signing implementation)
      // This would typically be done by a wallet or the agent-did CLI
      const signedData = await signChallenge(did, nonce, audience, domain);

      // 3. Verify and get JWT
      const verifyRes = await fetch(`${apiUrl}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeId,
          did,
          payloadB64: signedData.payloadEncoded,
          signature: signedData.signature,
          alg: 'EdDSA',
        }),
      });

      if (!verifyRes.ok) {
        throw new Error('Authentication failed');
      }

      const result = await verifyRes.json();
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { authenticate, loading, error };
}
```

### Axios Interceptor

```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: 'https://api.example.com',
});

// Add JWT to all requests
api.interceptors.request.use((config) => {
  const jwt = localStorage.getItem('did_jwt');
  if (jwt) {
    config.headers.Authorization = `Bearer ${jwt}`;
  }
  return config;
});

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired, clear and redirect to login
      localStorage.removeItem('did_jwt');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

---

## Testing Integration

### Integration Tests

```typescript
import request from 'supertest';
import { createServer, MemoryAdapter } from 'agent-did-server';

describe('DID Auth Integration', () => {
  const app = createServer({
    jwtSecret: 'test-secret',
    jwtIssuer: 'did:web:test.example.com',
    adapter: new MemoryAdapter(),
  });

  it('should authenticate and access protected route', async () => {
    // 1. Get challenge
    const challengeRes = await request(app)
      .post('/auth')
      .send({ did: 'did:key:z6Mk...' });

    expect(challengeRes.status).toBe(200);
    const { challengeId, nonce } = challengeRes.body;

    // 2. Sign challenge (mock signature for testing)
    const signedData = {
      challengeId,
      did: 'did:key:z6Mk...',
      payloadB64: '...',
      signature: '...',
      alg: 'EdDSA',
    };

    // 3. Verify
    const verifyRes = await request(app)
      .post('/verify')
      .send(signedData);

    expect(verifyRes.status).toBe(200);
    const { jwt } = verifyRes.body;

    // 4. Access protected route
    const protectedRes = await request(app)
      .get('/account')
      .set('Authorization', `Bearer ${jwt}`);

    expect(protectedRes.status).toBe(200);
    expect(protectedRes.body).toHaveProperty('did');
  });
});
```

---

## Best Practices

1. **Environment Variables**: Never hardcode secrets
2. **Error Handling**: Provide clear error messages to frontend
3. **Token Storage**: Use httpOnly cookies or secure localStorage
4. **Token Refresh**: Implement refresh token flow for long sessions
5. **Rate Limiting**: Protect auth endpoints from abuse
6. **Logging**: Log authentication events for security monitoring
7. **CORS**: Configure appropriate origins for your frontend

---

## Troubleshooting

### "Invalid signature" errors

- Ensure @noble/ed25519 is properly configured (done automatically by agent-did-server)
- Verify the DID format is correct (`did:key:z6Mk...`)
- Check that the nonce matches between challenge and signed payload

### JWT verification failures

- Confirm JWT_SECRET matches between token creation and verification
- Check JWT_ISSUER matches the expected issuer
- Verify token hasn't expired

### CORS issues

- Set appropriate CORS origins in server config
- Include `credentials: true` if using cookies
- Ensure Authorization header is allowed

---

For more examples, see the [examples/](../examples/) directory.
