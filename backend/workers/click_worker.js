require('dotenv/config');
const { Worker } = require('bullmq');
const { UAParser } = require('ua-parser-js');
const geoip = require('geoip-lite');
const { connection } = require('../config/queue_client');
const { createClick } = require('../modules/click_model');

const worker = new Worker('clicks',async (job) => {
        const { urlId, ip, userAgent, referrer } = job.data;
        const parser = new UAParser(userAgent);
        const geo = ip ? geoip.lookup(ip) : null;
        await createClick({urlId,ip,
            country: geo?.country || null,
            city: geo?.city || null,
            device: parser.getDevice().type || 'desktop',
            browser: parser.getBrowser().name || null,
            os: parser.getOS().name || null,
            referrer,
        });
    },{ connection }
);

//worker.on('completed', (job) => console.log(`Click ${job.id} recorded`));
worker.on('failed', (job, err) => console.error(`Click ${job.id} failed:`, err.message));
console.log('Click worker started, listening for jobs...');