import test from 'node:test';
import assert from 'node:assert/strict';
import { assertMongoTargetConfirmed, mongoTargetHosts } from '../src/database/target-confirmation.js';

test('MongoDB target confirmation exposes only the configured host and requires an exact match', () => {
  const uri = 'mongodb+srv://archive.example/?retryWrites=true';
  assert.deepEqual(mongoTargetHosts(uri), ['archive.example']);
  assert.equal(assertMongoTargetConfirmed(uri, 'archive.example'), 'archive.example');
  assert.throws(() => assertMongoTargetConfirmed(uri, 'other.example'), /Configured target host: archive.example/);
  assert.throws(() => assertMongoTargetConfirmed(uri, ''), /requires --confirm-host/);
});
