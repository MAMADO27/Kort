const {redisClient} = require('../config/redis_client');
const {slidingWindowLogAllow} = require('../utils/sliding_window_rate_limiter');

const createApiKeyRateLimiter = ({limit, windowSeconds}) => async (req,res,next)=>{
    try{
        const {allowed,retryAfterMs}=await slidingWindowLogAllow(
            redisClient,
            `rate_limit:apikey:${req.apiKey.id}`,
            limit,
            windowSeconds
        );
        if(!allowed){
            res.set('Retry-After',Math.max(1,Math.ceil(retryAfterMs/1000)));
            const err=new Error('Too many requests, please try again later.');
            err.statusCode=429;
            return next(err);
        }
        next();
    }catch(err){
        console.error('API key rate limiter failed, allowing request:',err.message);
        next();
    }
}
module.exports={createApiKeyRateLimiter};