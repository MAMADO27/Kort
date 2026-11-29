const express = require('express');
const router = express.Router();
const { rateLimiter } = require('../middleware/rate_limiter');
const { requireApiKey } = require('../middleware/api_key_auth');
const {requireAuth,authIfExists}= require('../middleware/require_auth');
const { createApiKeyRateLimiter } = require('../middleware/api_key_rate_limiter');
const { validateShortUrl,validateBulkMiddleware } = require('../middleware/url_validator');
const { smallJson,bigJson} = require('../middleware/body_parser');
const { createShortUrl, redirectToOriginalUrl,createBulkUrl,listMyUrls,updateUrl,deleteUrl } = require('../controllers/url_controller');
const validate = require('../middleware/validate');
const { listQuerySchema,updateUrlSchema,codeParamSchema } = require('../validation/url_schemas');
const { idempotencyMiddleware } = require('../middleware/idempotency');

router.post('/api/shorten', rateLimiter,smallJson,authIfExists ,idempotencyMiddleware,validateShortUrl, createShortUrl);

router.post(
  '/api/shorten/bulk',rateLimiter,
  requireApiKey,createApiKeyRateLimiter({ limit: 10, windowSeconds: 60 }),bigJson,validateBulkMiddleware,createBulkUrl
);

router.get('/api/urls', rateLimiter, requireAuth, validate(listQuerySchema, 'query'), listMyUrls);

router.patch('/api/urls/:code',rateLimiter, requireAuth,smallJson,validate(codeParamSchema, 'params'),validate(updateUrlSchema), updateUrl);

router.delete('/api/urls/:code',rateLimiter,requireAuth,validate(codeParamSchema, 'params'),deleteUrl);

router.get('/:code', rateLimiter,validate(codeParamSchema, 'params'), redirectToOriginalUrl);

module.exports=router;