import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeGalleryPageUrl } from '../src/services/gallery-service.js';

test('gallery page URL allows the verified Wikimedia Commons HTTPS host', () => {
  assert.equal(
    sanitizeGalleryPageUrl('https://commons.wikimedia.org/wiki/File:Archive.jpg'),
    'https://commons.wikimedia.org/wiki/File:Archive.jpg',
  );
});

test('gallery page URL rejects insecure schemes, untrusted hosts, credentials, and custom ports', () => {
  for (const value of [
    'http://commons.wikimedia.org/wiki/File:Archive.jpg',
    'javascript:alert(1)',
    'https://commons.wikimedia.org.attacker.example/wiki/File:Archive.jpg',
    'https://attacker.example/wiki/File:Archive.jpg',
    'https://user@commons.wikimedia.org/wiki/File:Archive.jpg',
    'https://commons.wikimedia.org:8443/wiki/File:Archive.jpg',
  ]) {
    assert.equal(sanitizeGalleryPageUrl(value), '', `Expected URL to be rejected: ${value}`);
  }
});
