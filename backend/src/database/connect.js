import { MongoClient } from 'mongodb';

export async function connectDatabase({ uri, databaseName }) {
  const client = new MongoClient(uri, {
    appName: 'rached-ghannouchi-archive-api',
    connectTimeoutMS: 15_000,
    serverSelectionTimeoutMS: 30_000,
    maxPoolSize: 10,
    minPoolSize: 0,
  });

  try {
    await client.connect();
    const database = client.db(databaseName);
    await database.command({ ping: 1 });
    return { client, database };
  } catch (error) {
    const errorName = error?.name || 'MongoError';
    const errorCode = error?.code || error?.cause?.code || 'unknown';
    console.error(`MongoDB connection or ping failed (${errorName}, code ${errorCode}).`);
    await client.close().catch(() => {});
    throw new Error('MongoDB connection or ping failed. Check credentials, database access, and the Atlas network access list.', { cause: error });
  }
}
