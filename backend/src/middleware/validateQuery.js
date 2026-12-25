export class QueryValidationError extends Error {
  constructor(fields) {
    super('The request parameters are invalid.');
    this.name = 'QueryValidationError';
    this.fields = fields;
    this.status = 400;
    this.code = 'INVALID_QUERY';
  }
}

export function parsePositiveInteger(value, field, { defaultValue, max } = {}) {
  if (value === undefined && defaultValue !== undefined) return defaultValue;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw new QueryValidationError({ [field]: 'Must be a positive integer.' });
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || (max !== undefined && parsed > max)) {
    const message = max ? `Must be an integer between 1 and ${max}.` : 'Must be a positive integer.';
    throw new QueryValidationError({ [field]: message });
  }
  return parsed;
}

export function parseBoundedText(value, field, { required = false, maxLength = 200 } = {}) {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string') {
    throw new QueryValidationError({ [field]: 'Must be text.' });
  }
  const trimmed = value.trim();
  if (!trimmed && required) throw new QueryValidationError({ [field]: 'Must not be empty.' });
  if (trimmed.length > maxLength) {
    throw new QueryValidationError({ [field]: `Must be no longer than ${maxLength} characters.` });
  }
  return trimmed;
}
