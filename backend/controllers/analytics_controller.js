const asyncHandler = require('express-async-handler');
const { getAnalytics } = require('../services/analytics_service');

const getUrlAnalytics = asyncHandler(async (req, res) => {
    const { code } = req.params;
    const analyticsData = await getAnalytics(code,req.user?.id);
    res.status(200).json(analyticsData);
});

module.exports = { getUrlAnalytics };