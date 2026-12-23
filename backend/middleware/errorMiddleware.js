const { validationResult } = require('express-validator');

function validateRequest(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(Object.assign(new Error('Please correct the invalid request fields.'), {
      status: 400,
      details: errors.array().map(error => ({ field: error.path, message: error.msg }))
    }));
  }
  return next();
}

function notFound(req, _res, next) {
  next(Object.assign(new Error(`Route not found: ${req.method} ${req.originalUrl}`), { status: 404 }));
}

function errorHandler(error, _req, res, _next) {
  if (error.code === 11000) {
    return res.status(409).json({ error: 'A record with that value already exists.' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ error: error.message });
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({
    error: status >= 500 ? 'An unexpected server error occurred.' : error.message,
    ...(error.details ? { details: error.details } : {})
  });
}

module.exports = { validateRequest, notFound, errorHandler };
