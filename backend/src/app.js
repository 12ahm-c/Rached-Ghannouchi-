import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/health.routes.js';
import { createContentRoutes } from './routes/content.routes.js';
import { sendFailure } from './lib/response.js';
import { QueryValidationError } from './middleware/validateQuery.js';
import { ArchiveDataUnavailableError } from './services/archive-data.js';

const DEFAULT_RATE_LIMITS = Object.freeze({
  windowMs: 15 * 60 * 1000,
  general: 300,
  search: 120,
  maxTrackedClients: 20_000,
});

function createApiRateLimiter(options = {}) {
  const limits = { ...DEFAULT_RATE_LIMITS, ...options };
  const clients = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const isSearch = req.method === 'GET' && req.path === '/search';
    const policy = isSearch ? 'search' : 'general';
    const limit = isSearch ? limits.search : limits.general;
    const clientAddress = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${policy}:${clientAddress}`;
    let entry = clients.get(key);

    if (!entry || entry.resetAt <= now) {
      if (!entry && clients.size >= limits.maxTrackedClients) {
        for (const [clientKey, clientEntry] of clients) {
          if (clientEntry.resetAt <= now) clients.delete(clientKey);
        }
        if (clients.size >= limits.maxTrackedClients) {
          res.setHeader('Retry-After', String(Math.ceil(limits.windowMs / 1000)));
          return sendFailure(res, {
            code: 'RATE_LIMIT_CAPACITY',
            message: 'The API is temporarily at capacity. Please try again shortly.',
          }, 503);
        }
      }
      entry = { count: 0, resetAt: now + limits.windowMs };
      clients.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, limit - entry.count);
    const resetSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('RateLimit-Limit', String(limit));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSeconds));

    if (entry.count > limit) {
      res.setHeader('Retry-After', String(resetSeconds));
      res.setHeader('Cache-Control', 'no-store');
      return sendFailure(res, {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please slow down and try again shortly.',
      }, 429);
    }

    return next();
  };
}

export function createApp({
  allowedOrigins = ['http://localhost:5173'],
  contentStore = null,
  trustedProxyIps = [],
  rateLimitOptions,
} = {}) {
  const app = express();
  const originSet = new Set(allowedOrigins);
  if (!Array.isArray(trustedProxyIps) || trustedProxyIps.some((entry) => !entry || entry === '*')) {
    throw new TypeError('trustedProxyIps must contain explicit proxy IP addresses or CIDR ranges.');
  }
  app.set('trust proxy', trustedProxyIps.length ? trustedProxyIps : false);

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    const startedAt = process.hrtime.bigint();
    const writeHead = res.writeHead;
    res.writeHead = function writeHeadWithTiming(...args) {
      if (!res.hasHeader('Server-Timing')) {
        const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
        res.setHeader('Server-Timing', `api;dur=${durationMs.toFixed(1)}`);
      }
      return writeHead.apply(this, args);
    };
    next();
  });
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    // HSTS applies only after HTTPS has been confirmed at this process or a
    // specifically trusted reverse proxy. Do not emit it over plain HTTP.
    if (req.secure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    }
    next();
  });
  app.use(cors({
    origin(origin, callback) {
      if (!origin || originSet.has(origin)) return callback(null, true);
      return callback(new Error('Origin not allowed'));
    },
    methods: ['GET', 'HEAD', 'OPTIONS'],
    exposedHeaders: ['Server-Timing'],
  }));
  app.use((req, res, next) => {
    const requestOrigin = req.get('Origin');
    if (requestOrigin && originSet.has(requestOrigin)) {
      res.setHeader('Timing-Allow-Origin', requestOrigin);
    }
    next();
  });
  app.use('/api/v1', createApiRateLimiter(rateLimitOptions));
  app.use(express.json({ limit: '20kb' }));
  app.use('/api/v1', healthRoutes);
  app.use('/api/v1', (req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/health')) {
      res.setHeader('Cache-Control', 'public, max-age=60, must-revalidate');
    }
    next();
  });
  app.use('/api/v1', createContentRoutes({ store: contentStore }));

  app.use((_req, res) => sendFailure(res, {
    code: 'NOT_FOUND', message: 'The requested resource was not found.',
  }, 404));

  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof QueryValidationError) {
      return sendFailure(res, { code: err.code, message: err.message, fields: err.fields }, err.status);
    }
    if (err instanceof ArchiveDataUnavailableError) {
      return sendFailure(res, { code: err.code, message: 'Archive content is not available.' }, err.status);
    }
    if (err?.type === 'entity.too.large') {
      return sendFailure(res, { code: 'PAYLOAD_TOO_LARGE', message: 'The request is too large.' }, 413);
    }
    if (err?.type === 'entity.parse.failed') {
      return sendFailure(res, { code: 'INVALID_JSON', message: 'The request body is invalid.' }, 400);
    }
    if (err?.message === 'Origin not allowed') {
      return sendFailure(res, { code: 'ORIGIN_NOT_ALLOWED', message: 'This origin is not allowed.' }, 403);
    }
    // Internal details are intentionally not returned to clients.
    console.error('API request failed:', err?.name || 'Error');
    return sendFailure(res, { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' }, 500);
  });
  return app;
}
