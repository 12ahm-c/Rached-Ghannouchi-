import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { BOOK_COVER_FILES, getBookCoverPath, getBookCoverUrl, getBookCoverWebpPath } from '../src/services/book-cover-service.js';
import { getGalleryImagePath, getGalleryImageUrl, getGalleryImageWebpPath, loadGalleryItems } from '../src/services/gallery-service.js';

async function withServer(app, run) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('every mapped book cover keeps its original and has a decodable WebP display copy', () => {
  for (const bookNumber of Object.keys(BOOK_COVER_FILES)) {
    assert.ok(getBookCoverPath(bookNumber), `missing original cover for book ${bookNumber}`);
    assert.ok(getBookCoverWebpPath(bookNumber), `missing WebP cover for book ${bookNumber}`);
    assert.match(getBookCoverUrl(bookNumber), /^\/api\/v1\/books\/covers\/\d+\?v=\d+$/);
  }
});

test('every local archive photo keeps its original and has a versioned WebP display copy', () => {
  const items = loadGalleryItems();
  assert.ok(items.length > 0, 'gallery CSV should provide image records');
  for (const item of items) {
    assert.ok(getGalleryImagePath(item.filename), `missing original archive image ${item.filename}`);
    assert.ok(getGalleryImageWebpPath(item.filename), `missing WebP archive image ${item.filename}`);
    assert.equal(item.url, getGalleryImageUrl(item.filename));
    assert.match(item.url, /^\/api\/v1\/gallery\/images\/.+\?v=\d+$/);
  }
});

test('cover and gallery routes negotiate WebP, vary caches by Accept, and retain original-format fallback', async () => {
  const app = createApp();
  const galleryItem = loadGalleryItems()[0];
  const coverUrl = getBookCoverUrl(3);

  await withServer(app, async (baseUrl) => {
    for (const url of [coverUrl, galleryItem.url]) {
      const webp = await fetch(`${baseUrl}${url}`, { headers: { Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' } });
      assert.equal(webp.status, 200);
      assert.match(webp.headers.get('content-type'), /^image\/webp/);
      assert.match(webp.headers.get('vary') || '', /Accept/i);
      assert.match(webp.headers.get('cache-control') || '', /max-age=31536000/);
      await webp.arrayBuffer();

      const original = await fetch(`${baseUrl}${url}`, { headers: { Accept: 'image/jpeg,*/*;q=0.8' } });
      assert.equal(original.status, 200);
      assert.doesNotMatch(original.headers.get('content-type') || '', /^image\/webp/);
      assert.match(original.headers.get('vary') || '', /Accept/i);
      await original.arrayBuffer();

      const wildcard = await fetch(`${baseUrl}${url}`, { headers: { Accept: '*/*' } });
      assert.equal(wildcard.status, 200);
      assert.doesNotMatch(wildcard.headers.get('content-type') || '', /^image\/webp/);
      await wildcard.arrayBuffer();
    }
  });
});

test('unmapped covers and invalid gallery filenames remain not found', async () => {
  const app = createApp();
  await withServer(app, async (baseUrl) => {
    const missingCover = await fetch(`${baseUrl}/api/v1/books/covers/99999`, { headers: { Accept: 'image/webp' } });
    const invalidGallery = await fetch(`${baseUrl}/api/v1/gallery/images/..%2Fpackage.json`, { headers: { Accept: 'image/webp' } });
    assert.equal(missingCover.status, 404);
    assert.equal(invalidGallery.status, 404);
  });
});
