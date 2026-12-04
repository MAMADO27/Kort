const { shortenUrl, getOriginalUrl,getUserUrls,updateShortUrl,deleteShortUrl} = require('../services/url_service');
const asyncHandler = require('express-async-handler');
const {recordClick} = require('../services/click_service');
const { bulkShorten } = require ('../services/bulk_services');
const { toPublicUrl } = require('../mapper/url_mapper');

const createShortUrl = asyncHandler(async (req, res) => {
  const { url, customAlias } = req.body;
  const record = await shortenUrl(url, customAlias, req.user?.id);

  res.status(201).json({
    shortUrl: `${process.env.BASE_URL}/${record.shortCode}`,
    code: record.shortCode,
  });
});

const redirectToOriginalUrl = asyncHandler(async (req, res) => {
  const {code} = req.params; 
  const urlEntry = await getOriginalUrl(code);
  recordClick(urlEntry.id,{ip:req.ip,userAgent: req.headers['user-agent'],
    referrer: req.headers.referer || null,}).catch((err)=>console.error('Failed to enqueue click event:', err));

  res.redirect(302,urlEntry.longUrl);
});

const createBulkUrl = asyncHandler(async (req, res) => {
  const results = await bulkShorten(req.body.urls, req.apiKey?.userId ?? undefined);
  const items = results.map((item) =>item.status === 'created'? { ...item, shortUrl: `${process.env.BASE_URL}/${item.code}` }:item );
  const created = items.filter((item) => item.status === 'created').length;

  res.status(created > 0 ? 201 : 400).json({
    total: items.length,
    created,
    failed: items.length - created,
    results: items,
  });
});

const listMyUrls = asyncHandler(async (req, res) => {
  const { items, nextCursor } = await getUserUrls(req.user.id,req.valid.query);
  res.status(200).json({
    items: items.map((url) => toPublicUrl(url, process.env.BASE_URL)),nextCursor,
  });
});

const updateUrl = asyncHandler(async (req, res) => {
  const updated = await updateShortUrl(req.user.id, req.valid.params.code, req.body);
  res.status(200).json(toPublicUrl(updated, process.env.BASE_URL));
});

const deleteUrl = asyncHandler(async (req, res) => {
  await deleteShortUrl(req.user.id,req.valid.params.code);
  res.status(204).end();
});

module.exports = { createShortUrl,redirectToOriginalUrl,createBulkUrl,listMyUrls,updateUrl,deleteUrl };