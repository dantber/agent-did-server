import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { ServerConfig } from './types.js';
import { MemoryAdapter } from './adapters/memory.js';
import { createAuthRoute } from './routes/auth.js';
import { createVerifyRoute } from './routes/verify.js';
import { createAccountRoute } from './routes/account.js';

// Load environment variables
dotenv.config();

/**
 * Create and configure the DID authentication server
 *
 * @param config - Server configuration options
 * @returns Express application
 */
export function createServer(config: Partial<ServerConfig> = {}): express.Application {
  // Default configuration
  const fullConfig: ServerConfig = {
    port: config.port || parseInt(process.env.PORT || '3000', 10),
    jwtSecret: config.jwtSecret || process.env.JWT_SECRET || (() => {
      throw new Error('JWT_SECRET is required');
    })(),
    jwtIssuer: config.jwtIssuer || process.env.JWT_ISSUER || 'did:web:localhost',
    jwtExpiresIn: config.jwtExpiresIn || 900, // 15 minutes
    challengeExpiresIn: config.challengeExpiresIn || 120, // 2 minutes
    audience: config.audience || process.env.AUDIENCE || 'agent-did-auth',
    domain: config.domain || process.env.DOMAIN || 'localhost',
    adapter: config.adapter || new MemoryAdapter(),
    cors: config.cors !== undefined ? config.cors : true,
    corsOrigin: config.corsOrigin || process.env.CORS_ORIGIN || '*',
  };

  const app = express();

  // Security middleware
  app.use(helmet());

  // CORS
  if (fullConfig.cors) {
    app.use(
      cors({
        origin: fullConfig.corsOrigin,
        credentials: true,
      })
    );
  }

  // JSON body parser
  app.use(express.json());

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Mount routes
  app.use(createAuthRoute(fullConfig));
  app.use(createVerifyRoute(fullConfig));
  app.use(createAccountRoute(fullConfig));

  // Cleanup expired challenges periodically (every 5 minutes)
  setInterval(async () => {
    try {
      await fullConfig.adapter.cleanupExpired();
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  }, 5 * 60 * 1000);

  return app;
}

// Export everything for library use
export * from './types.js';
export { MemoryAdapter } from './adapters/memory.js';
// Note: Optional adapters (SQLite, Postgres, Redis) can be imported directly:
// import { SQLiteAdapter } from 'agent-did-server/dist/adapters/sqlite.js';
export * from './middleware/authenticate.js';
export * from './jwt/index.js';
export * from './crypto/index.js';

// Re-export routes for advanced usage
export { createAuthRoute } from './routes/auth.js';
export { createVerifyRoute } from './routes/verify.js';
export { createAccountRoute } from './routes/account.js';
