const { createUrl, findByShortCode, updateUrl, deleteUrl,findByUserId } = require('../modules/urls_model');
const { createUniqueCode } = require('./code_service');
const { getCachedUrl, cacheUrl, cacheMissing, clearCachedUrl } = require('../cache/url_cache');
const { encodeCursor, decodeCursor } = require('../utils/cursor');
const { ApiError } = require('../errors/api_error');

const findOrFail = async (userId,code) => {
  const urlEntry = await findByShortCode(code);
  if (!urlEntry) throw ApiError.notFound('Short URL not found');
  if(urlEntry.userId !==userId) throw ApiError.forbidden('You do not have permission to update this URL');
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

const updateShortUrl = async (userId,code,change) => {
  const urlEntry = await findOrFail(userId,code);
  if(typeof change.customAlias==='string'&&change.customAlias!==urlEntry.customAlias){
    const taken= await findByShortCode(change.customAlias);
    if(taken && taken.id !== urlEntry.id) throw ApiError.conflict('Alias already taken');
  }
  let updated;
  try{
    updated = await updateUrl(urlEntry.shortCode,change);
  }catch(err){
    if (err.code === 'P2002') throw ApiError.conflict('Alias already taken');
    if (err.code === 'P2025') throw ApiError.notFound('Short URL not found');
    throw err;
  }
  await clearCachedUrl(urlEntry);
  await clearCachedUrl(updated);
  return updated;
};

const deleteShortUrl = async (userId,code) => {
  const urlEntry = await findOrFail(userId,code);
  try{
    await deleteUrl(urlEntry.shortCode);
  }catch(err){
    if (err.code === 'P2025') throw ApiError.notFound('Short URL not found');
    throw err;
  }
  await clearCachedUrl(urlEntry);
};

const getUserUrls = async (userId, {limit, cursor}) => {
  const cursorId = cursor === undefined ? undefined : decodeCursor(cursor);
  if (cursor !== undefined && cursorId === null) throw ApiError.badReq('cursor is not valid');
  const rows = await findByUserId(userId, { limit, cursorId });
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return { items, nextCursor: hasMore ? encodeCursor(items[items.length - 1].id) : null };
};

module.exports = { shortenUrl, getOriginalUrl, updateShortUrl, deleteShortUrl,getUserUrls };