const DATABASE_NAME = 'ghannouchi';

export function getDatabaseConfig(env = process.env, { access = 'read' } = {}) {
  if (!['read', 'write'].includes(access)) {
    throw new Error('Database access must be read or write.');
  }
  const variableName = access === 'write' ? 'MONGODB_WRITE_URI' : 'MONGODB_READ_URI';
  const uri = env[variableName]?.trim();
  if (!uri) {
    throw new Error(`${variableName} is required for ${access}-only database access.`);
  }
  if (!/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
    throw new Error(`${variableName} must use mongodb:// or mongodb+srv://.`);
  }

  const databaseName = env.MONGODB_DB_NAME?.trim() || DATABASE_NAME;
  if (databaseName !== DATABASE_NAME) {
    throw new Error(`MONGODB_DB_NAME must be ${DATABASE_NAME}.`);
  }

  return { uri, databaseName };
}
