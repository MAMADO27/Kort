const { shortenUrl, getOriginalUrl} = require('../services/url_service');
const asyncHandler = require('express-async-handler');
const {recordClick} = require('../services/click_service')

const createShortUrl = asyncHandler(async (req, res) => {
  const { url, customAlias } = req.body;
  const record = await shortenUrl(url, customAlias);

  res.status(201).json({
    shortUrl: `${process.env.BASE_URL}/${record.shortCode}`,
    code: record.shortCode,
  });
});

const redirectToOriginalUrl = asyncHandler(async (req, res) => {
  const {shortCode} = req.params; 
  const urlEntry = await getOriginalUrl(shortCode);
  recordClick(urlEntry.id,{ip:req.ip,userAgent: req.headers['user-agent'],
    referrer: req.headers.referer || null,}).catch((err)=>console.error('Failed to enqueue click event:', err));

  res.redirect(302,urlEntry.longUrl);
});

module.exports = { createShortUrl,redirectToOriginalUrl };