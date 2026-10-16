const express = require('express');
const router = express.Router();
const { rateLimiter } = require('../middleware/rate_limiter');
// const { requireApiKey } = require('../middleware/api_key_auth');
// const { apiKeyLimiter } = require('../middleware/api_key_rate_limiter');
const { validateShortUrl } = require('../middleware/url_validator');
const { smallJson} = require('../middleware/body_parser');
const { createShortUrl, redirectToOriginalUrl } = require('../controllers/url_controller');

router.post('/api/shorten', rateLimiter,smallJson, validateShortUrl, createShortUrl);
router.get('/:code', rateLimiter, redirectToOriginalUrl);

module.exports=router;