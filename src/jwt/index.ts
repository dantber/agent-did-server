import { SignJWT, jwtVerify } from 'jose';
import { JWTPayload } from '../types';

/**
 * Create a JWT for an authenticated agent
 *
 * @param did - The agent's DID
 * @param secret - JWT signing secret
 * @param issuer - JWT issuer identifier
 * @param expiresIn - Expiration time in seconds
 * @returns Signed JWT string
 */
export async function createAgentJWT(
  did: string,
  secret: string,
  issuer: string,
  expiresIn: number = 900 // 15 minutes default
): Promise<string> {
  const secretKey = new TextEncoder().encode(secret);

  const jwt = await new SignJWT({
    scope: 'agent:auth',
    sub: did,
    iss: issuer,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${expiresIn}s`)
    .sign(secretKey);

  return jwt;
}

/**
 * Verify and decode a JWT
 *
 * @param token - JWT to verify
 * @param secret - JWT signing secret
 * @param issuer - Expected issuer
 * @returns Decoded JWT payload
 * @throws Error if JWT is invalid or expired
 */
export async function verifyAgentJWT(
  token: string,
  secret: string,
  issuer: string
): Promise<JWTPayload> {
  const secretKey = new TextEncoder().encode(secret);

  const { payload } = await jwtVerify(token, secretKey, {
    issuer,
  });

  return {
    sub: payload.sub as string,
    scope: payload.scope as string,
    iss: payload.iss as string,
    iat: payload.iat as number,
    exp: payload.exp as number,
  };
}

/**
 * Extract JWT from Authorization header
 *
 * @param authHeader - Authorization header value
 * @returns JWT token or null if not found
 */
export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}
