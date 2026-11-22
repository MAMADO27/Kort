const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const ISSUER = process.env.JWT_ISSUER || 'bitly-api';
const AUDIENCE = process.env.JWT_AUDIENCE || 'bitly-web';
const getAccessTTL=()=>Number(process.env.ACCESS_TOKEN_SECONDS) || 900;

const getSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error('JWT_SECRET must be set and at least 32 characters');
    }
    return secret;
};

const signToken = (userId) =>jwt.sign({}, getSecret(), {
    algorithm: 'HS256',
    subject: userId,
    jwtid: randomUUID(),
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: getAccessTTL(),
});

const verifyToken = (token) =>jwt.verify(token, getSecret(), {
    algorithms: ['HS256'], issuer: ISSUER,audience: AUDIENCE,
});

module.exports = {signToken,verifyToken,getAccessTTL};