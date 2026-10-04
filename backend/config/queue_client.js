const IOredis = require('ioredis');
const { Queue } = require('bullmq');
const connection = new IOredis({
    maxRetriesPerRequest: null,
}); 

const clickQueue = new Queue('clicks', { connection });

module.exports = { connection, clickQueue };