const express = require('express');
const router = express.Router();
const cookieParser = require('cookie-parser');
const { authRateLimiter } = require('../middleware/rate_limiter');
const { smallJson } = require('../middleware/body_parser');
const { checkOrigin } = require('../middleware/origin_check');
const {registerUser,loginUser,refreshSession,logoutUser,}= require('../controllers/auth_controllers');
const validate = require('../middleware/validate');
const { registerSchema, loginSchema } = require('../validation/user_validation');

router.post('/api/auth/register', authRateLimiter, smallJson, validate(registerSchema), registerUser);
router.post('/api/auth/login', authRateLimiter, smallJson, validate(loginSchema), loginUser);
router.post('/api/auth/refresh', authRateLimiter, checkOrigin, cookieParser(), refreshSession);
router.post('/api/auth/logout', authRateLimiter, checkOrigin, cookieParser(), logoutUser);

module.exports = router;