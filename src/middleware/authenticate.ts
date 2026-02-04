import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
import { verifyAgentJWT, extractBearerToken } from '../jwt';

/**
 * Express middleware to authenticate requests using JWT
 *
 * Usage:
 * ```typescript
 * import { authenticate } from './middleware/authenticate';
 *
 * // Protect a route
 * app.get('/protected', authenticate(jwtSecret, jwtIssuer), (req, res) => {
 *   const { did } = req.auth!;
 *   res.json({ message: `Hello, ${did}` });
 * });
 * ```
 *
 * @param secret - JWT signing secret
 * @param issuer - Expected JWT issuer
 * @returns Express middleware function
 */
export function authenticate(secret: string, issuer: string) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // Extract JWT from Authorization header
      const token = extractBearerToken(req.headers.authorization);

      if (!token) {
        res.status(401).json({
          error: 'Missing or invalid Authorization header',
        });
        return;
      }

      // Verify and decode JWT
      const payload = await verifyAgentJWT(token, secret, issuer);

      // Attach auth info to request
      req.auth = {
        did: payload.sub,
        scope: payload.scope,
        issuer: payload.iss,
        issuedAt: payload.iat,
        expiresAt: payload.exp,
      };

      next();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.status(401).json({
        error: `JWT verification failed: ${message}`,
      });
    }
  };
}
