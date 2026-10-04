const { customAlphabet } = require('nanoid');
const {createUrl,findByShortCode,updateUrl,deleteUrl} = require('../modules/urls_model');
const { getCache, setCache,deleteCache } = require('../utils/redis_helper');
const CACHE_TTL_SECONDS = 3600;
const NEGATIVE_CACHE_TTL_SECONDS = 30;
const NOT_FOUND_MARKER = '__NOT_FOUND__';

const getTtlWithJitter = () => CACHE_TTL_SECONDS + Math.floor(Math.random() * 300);

const generateCode = customAlphabet(
  'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789',
  7
);

const shortenUrl = async (longUrl, customAlias) => {
  if (customAlias) {
    const existing = await findByShortCode(customAlias);
    if (existing) {
      const err = new Error('Alias already taken');
      err.statusCode = 409;
      throw err;
    }
  }

  let code = generateCode();
  while (await findByShortCode(code)) {
    code = generateCode();
  }

  return createUrl(longUrl, code, customAlias);
};

const getOriginalUrl =async (code)=>{
  const cached =await getCache(code);
  if(cached === NOT_FOUND_MARKER){
    const err = new Error('Short URL not found');
    err.statusCode = 404;
    throw err;
  }
  if (cached) return cached;
  const urlEntry = await findByShortCode(code);
  if (!urlEntry){
    await setCache(code, NOT_FOUND_MARKER, NEGATIVE_CACHE_TTL_SECONDS);
    const err = new Error ('URL not found for the provided code ,check the valid code');
    err.statusCode = 404;
    throw err;
  }
  if(!urlEntry.isActive){
    const err = new Error ('URL is inactive or has been disabled,please check the status of the URL');
    err.statusCode = 410;
    throw err;
  }
  if (urlEntry.expiresAt && new Date() > urlEntry.expiresAt){
    const err = new Error ('URL has expired, please check the expiration date');
    err.statusCode = 410;
    throw err;
  }
  await setCache(code,urlEntry, getTtlWithJitter()); // Cache for 1 hour
  return urlEntry;
}

const updateShortUrl= async(code)=>{
  const urlEntry = await findByShortCode(code);
  if (!urlEntry){
    const err = new Error ('URL not found for the provided code ,check the valid code');
    err.statusCode = 404;
    throw err;
  }
  const url= await updateUrl(code);
  await deleteCache(code);
  return url;
}

const deleteShortUrl = async(code) =>{
  await deleteUrl(code);
  await deleteCache(code);
}

module.exports = { shortenUrl,getOriginalUrl,updateShortUrl,deleteShortUrl };