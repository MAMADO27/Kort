
const asyncHandler = require("express-async-handler");
const { verifyToken } = require('../utils/jwt');
const {
    isTokenRevoked,
    getTokenCutoff
} = require('../cache/token_cache');

const { ApiError } = require('../errors/api_error');

const MAX_TOKEN_LENGTH = 2048;

const JWT_ERRORS = new Set(['JsonWebTokenError','TokenExpiredError','NotBeforeError']);

const unauthorized = () => ApiError.unauthorized('Invalid or expired session');
const readBearerToken = (req) => {
    const match = /^Bearer (\S+)$/i.exec(req.headers.authorization || '');
    return match && match[1].length <= MAX_TOKEN_LENGTH? match[1]: null;
};

const getAuthPayload = async (req) => {
    const token = readBearerToken(req);
    if (!token) throw unauthorized();
    let payload;
    try {
        payload = verifyToken(token);
    } catch (err) {
        if (JWT_ERRORS.has(err.name)) throw unauthorized();
        throw err;
    }
    if (!payload ||typeof payload.sub !== 'string' ||!payload.sub ||typeof payload.jti !== 'string' ||!payload.jti ||!Number.isInteger(payload.iat) ||!Number.isInteger(payload.exp)) {
        throw unauthorized();
    }
    if (await isTokenRevoked(payload.jti)) {
        throw unauthorized();
    }

    const cutoff = await getTokenCutoff(payload.sub);

    if (cutoff !== null &&cutoff !== undefined &&payload.iat <= Number(cutoff)){
        throw unauthorized();
    }
    return {id: payload.sub,jti: payload.jti,exp: payload.exp};
};

const requireAuth = asyncHandler(async (req, res, next) => {
    req.user = await getAuthPayload(req);
    next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
    try {
        req.user = await getAuthPayload(req);
    }catch (err) {
        if (!(err instanceof ApiError) || err.statusCode !== 401) {
            throw err;
        }
    }
    next();
});

const authIfExists =(req, res, next) => req.headers.authorization ? requireAuth(req, res, next) : next();
    


module.exports = { requireAuth,optionalAuth,authIfExists};