import { sendFailure, sendSuccess } from '../lib/response.js';
import { parseBoundedText, parsePositiveInteger, QueryValidationError } from '../middleware/validateQuery.js';
import { requireArchiveStore } from '../services/archive-data.js';

function rejectUnknownParameters(query, allowed) {
  const unknown = Object.keys(query).filter((key) => !allowed.includes(key));
  if (unknown.length) {
    throw new QueryValidationError(Object.fromEntries(unknown.map((key) => [key, 'Unsupported parameter.'])));
  }
}

function parseOptionalText(query, field, maxLength = 100) {
  const value = query[field];
  if (value === undefined) return undefined;
  return parseBoundedText(value, field, { required: true, maxLength });
}

function parsePagination(query, allowedFilters = []) {
  rejectUnknownParameters(query, ['page', 'limit', ...allowedFilters]);
  const page = parsePositiveInteger(query.page, 'page', { defaultValue: 1 });
  const limit = parsePositiveInteger(query.limit, 'limit', { defaultValue: 20, max: 100 });
  const filters = {};
  for (const field of allowedFilters) {
    if (field === 'year' && query.year !== undefined) {
      filters.year = parsePositiveInteger(query.year, 'year', { max: 2100 });
    } else if (query[field] !== undefined) {
      filters[field] = parseOptionalText(query, field);
    }
  }
  return { page, limit, filters };
}

function sendList(res, result, page, limit) {
  if (!result || !Array.isArray(result.items) || !Number.isSafeInteger(result.total) || result.total < 0) {
    throw new TypeError('Archive store returned an invalid list result.');
  }
  return sendSuccess(res, result.items, {
    page,
    limit,
    total: result.total,
    totalPages: result.total === 0 ? 0 : Math.ceil(result.total / limit),
  });
}

export function createContentController(store) {
  return {
    async homepage(_req, res) {
      const archive = requireArchiveStore(store);
      if (typeof archive.homepage !== 'function') throw new TypeError('Archive store does not implement homepage().');
      return sendSuccess(res, await archive.homepage());
    },

    async taxonomy(_req, res) {
      const archive = requireArchiveStore(store);
      if (typeof archive.taxonomy !== 'function') throw new TypeError('Archive store does not implement taxonomy().');
      return sendSuccess(res, await archive.taxonomy());
    },

    list(resource, allowedFilters = []) {
      return async (req, res) => {
        const { page, limit, filters } = parsePagination(req.query, allowedFilters);
        const archive = requireArchiveStore(store);
        if (typeof archive.list !== 'function') throw new TypeError('Archive store does not implement list().');
        const result = await archive.list(resource, { page, limit, filters });
        return sendList(res, result, page, limit);
      };
    },

    async getPosition(req, res) {
      const id = String(req.params.id || '').trim();
      if (!id || id.length > 100 || !/^[A-Za-z0-9_-]+$/.test(id)) {
        throw new QueryValidationError({ id: 'Invalid position identifier.' });
      }
      const archive = requireArchiveStore(store);
      if (typeof archive.getPositionById !== 'function') throw new TypeError('Archive store does not implement getPositionById().');
      const result = await archive.getPositionById(id);
      if (!result) {
        return sendFailure(res, { code: 'NOT_FOUND', message: 'The requested topic was not found.' }, 404);
      }
      return sendSuccess(res, result);
    },

    async getBook(req, res) {
      const id = String(req.params.id || '').trim();
      if (!id || id.length > 100 || !/^[A-Za-z0-9_-]+$/.test(id)) {
        throw new QueryValidationError({ id: 'Invalid book identifier.' });
      }
      const archive = requireArchiveStore(store);
      if (typeof archive.getBookById !== 'function') throw new TypeError('Archive store does not implement getBookById().');
      const result = await archive.getBookById(id);
      if (!result) {
        return sendFailure(res, { code: 'NOT_FOUND', message: 'The requested book was not found.' }, 404);
      }
      return sendSuccess(res, result);
    },

    async getArticle(req, res) {
      const id = String(req.params.id || '').trim();
      if (!id || id.length > 100 || !/^[A-Za-z0-9_-]+$/.test(id)) {
        throw new QueryValidationError({ id: 'Invalid article identifier.' });
      }
      const archive = requireArchiveStore(store);
      if (typeof archive.getArticleById !== 'function') throw new TypeError('Archive store does not implement getArticleById().');
      const result = await archive.getArticleById(id);
      if (!result) {
        return sendFailure(res, { code: 'NOT_FOUND', message: 'The requested article was not found.' }, 404);
      }
      return sendSuccess(res, result);
    },

    async search(req, res) {
      rejectUnknownParameters(req.query, ['q', 'lang', 'page', 'limit']);
      const q = parseBoundedText(req.query.q, 'q', { required: true, maxLength: 200 });
      const lang = req.query.lang === undefined ? 'ar' : parseOptionalText(req.query, 'lang', 2);
      if (!['ar', 'en'].includes(lang)) throw new QueryValidationError({ lang: 'Must be ar or en.' });
      const page = parsePositiveInteger(req.query.page, 'page', { defaultValue: 1 });
      const limit = parsePositiveInteger(req.query.limit, 'limit', { defaultValue: 20, max: 100 });
      const archive = requireArchiveStore(store);
      if (typeof archive.search !== 'function') throw new TypeError('Archive store does not implement search().');
      const result = await archive.search({ q, lang, page, limit });
      return sendList(res, result, page, limit);
    },
  };
}
