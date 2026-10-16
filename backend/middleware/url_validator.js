const asyncHandler = require("express-async-handler");
const {checkUrl, checkAlias}=require('../validation/url_validation');
const validateShortUrl = asyncHandler(async (req, res, next) => {
    const { url, customAlias } = req.body;
    req.body.url = await checkUrl(url);
    checkAlias(customAlias);
    next();
});



module.exports = { validateShortUrl };
