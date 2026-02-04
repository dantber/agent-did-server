import Database from 'better-sqlite3';
import { Challenge, ChallengeAdapter } from '../types';

/**
 * SQLite challenge storage adapter
 *
 * Provides persistent storage using SQLite. Good for production use on single-server deployments.
 */
export class SQLiteAdapter implements ChallengeAdapter {
  private db: Database.Database;

  constructor(dbPath: string = './data/challenges.db') {
    this.db = new Database(dbPath);
    this.initDatabase();
  }

  private initDatabase(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS challenges (
        id TEXT PRIMARY KEY,
        did TEXT NOT NULL,
        nonce TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        used INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_challenges_did ON challenges(did);
      CREATE INDEX IF NOT EXISTS idx_challenges_expires_at ON challenges(expires_at);
    `);
  }

  async createChallenge(challenge: Challenge): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO challenges (id, did, nonce, expires_at, used, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      challenge.id,
      challenge.did,
      challenge.nonce,
      challenge.expiresAt.getTime(),
      challenge.used ? 1 : 0,
      challenge.createdAt.getTime()
    );
  }

  async getChallenge(id: string): Promise<Challenge | null> {
    const stmt = this.db.prepare(`
      SELECT id, did, nonce, expires_at, used, created_at
      FROM challenges
      WHERE id = ?
    `);

    const row = stmt.get(id) as any;

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      did: row.did,
      nonce: row.nonce,
      expiresAt: new Date(row.expires_at),
      used: row.used === 1,
      createdAt: new Date(row.created_at),
    };
  }

  async markChallengeUsed(id: string): Promise<void> {
    const stmt = this.db.prepare(`
      UPDATE challenges
      SET used = 1
      WHERE id = ?
    `);

    stmt.run(id);
  }

  async cleanupExpired(): Promise<void> {
    const stmt = this.db.prepare(`
      DELETE FROM challenges
      WHERE expires_at < ?
    `);

    stmt.run(Date.now());
  }

  async close(): Promise<void> {
    this.db.close();
  }
}
