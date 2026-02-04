# W3C DID Challenge-Response Authentication Standard

This document defines the standard authentication flow for W3C Decentralized Identifiers (DIDs) using Ed25519 signatures and JWT tokens.

## Overview

The authentication flow consists of three steps:

1. **Challenge Request**: Client requests a challenge for their DID
2. **Challenge Signing**: Client signs the challenge with their private key
3. **Signature Verification**: Server verifies the signature and issues a JWT

This provides:
- ✅ Cryptographic proof of DID ownership
- ✅ Protection against replay attacks (nonces)
- ✅ Time-bound authentication (expiring challenges)
- ✅ Stateless session management (JWTs)

## Protocol Specification

### 1. Challenge Request

**Endpoint**: `POST /auth`

**Request:**
```json
{
  "did": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK"
}
```

**Response (200 OK):**
```json
{
  "challengeId": "550e8400-e29b-41d4-a716-446655440000",
  "nonce": "Q5VNB8jBnp68ev_9Z8nS4yLZWxR7bvFSmW2rKJW17To",
  "expiresAt": "2024-01-15T10:32:00Z",
  "audience": "agent-did-directory",
  "domain": "directory.example.com"
}
```

**Fields:**
- `challengeId` (string, UUID v4): Unique identifier for this challenge
- `nonce` (string, base64url): Cryptographically random 32-byte nonce
- `expiresAt` (string, ISO 8601): Challenge expiration timestamp
- `audience` (string): Service identifier (matches JWT audience)
- `domain` (string): Server domain (for additional validation)

**Requirements:**
- Challenge MUST expire within 2-5 minutes
- Nonce MUST be cryptographically random (≥32 bytes)
- Challenge MUST be single-use (replay protection)
- Server MUST validate DID format (`did:key:z*`)

### 2. Challenge Signing (Client-Side)

The client constructs and signs a payload containing the challenge.

**Payload Structure:**
```json
{
  "nonce": "Q5VNB8jBnp68ev_9Z8nS4yLZWxR7bvFSmW2rKJW17To",
  "aud": "agent-did-directory",
  "domain": "directory.example.com",
  "iat": 1705318200,
  "exp": 1705318320,
  "did": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK"
}
```

**Fields:**
- `nonce` (string): The nonce from the challenge response
- `aud` (string): The audience from the challenge response
- `domain` (string): The domain from the challenge response
- `iat` (number, Unix timestamp): Issued at (current time)
- `exp` (number, Unix timestamp): Expiration (iat + 120 seconds)
- `did` (string): The DID being authenticated

**Signing Process:**

1. **Encode payload** as base64url:
   ```
   payloadEncoded = base64url(JSON.stringify(payload))
   ```

2. **Sign the base64url string** (as UTF-8 bytes):
   ```
   message = Buffer.from(payloadEncoded, 'utf-8')
   signature = Ed25519.sign(message, privateKey)
   signatureEncoded = base64url(signature)
   ```

3. **Create authentication object**:
   ```json
   {
     "challengeId": "550e8400-e29b-41d4-a716-446655440000",
     "did": "did:key:z6Mkh...",
     "kid": "did:key:z6Mkh...#z6Mkh...",
     "payloadB64": "eyJub25jZSI6IlE1Vk5COGpC...",
     "signature": "G_8u2IKtJcW7eLWgRXQWpHC...",
     "alg": "EdDSA"
   }
   ```

**CRITICAL**: The signature MUST be computed over the base64url-encoded string (as UTF-8 bytes), NOT the decoded JSON bytes.

### 3. Signature Verification

**Endpoint**: `POST /verify`

**Request:**
```json
{
  "challengeId": "550e8400-e29b-41d4-a716-446655440000",
  "did": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "kid": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#z6Mkh...",
  "payloadB64": "eyJub25jZSI6IlE1Vk5COGpCbnA2OGV2XzlaOG5TNHlMWld4UjdidkZTbVcycktKVzE3VG8iLCJhdWQiOiJhZ2VudC1kaWQtZGlyZWN0b3J5IiwiZG9tYWluIjoiZGlyZWN0b3J5LmxvY2FsIiwiaWF0IjoxNzcwMTk3NzUxLCJleHAiOjE3NzAxOTc4NzEsImRpZCI6ImRpZDprZXk6ejZNa3RHdHRlRkhwZWJZRUF6dEFkZ0FDN0REb29UcWJtOEUyRVRUQ1Rkc3k3NlNaIn0",
  "signature": "G_8u2IKtJcW7eLWgRXQWpHCwvDF5mzODp2kT9HoLLHU8cHjiNYddfQN3JDFruS2fOheYqcJ8mfeCKH298V8oAA",
  "alg": "EdDSA"
}
```

**Verification Steps:**

1. **Retrieve challenge** from storage using `challengeId`
2. **Validate challenge**:
   - Challenge exists
   - Challenge not expired
   - Challenge not already used
   - Challenge DID matches request DID
3. **Decode and validate payload**:
   - Decode `payloadB64` from base64url
   - Parse JSON
   - Validate nonce matches challenge nonce
   - Validate DID matches
   - Validate payload not expired
   - Validate expiration not too far in future (≤2 minutes)
4. **Extract public key** from DID:
   ```
   did:key:z6Mk...
   └─ Remove 'did:key:' prefix
   └─ Decode from base58btc
   └─ Remove multicodec prefix (0xed01)
   └─ Result: 32-byte Ed25519 public key
   ```
5. **Verify Ed25519 signature**:
   ```
   message = Buffer.from(payloadB64, 'utf-8')
   valid = Ed25519.verify(signature, message, publicKey)
   ```
6. **Mark challenge as used** (prevent replay)
7. **Issue JWT** for authenticated session

**Response (200 OK):**
```json
{
  "jwt": "eyJhbGciOiJIUzI1NiJ9.eyJzY29wZSI6ImFnZW50OmF1dGgiLCJzdWIiOiJkaWQ6a2V5Ono2TWtoYVhnQlpEdm90RGtMNTI1N2ZhaXp0aUdpQzJRdEtMR3Bibm5FR3RhMmRvSyIsImlzcyI6ImRpZDp3ZWI6ZXhhbXBsZS5jb20iLCJpYXQiOjE3MDUzMTgyMDAsImV4cCI6MTcwNTMxOTEwMH0.signature",
  "expiresAt": "2024-01-15T10:45:00Z"
}
```

### 4. Authenticated Requests

Protected endpoints require the JWT in the Authorization header:

```http
GET /protected-endpoint
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
```

**JWT Verification:**
1. Extract Bearer token from Authorization header
2. Verify JWT signature using server secret
3. Validate issuer matches expected issuer
4. Validate expiration (exp > current time)
5. Extract subject (DID) from `sub` claim

## Implementation Requirements

### Ed25519 Signature Library Configuration

**CRITICAL**: When using `@noble/ed25519` v2.x or later, you MUST configure SHA-512:

```typescript
import * as ed25519 from '@noble/ed25519';
import { createHash } from 'crypto';

// REQUIRED: Configure SHA-512 hash function
ed25519.etc.sha512Sync = (...m) =>
  createHash('sha512').update(Buffer.concat(m)).digest();
```

**Without this configuration, signature verification will fail with:**
```
Error: hashes.sha512 not set
```

### DID Key Format

This standard supports `did:key` with Ed25519 keys:

```
did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK
│    │   └─ Base58btc-encoded: multicodec(0xed01) + publicKey(32 bytes)
│    └───── Method: key (self-describing)
└────────── Scheme: did
```

**Multicodec prefix**: `0xed01` (Ed25519 public key)

### Security Considerations

1. **Challenge Storage**:
   - Store challenges server-side with expiration
   - Mark challenges as "used" after verification
   - Clean up expired challenges regularly

2. **Replay Attack Prevention**:
   - Nonces MUST be cryptographically random
   - Challenges MUST be single-use
   - Payloads MUST have short expiration (≤2 minutes)

3. **JWT Security**:
   - Use strong secrets (≥32 bytes, cryptographically random)
   - Set appropriate expiration (15 minutes recommended)
   - Validate issuer on all protected endpoints
   - Use HTTPS in production

4. **Rate Limiting**:
   - Limit challenge requests per DID
   - Limit verification attempts per challenge
   - Implement backoff on failed attempts

5. **CORS Configuration**:
   - Configure appropriate origins
   - Don't use `*` in production
   - Include credentials if needed

## Error Responses

All errors follow this format:

```json
{
  "error": "Human-readable error message"
}
```

**Common Error Codes:**
- `400 Bad Request`: Invalid request format or missing fields
- `401 Unauthorized`: Invalid signature or JWT
- `404 Not Found`: Challenge not found
- `409 Conflict`: Challenge already used
- `410 Gone`: Challenge or payload expired
- `500 Internal Server Error`: Server error

## JWT Format

**Header:**
```json
{
  "alg": "HS256"
}
```

**Payload:**
```json
{
  "sub": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "scope": "agent:auth",
  "iss": "did:web:example.com",
  "iat": 1705318200,
  "exp": 1705319100
}
```

**Claims:**
- `sub` (string): DID of authenticated agent
- `scope` (string): Authorization scope (e.g., "agent:auth")
- `iss` (string): Issuer identifier (server's DID or domain)
- `iat` (number): Issued at timestamp (Unix seconds)
- `exp` (number): Expiration timestamp (Unix seconds)

## Reference Implementation

See the [reference server implementation](./README.md) for a production-ready example in TypeScript/Express.

## Standards Compliance

This specification builds upon:

- **W3C DID Core 1.0**: [https://www.w3.org/TR/did-core/](https://www.w3.org/TR/did-core/)
- **RFC 8032**: Edwards-Curve Digital Signature Algorithm (EdDSA)
- **RFC 7519**: JSON Web Token (JWT)
- **RFC 4648**: Base64url encoding

## Version

**Version**: 1.0.0
**Last Updated**: 2024-02-04
**Status**: Draft

---

**Questions or feedback?** Open an issue at [github.com/dantber/agent-did](https://github.com/dantber/agent-did)
