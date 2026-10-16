const { redisClient } = require('../config/redis_client');
const { slidingWindowLogAllow } = require('../utils/sliding_window_rate_limiter');
const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 100;
const { ApiError } = require('../errors/api_error');

exports.rateLimiter = async (req, res ,next)=>{
    const key = `rate_limit:${req.ip}`;
    try{
        const { allowed, retryAfterMs } = await slidingWindowLogAllow(redisClient, key, MAX_REQUESTS, WINDOW_SECONDS);
        if(!allowed){
            res.set('Retry-After', Math.max(1, Math.ceil(retryAfterMs / 1000)));
            return next(ApiError.tooManyRequests('Too many requests, please try again later.'));
        }
        next();
    }catch(err){
        console.error('Rate limiter failed, allowing request:', err.message);
        next();
    }
};