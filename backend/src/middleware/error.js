import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `No route for ${req.method} ${req.originalUrl}` } });
}

// One place that turns every error into a clear JSON reply: { error: { code, message, details? } }
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
  }
  if (err?.code === 11000) { // MongoDB duplicate key
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'value';
    const message = field === 'email' ? 'An account with this email already exists.' : `This ${field} is already used.`;
    return res.status(409).json({ error: { code: 'DUPLICATE', message, details: [{ field, message }] } });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: `Invalid ${err.path}.` } });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'BAD_JSON', message: 'The request body is not valid JSON.' } });
  }
  if (!config.isTest) console.error(err);
  return res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Something went wrong on the server. Please try again.' } });
}
