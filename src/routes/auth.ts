import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { generateNonce } from '../crypto';
import { ServerConfig } from '../types';

/**
 * Create /auth route
 *
 * POST /auth
 * Request body: { did: string }
 * Response: { challengeId, nonce, expiresAt, audience, domain }
 */
export function createAuthRoute(config: ServerConfig): Router {
  const router = Router();

  router.post('/auth', async (req: Request, res: Response): Promise<void> => {
    try {
      const { did } = req.body;

      // Validate DID
      if (!did || typeof did !== 'string') {
        res.status(400).json({ error: 'Missing or invalid DID' });
        return;
      }

      if (!did.startsWith('did:key:z')) {
        res.status(400).json({
          error: 'Only did:key DIDs are supported',
        });
        return;
      }

      // Generate challenge
      const challengeId = randomUUID();
      const nonce = generateNonce();
      const createdAt = new Date();
      const expiresAt = new Date(Date.now() + config.challengeExpiresIn * 1000);

      // Store challenge
      await config.adapter.createChallenge({
        id: challengeId,
        did,
        nonce,
        expiresAt,
        used: false,
        createdAt,
      });

      res.json({
        challengeId,
        nonce,
        expiresAt: expiresAt.toISOString(),
        audience: config.audience,
        domain: config.domain,
      });
    } catch (error) {
      console.error('Auth error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return router;
}
