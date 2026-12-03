const express = require('express');
const { rateLimiter, apiKeyCreateLimiter } = require('../middleware/rate_limiter');
const { requireAuth } = require('../middleware/require_auth');
const { smallJson } = require('../middleware/body_parser');
const validate = require('../middleware/validate');
const { createKeySchema, prefixParamSchema } = require('../validation/api_key_schemas');
const { createKey, listKeys, revokeKey } = require('../controllers/api_key_controller');

const router = express.Router();

router.post('/api/keys', apiKeyCreateLimiter, requireAuth, smallJson, validate(createKeySchema), createKey);
router.get('/api/keys', rateLimiter, requireAuth, listKeys);
router.delete('/api/keys/:prefix', rateLimiter, requireAuth, validate(prefixParamSchema, 'params'), revokeKey);

module.exports = router;