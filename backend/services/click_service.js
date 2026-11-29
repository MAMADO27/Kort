const {clickQueue} = require('../config/queue_client');
const { anonymizeIp } = require('../utils/ip_privacy');
const recordClick = async (urlId, metadata) => {
    const sanitizedMetadata = {...metadata,ip: anonymizeIp(metadata.ip)};

    await clickQueue.add('record-click',{ urlId, ...sanitizedMetadata },
        {attempts: 3, backoff: {type: 'exponential', delay: 1000 } });
};

module.exports={recordClick}