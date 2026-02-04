# Custom Database Adapters

This guide shows how to create custom database adapters for `agent-did-server`.

## Overview

Adapters allow you to store authentication challenges in any database or storage system. The package includes built-in adapters for:

- **Memory** - In-memory storage (development/testing)
- **SQLite** - File-based SQL database
- **PostgreSQL** - SQL database for production
- **Redis** - Key-value store with automatic expiration

You can create custom adapters for other databases like MongoDB, DynamoDB, MySQL, etc.

---

## Adapter Interface

All adapters must implement the `ChallengeAdapter` interface:

```typescript
interface ChallengeAdapter {
  /**
   * Store a new challenge
   */
  createChallenge(challenge: Challenge): Promise<void>;

  /**
   * Get a challenge by ID
   */
  getChallenge(id: string): Promise<Challenge | null>;

  /**
   * Mark a challenge as used
   */
  markChallengeUsed(id: string): Promise<void>;

  /**
   * Clean up expired challenges
   */
  cleanupExpired(): Promise<void>;

  /**
   * Close database connection (optional)
   */
  close?(): Promise<void>;
}
```

### Challenge Type

```typescript
interface Challenge {
  id: string;           // Unique identifier (UUID)
  did: string;          // DID requesting authentication
  nonce: string;        // Cryptographic nonce (base64url)
  expiresAt: Date;      // When challenge expires
  used: boolean;        // Whether challenge has been used
  createdAt: Date;      // When challenge was created
}
```

---

## Example: MongoDB Adapter

```typescript
import { MongoClient, Collection, Db } from 'mongodb';
import { Challenge, ChallengeAdapter } from 'agent-did-server';

export class MongoAdapter implements ChallengeAdapter {
  private client: MongoClient;
  private db: Db;
  private collection: Collection<Challenge>;

  constructor(connectionString: string, dbName: string = 'agent_did') {
    this.client = new MongoClient(connectionString);
    this.connect(dbName);
  }

  private async connect(dbName: string): Promise<void> {
    await this.client.connect();
    this.db = this.client.db(dbName);
    this.collection = this.db.collection('challenges');

    // Create indexes
    await this.collection.createIndex({ id: 1 }, { unique: true });
    await this.collection.createIndex({ did: 1 });
    await this.collection.createIndex({ expiresAt: 1 });
  }

  async createChallenge(challenge: Challenge): Promise<void> {
    await this.collection.insertOne(challenge as any);
  }

  async getChallenge(id: string): Promise<Challenge | null> {
    const doc = await this.collection.findOne({ id });
    return doc as Challenge | null;
  }

  async markChallengeUsed(id: string): Promise<void> {
    await this.collection.updateOne(
      { id },
      { $set: { used: true } }
    );
  }

  async cleanupExpired(): Promise<void> {
    await this.collection.deleteMany({
      expiresAt: { $lt: new Date() },
    });
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}
```

**Usage:**

```typescript
import { createServer } from 'agent-did-server';
import { MongoAdapter } from './mongo-adapter';

const app = createServer({
  jwtSecret: process.env.JWT_SECRET!,
  jwtIssuer: 'did:web:example.com',
  adapter: new MongoAdapter(process.env.MONGODB_URI!),
});
```

---

## Example: DynamoDB Adapter

```typescript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  ScanCommand,
  DeleteCommand,
} from '@aws-sdk/lib-dynamodb';
import { Challenge, ChallengeAdapter } from 'agent-did-server';

export class DynamoDBAdapter implements ChallengeAdapter {
  private client: DynamoDBDocumentClient;
  private tableName: string;

  constructor(tableName: string = 'agent-did-challenges', region: string = 'us-east-1') {
    const dynamoClient = new DynamoDBClient({ region });
    this.client = DynamoDBDocumentClient.from(dynamoClient);
    this.tableName = tableName;
  }

  async createChallenge(challenge: Challenge): Promise<void> {
    await this.client.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          id: challenge.id,
          did: challenge.did,
          nonce: challenge.nonce,
          expiresAt: challenge.expiresAt.toISOString(),
          used: challenge.used,
          createdAt: challenge.createdAt.toISOString(),
          // Add TTL for automatic cleanup (DynamoDB feature)
          ttl: Math.floor(challenge.expiresAt.getTime() / 1000),
        },
      })
    );
  }

  async getChallenge(id: string): Promise<Challenge | null> {
    const result = await this.client.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { id },
      })
    );

    if (!result.Item) {
      return null;
    }

    return {
      id: result.Item.id,
      did: result.Item.did,
      nonce: result.Item.nonce,
      expiresAt: new Date(result.Item.expiresAt),
      used: result.Item.used,
      createdAt: new Date(result.Item.createdAt),
    };
  }

  async markChallengeUsed(id: string): Promise<void> {
    await this.client.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { id },
        UpdateExpression: 'SET used = :used',
        ExpressionAttributeValues: {
          ':used': true,
        },
      })
    );
  }

  async cleanupExpired(): Promise<void> {
    // DynamoDB handles this automatically with TTL
    // But you can also manually delete if needed
    const now = new Date().toISOString();
    const result = await this.client.send(
      new ScanCommand({
        TableName: this.tableName,
        FilterExpression: 'expiresAt < :now',
        ExpressionAttributeValues: {
          ':now': now,
        },
      })
    );

    if (result.Items) {
      for (const item of result.Items) {
        await this.client.send(
          new DeleteCommand({
            TableName: this.tableName,
            Key: { id: item.id },
          })
        );
      }
    }
  }
}
```

**DynamoDB Table Schema:**

```json
{
  "TableName": "agent-did-challenges",
  "KeySchema": [
    { "AttributeName": "id", "KeyType": "HASH" }
  ],
  "AttributeDefinitions": [
    { "AttributeName": "id", "AttributeType": "S" },
    { "AttributeName": "did", "AttributeType": "S" }
  ],
  "GlobalSecondaryIndexes": [
    {
      "IndexName": "did-index",
      "KeySchema": [
        { "AttributeName": "did", "KeyType": "HASH" }
      ],
      "Projection": { "ProjectionType": "ALL" }
    }
  ],
  "TimeToLiveSpecification": {
    "AttributeName": "ttl",
    "Enabled": true
  }
}
```

---

## Example: MySQL Adapter

```typescript
import mysql from 'mysql2/promise';
import { Challenge, ChallengeAdapter } from 'agent-did-server';

export class MySQLAdapter implements ChallengeAdapter {
  private pool: mysql.Pool;

  constructor(config: mysql.PoolOptions) {
    this.pool = mysql.createPool(config);
    this.initDatabase();
  }

  private async initDatabase(): Promise<void> {
    const connection = await this.pool.getConnection();

    await connection.query(`
      CREATE TABLE IF NOT EXISTS challenges (
        id VARCHAR(36) PRIMARY KEY,
        did VARCHAR(255) NOT NULL,
        nonce VARCHAR(255) NOT NULL,
        expires_at DATETIME NOT NULL,
        used BOOLEAN NOT NULL DEFAULT FALSE,
        created_at DATETIME NOT NULL,
        INDEX idx_did (did),
        INDEX idx_expires_at (expires_at)
      )
    `);

    connection.release();
  }

  async createChallenge(challenge: Challenge): Promise<void> {
    await this.pool.execute(
      `INSERT INTO challenges (id, did, nonce, expires_at, used, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        challenge.id,
        challenge.did,
        challenge.nonce,
        challenge.expiresAt,
        challenge.used ? 1 : 0,
        challenge.createdAt,
      ]
    );
  }

  async getChallenge(id: string): Promise<Challenge | null> {
    const [rows] = await this.pool.execute<mysql.RowDataPacket[]>(
      'SELECT * FROM challenges WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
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
    await this.pool.execute(
      'UPDATE challenges SET used = TRUE WHERE id = ?',
      [id]
    );
  }

  async cleanupExpired(): Promise<void> {
    await this.pool.execute(
      'DELETE FROM challenges WHERE expires_at < NOW()'
    );
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
```

---

## Testing Your Adapter

Create tests to ensure your adapter works correctly:

```typescript
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { YourAdapter } from './your-adapter';

describe('YourAdapter', () => {
  let adapter: YourAdapter;

  beforeEach(async () => {
    adapter = new YourAdapter(/* config */);
  });

  afterEach(async () => {
    if (adapter.close) {
      await adapter.close();
    }
  });

  it('should create and retrieve a challenge', async () => {
    const challenge = {
      id: 'test-id',
      did: 'did:key:z6Mk...',
      nonce: 'test-nonce',
      expiresAt: new Date(Date.now() + 120000),
      used: false,
      createdAt: new Date(),
    };

    await adapter.createChallenge(challenge);

    const retrieved = await adapter.getChallenge('test-id');
    expect(retrieved).toBeTruthy();
    expect(retrieved?.id).toBe('test-id');
    expect(retrieved?.did).toBe(challenge.did);
  });

  it('should mark challenge as used', async () => {
    const challenge = {
      id: 'test-id',
      did: 'did:key:z6Mk...',
      nonce: 'test-nonce',
      expiresAt: new Date(Date.now() + 120000),
      used: false,
      createdAt: new Date(),
    };

    await adapter.createChallenge(challenge);
    await adapter.markChallengeUsed('test-id');

    const retrieved = await adapter.getChallenge('test-id');
    expect(retrieved?.used).toBe(true);
  });

  it('should clean up expired challenges', async () => {
    const expiredChallenge = {
      id: 'expired-id',
      did: 'did:key:z6Mk...',
      nonce: 'test-nonce',
      expiresAt: new Date(Date.now() - 1000), // Expired
      used: false,
      createdAt: new Date(),
    };

    await adapter.createChallenge(expiredChallenge);
    await adapter.cleanupExpired();

    const retrieved = await adapter.getChallenge('expired-id');
    expect(retrieved).toBeNull();
  });

  it('should return null for non-existent challenge', async () => {
    const retrieved = await adapter.getChallenge('non-existent-id');
    expect(retrieved).toBeNull();
  });
});
```

---

## Best Practices

1. **Indexes**: Create indexes on `id`, `did`, and `expiresAt` for performance
2. **TTL**: Use database-native TTL/expiration features when available (Redis, DynamoDB)
3. **Connection Pooling**: Use connection pools for SQL databases
4. **Error Handling**: Handle database errors gracefully
5. **Transactions**: Use transactions for atomic operations if supported
6. **Cleanup**: Implement efficient cleanup of expired challenges
7. **Testing**: Test with real database instances, not just mocks
8. **Documentation**: Document any specific setup requirements for your adapter

---

## Contributing Your Adapter

If you create an adapter for a popular database, consider contributing it to the project:

1. Add your adapter to `src/adapters/`
2. Export it from `src/adapters/index.ts`
3. Add tests in `tests/adapters/`
4. Update documentation
5. Submit a pull request

Popular databases we'd love to see adapters for:

- MongoDB
- DynamoDB
- MySQL/MariaDB
- Cassandra
- CouchDB
- Firebase Realtime Database
- Supabase

---

## Need Help?

Open an issue at [github.com/dantber/agent-did-server](https://github.com/dantber/agent-did-server/issues)
