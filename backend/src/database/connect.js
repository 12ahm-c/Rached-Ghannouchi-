import { MongoClient } from 'mongodb';
import { performance } from 'node:perf_hooks';

export async function connectDatabase({ uri, databaseName }) {
  const client = new MongoClient(uri, {
    appName: 'rached-ghannouchi-archive-api',
    connectTimeoutMS: 15_000,
    serverSelectionTimeoutMS: 30_000,
    maxPoolSize: 10,
    minPoolSize: 0,
  });

  let phase = 'connect';
  let connectMs = 0;
  let pingMs = 0;
  try {
    const connectStartedAt = performance.now();
    await client.connect();
    connectMs = performance.now() - connectStartedAt;
    const database = client.db(databaseName);
    phase = 'ping';
    const pingStartedAt = performance.now();
    await database.command({ ping: 1 });
    pingMs = performance.now() - pingStartedAt;
    return { client, database, timings: { connectMs, pingMs } };
  } catch (error) {
    const errorName = error?.name || 'MongoError';
    const errorCode = error?.code || error?.cause?.code || 'unknown';
    console.error(JSON.stringify({
      event: 'mongodb_startup_failed',
      phase,
      connectMs: Number(connectMs.toFixed(1)),
      pingMs: Number(pingMs.toFixed(1)),
      errorName,
      errorCode,
    }));
    await client.close().catch(() => {});
    throw new Error('MongoDB connection or ping failed. Check credentials, database access, and the Atlas network access list.', { cause: error });
  }
}
