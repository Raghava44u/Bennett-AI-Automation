// server.js
// ─────────────────────────────────────────────────────────────
// SoAI Dashboard — Express Backend
// Bennett University | School of Artificial Intelligence
// ─────────────────────────────────────────────────────────────

'use strict';

require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');

const { testConnection }             = require('./config/db');
const postsRouter                    = require('./routes/posts');
const generateRouter                 = require('./routes/generate');
const { errorHandler, notFound }     = require('./middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── Security ──────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// ── CORS ──────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (curl, Postman, same-origin)
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      return cb(null, true);
    }
    cb(new Error(`CORS blocked: ${origin}`));
  },
  methods:     ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// ── Body parsing ──────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));  // 10mb for base64 images
app.use(express.urlencoded({ extended: true }));

// ── Logging ───────────────────────────────────────────────────
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── Rate limiting ─────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please try again later.' },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 10,             // 10 AI calls per minute per IP
  message: { success: false, error: 'AI generation rate limit reached. Wait 1 minute.' },
});

app.use('/api/', apiLimiter);
app.use('/api/generate', aiLimiter);

// ── Health check ──────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'SoAI Dashboard API',
    env: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// ── Routes ────────────────────────────────────────────────────
app.use('/api/posts',    postsRouter);
app.use('/api/generate', generateRouter);

// ── 404 + Error handlers ──────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────
async function start() {
  await testConnection();

  app.listen(PORT, () => {
    console.log('');
    console.log('╔══════════════════════════════════════════╗');
    console.log('║   SoAI Dashboard API — Bennett Univ.     ║');
    console.log(`║   Running on http://localhost:${PORT}        ║`);
    console.log(`║   ENV: ${(process.env.NODE_ENV || 'development').padEnd(32)}║`);
    console.log('╚══════════════════════════════════════════╝');
    console.log('');
    console.log('  GET  /health');
    console.log('  GET  /api/posts');
    console.log('  GET  /api/posts/stats');
    console.log('  POST /api/posts');
    console.log('  PUT  /api/posts/:id');
    console.log('  DEL  /api/posts/:id');
    console.log('  POST /api/generate');
    console.log('  POST /api/generate-image');
    console.log('');
  });
}

start();
