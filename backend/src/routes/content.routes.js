import { Router } from 'express';
import { createContentController } from '../controllers/content.controller.js';
import { getGalleryImagePath, getGalleryImageVersion, getGalleryImageWebpPath, loadGalleryItems } from '../services/gallery-service.js';
import { getBookCoverPath, getBookCoverVersion, getBookCoverWebpPath } from '../services/book-cover-service.js';
import { sendFailure, sendSuccess } from '../lib/response.js';

function acceptsWebp(req) {
  const accept = req.get('Accept') || '';
  return /(?:^|,)\s*image\/webp\b/i.test(accept) && Boolean(req.accepts('image/webp'));
}

export function createContentRoutes({ store = null } = {}) {
  const router = Router();
  const content = createContentController(store);

  router.get('/homepage', (req, res, next) => Promise.resolve(content.homepage(req, res)).catch(next));
  router.get('/taxonomy', (req, res, next) => Promise.resolve(content.taxonomy(req, res)).catch(next));
  router.get('/timeline', (req, res, next) => Promise.resolve(content.list('timeline', ['phase'])(req, res)).catch(next));
  router.get('/achievements', (req, res, next) => Promise.resolve(content.list('achievements')(req, res)).catch(next));
  router.get('/books/authored', (req, res, next) => Promise.resolve(content.list('booksAuthored', ['category'])(req, res)).catch(next));
  router.get('/books/about', (req, res, next) => Promise.resolve(content.list('booksAbout', ['category'])(req, res)).catch(next));
  router.get('/articles', (req, res, next) => Promise.resolve(content.list('articles', ['year', 'q'])(req, res)).catch(next));
  router.get('/articles/:id', (req, res, next) => Promise.resolve(content.getArticle(req, res)).catch(next));
  router.get('/books/covers/:bookNumber', (req, res) => {
    const originalPath = getBookCoverPath(req.params.bookNumber);
    if (!originalPath) {
      return sendFailure(res, { code: 'NOT_FOUND', message: 'Book cover not found.' }, 404);
    }
    const optimizedPath = getBookCoverWebpPath(req.params.bookNumber);
    const webpPath = acceptsWebp(req) ? optimizedPath : null;
    const coverPath = webpPath || originalPath;
    const versioned = String(req.query.v || '') === String(getBookCoverVersion(req.params.bookNumber));
    if (optimizedPath) res.vary('Accept');
    res.setHeader('Cache-Control', versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return res.sendFile(coverPath);
  });
  router.get('/books/:id', (req, res, next) => Promise.resolve(content.getBook(req, res)).catch(next));
  router.get('/media', (req, res, next) => Promise.resolve(content.list('media', ['type', 'year', 'collection', 'q'])(req, res)).catch(next));
  router.get('/quotes', (req, res, next) => Promise.resolve(content.list('quotes', ['theme'])(req, res)).catch(next));
  router.get('/testimonials', (req, res, next) => Promise.resolve(content.list('testimonials')(req, res)).catch(next));
  router.get('/positions', (req, res, next) => Promise.resolve(content.list('positions', ['category', 'tag'])(req, res)).catch(next));
  router.get('/positions/:id', (req, res, next) => Promise.resolve(content.getPosition(req, res)).catch(next));
  router.get('/search', (req, res, next) => Promise.resolve(content.search(req, res)).catch(next));

  router.get('/gallery', (req, res) => {
    const items = loadGalleryItems();
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '24'), 10) || 24));
    const start = (page - 1) * limit;
    return sendSuccess(res, items.slice(start, start + limit), {
      page,
      limit,
      total: items.length,
      totalPages: items.length === 0 ? 0 : Math.ceil(items.length / limit),
    });
  });

  router.get('/gallery/images/:filename', (req, res) => {
    const originalPath = getGalleryImagePath(req.params.filename);
    if (!originalPath) {
      return sendFailure(res, { code: 'NOT_FOUND', message: 'Image not found.' }, 404);
    }
    const optimizedPath = getGalleryImageWebpPath(req.params.filename);
    const webpPath = acceptsWebp(req) ? optimizedPath : null;
    const imagePath = webpPath || originalPath;
    const versioned = String(req.query.v || '') === String(getGalleryImageVersion(req.params.filename));
    if (optimizedPath) res.vary('Accept');
    res.setHeader('Cache-Control', versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return res.sendFile(imagePath);
  });

  return router;
}
