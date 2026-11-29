const express = require('express');
const { getUrlAnalytics } = require('../controllers/analytics_controller');
const router = express.Router();
const validate = require('../middleware/validate');
const { codeParamSchema } = require('../validation/url_schemas');
const { rateLimiter } = require('../middleware/rate_limiter');
const {authIfExists}= require('../middleware/require_auth');

router.get('/api/analytics/:code', rateLimiter,authIfExists, validate(codeParamSchema, 'params'), getUrlAnalytics);

module.exports= router;