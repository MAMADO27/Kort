//create client & connect to redis
const {createClient} = require('redis');

const redisClient = createClient({
    //redis[s]://[[username][:password]@][host][:port][/db-number]
    url: process.env.REDIS_URL,
    disableOfflineQueue: true,
});
redisClient.on('error', (err) => console.error('Redis client error:', err.message));

const connectRedis = async () => {
    try{
        await redisClient.connect();
        console.log('Redis client connected');
    }catch(err){
        console.log('Redis client connection error:', err);
        process.exit(1);
    }
};

module.exports = {redisClient, connectRedis};
