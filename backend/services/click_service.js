const {clickQueue} = require('../config/queue_client');
const recordClick = async (urlId,metadata)=>{
    await clickQueue.add('record-click',
    { urlId, ...metadata },
    { attempts: 3, backoff: { type: 'exponential', delay: 1000 } });

}


module.exports={recordClick}