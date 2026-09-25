const { shortenUrl } = require('../services/url_service');
const asyncHandler = require('express-async-handler');

const createShortUrl = asyncHandler(async (req, res) => {
  const { url, customAlias } = req.body;
  const record = await shortenUrl(url, customAlias);

  res.status(201).json({
    shortUrl: `${process.env.BASE_URL}/${record.shortCode}`,
    code: record.shortCode,
  });
});

module.exports = { createShortUrl };