// routes/generate.js

'use strict';

const router = require('express').Router();
const { generateContent, generateImageHandler } = require('../controllers/generateController');

router.post('/',        generateContent);       // POST /api/generate
router.post('-image',   generateImageHandler);  // POST /api/generate-image

module.exports = router;
