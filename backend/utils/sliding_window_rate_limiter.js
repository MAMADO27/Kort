const { randomUUID } = require('crypto');
//from redis doc: https://redis.io/docs/latest/develop/use-cases/rate-limiter/nodejs/
const SLIDING_WINDOW_LOG_SCRIPT = `
local key    = KEYS[1]
local limit  = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local member = ARGV[3]

local t      = redis.call('TIME')
local now    = tonumber(t[1]) + tonumber(t[2]) / 1e6
local cutoff = now - window

redis.call('ZREMRANGEBYSCORE', key, '-inf', cutoff)

local count = redis.call('ZCARD', key)

if count < limit then
    redis.call('ZADD', key, now, member)
    redis.call('EXPIRE', key, window * 2)
    return {1, 0}
end

local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
local retry_after_ms = 0

if oldest[2] then
    retry_after_ms =
        math.floor((tonumber(oldest[2]) + window - now) * 1000)
end

return {0, retry_after_ms}
`;



async function slidingWindowLogAllow(client, key, limit, windowSeconds) {
  const [allowed, retryAfterMs] = await client.eval(SLIDING_WINDOW_LOG_SCRIPT, {
    keys: [key],
    arguments: [String(limit), String(windowSeconds), randomUUID()],
  });

  return { allowed: allowed === 1, retryAfterMs: Number(retryAfterMs) };
}

module.exports = { slidingWindowLogAllow };