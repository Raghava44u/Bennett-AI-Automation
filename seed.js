// db/seed.js
// ─────────────────────────────────────────────────────────────
// Run once after migrate: node db/seed.js
// Inserts sample posts into Railway MySQL
// ─────────────────────────────────────────────────────────────

'use strict';

require('dotenv').config();
const { getPool } = require('../config/db');

const SEED_POSTS = [
  {
    title: 'How AI is Revolutionizing Medical Diagnostics',
    platform: 'Instagram', pillar: 'Education', status: 'Ready',
    date: '2025-07-05', tone: 'Educational',
    instagram_caption: `🧠 AI is now detecting diseases with accuracy that rivals top specialists. From reading MRI scans to predicting diabetic retinopathy — we're at the frontier of a medical revolution.\n\nAt Bennett's School of AI, we're training the minds that will build these systems. Your curiosity today could save a million lives tomorrow.\n\nAre you ready to be part of this?`,
    linkedin_caption: `The convergence of Artificial Intelligence and modern medicine is no longer a distant promise — it's today's reality. AI-powered diagnostic tools are now outperforming radiologists in certain imaging tasks.\n\nAt Bennett University's School of AI, our curriculum bridges the gap between cutting-edge AI theory and real-world healthcare applications.`,
    hashtags: JSON.stringify(['#AIinHealthcare','#MachineLearning','#BennettUniversity','#SoAI','#MedicalAI','#DeepLearning']),
    cta: "Follow us for weekly AI insights from Bennett's School of AI! 🚀",
  },
  {
    title: 'ML Model Optimization — From 80% to 99% Accuracy',
    platform: 'LinkedIn', pillar: 'Research', status: 'Ready',
    date: '2025-07-08', tone: 'Professional',
    instagram_caption: '📈 The difference between a good ML model and a great one? Optimization.\n\nWe broke down the journey from 80% → 99% accuracy in our latest student research project.',
    linkedin_caption: 'What separates a functioning ML model from a production-ready one? It\'s not always about the algorithm — it\'s about the pipeline.\n\nOur research team at SoAI recently published findings on model optimization strategies.',
    hashtags: JSON.stringify(['#MLOptimization','#MachineLearning','#ResearchPaper','#BennettSoAI','#DataScience']),
    cta: 'Read the full research breakdown on our website. Link in bio!',
  },
  {
    title: 'SoAI Hackathon 2025 — Winners Announced!',
    platform: 'Instagram', pillar: 'Community', status: 'Ready',
    date: '2025-07-10', tone: 'Casual',
    instagram_caption: '🏆 THE RESULTS ARE IN!\n\nSoAI Hackathon 2025 was a 48-hour explosion of creativity, code, and coffee. 200+ participants. 40 teams. 1 unforgettable weekend.',
    linkedin_caption: 'Thrilled to announce the results of SoAI Hackathon 2025 — Bennett University\'s flagship AI competition that brought together 200+ students from 15+ colleges across NCR.',
    hashtags: JSON.stringify(['#SoAIHackathon2025','#BennettUniversity','#AIHackathon','#StudentInnovation','#TechForGood']),
    cta: 'Tag a friend who should join SoAI Hackathon 2026! 👇',
  },
  {
    title: 'Career Pathways in AI: What No One Tells You',
    platform: 'LinkedIn', pillar: 'Career', status: 'Draft',
    date: '2025-07-12', tone: 'Inspirational',
    instagram_caption: '💼 Everyone talks about becoming a Data Scientist — but what does that actually mean in 2025?\n\nHere are 6 AI career paths that are growing faster than you think 👇',
    linkedin_caption: 'AI careers are evolving faster than any curriculum can keep up with — and that\'s exactly why understanding the landscape matters more than ever.',
    hashtags: JSON.stringify(['#AICareers','#MachineLearning','#CareerAdvice','#DataScience','#BennettUniversity']),
    cta: 'DM us for our free AI Career Roadmap PDF 📩',
  },
  {
    title: 'Generative AI — Inside the Creative Black Box',
    platform: 'Instagram', pillar: 'Education', status: 'Draft',
    date: '2025-07-15', tone: 'Casual',
    instagram_caption: '🎨 Ever wonder how AI imagines things?\n\nGenerative AI doesn\'t think. It predicts. And what it predicts is shaped by billions of examples from human creativity.',
    linkedin_caption: 'Generative AI is reshaping how we create — but most people don\'t understand the mechanics behind it.',
    hashtags: JSON.stringify(['#GenerativeAI','#AIArt','#GPT','#DiffusionModels','#DeepLearning','#BennettSoAI']),
    cta: 'Which generative AI topic should we cover next? Vote in our story! 🗳️',
  },
  {
    title: 'Why Ethics in AI is Not Optional',
    platform: 'LinkedIn', pillar: 'Innovation', status: 'Ready',
    date: '2025-07-18', tone: 'Professional',
    instagram_caption: '⚖️ AI without ethics is just power without responsibility.\n\nAs we build smarter systems, the question isn\'t just CAN we — it\'s SHOULD we.',
    linkedin_caption: 'The AI ethics debate is moving from academic philosophy to corporate boardrooms — and regulators are taking notice.',
    hashtags: JSON.stringify(['#AIEthics','#ResponsibleAI','#BennettUniversity','#AIGovernance','#FairML']),
    cta: 'What AI ethics topic matters most to you? Drop your thoughts below 👇',
  },
];

async function seed() {
  console.log('🌱  Seeding database…');
  try {
    const db = getPool();
    // Check if already seeded
    const [rows] = await db.query('SELECT COUNT(*) AS cnt FROM posts');
    if (rows[0].cnt > 0) {
      console.log(`ℹ️   Table already has ${rows[0].cnt} posts. Skipping seed.`);
      process.exit(0);
    }

    for (const post of SEED_POSTS) {
      await db.query(
        `INSERT INTO posts (title,platform,pillar,status,date,tone,instagram_caption,linkedin_caption,hashtags,cta)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [post.title, post.platform, post.pillar, post.status, post.date, post.tone,
         post.instagram_caption, post.linkedin_caption, post.hashtags, post.cta]
      );
    }
    console.log(`✅  Seeded ${SEED_POSTS.length} posts.`);
    process.exit(0);
  } catch (err) {
    console.error('❌  Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
