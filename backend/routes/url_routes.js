const express = require('express');
const router = express.Router();
const { rateLimiter } = require('../middleware/rate_limiter');
const { requireApiKey } = require('../middleware/api_key_auth');
const {requireAuth,authIfExists}= require('../middleware/require_auth');
const { createApiKeyRateLimiter } = require('../middleware/api_key_rate_limiter');
const { validateShortUrl,validateBulkMiddleware } = require('../middleware/url_validator');
const { smallJson,bigJson} = require('../middleware/body_parser');
const { createShortUrl, redirectToOriginalUrl,createBulkUrl } = require('../controllers/url_controller');

router.post('/api/shorten', rateLimiter,smallJson,authIfExists ,validateShortUrl, createShortUrl);
router.post(
  '/api/shorten/bulk',rateLimiter,
  requireApiKey,createApiKeyRateLimiter({ limit: 10, windowSeconds: 60 }),bigJson,validateBulkMiddleware,createBulkUrl
);
router.get('/:code', rateLimiter, redirectToOriginalUrl);

module.exports=router;