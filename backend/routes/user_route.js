const express = require('express');
const router = express.Router();
const { rateLimiter } = require('../middleware/rate_limiter');
const { requireAuth} = require('../middleware/require_auth');
const {getMe} = require('../controllers/user_controller');

router.get('/api/auth/me', rateLimiter, requireAuth, getMe);

module.exports = router;