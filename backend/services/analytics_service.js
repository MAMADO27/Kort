const {getAnalyticsByUrlId} = require('../modules/analytics_model');
const { findByShortCode } = require('../modules/urls_model');
const { ApiError } = require('../errors/api_error');

const getAnalytics = async(code) =>{
    const urlEntry = await findByShortCode(code);
    if (!urlEntry){
        throw ApiError.notFound('Short URL not found ,Try another one')
    }
    return getAnalyticsByUrlId(urlEntry.id); 
};

module.exports ={getAnalytics};