// services/aiService.js
// ─────────────────────────────────────────────────────────────
// Generates social media captions via AI APIs.
// Fallback order: Gemini → OpenAI → Grok → Static template
// ─────────────────────────────────────────────────────────────

'use strict';

const axios = require('axios');

// ── Shared system prompt ──────────────────────────────────────
function buildPrompt(topic, platform, pillar, tone) {
  return `You are a social media content strategist for Bennett University's School of Artificial Intelligence (SoAI). 
Your job is to create compelling social media content.

Generate content for this topic:
Topic: "${topic}"
Content Pillar: ${pillar}
Tone: ${tone}
Platform(s): ${platform}

Return ONLY a valid JSON object with this exact structure (no markdown, no extra text):
{
  "instagram_caption": "Fun, emoji-rich caption for Instagram. Max 300 words. Include 2-3 relevant emojis. Conversational and engaging.",
  "linkedin_caption": "Professional, insightful caption for LinkedIn. Max 400 words. No excessive emojis. Thought leadership tone. Include key insights.",
  "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4", "#Tag5", "#Tag6", "#Tag7"],
  "cta": "A short, compelling call-to-action sentence (1 line)"
}

Important rules:
- Always mention SoAI or Bennett University naturally in the content
- hashtags array must have 6-8 items, each starting with #
- instagram_caption should feel human and relatable
- linkedin_caption should establish thought leadership
- cta should encourage engagement`;
}

// ── JSON extractor ─────────────────────────────────────────────
function parseAIResponse(text) {
  try {
    // Strip markdown code fences if present
    const cleaned = text
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/gi, '')
      .trim();
    const parsed = JSON.parse(cleaned);

    // Normalise hashtags to array
    if (typeof parsed.hashtags === 'string') {
      parsed.hashtags = parsed.hashtags.split(/[\s,]+/).filter(h => h.startsWith('#'));
    }
    return parsed;
  } catch {
    throw new Error('AI returned invalid JSON. Raw: ' + text.slice(0, 200));
  }
}

// ── Provider: Gemini ───────────────────────────────────────────
async function generateWithGemini(topic, platform, pillar, tone) {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key.startsWith('demo_')) throw new Error('Gemini key not set');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
  const body = {
    contents: [{ parts: [{ text: buildPrompt(topic, platform, pillar, tone) }] }],
    generationConfig: { temperature: 0.8, maxOutputTokens: 1024 },
  };

  const { data } = await axios.post(url, body, { timeout: 20000 });
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty Gemini response');
  return parseAIResponse(text);
}

// ── Provider: OpenAI ───────────────────────────────────────────
async function generateWithOpenAI(topic, platform, pillar, tone) {
  const key = process.env.OPENAI_API_KEY;
  if (!key || key.startsWith('demo_')) throw new Error('OpenAI key not set');

  const { data } = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are an expert social media content strategist. Always respond with valid JSON only.' },
        { role: 'user',   content: buildPrompt(topic, platform, pillar, tone) },
      ],
      temperature: 0.8,
      max_tokens: 1024,
      response_format: { type: 'json_object' },
    },
    {
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      timeout: 20000,
    }
  );

  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty OpenAI response');
  return parseAIResponse(text);
}

// ── Provider: Grok (xAI) ──────────────────────────────────────
async function generateWithGrok(topic, platform, pillar, tone) {
  const key = process.env.GROK_API_KEY;
  if (!key || key.startsWith('demo_')) throw new Error('Grok key not set');

  const { data } = await axios.post(
    'https://api.x.ai/v1/chat/completions',
    {
      model: 'grok-beta',
      messages: [
        { role: 'system', content: 'You are a social media content strategist. Always respond with valid JSON only.' },
        { role: 'user',   content: buildPrompt(topic, platform, pillar, tone) },
      ],
      temperature: 0.8,
      max_tokens: 1024,
    },
    {
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      timeout: 20000,
    }
  );

  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty Grok response');
  return parseAIResponse(text);
}

// ── Static fallback (for dev when no keys are set) ────────────
function generateStatic(topic, platform, pillar, tone) {
  console.warn('⚠️  All AI providers unavailable — using static template');
  return {
    instagram_caption: `✨ ${topic}\n\nAt Bennett University's School of AI, we believe every idea has the potential to change the world. This ${pillar.toLowerCase()} insight is one you shouldn't miss! 🚀\n\nDrop a 💡 in the comments if this resonates with you.`,
    linkedin_caption: `${topic}\n\nAt Bennett University's School of Artificial Intelligence, our commitment to ${pillar.toLowerCase()} drives everything we do. This topic represents one of the most exciting intersections of research and real-world application in AI today.\n\nOur students, faculty, and industry partners are actively working in this space. I'd love to hear your perspective — what's your take on this?`,
    hashtags: [`#${pillar}`, '#BennettUniversity', '#SoAI', '#ArtificialIntelligence', '#AI2025', `#${tone}Content`],
    cta: `Follow SoAI for more ${pillar.toLowerCase()} insights every week! 🎓`,
  };
}

// ── Main exported function — tries providers in order ─────────
async function generateAIContent({ topic, platform, pillar, tone }) {
  const providers = [
    { name: 'Gemini', fn: () => generateWithGemini(topic, platform, pillar, tone) },
    { name: 'OpenAI', fn: () => generateWithOpenAI(topic, platform, pillar, tone) },
    { name: 'Grok',   fn: () => generateWithGrok(topic, platform, pillar, tone) },
  ];

  const errors = [];
  for (const { name, fn } of providers) {
    try {
      console.log(`🤖  Trying ${name}…`);
      const result = await fn();
      console.log(`✅  ${name} succeeded`);
      return { ...result, provider: name };
    } catch (err) {
      console.warn(`⚠️  ${name} failed: ${err.message}`);
      errors.push(`${name}: ${err.message}`);
    }
  }

  // All real providers failed — use static template in dev
  if (process.env.NODE_ENV !== 'production') {
    return { ...generateStatic(topic, platform, pillar, tone), provider: 'static' };
  }

  throw new Error(`All AI providers failed. Details: ${errors.join(' | ')}`);
}

module.exports = { generateAIContent };
