const asyncHandler = require("express-async-handler");
const {checkUrl, checkAlias,validateBulkUrl}=require('../validation/url_validation');
const validateShortUrl = asyncHandler(async (req, res, next) => {
    const body = req.body ?? {};
    body.url = await checkUrl(body.url);
    checkAlias(body.customAlias);
    req.body = body;
    next();
});

const validateBulkMiddleware= asyncHandler(async(req, res, next) => {
    validateBulkUrl(req.body?.urls);
    next();
})

module.exports = { validateShortUrl,validateBulkMiddleware };
