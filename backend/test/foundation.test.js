import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePositiveInteger, parseBoundedText, QueryValidationError } from '../src/middleware/validateQuery.js';
import { sendSuccess, sendFailure } from '../src/lib/response.js';

function mockResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('pagination parser applies defaults and rejects out-of-range values', () => {
  assert.equal(parsePositiveInteger(undefined, 'page', { defaultValue: 1 }), 1);
  assert.equal(parsePositiveInteger('25', 'limit', { max: 100 }), 25);
  assert.throws(() => parsePositiveInteger('101', 'limit', { max: 100 }), QueryValidationError);
  assert.throws(() => parsePositiveInteger('1e2', 'page'), QueryValidationError);
});

test('bounded text parser trims and rejects empty required input', () => {
  assert.equal(parseBoundedText('  بحث  ', 'q', { required: true }), 'بحث');
  assert.throws(() => parseBoundedText('  ', 'q', { required: true }), QueryValidationError);
});

test('success and failure helpers return the shared envelope', () => {
  const ok = mockResponse();
  sendSuccess(ok, { status: 'ok' });
  assert.deepEqual(ok.body, { success: true, data: { status: 'ok' }, error: null, meta: null });

  const failure = mockResponse();
  sendFailure(failure, { code: 'INVALID_QUERY', message: 'Invalid.', fields: { page: 'Bad.' } }, 400);
  assert.equal(failure.statusCode, 400);
  assert.deepEqual(failure.body, {
    success: false, data: null,
    error: { code: 'INVALID_QUERY', message: 'Invalid.', fields: { page: 'Bad.' } },
    meta: null,
  });
});
