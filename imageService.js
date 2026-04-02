// services/imageService.js
// ─────────────────────────────────────────────────────────────
// Generates images for posts via AI image APIs.
// Provider selected by IMAGE_PROVIDER env var.
// ─────────────────────────────────────────────────────────────

'use strict';

const axios = require('axios');

// ── Stability AI (SDXL) ───────────────────────────────────────
async function generateWithStability(prompt) {
  const key = process.env.IMAGE_API_KEY;
  if (!key || key.startsWith('demo_')) throw new Error('Stability API key not set');

  const enhancedPrompt = `Professional social media graphic for Bennett University School of AI. ${prompt}. 
    Modern, clean design. Dark background with purple and blue gradient accents. 
    University branding aesthetic. High quality, 4K resolution.`;

  const { data } = await axios.post(
    'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
    {
      text_prompts: [
        { text: enhancedPrompt, weight: 1 },
        { text: 'blurry, low quality, text, watermark, ugly', weight: -1 },
      ],
      cfg_scale: 7,
      height: 1024,
      width: 1024,
      steps: 30,
      samples: 1,
    },
    {
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      timeout: 60000,
    }
  );

  const base64 = data?.artifacts?.[0]?.base64;
  if (!base64) throw new Error('No image from Stability AI');

  // Return as data URI (in production you'd upload to S3/Cloudinary)
  return `data:image/png;base64,${base64}`;
}

// ── OpenAI DALL-E 3 ───────────────────────────────────────────
async function generateWithDalle(prompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key || key.startsWith('demo_')) throw new Error('OpenAI key not set');

  const enhancedPrompt = `Professional social media graphic for Bennett University School of AI. ${prompt}. 
    Modern dark theme, purple and blue gradients, clean minimal design. University branding style.`;

  const { data } = await axios.post(
    'https://api.openai.com/v1/images/generations',
    {
      model: 'dall-e-3',
      prompt: enhancedPrompt,
      n: 1,
      size: '1024x1024',
      quality: 'standard',
      response_format: 'url',
    },
    {
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      timeout: 60000,
    }
  );

  const url = data?.data?.[0]?.url;
  if (!url) throw new Error('No URL from DALL-E');
  return url;
}

// ── Main exported function ─────────────────────────────────────
async function generateImage({ prompt, topic }) {
  const imagePrompt = prompt || `${topic} — artificial intelligence, technology, university, modern design`;
  const provider = process.env.IMAGE_PROVIDER || 'stability';

  const providers = provider === 'openai-dalle'
    ? [
        { name: 'DALL-E',    fn: () => generateWithDalle(imagePrompt) },
        { name: 'Stability', fn: () => generateWithStability(imagePrompt) },
      ]
    : [
        { name: 'Stability', fn: () => generateWithStability(imagePrompt) },
        { name: 'DALL-E',    fn: () => generateWithDalle(imagePrompt) },
      ];

  const errors = [];
  for (const { name, fn } of providers) {
    try {
      console.log(`🖼️   Trying ${name} for image generation…`);
      const url = await fn();
      console.log(`✅  ${name} image generated`);
      return { image_url: url, provider: name };
    } catch (err) {
      console.warn(`⚠️  ${name} image failed: ${err.message}`);
      errors.push(`${name}: ${err.message}`);
    }
  }

  throw new Error(`All image providers failed: ${errors.join(' | ')}`);
}

module.exports = { generateImage };
