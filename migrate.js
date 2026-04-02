// db/migrate.js
// ─────────────────────────────────────────────────────────────
// Run once: node db/migrate.js
// Creates the posts table in Railway MySQL
// ─────────────────────────────────────────────────────────────

'use strict';

require('dotenv').config();
const { getPool } = require('../config/db');

const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS posts (
  id                INT          AUTO_INCREMENT PRIMARY KEY,
  title             TEXT         NOT NULL,
  platform          VARCHAR(50)  NOT NULL DEFAULT 'Instagram',
  pillar            VARCHAR(100) NOT NULL DEFAULT 'Education',
  status            VARCHAR(50)  NOT NULL DEFAULT 'Draft',
  date              DATE,
  instagram_caption TEXT,
  linkedin_caption  TEXT,
  hashtags          TEXT,
  cta               TEXT,
  image_url         TEXT,
  tone              VARCHAR(50)  DEFAULT 'Professional',
  created_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status   (status),
  INDEX idx_platform (platform),
  INDEX idx_pillar   (pillar),
  INDEX idx_date     (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

async function migrate() {
  console.log('🚀  Running migration…');
  try {
    const db = getPool();
    await db.query(CREATE_TABLE);
    console.log('✅  Table `posts` ready.');
    process.exit(0);
  } catch (err) {
    console.error('❌  Migration failed:', err.message);
    process.exit(1);
  }
}

migrate();
