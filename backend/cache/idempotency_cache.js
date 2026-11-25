const crypto = require('crypto');
const {getCache,setCache,deleteCache,setIfAbsent} = require('./redis_helper');
const getLockSeconds = () => Number(process.env.IDEMPOTENCY_LOCK_SECONDS) || 30;
const getResultSeconds = () => Number(process.env.IDEMPOTENCY_TTL_SECONDS) || 7200;
const storeKey = (scope, key) => {
    const scopeHash = crypto.createHash('sha256').update(scope).digest('hex');
    const keyHash = crypto.createHash('sha256').update(key).digest('hex');
    return `idempotency:${scopeHash}:${keyHash}`;
}

async function startReq(scope, key, fingerprint, requestId){
    return await setIfAbsent(storeKey(scope, key), {state: 'processing',fingerprint, requestId}, getLockSeconds());
}

async function getRecord(scope,key){
    return await getCache(storeKey(scope, key));
}

async function saveResponse(scope, key, fingerprint, status, body){
    return await setCache(storeKey(scope, key), {state: 'done',fingerprint, status, body}, getResultSeconds());

}

async function deleteRecord(scope, key){
    return await deleteCache(storeKey(scope, key));
}

module.exports = {startReq,getRecord,saveResponse,deleteRecord};