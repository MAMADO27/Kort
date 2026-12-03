const { redisClient } = require('../config/redis_client');
const { slidingWindowLogAllow } = require('../utils/sliding_window_rate_limiter');
const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 100;
const { ApiError } = require('../errors/api_error');

const createRateLimiter = ({ name, limit, windowSeconds }) => async (req, res, next) => {
    let result;
    try {
        result = await slidingWindowLogAllow(redisClient, `${name}:${req.ip}`, limit, windowSeconds);
    }catch(err) {
        console.error('Rate limiter failed, letting the request through:', err.message);
        return next();
    }
    if (!result.allowed) {
        res.set('Retry-After', Math.max(1, Math.ceil(result.retryAfterMs / 1000)));
        return next(ApiError.tooManyRequests('Too many requests, please try again later'));
    }
    next();
};

exports.rateLimiter = createRateLimiter({ name: 'rate_limit', limit: MAX_REQUESTS, windowSeconds: WINDOW_SECONDS });

exports.authRateLimiter = createRateLimiter({name: 'rate_limit:auth',limit: Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,windowSeconds: 60, });

exports.apiKeyCreateLimiter = createRateLimiter({
  name: 'rate_limit:api_key_create',
  limit: Number(process.env.API_KEY_CREATE_LIMIT_MAX) || 20,windowSeconds: 3600,
});