import { Challenge, ChallengeAdapter } from '../types';

/**
 * In-memory challenge storage adapter
 *
 * Useful for development and testing. Does not persist data across restarts.
 * For production, use SQLite, PostgreSQL, or Redis adapters.
 */
export class MemoryAdapter implements ChallengeAdapter {
  private challenges: Map<string, Challenge> = new Map();

  async createChallenge(challenge: Challenge): Promise<void> {
    this.challenges.set(challenge.id, challenge);
  }

  async getChallenge(id: string): Promise<Challenge | null> {
    return this.challenges.get(id) || null;
  }

  async markChallengeUsed(id: string): Promise<void> {
    const challenge = this.challenges.get(id);
    if (challenge) {
      challenge.used = true;
      this.challenges.set(id, challenge);
    }
  }

  async cleanupExpired(): Promise<void> {
    const now = new Date();
    for (const [id, challenge] of this.challenges.entries()) {
      if (challenge.expiresAt < now) {
        this.challenges.delete(id);
      }
    }
  }
}
