import { Router, Request, Response } from 'express';
import {
  didKeyToPublicKey,
  verifySignature,
  base64UrlDecode,
} from '../crypto';
import { createAgentJWT } from '../jwt';
import { ServerConfig } from '../types';

const MAX_PAYLOAD_AGE_SECONDS = 120; // 2 minutes

/**
 * Create /verify route
 *
 * POST /verify
 * Request body: { challengeId, did, kid?, payloadB64, signature, alg }
 * Response: { jwt, expiresAt }
 */
export function createVerifyRoute(config: ServerConfig): Router {
  const router = Router();

  router.post('/verify', async (req: Request, res: Response): Promise<void> => {
    try {
      const { challengeId, did, payloadB64, signature } = req.body;

      // Validate required fields
      if (!challengeId || !did || !payloadB64 || !signature) {
        res.status(400).json({
          error: 'Missing required fields: challengeId, did, payloadB64, signature',
        });
        return;
      }

      if (!did.startsWith('did:key:z')) {
        res.status(400).json({
          error: 'Only did:key DIDs are supported',
        });
        return;
      }

      // Get challenge from database
      const challenge = await config.adapter.getChallenge(challengeId);

      if (!challenge) {
        res.status(404).json({ error: 'Challenge not found' });
        return;
      }

      // Check if challenge is expired
      if (challenge.expiresAt < new Date()) {
        res.status(410).json({ error: 'Challenge has expired' });
        return;
      }

      // Check if challenge has been used
      if (challenge.used) {
        res.status(409).json({ error: 'Challenge has already been used' });
        return;
      }

      // Verify DID matches
      if (challenge.did !== did) {
        res.status(400).json({ error: 'DID does not match challenge' });
        return;
      }

      // Decode and verify payload
      let payload: {
        nonce: string;
        aud: string;
        domain: string;
        iat: number;
        exp: number;
        did: string;
      };

      try {
        const payloadJson = Buffer.from(base64UrlDecode(payloadB64)).toString(
          'utf-8'
        );
        payload = JSON.parse(payloadJson);
      } catch (e) {
        res.status(400).json({ error: 'Invalid payload format' });
        return;
      }

      // Verify payload contents
      if (payload.nonce !== challenge.nonce) {
        res.status(400).json({ error: 'Invalid nonce in payload' });
        return;
      }

      if (payload.did !== did) {
        res.status(400).json({ error: 'DID mismatch in payload' });
        return;
      }

      // Check payload expiration
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp < now) {
        res.status(410).json({ error: 'Payload has expired' });
        return;
      }

      // Check payload is not too far in the future
      if (payload.exp > now + MAX_PAYLOAD_AGE_SECONDS) {
        res.status(400).json({
          error: 'Payload expiration too far in the future',
        });
        return;
      }

      // Verify signature
      let publicKey: Uint8Array;
      try {
        publicKey = didKeyToPublicKey(did);
      } catch (e) {
        res.status(400).json({ error: 'Invalid DID format' });
        return;
      }

      const sigBytes = base64UrlDecode(signature);
      const payloadBytes = base64UrlDecode(payloadB64);

      // Try verifying against decoded bytes first
      let valid = await verifySignature(payloadBytes, sigBytes, publicKey);

      // If that fails, try verifying against UTF-8 encoded string
      // (some implementations sign the base64url string directly)
      if (!valid) {
        const encoder = new TextEncoder();
        valid = await verifySignature(
          encoder.encode(payloadB64),
          sigBytes,
          publicKey
        );
      }

      if (!valid) {
        res.status(401).json({ error: 'Invalid signature' });
        return;
      }

      // Mark challenge as used
      await config.adapter.markChallengeUsed(challengeId);

      // Create JWT
      const jwt = await createAgentJWT(
        did,
        config.jwtSecret,
        config.jwtIssuer,
        config.jwtExpiresIn
      );

      const expiresAt = new Date(Date.now() + config.jwtExpiresIn * 1000);

      res.json({
        jwt,
        expiresAt: expiresAt.toISOString(),
      });
    } catch (error) {
      console.error('Verify error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return router;
}
