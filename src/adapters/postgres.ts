import { Pool } from 'pg';
import { Challenge, ChallengeAdapter } from '../types';

/**
 * PostgreSQL challenge storage adapter
 *
 * Provides persistent storage using PostgreSQL. Ideal for production use with multiple servers.
 */
export class PostgresAdapter implements ChallengeAdapter {
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
    });
    this.initDatabase();
  }

  private async initDatabase(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS challenges (
        id TEXT PRIMARY KEY,
        did TEXT NOT NULL,
        nonce TEXT NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        used BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_challenges_did ON challenges(did);
      CREATE INDEX IF NOT EXISTS idx_challenges_expires_at ON challenges(expires_at);
    `);
  }

  async createChallenge(challenge: Challenge): Promise<void> {
    await this.pool.query(
      `INSERT INTO challenges (id, did, nonce, expires_at, used, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        challenge.id,
        challenge.did,
        challenge.nonce,
        challenge.expiresAt,
        challenge.used,
        challenge.createdAt,
      ]
    );
  }

  async getChallenge(id: string): Promise<Challenge | null> {
    const result = await this.pool.query(
      `SELECT id, did, nonce, expires_at, used, created_at
       FROM challenges
       WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      did: row.did,
      nonce: row.nonce,
      expiresAt: new Date(row.expires_at),
      used: row.used,
      createdAt: new Date(row.created_at),
    };
  }

  async markChallengeUsed(id: string): Promise<void> {
    await this.pool.query(
      `UPDATE challenges SET used = TRUE WHERE id = $1`,
      [id]
    );
  }

  async cleanupExpired(): Promise<void> {
    await this.pool.query(
      `DELETE FROM challenges WHERE expires_at < NOW()`
    );
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
