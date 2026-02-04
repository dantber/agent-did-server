import { Router, Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { authenticate } from '../middleware/authenticate';
import { ServerConfig } from '../types';

/**
 * Create /account route (protected endpoint example)
 *
 * GET /account
 * Headers: Authorization: Bearer <jwt>
 * Response: { did, scope, issuer, authenticated, issuedAt, expiresAt }
 */
export function createAccountRoute(config: ServerConfig): Router {
  const router = Router();

  router.get(
    '/account',
    authenticate(config.jwtSecret, config.jwtIssuer),
    (req: AuthenticatedRequest, res: Response): void => {
      // req.auth is populated by authenticate middleware
      const auth = req.auth!;

      res.json({
        did: auth.did,
        scope: auth.scope,
        issuer: auth.issuer,
        authenticated: true,
        issuedAt: auth.issuedAt,
        expiresAt: auth.expiresAt,
      });
    }
  );

  return router;
}
