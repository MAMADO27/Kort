const { randomUUID } = require('crypto');
const { ApiError } = require('../errors/api_error');
const {createUser,findByEmail}= require('../modules/user_model');
const {createRefreshToken,findRefreshToken,rotateRefreshToken,revokeRefreshToken,revokeFamily,revokeAllForUser}= require('../modules/refresh_token_model');
const {hashPassword,verifyPassword}= require('../utils/password_hash');
const {signToken,getAccessTTL}= require('../utils/jwt');
const {generateRefreshToken,hashRefreshToken,getRefreshTime}= require('../utils/refresh_token');
const {revokeToken,setTokenCutoff}= require('../cache/token_cache');

const MAX_REFRESH_TOKENS = Number(process.env.MAX_REFRESH_TOKENS) || 200;

let dummyHash;
const getDummyHash = () => {
    dummyHash ??= hashPassword(randomUUID());
    return dummyHash;
};

const publicUserFields =(user)=>({
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
});

const isUsableToken = (token) =>typeof token === 'string' && token.length > 0 && token.length <= MAX_REFRESH_TOKENS;

const newExpiry = () => new Date(Date.now() + getRefreshTime());

const createRefreshTokenForUser = async (userId) => {
    const refreshToken = generateRefreshToken();
    await createRefreshToken({
        userId,
        familyId:randomUUID(),tokenHash:hashRefreshToken(refreshToken),
        expiresAt:newExpiry()
    });
    return {accessToken:signToken(userId),refreshToken};
};

const register = async ({name , email, password})=>{
    const passwordHash= await hashPassword(password);
    let user;
    try{
        user = await createUser({ name, email, passwordHash})
    }catch(error){
        if (error.code==='P2002') throw ApiError.conflict('Email already registered');
        throw error;
    }
    return {user: publicUserFields(user),...(await createRefreshTokenForUser(user.id)),};
};

const login = async ({email,password})=>{
    const user = await findByEmail(email);
    const hash = user ? user.passwordHash : await getDummyHash();
    const passwordIsOk = await verifyPassword(hash,password);
    if(!user ||!passwordIsOk) throw ApiError.unauthorized('Invalid email or password');
    return {user: publicUserFields(user),...(await createRefreshTokenForUser(user.id)),};
};

const refresh = async (rowToken)=>{
    if (!isUsableToken(rowToken)) throw ApiError.unauthorized('Invalid email or password');
    const tokenHash = hashRefreshToken(rowToken);
    const record = await findRefreshToken(tokenHash);
    if (!record) throw ApiError.unauthorized('Invalid email or password');
    if(record.revokedAt){
        await revokeFamily(record.familyId);
        throw ApiError.unauthorized('Invalid or expired session');
    }
    if (record.expiresAt <= new Date()) throw ApiError.unauthorized('Invalid or expired session');
    const next = generateRefreshToken();
    const rotated = await rotateRefreshToken(tokenHash,{
        userId: record.userId,
        familyId: record.familyId,
        tokenHash: hashRefreshToken(next),
        expiresAt: newExpiry(),
    });
    if (!rotated) {
        await revokeFamily(record.familyId);
        throw ApiError.unauthorized('Invalid or expired session');
    }
    return { accessToken: signToken(record.userId), refreshToken: next };
}

const logout = async (rawToken, accessPayload) => {
    if (isUsableToken(rawToken)) await revokeRefreshToken(hashRefreshToken(rawToken));
    if (accessPayload) await revokeToken(accessPayload.jti, accessPayload.exp);
};
const logoutAll = async (userId) => {
    await revokeAllForUser(userId);
    await setTokenCutoff(userId, getAccessTTL());
};

module.exports={login,register,refresh,logout,logoutAll};