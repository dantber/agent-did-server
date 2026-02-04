# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial release of agent-did-server
- Complete DID challenge-response authentication flow
- Express.js server implementation
- JWT issuance and verification
- Multiple database adapters (Memory, SQLite, PostgreSQL, Redis)
- Authentication middleware for protecting routes
- Comprehensive TypeScript types
- Security headers (Helmet)
- CORS support
- Automatic challenge cleanup
- Full documentation (README, STANDARDS, INTEGRATION, ADAPTERS)
- Usage examples (basic, custom routes)
- Jest test suite
- Ed25519 signature verification with @noble/ed25519

### Security
- Properly configured @noble/ed25519 SHA-512 hashing
- Dual signature verification approach for compatibility
- Replay attack prevention (single-use challenges)
- Time-bound challenges (default 2 minutes)
- Secure JWT implementation
- Input validation on all endpoints

## [0.1.0] - 2026-02-04

### Added
- Initial public release

[Unreleased]: https://github.com/dantber/agent-did-server/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/dantber/agent-did-server/releases/tag/v1.0.0
