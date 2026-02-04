/**
 * Basic Example: Standalone DID Authentication Server
 *
 * This example shows the simplest way to run a DID auth server.
 */

import { createServer, MemoryAdapter } from '../src';

// Create server with minimal configuration
const app = createServer({
  jwtSecret: process.env.JWT_SECRET || 'change-this-in-production',
  jwtIssuer: 'did:web:example.com',
  audience: 'my-app',
  domain: 'example.com',
  adapter: new MemoryAdapter(),
});

const port = 3000;

app.listen(port, () => {
  console.log(`
  ✅ DID Authentication Server is running!

  📡 Endpoints:
     POST http://localhost:${port}/auth     - Request challenge
     POST http://localhost:${port}/verify   - Verify signature
     GET  http://localhost:${port}/account  - Protected endpoint (requires JWT)
     GET  http://localhost:${port}/health   - Health check

  🔐 Configuration:
     JWT Issuer: did:web:example.com
     Audience: my-app
     Domain: example.com
     Adapter: In-Memory (data lost on restart)

  💡 Try it:
     1. Request challenge:
        curl -X POST http://localhost:${port}/auth \\
          -H "Content-Type: application/json" \\
          -d '{"did": "did:key:z6Mk..."}'

     2. Sign with agent-did CLI:
        agent-did auth sign \\
          --did "did:key:z6Mk..." \\
          --challenge "NONCE_FROM_STEP_1" \\
          --audience "my-app" \\
          --domain "example.com" \\
          --json

     3. Verify and get JWT:
        curl -X POST http://localhost:${port}/verify \\
          -H "Content-Type: application/json" \\
          -d @signed-auth.json

     4. Access protected endpoint:
        curl http://localhost:${port}/account \\
          -H "Authorization: Bearer YOUR_JWT_HERE"
  `);
});
