import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, getCachedEntry, getPageContent, getTaxonomy, prefetchAllArchiveData, searchArchive } from '../src/api/client.js';

function mockFetch(handler) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = handler;
  return () => { globalThis.fetch = originalFetch; };
}

function success(data, meta = null) {
  return new Response(JSON.stringify({ success: true, data, error: null, meta }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

test('search client encodes query, language, and pagination and returns the shared payload', async () => {
  let request;
  const restore = mockFetch(async (url, options) => {
    request = { url: new URL(url), options };
    return success([{ id: 'q-1', type: 'quote', href: '/quotes' }], {
      page: 2, limit: 10, total: 11, totalPages: 2,
    });
  });
  try {
    const result = await searchArchive({ q: 'freedom & justice', lang: 'en', page: 2, limit: 10 });
    assert.equal(request.url.pathname, '/api/v1/search');
    assert.equal(request.url.searchParams.get('q'), 'freedom & justice');
    assert.equal(request.url.searchParams.get('lang'), 'en');
    assert.equal(request.url.searchParams.get('page'), '2');
    assert.equal(request.url.searchParams.get('limit'), '10');
    assert.equal(request.options.method, 'GET');
    assert.deepEqual(result.data, [{ id: 'q-1', type: 'quote', href: '/quotes' }]);
    assert.equal(result.meta.totalPages, 2);
  } finally {
    restore();
  }
});

test('taxonomy client retrieves the complete category and tag collections', async () => {
  let requested;
  const taxonomy = { categories: [{ id: 'c1', name: { ar: 'تونس' } }], tags: [{ id: 't1', name: { ar: 'حرية' } }] };
  const restore = mockFetch(async (url) => {
    requested = new URL(url);
    return success(taxonomy);
  });
  try {
    const result = await getTaxonomy();
    assert.equal(requested.pathname, '/api/v1/taxonomy');
    assert.deepEqual(result.data, taxonomy);
  } finally {
    restore();
  }
});

test('page client keeps authored and about-book requests separate', async () => {
  const requests = [];
  const restore = mockFetch(async (url) => {
    const parsed = new URL(url);
    requests.push(parsed);
    const data = parsed.pathname.endsWith('/authored')
      ? [{ id: 'book-1', titleAr: 'Authored' }]
      : [{ id: 'about-1', title: 'About' }];
    return success(data, { page: 1, limit: 20, total: 1, totalPages: 1 });
  });
  try {
    const result = await getPageContent('books', { page: 1, limit: 20 });
    assert.deepEqual(requests.map((url) => url.pathname).sort(), [
      '/api/v1/books/about', '/api/v1/books/authored',
    ]);
    const authored = requests.find((url) => url.pathname.endsWith('/authored'));
    const about = requests.find((url) => url.pathname.endsWith('/about'));
    assert.equal(authored.searchParams.has('category'), false);
    assert.equal(about.searchParams.has('category'), false);
    assert.equal(result.data.authored.data[0].id, 'book-1');
    assert.equal(result.data.about.data[0].id, 'about-1');
  } finally {
    restore();
  }
});

test('books page keeps available authored books visible when the about collection is unavailable', async () => {
  const restore = mockFetch(async (url) => {
    if (new URL(url).pathname.endsWith('/about')) {
      return new Response(JSON.stringify({
        success: false, data: null,
        error: { code: 'DATA_SOURCE_UNAVAILABLE', message: 'Archive content is not available.' },
        meta: null,
      }), { status: 503, headers: { 'content-type': 'application/json' } });
    }
    return success([{ id: 'book-1', titleAr: 'Authored' }], {
      page: 1, limit: 20, total: 1, totalPages: 1,
    });
  });
  try {
    const result = await getPageContent('books');
    assert.equal(result.data.authored.status, 'success');
    assert.equal(result.data.authored.data[0].id, 'book-1');
    assert.equal(result.data.about.status, 'error');
    assert.equal(result.data.about.error.code, 'DATA_SOURCE_UNAVAILABLE');
  } finally {
    restore();
  }
});

test('page client preserves API error codes for unavailable data', async () => {
  const restore = mockFetch(async () => new Response(JSON.stringify({
    success: false,
    data: null,
    error: { code: 'DATA_SOURCE_UNAVAILABLE', message: 'Archive content is not available.' },
    meta: null,
  }), { status: 503, headers: { 'content-type': 'application/json' } }));
  try {
    await assert.rejects(getPageContent('quotes'), (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 503);
      assert.equal(error.code, 'DATA_SOURCE_UNAVAILABLE');
      return true;
    });
  } finally {
    restore();
  }
});

test('local API cache stops serving entries older than its maximum stale window', async () => {
  const originalNow = Date.now;
  const restore = mockFetch(async () => success({ categories: [], tags: [] }));
  try {
    Date.now = () => 1_000;
    await getTaxonomy();
    Date.now = () => 16 * 60 * 1000 + 1_000;
    assert.equal(getCachedEntry('taxonomy'), null);
  } finally {
    Date.now = originalNow;
    restore();
  }
});

test('idle prefetch skips the active page and caps background requests at two', async () => {
  const originalWindow = globalThis.window;
  let active = 0;
  let maxActive = 0;
  const requestedPaths = [];
  const restore = mockFetch(async (url) => {
    const path = new URL(url).pathname;
    requestedPaths.push(path);
    active += 1;
    maxActive = Math.max(maxActive, active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active -= 1;
    return success([], { page: 1, limit: 100, total: 0, totalPages: 0 });
  });
  globalThis.window = { requestIdleCallback(callback) { callback(); return 1; } };
  try {
    prefetchAllArchiveData({ skipPageKeys: ['quotes'] });
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(maxActive <= 2, true);
    assert.equal(requestedPaths.some((path) => path.includes('/books/')), true);
    assert.equal(requestedPaths.includes('/api/v1/quotes'), false);
  } finally {
    globalThis.window = originalWindow;
    restore();
  }
});
