import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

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

test('health route returns the shared success envelope and allows the configured origin', async () => {
  const app = createApp({ allowedOrigins: ['http://localhost:5173', 'http://127.0.0.1:5173'] });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.match(response.headers.get('access-control-expose-headers') || '', /Server-Timing/i);
    assert.equal(response.headers.get('timing-allow-origin'), 'http://localhost:5173');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(response.headers.get('content-security-policy'), "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    assert.equal(response.headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    assert.match(response.headers.get('server-timing') || '', /^api;dur=\d+\.\d+$/);
    assert.equal(response.headers.get('strict-transport-security'), null);
    assert.deepEqual(await response.json(), {
      success: true,
      data: { status: 'ok' },
      error: null,
      meta: null,
    });
  });
});

test('HSTS is emitted only when HTTPS is confirmed through an explicitly trusted proxy', async () => {
  const app = createApp({
    allowedOrigins: ['http://localhost:5173'],
    trustedProxyIps: ['127.0.0.1'],
  });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { 'x-forwarded-proto': 'https' },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('strict-transport-security'), 'max-age=31536000');
  });
});

test('configured local origins both receive CORS permission', async () => {
  const origins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
  const app = createApp({ allowedOrigins: origins });
  await withServer(app, async (baseUrl) => {
    for (const origin of origins) {
      const response = await fetch(`${baseUrl}/api/v1/health`, { headers: { Origin: origin } });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('access-control-allow-origin'), origin);
    }
  });
});

test('unexpected store errors use a generic response without exposing internal details', async () => {
  const app = createApp({
    allowedOrigins: ['http://localhost:5173'],
    contentStore: {
      async list() { throw new Error('sensitive-database-detail'); },
    },
  });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/quotes`);
    const body = await response.json();
    assert.equal(response.status, 500);
    assert.deepEqual(body, {
      success: false,
      data: null,
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
      meta: null,
    });
    assert.equal(JSON.stringify(body).includes('sensitive-database-detail'), false);
  });
});

test('unknown API route returns the shared not-found envelope', async () => {
  const app = createApp({ allowedOrigins: ['http://localhost:5173'] });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/not-a-route`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      success: false,
      data: null,
      error: { code: 'NOT_FOUND', message: 'The requested resource was not found.' },
      meta: null,
    });
  });
});

test('unapproved CORS origin gets a generic forbidden envelope', async () => {
  const app = createApp({ allowedOrigins: ['http://localhost:5173'] });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'http://unapproved.example' },
    });
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), {
      success: false,
      data: null,
      error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This origin is not allowed.' },
      meta: null,
    });
  });
});

test('content routes return 503 when no archive store is configured', async () => {
  const app = createApp({ allowedOrigins: ['http://localhost:5173'] });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/books/authored`);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      success: false,
      data: null,
      error: { code: 'DATA_SOURCE_UNAVAILABLE', message: 'Archive content is not available.' },
      meta: null,
    });
  });
});

test('every brief-defined content route is registered and reports unavailable data honestly', async () => {
  const app = createApp({ allowedOrigins: ['http://localhost:5173'] });
  const paths = [
    '/homepage', '/taxonomy', '/timeline', '/books/authored', '/books/about', '/media',
    '/quotes', '/testimonials', '/positions', '/search?q=test',
  ];
  await withServer(app, async (baseUrl) => {
    for (const path of paths) {
      const response = await fetch(`${baseUrl}/api/v1${path}`);
      assert.equal(response.status, 503, `${path} should report missing archive data, not 404 or empty success`);
      const body = await response.json();
      assert.equal(body.error.code, 'DATA_SOURCE_UNAVAILABLE');
      assert.equal(body.success, false);
    }
  });
});

test('taxonomy endpoint returns the complete configured category and tag lists', async () => {
  const taxonomy = { categories: [{ id: 'category-1', name: { ar: 'تونس' } }], tags: [{ id: 'tag-1', name: { ar: 'حرية' } }] };
  const app = createApp({
    allowedOrigins: ['http://localhost:5173'],
    contentStore: { async taxonomy() { return taxonomy; } },
  });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/taxonomy`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true, data: taxonomy, error: null, meta: null });
  });
});

test('content query validation rejects unsupported parameters before store access', async () => {
  const app = createApp({ allowedOrigins: ['http://localhost:5173'] });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/media?limit=101`);
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.error.code, 'INVALID_QUERY');
    assert.equal(body.error.fields.limit, 'Must be an integer between 1 and 100.');
  });
});

test('paginated content route passes only validated filters to the store', async () => {
  const calls = [];
  const store = {
    async list(resource, options) {
      calls.push({ resource, options });
      return { items: [{ id: 'test-only-1', titleAr: 'Test fixture only' }], total: 3 };
    },
  };
  const app = createApp({ allowedOrigins: ['http://localhost:5173'], contentStore: store });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/media?page=2&limit=1&type=lecture&year=1998`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=60, must-revalidate');
    assert.match(response.headers.get('server-timing') || '', /^api;dur=\d+\.\d+$/);
    assert.deepEqual(await response.json(), {
      success: true,
      data: [{ id: 'test-only-1', titleAr: 'Test fixture only' }],
      error: null,
      meta: { page: 2, limit: 1, total: 3, totalPages: 3 },
    });
    assert.deepEqual(calls, [{
      resource: 'media',
      options: { page: 2, limit: 1, filters: { type: 'lecture', year: 1998 } },
    }]);
  });
});

test('configured store can return a verified empty list with consistent pagination', async () => {
  const app = createApp({
    allowedOrigins: ['http://localhost:5173'],
    contentStore: { async list() { return { items: [], total: 0 }; } },
  });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/quotes?page=3&limit=7`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      success: true,
      data: [],
      error: null,
      meta: { page: 3, limit: 7, total: 0, totalPages: 0 },
    });
  });
});

test('homepage returns the configured store response through the common envelope', async () => {
  const homepage = { featuredQuotes: [], latestMedia: [], bibliographicHighlights: [] };
  const app = createApp({
    allowedOrigins: ['http://localhost:5173'],
    contentStore: { async homepage() { return homepage; } },
  });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/homepage`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      success: true, data: homepage, error: null, meta: null,
    });
  });
});

test('search validates language and forwards a bounded query to the store', async () => {
  let captured;
  const app = createApp({
    allowedOrigins: ['http://localhost:5173'],
    contentStore: {
      async search(options) {
        captured = options;
        return { items: [], total: 0 };
      },
    },
  });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/search?q=consensus&lang=en`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      success: true,
      data: [],
      error: null,
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    assert.deepEqual(captured, { q: 'consensus', lang: 'en', page: 1, limit: 20 });

    const invalid = await fetch(`${baseUrl}/api/v1/search?q=term&lang=fr`);
    assert.equal(invalid.status, 400);
  });
});

test('search has its own rate limit and returns a clear 429 envelope', async () => {
  const app = createApp({
    allowedOrigins: ['http://localhost:5173'],
    rateLimitOptions: { windowMs: 60_000, general: 10, search: 1 },
    contentStore: { async search() { return { items: [], total: 0 }; } },
  });
  await withServer(app, async (baseUrl) => {
    const first = await fetch(`${baseUrl}/api/v1/search?q=one`);
    assert.equal(first.status, 200);
    const second = await fetch(`${baseUrl}/api/v1/search?q=two`);
    assert.equal(second.status, 429);
    assert.equal(second.headers.get('retry-after') !== null, true);
    assert.deepEqual(await second.json(), {
      success: false,
      data: null,
      error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down and try again shortly.' },
      meta: null,
    });
    const otherRoute = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(otherRoute.status, 200);
  });
});

test('rate limiting uses the socket address unless explicit proxy ranges are trusted', async () => {
  const app = createApp({
    allowedOrigins: ['http://localhost:5173'],
    rateLimitOptions: { windowMs: 60_000, general: 1, search: 1 },
  });
  await withServer(app, async (baseUrl) => {
    const first = await fetch(`${baseUrl}/api/v1/health`, { headers: { 'x-forwarded-for': '192.0.2.1' } });
    assert.equal(first.status, 200);
    const second = await fetch(`${baseUrl}/api/v1/health`, { headers: { 'x-forwarded-for': '198.51.100.2' } });
    assert.equal(second.status, 429);
  });
});
