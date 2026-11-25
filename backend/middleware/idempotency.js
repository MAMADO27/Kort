const crypto = require('crypto');
const asyncHandler = require('express-async-handler');
const { ApiError } = require('../errors/api_error');
const {startReq,getRecord,saveResponse,deleteRecord}=require('../cache/idempotency_cache');

const KEY_REGEX = /^[A-Za-z0-9_-]{8,128}$/;
const scopeOf = (req) => (req.user ? `user:${req.user.id}` : `ip:${req.ip}`);
const fingerprintOf = (req) =>crypto.createHash('sha256').update(JSON.stringify(req.body ?? {})).digest('hex');

const idempotencyMiddleware = asyncHandler(async (req, res, next) => {
    const key = req.get('idempotency-key');
    if (key === undefined) return next();
    if (!KEY_REGEX.test(key)) {
        throw ApiError.badReq('Idempotency-Key must be 8-128 characters: letters, digits, - and _');
    }
    const scope = scopeOf(req);
    const fingerprint = fingerprintOf(req);
    const started = await startReq(scope, key, fingerprint);
    if (started === null) return next(); // Redis is down: carry on without idempotency
    if (started === false) {
        const record = await getRecord(scope, key);
        if (!record) {
            // the key expired between the two Redis calls
            res.set('Retry-After', '1');
            throw ApiError.conflict('Please retry this request');
        }
        if (record.fingerprint !== fingerprint) {
            throw ApiError.unprocessable('Idempotency-Key was already used with a different request');
        }
        if (record.state !== 'done') {
            res.set('Retry-After', '1');
            throw ApiError.conflict('A request with this Idempotency-Key is still being processed');
        }
        res.set('Idempotent-Replayed', 'true');
        return res.status(record.status).json(record.body);
    }
    const sendJson = res.json.bind(res);
    res.json = (body) => {
       const succeeded = res.statusCode >= 200 && res.statusCode < 300;
        const done = succeeded? saveResponse(scope, key, fingerprint, res.statusCode, body): deleteRecord(scope, key);
        done.then(() => sendJson(body)); // the cache helpers never reject
        return res;
    };
    next();

});

module.exports = { idempotencyMiddleware };