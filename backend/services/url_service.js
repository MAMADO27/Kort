const { createUrl, findByShortCode, updateUrl, deleteUrl } = require('../modules/urls_model');
const { createUniqueCode } = require('./code_service');
const { getCachedUrl, cacheUrl, cacheMissing, clearCachedUrl } = require('../cache/url_cache');
const { ApiError } = require('../errors/api_error');

const findOrFail = async (code) => {
  const urlEntry = await findByShortCode(code);
  if (!urlEntry) throw ApiError.notFound('Short URL not found');
  return urlEntry;
};

const shortenUrl = async (longUrl, customAlias,userId) => {
  if (customAlias && (await findByShortCode(customAlias))) {
    throw ApiError.conflict('Alias already taken');
  }

  const code = await createUniqueCode();
  const urlEntry = await createUrl({longUrl,shortCode: code,customAlias,userId});
  await clearCachedUrl(urlEntry); 
  return urlEntry;
};

const getOriginalUrl = async (code) => {
  const cached = await getCachedUrl(code);
  if (cached?.missing) throw ApiError.notFound('Short URL not found');
  if (cached) return cached.url;
  const urlEntry = await findByShortCode(code);
  if (!urlEntry) {
    await cacheMissing(code);
    throw ApiError.notFound('Short URL not found');
  }
  if (!urlEntry.isActive) throw ApiError.gone('This link has been disabled');
  if (urlEntry.expiresAt && new Date() > urlEntry.expiresAt) {
    throw ApiError.gone('This link has expired');
  }

  await cacheUrl(code, urlEntry);
  return urlEntry;
};

const updateShortUrl = async (code) => {
  const urlEntry = await findOrFail(code);
  const updated = await updateUrl(urlEntry.shortCode); 
  await clearCachedUrl(urlEntry);
  return updated;
};

const deleteShortUrl = async (code) => {
  const urlEntry = await findOrFail(code);
  await deleteUrl(urlEntry.shortCode);
  await clearCachedUrl(urlEntry);
};

module.exports = { shortenUrl, getOriginalUrl, updateShortUrl, deleteShortUrl };