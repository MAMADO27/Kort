const {getAnalyticsByUrlId} = require('../modules/analytics_model');
const { findByShortCode } = require('../modules/urls_model');
const { ApiError } = require('../errors/api_error');

const getAnalytics = async(code,userId) =>{
    const urlEntry = await findByShortCode(code);
    if (!urlEntry){
        throw ApiError.notFound('Short URL not found ,Try another one')
    }
    if (urlEntry.userId && urlEntry.userId !== userId) {
        throw ApiError.notFound('Short URL not found');
    }
    return getAnalyticsByUrlId(urlEntry.id); 
};

module.exports ={getAnalytics};