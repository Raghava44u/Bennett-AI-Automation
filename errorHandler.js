// middleware/errorHandler.js

'use strict';

/** Global error handler — must have 4 params for Express to treat it as error middleware */
function errorHandler(err, req, res, _next) {
  const status = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';
  console.error(`[${new Date().toISOString()}] ERROR ${status}:`, message);
  if (process.env.NODE_ENV !== 'production') console.error(err.stack);
  res.status(status).json({ success: false, error: message });
}

/** 404 handler — mounted after all routes */
function notFound(req, res) {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.path} not found` });
}

module.exports = { errorHandler, notFound };
