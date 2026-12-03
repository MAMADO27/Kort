const { generateApiKey, hashApiKey } = require('../utils/api_key_utils');
const {createApiKey,listByUser,countActiveByUser,findOwnedByPrefix,revokeOwnedByPrefix} = require('../modules/api_key_model');
const { ApiError } = require('../errors/api_error');

const MAX_ACTIVE_KEYS = Number(process.env.MAX_ACTIVE_API_KEYS) || 5;
const DAY_MS = 24 * 60 * 60 * 1000;

const createUserKey =async(userId,{name,expiresInDays})=>{
    if((await countActiveByUser(userId)) >= MAX_ACTIVE_KEYS){
        throw ApiError.conflict(`You can only have ${MAX_ACTIVE_KEYS} active API keys at a time`);
    }
    const {key,prefix}=generateApiKey();
    const record = await createApiKey({
        name,prefix,keyHash:hashApiKey(key),expiresAt: new Date(Date.now() + expiresInDays * DAY_MS),userId
    });
    return {
        name: record.name,
        prefix: record.prefix,
        key,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
    };
};

const listUserKeys = async (userId) => listByUser(userId);

const revokeUserKey = async (userId, prefix) => {
  const record = await findOwnedByPrefix(userId, prefix);
  if (!record) throw ApiError.notFound('API key not found');
  if (!record.revokedAt) await revokeOwnedByPrefix(userId, prefix);
};

module.exports={createUserKey,listUserKeys,revokeUserKey};