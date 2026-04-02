// controllers/postsController.js
// ─────────────────────────────────────────────────────────────
// Handles all CRUD operations for the posts table.
// ─────────────────────────────────────────────────────────────

'use strict';

const { getPool } = require('../config/db');

// ── Helpers ───────────────────────────────────────────────────

/** Normalise a row from the DB into the shape the frontend expects */
function normalisePost(row) {
  return {
    id:               row.id,
    title:            row.title,
    platform:         row.platform,
    pillar:           row.pillar,
    status:           row.status,
    date:             row.date ? row.date.toISOString().split('T')[0] : null,
    tone:             row.tone || 'Professional',
    captionIg:        row.instagram_caption || '',
    captionLi:        row.linkedin_caption  || '',
    hashtags:         safeParseHashtags(row.hashtags),
    cta:              row.cta || '',
    image_url:        row.image_url || null,
    created_at:       row.created_at,
    updated_at:       row.updated_at,
  };
}

function safeParseHashtags(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try { return JSON.parse(raw); } catch { return raw.split(',').map(h => h.trim()); }
}

// ── GET /api/posts ────────────────────────────────────────────
async function getAllPosts(req, res) {
  try {
    const db = getPool();
    const { platform, pillar, status, search } = req.query;

    let sql = 'SELECT * FROM posts WHERE 1=1';
    const params = [];

    if (platform) { sql += ' AND platform = ?'; params.push(platform); }
    if (pillar)   { sql += ' AND pillar = ?';   params.push(pillar); }
    if (status)   { sql += ' AND status = ?';   params.push(status); }
    if (search)   {
      sql += ' AND (title LIKE ? OR instagram_caption LIKE ? OR linkedin_caption LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    sql += ' ORDER BY date DESC, created_at DESC';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows.map(normalisePost), total: rows.length });
  } catch (err) {
    console.error('getAllPosts error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch posts' });
  }
}

// ── GET /api/posts/:id ────────────────────────────────────────
async function getPostById(req, res) {
  try {
    const db = getPool();
    const [rows] = await db.query('SELECT * FROM posts WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Post not found' });
    res.json({ success: true, data: normalisePost(rows[0]) });
  } catch (err) {
    console.error('getPostById error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch post' });
  }
}

// ── POST /api/posts ───────────────────────────────────────────
async function createPost(req, res) {
  try {
    const db = getPool();
    const {
      title, platform, pillar, status = 'Draft', date, tone = 'Professional',
      instagram_caption, linkedin_caption, hashtags, cta, image_url,
    } = req.body;

    if (!title) return res.status(400).json({ success: false, error: 'title is required' });

    const hashtagsStr = Array.isArray(hashtags) ? JSON.stringify(hashtags) : (hashtags || '[]');

    const [result] = await db.query(
      `INSERT INTO posts
        (title, platform, pillar, status, date, tone, instagram_caption, linkedin_caption, hashtags, cta, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, platform || 'Instagram', pillar || 'Education', status,
       date || null, tone, instagram_caption || '', linkedin_caption || '',
       hashtagsStr, cta || '', image_url || null]
    );

    const [rows] = await db.query('SELECT * FROM posts WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: normalisePost(rows[0]) });
  } catch (err) {
    console.error('createPost error:', err);
    res.status(500).json({ success: false, error: 'Failed to create post' });
  }
}

// ── PUT /api/posts/:id ────────────────────────────────────────
async function updatePost(req, res) {
  try {
    const db = getPool();
    const allowed = ['title','platform','pillar','status','date','tone',
                     'instagram_caption','linkedin_caption','hashtags','cta','image_url'];

    const fields = [];
    const values = [];

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(
          key === 'hashtags' && Array.isArray(req.body[key])
            ? JSON.stringify(req.body[key])
            : req.body[key]
        );
      }
    }

    if (!fields.length) return res.status(400).json({ success: false, error: 'No fields to update' });

    values.push(req.params.id);
    await db.query(`UPDATE posts SET ${fields.join(', ')} WHERE id = ?`, values);

    const [rows] = await db.query('SELECT * FROM posts WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, error: 'Post not found' });

    res.json({ success: true, data: normalisePost(rows[0]) });
  } catch (err) {
    console.error('updatePost error:', err);
    res.status(500).json({ success: false, error: 'Failed to update post' });
  }
}

// ── DELETE /api/posts/:id ─────────────────────────────────────
async function deletePost(req, res) {
  try {
    const db = getPool();
    const [result] = await db.query('DELETE FROM posts WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Post not found' });
    }
    res.json({ success: true, message: 'Post deleted', id: parseInt(req.params.id) });
  } catch (err) {
    console.error('deletePost error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete post' });
  }
}

// ── GET /api/posts/stats ──────────────────────────────────────
async function getStats(req, res) {
  try {
    const db = getPool();
    const [[totals]] = await db.query(`
      SELECT
        COUNT(*)                                           AS total,
        SUM(status = 'Draft')                             AS drafts,
        SUM(status = 'Ready')                             AS ready,
        SUM(platform = 'Instagram')                       AS instagram,
        SUM(platform = 'LinkedIn')                        AS linkedin,
        SUM(date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)) AS this_week
      FROM posts
    `);
    res.json({ success: true, data: totals });
  } catch (err) {
    console.error('getStats error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch stats' });
  }
}

module.exports = { getAllPosts, getPostById, createPost, updatePost, deletePost, getStats };
