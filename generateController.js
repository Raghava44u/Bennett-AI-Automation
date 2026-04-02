// controllers/generateController.js
// ─────────────────────────────────────────────────────────────
// Handles POST /api/generate and POST /api/generate-image
// ─────────────────────────────────────────────────────────────

'use strict';

const { generateAIContent } = require('../services/aiService');
const { generateImage }     = require('../services/imageService');
const { getPool }           = require('../config/db');

// ── POST /api/generate ────────────────────────────────────────
async function generateContent(req, res) {
  try {
    const { topic, platform, pillar, tone } = req.body;

    if (!topic) {
      return res.status(400).json({ success: false, error: 'topic is required' });
    }

    const content = await generateAIContent({
      topic,
      platform: platform || 'Both',
      pillar:   pillar   || 'Education',
      tone:     tone     || 'Professional',
    });

    res.json({ success: true, data: content });
  } catch (err) {
    console.error('generateContent error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
}

// ── POST /api/generate-image ──────────────────────────────────
async function generateImageHandler(req, res) {
  try {
    const { topic, prompt, post_id } = req.body;

    if (!topic && !prompt) {
      return res.status(400).json({ success: false, error: 'topic or prompt is required' });
    }

    const result = await generateImage({ topic, prompt });

    // If post_id provided, save image_url to that post
    if (post_id) {
      try {
        const db = getPool();
        await db.query('UPDATE posts SET image_url = ? WHERE id = ?', [result.image_url, post_id]);
      } catch (dbErr) {
        console.warn('Could not save image_url to post:', dbErr.message);
      }
    }

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('generateImage error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = { generateContent, generateImageHandler };
