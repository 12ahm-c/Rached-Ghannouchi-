import test from 'node:test';
import assert from 'node:assert/strict';
import { pages } from '../src/pages.js';

test('navigation covers exactly the ten approved app routes', () => {
  const expected = ['/', '/about', '/biography', '/books', '/media', '/quotes', '/testimonials', '/positions', '/achievements', '/search'];
  assert.deepEqual(pages.map((page) => page.path), expected);
  assert.equal(new Set(pages.map((page) => page.path)).size, expected.length);
  assert.ok(pages.every((page) => page.ar && page.en && (page.key === 'about' || page.endpoint || page.endpoints?.length)));
  assert.deepEqual(pages.map((page) => page.endpoint || page.endpoints), [
    '/homepage', undefined, '/timeline', ['/books/authored', '/books/about'], '/media', '/quotes',
    '/testimonials', '/positions', '/achievements', '/search',
  ]);
});
