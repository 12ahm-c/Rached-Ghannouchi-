export function sendSuccess(res, data, meta = null, status = 200) {
  return res.status(status).json({ success: true, data, error: null, meta });
}

export function sendFailure(res, { code, message, fields } = {}, status = 500) {
  const error = {
    code: code || 'INTERNAL_ERROR',
    message: message || 'An unexpected error occurred.',
  };
  if (fields && Object.keys(fields).length) error.fields = fields;
  return res.status(status).json({ success: false, data: null, error, meta: null });
}
