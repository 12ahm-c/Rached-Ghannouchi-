import 'dotenv/config';
import { getDatabaseConfig } from '../src/database/config.js';
import { connectDatabase } from '../src/database/connect.js';

let connection;
try {
  const config = getDatabaseConfig();
  connection = await connectDatabase(config);
  const collections = await connection.database.listCollections({}, { nameOnly: true }).toArray();
  console.log(JSON.stringify({
    connected: true,
    database: config.databaseName,
    collections: collections.map(({ name }) => name).sort(),
  }, null, 2));
} catch (error) {
  console.error(error?.message || 'Database check failed.');
  process.exitCode = 1;
} finally {
  await connection?.client.close();
}
