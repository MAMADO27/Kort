const { redisClient } = require ('../config/redis_client');
async function getCache(key){
    try{
        const data = await redisClient.get(key);
        return data ? JSON.parse(data) : null;
    }catch(err){
        console.error('Redis getCache failed, falling back to DB:', err.message);
        return null;
    }
    
}

async function setCache(key, value, ttl = 3600){
    try{
        await redisClient.set(key, JSON.stringify(value), {EX :ttl});
    }catch(err){
        console.error('Redis setCache failed (non-fatal):', err.message);
    }
}

async function deleteCache(key){
    try{
        await redisClient.del(key);
    }catch(err){
        console.error('Redis deleteCache failed (non-fatal):', err.message);
    }

}

async function setIfAbsent(key,value,ttl){
    try{
        const reply = await redisClient.set(key, JSON.stringify(value), {NX: true, EX: ttl});
        return reply === 'OK';
    }catch(err){
        console.error('Redis setIfAbsent failed (non-fatal):', err.message);
        return null;
    }
}
module.exports ={getCache,setCache,deleteCache,setIfAbsent};