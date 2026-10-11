const {parseApiKey,hashApiKey,hashIsMatch}=require('../utils/api_key_utils');
const {findByPrefix,touchLastUsed}=require('../modules/api_key_model');
const LAST_USED_UPDATE_INTERVAL_MS = Number(process.env.LAST_USED_UPDATE_INTERVAL_MS) || 5 * 60 * 1000;

const unauthorized=()=>{
    const err = new Error('Unauthorized');
    err.statusCode = 401;
    return err;
};

const requireApiKey = async(req,res,next)=>{
    const key =req.get('x-api-key');
    const parsed = key ? parseApiKey(key) : null;
    if (!parsed) return next(unauthorized());
    try{
        const record = await findByPrefix(parsed.prefix);
        if (!record || !hashIsMatch(hashApiKey(key), record.keyHash)) return next(unauthorized());
        if (record.revokedAt) return next(unauthorized());
        if (record.expiresAt && record.expiresAt <= new Date()) return next(unauthorized());
        const lastUsed = record.lastUsedAt ? record.lastUsedAt.getTime() : 0;
        if (Date.now() - lastUsed > LAST_USED_UPDATE_INTERVAL_MS) {
            touchLastUsed(record.id).catch((e) =>
            console.error('Failed to update lastUsedAt:', e.message));
        }

        req.apiKey = { id: record.id, name: record.name, prefix: record.prefix };
        next();
    }catch(err){
        next(err);
    } 

};
module.exports = {requireApiKey};