const asyncHandler = require("express-async-handler");
const isValid = (url) => {
    try {
        new URL(url);
        return true;
    } catch (err) {
        return false;
    }
};

const validateShortUrl = asyncHandler(async (req, res, next) => {
    const { url, customAlias } = req.body;

    if (!url) {
    const err = new Error('URL is required');
    err.statusCode = 400;
    throw err;
    }

    if (!isValid(url)) {
    const err = new Error('Invalid URL format');
    err.statusCode = 400;
    throw err;
    }

    if (customAlias && !/^[a-zA-Z0-9_-]{3,30}$/.test(customAlias)) {
    const err = new Error('customAlias must be 3-30 alphanumeric characters');
    err.statusCode = 400;
    throw err;
   }

    next();
});

module.exports = { validateShortUrl };