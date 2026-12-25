import { getApplicationReadiness } from '../services/health.service.js';
import { sendSuccess } from '../lib/response.js';

export function getHealth(_req, res) {
  return sendSuccess(res, getApplicationReadiness());
}
