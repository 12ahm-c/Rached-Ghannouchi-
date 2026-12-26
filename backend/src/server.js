import 'dotenv/config';
import { createApp } from './app.js';
import { getDatabaseConfig } from './database/config.js';
import { connectDatabase } from './database/connect.js';
import { createMongoArchiveStore } from './repositories/mongo-archive.store.js';
import { performance } from 'node:perf_hooks';

const port = Number.parseInt(process.env.PORT || '3001', 10);
const host = process.env.HOST || '127.0.0.1';
const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const trustedProxyIps = (process.env.TRUST_PROXY_IPS || '')
  .split(',')
  .map((address) => address.trim())
  .filter(Boolean);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}
if (allowedOrigins.includes('*')) {
  throw new Error('CORS_ALLOWED_ORIGINS must list explicit origins; wildcard is not allowed.');
}
if (trustedProxyIps.includes('*')) {
  throw new Error('TRUST_PROXY_IPS must list explicit proxy IP addresses or CIDR ranges; wildcard is not allowed.');
}

const { uri, databaseName } = getDatabaseConfig();
const { client, database, timings: databaseTimings } = await connectDatabase({ uri, databaseName });
let collectionNames;
const collectionDiscoveryStartedAt = performance.now();
try {
  collectionNames = await database.listCollections({}, { nameOnly: true }).toArray();
} catch {
  await client.close();
  console.error('MongoDB connected, but collection discovery failed. Check database read permissions.');
  process.exit(1);
}
console.info(JSON.stringify({
  event: 'database_startup_ready',
  mongoConnectMs: Number(databaseTimings.connectMs.toFixed(1)),
  mongoPingMs: Number(databaseTimings.pingMs.toFixed(1)),
  collectionDiscoveryMs: Number((performance.now() - collectionDiscoveryStartedAt).toFixed(1)),
}));
const contentStore = createMongoArchiveStore(database, collectionNames.map(({ name }) => name));
const app = createApp({ allowedOrigins, contentStore, trustedProxyIps });
const server = app.listen(port, host, () => {
  console.log(`Archive API connected to ${databaseName} and listening on port ${port}`);
  contentStore.warmUp()
    .then(() => console.log('Archive snapshot cache warmed in memory.'))
    .catch((error) => console.warn(JSON.stringify({
      event: 'initial_snapshot_warmup_deferred',
      errorName: error?.name || 'Error',
    })));
});

let isClosing = false;
async function shutdown(signal) {
  if (isClosing) return;
  isClosing = true;
  console.log(`Received ${signal}; closing API and database connections.`);
  server.close(async () => {
    await client.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
