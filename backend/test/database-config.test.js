import test from 'node:test';
import assert from 'node:assert/strict';
import { getDatabaseConfig } from '../src/database/config.js';

test('database config selects and trims the read-only URI for runtime access', () => {
  assert.deepEqual(getDatabaseConfig({
    MONGODB_READ_URI: ' mongodb+srv://user:password@cluster.example/?retryWrites=true ',
  }), {
    uri: 'mongodb+srv://user:password@cluster.example/?retryWrites=true',
    databaseName: 'ghannouchi',
  });
});

test('database config selects a separate write URI and rejects old shared URI configuration', () => {
  assert.equal(getDatabaseConfig({ MONGODB_WRITE_URI: 'mongodb+srv://writer@cluster.example/' }, { access: 'write' }).uri,
    'mongodb+srv://writer@cluster.example/');
  assert.throws(() => getDatabaseConfig({ MONGODB_URI: 'mongodb+srv://legacy@cluster.example/' }), /MONGODB_READ_URI is required/);
  assert.throws(() => getDatabaseConfig({ MONGODB_READ_URI: 'https://example.test' }), /MONGODB_READ_URI must use mongodb:\/\/ or mongodb\+srv:\/\//);
  assert.throws(() => getDatabaseConfig({ MONGODB_WRITE_URI: 'https://example.test' }, { access: 'write' }), /MONGODB_WRITE_URI must use mongodb:\/\/ or mongodb\+srv:\/\//);
});

test('database config rejects missing roles or another database name', () => {
  assert.throws(() => getDatabaseConfig({}), /MONGODB_READ_URI is required/);
  assert.throws(() => getDatabaseConfig({
    MONGODB_READ_URI: 'mongodb+srv://user:password@cluster.example/',
    MONGODB_DB_NAME: 'other',
  }), /MONGODB_DB_NAME must be ghannouchi/);
});
