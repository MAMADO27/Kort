const IOredis = require('ioredis');
const { Queue } = require('bullmq');
const connection = new IOredis({
    maxRetriesPerRequest: null,
}); 

const clickQueue = new Queue('clicks', { connection, defaultJobOptions: {
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 1000, age: 24 * 3600 },} });

module.exports = { connection, clickQueue };