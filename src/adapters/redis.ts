import { createClient, RedisClientType } from 'redis';
import { Challenge, ChallengeAdapter } from '../types';

/**
 * Redis challenge storage adapter
 *
 * Provides fast, distributed storage using Redis. Excellent for high-traffic production deployments.
 * Challenges automatically expire using Redis TTL.
 */
export class RedisAdapter implements ChallengeAdapter {
  private client: RedisClientType;
  private connected: boolean = false;

  constructor(redisUrl: string = 'redis://localhost:6379') {
    this.client = createClient({ url: redisUrl });
    this.connect();
  }

  private async connect(): Promise<void> {
    if (!this.connected) {
      await this.client.connect();
      this.connected = true;
    }
  }

  async createChallenge(challenge: Challenge): Promise<void> {
    await this.connect();

    const key = `challenge:${challenge.id}`;
    const ttl = Math.floor((challenge.expiresAt.getTime() - Date.now()) / 1000);

    await this.client.set(
      key,
      JSON.stringify({
        id: challenge.id,
        did: challenge.did,
        nonce: challenge.nonce,
        expiresAt: challenge.expiresAt.toISOString(),
        used: challenge.used,
        createdAt: challenge.createdAt.toISOString(),
      }),
      { EX: ttl }
    );
  }

  async getChallenge(id: string): Promise<Challenge | null> {
    await this.connect();

    const key = `challenge:${id}`;
    const data = await this.client.get(key);

    if (!data) {
      return null;
    }

    const parsed = JSON.parse(data);
    return {
      id: parsed.id,
      did: parsed.did,
      nonce: parsed.nonce,
      expiresAt: new Date(parsed.expiresAt),
      used: parsed.used,
      createdAt: new Date(parsed.createdAt),
    };
  }

  async markChallengeUsed(id: string): Promise<void> {
    await this.connect();

    const challenge = await this.getChallenge(id);
    if (challenge) {
      challenge.used = true;
      const key = `challenge:${id}`;
      const ttl = Math.floor((challenge.expiresAt.getTime() - Date.now()) / 1000);

      await this.client.set(
        key,
        JSON.stringify({
          id: challenge.id,
          did: challenge.did,
          nonce: challenge.nonce,
          expiresAt: challenge.expiresAt.toISOString(),
          used: challenge.used,
          createdAt: challenge.createdAt.toISOString(),
        }),
        { EX: ttl }
      );
    }
  }

  async cleanupExpired(): Promise<void> {
    // Redis automatically handles expiration via TTL
    // No cleanup needed
  }

  async close(): Promise<void> {
    if (this.connected) {
      await this.client.quit();
      this.connected = false;
    }
  }
}
