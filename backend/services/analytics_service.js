const {getAnalyticsByUrlId} = require('../modules/analytics_model');
const { findByShortCode } = require('../modules/urls_model');

const getAnalytics = async(code) =>{
    const urlEntry = await findByShortCode(code);
    if (!urlEntry){
        const err = new Error('Short URL not found');
        err.statusCode = 404;
        throw err;
    }
    return getAnalyticsByUrlId(urlEntry.id); 
};

module.exports ={getAnalytics};