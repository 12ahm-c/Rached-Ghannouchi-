const configuredBase = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:3001/api/v1';
export const API_BASE_URL = configuredBase.replace(/\/$/, '');
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1$/, '');

const CACHE_PREFIX = 'rg_archive_v2:';
const CACHE_TTL_MS = 5 * 60 * 1000; // Fresh for 5 minutes; still served immediately when stale while revalidating
const memoryCache = new Map();
const inFlightRequests = new Map();

function hasStorage() {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

function readLocalCache(key) {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !('value' in parsed)) return null;
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  const entry = { ts: Date.now(), value };
  memoryCache.set(key, entry);
  if (!hasStorage()) return;
  try {
    // Only persist compact/primary keys so localStorage stays well within quota
    const serialized = JSON.stringify(entry);
    if (serialized.length < 700_000) {
      window.localStorage.setItem(CACHE_PREFIX + key, serialized);
    }
  } catch {
    // Ignore quota errors; memoryCache still serves instant data
  }
}

export function getCachedEntry(key) {
  const hit = memoryCache.get(key) || readLocalCache(key);
  if (!hit) return null;
  return { value: hit.value, isFresh: Date.now() - hit.ts < CACHE_TTL_MS };
}

export function getCachedValue(key) {
  return getCachedEntry(key)?.value ?? null;
}

export function resolveAssetUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/api/')) return `${API_ORIGIN}${url}`;
  return url;
}

export class ApiError extends Error {
  constructor(message, { status, code, fields } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function endpoint(path, params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  const suffix = query.toString();
  return `${path.replace(/^\//, '')}${suffix ? `?${suffix}` : ''}`;
}

export function pageCacheKey(pageKey, { page = 1, limit = 20, filters = {} } = {}) {
  if (pageKey === 'homepage') return 'homepage';
  if (pageKey === 'taxonomy') return 'taxonomy';
  const sortedFilters = Object.entries(filters || {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  return `${pageKey}|p=${page}|l=${limit}|f=${JSON.stringify(sortedFilters)}`;
}

export async function apiGet(path, { signal, bypassCache = false } = {}) {
  const normalizedPath = path.replace(/^\//, '');
  if (!bypassCache && !signal && inFlightRequests.has(normalizedPath)) {
    return inFlightRequests.get(normalizedPath);
  }

  const run = async () => {
    let response;
    try {
      response = await fetch(`${API_BASE_URL}/${normalizedPath}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      });
    } catch (cause) {
      if (cause?.name === 'AbortError') throw cause;
      throw new ApiError('Unable to connect to the API.', { code: 'NETWORK_ERROR' });
    }

    let body;
    try {
      body = await response.json();
    } catch {
      throw new ApiError('The server returned an unexpected response.', { status: response.status, code: 'INVALID_RESPONSE' });
    }

    if (!body || typeof body.success !== 'boolean' || !Object.hasOwn(body, 'data') || !Object.hasOwn(body, 'error') || !Object.hasOwn(body, 'meta')) {
      throw new ApiError('The server returned an unexpected response.', { status: response.status, code: 'INVALID_ENVELOPE' });
    }
    if (!response.ok || !body.success) {
      throw new ApiError(body.error?.message || 'The request could not be completed.', {
        status: response.status,
        code: body.error?.code || 'API_ERROR',
        fields: body.error?.fields,
      });
    }
    const result = { data: body.data, meta: body.meta };
    writeCache(`GET:${normalizedPath}`, result);
    return result;
  };

  const promise = run();
  if (!signal) {
    inFlightRequests.set(normalizedPath, promise);
    promise.finally(() => inFlightRequests.delete(normalizedPath)).catch(() => {});
  }
  return promise;
}

const pageRoutes = {
  biography: ['timeline'],
  achievements: ['achievements'],
  media: ['media'],
  quotes: ['quotes'],
  testimonials: ['testimonials'],
  positions: ['positions'],
  articles: ['articles'],
};

export function getHealth(options) {
  return apiGet('health', options);
}

export async function getHomepage(options) {
  const result = await apiGet('homepage', options);
  writeCache('homepage', result);
  return result;
}

export async function getTaxonomy(options) {
  const result = await apiGet('taxonomy', options);
  writeCache('taxonomy', result);
  return result;
}

export async function getGallery({ page = 1, limit = 24, signal } = {}) {
  const result = await apiGet(endpoint('gallery', { page, limit }), { signal });
  writeCache(pageCacheKey('gallery', { page, limit }), result);
  return result;
}

export async function getPositionById(id, options) {
  const result = await apiGet(`positions/${encodeURIComponent(id)}`, options);
  writeCache(`position:${id}`, result);
  return result;
}

export async function getBookById(id, options) {
  const result = await apiGet(`books/${encodeURIComponent(id)}`, options);
  writeCache(`book:${id}`, result);
  return result;
}

export async function getArticleById(id, options) {
  const result = await apiGet(`articles/${encodeURIComponent(id)}`, options);
  writeCache(`article:${id}`, result);
  return result;
}

export async function getPageContent(pageKey, { page = 1, limit = 20, filters = {}, signal } = {}) {
  if (pageKey === 'homepage') return getHomepage({ signal });

  const params = { page, limit, ...filters };
  if (pageKey === 'books') {
    const [authored, about] = await Promise.allSettled([
      apiGet(endpoint('books/authored', params), { signal }),
      apiGet(endpoint('books/about', { page, limit }), { signal }),
    ]);
    const section = (result) => result.status === 'fulfilled'
      ? { status: 'success', data: result.value.data, meta: result.value.meta, error: null }
      : { status: 'error', data: null, meta: null, error: result.reason };
    const authoredResult = section(authored);
    const aboutResult = section(about);
    const combined = {
      data: { authored: authoredResult, about: aboutResult },
      meta: { authored: authoredResult.meta, about: aboutResult.meta },
    };
    if (authoredResult.status === 'success' || aboutResult.status === 'success') {
      writeCache(pageCacheKey('books', { page, limit, filters }), combined);
    }
    return combined;
  }

  const route = pageRoutes[pageKey];
  if (!route) throw new ApiError('This content route is not configured.', { code: 'UNKNOWN_CONTENT_ROUTE' });
  const result = await apiGet(endpoint(route[0], params), { signal });
  writeCache(pageCacheKey(pageKey, { page, limit, filters }), result);
  return result;
}

export function searchArchive({ q, lang = 'ar', page = 1, limit = 20, signal }) {
  return apiGet(endpoint('search', { q, lang, page, limit }), { signal });
}

let prefetchedOnce = false;
export function prefetchAllArchiveData() {
  if (prefetchedOnce) return;
  prefetchedOnce = true;
  const tasks = [
    () => (getCachedEntry('taxonomy')?.isFresh ? null : getTaxonomy()),
    () => (getCachedEntry(pageCacheKey('books', { page: 1, limit: 100 }))?.isFresh ? null : getPageContent('books', { page: 1, limit: 100 })),
    () => (getCachedEntry(pageCacheKey('articles', { page: 1, limit: 24 }))?.isFresh ? null : getPageContent('articles', { page: 1, limit: 24 })),
    () => (getCachedEntry(pageCacheKey('positions', { page: 1, limit: 24 }))?.isFresh ? null : getPageContent('positions', { page: 1, limit: 24 })),
    () => (getCachedEntry(pageCacheKey('quotes', { page: 1, limit: 24 }))?.isFresh ? null : getPageContent('quotes', { page: 1, limit: 24 })),
    () => (getCachedEntry(pageCacheKey('biography', { page: 1, limit: 100 }))?.isFresh ? null : getPageContent('biography', { page: 1, limit: 100 })),
    () => (getCachedEntry(pageCacheKey('testimonials', { page: 1, limit: 100 }))?.isFresh ? null : getPageContent('testimonials', { page: 1, limit: 100 })),
    () => (getCachedEntry(pageCacheKey('achievements', { page: 1, limit: 100 }))?.isFresh ? null : getPageContent('achievements', { page: 1, limit: 100 })),
    () => (getCachedEntry(pageCacheKey('media', { page: 1, limit: 24 }))?.isFresh ? null : getPageContent('media', { page: 1, limit: 24 })),
    () => (getCachedEntry(pageCacheKey('gallery', { page: 1, limit: 24 }))?.isFresh ? null : getGallery({ page: 1, limit: 24 })),
  ];

  // Quietly warm caches in small batches without blocking first paint
  const run = async () => {
    for (const task of tasks) {
      try {
        const res = task();
        if (res && typeof res.then === 'function') await res;
      } catch {
        // Ignore prefetch errors; normal navigation will retry
      }
    }
  };
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => { void run(); }, { timeout: 1200 });
  } else {
    setTimeout(() => { void run(); }, 300);
  }
}
