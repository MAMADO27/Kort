const {getCache, setCache, deleteCache} = require('./redis_helper');

const jtiKey= (jti) => `denylist:jti:${jti}`;
const userKey= (userId) =>`denylist:user:${userId}`;

const nowInSeconds = () => Math.floor(Date.now() / 1000);

const revokeToken = async (jti,expire)=>{
    const secondsLeft = expire - nowInSeconds();
    if (secondsLeft <= 0) return;
    await setCache(jtiKey(jti), 1, secondsLeft);
};

const isTokenRevoked = async (jti) =>(await getCache(jtiKey(jti))) !== null;

const setTokenCutoff = (userId, ttlSeconds) =>setCache(userKey(userId), nowInSeconds(), ttlSeconds);

const getTokenCutoff = (userId) => getCache(userKey(userId));

module.exports = {revokeToken,isTokenRevoked,setTokenCutoff,getTokenCutoff};