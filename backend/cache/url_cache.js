const { getCache, setCache, deleteCache } = require('../utils/redis_helper');
const URL_TTL_SECONDS = 3600;
const MISSING_TTL_SECONDS = 30;
const MISSING_MARKER = '__NOT_FOUND__';
const keyFor = (code) => `url:${code}`;

const ttlFor = (urlEntry) => {
    const base = URL_TTL_SECONDS + Math.floor(Math.random() * 300);
    if (!urlEntry.expiresAt) return base;
    const secondsLeft = Math.floor((urlEntry.expiresAt.getTime() - Date.now()) / 1000);
    return Math.max(1, Math.min(base, secondsLeft));
};


const getCachedUrl = async (code) => {
    const value = await getCache(keyFor(code));
    if (value === MISSING_MARKER) return { missing: true };
    return value ? { url: value } : null;
};

const cacheUrl = (code, urlEntry) => setCache(keyFor(code), urlEntry, ttlFor(urlEntry));

const cacheMissing = (code) => setCache(keyFor(code), MISSING_MARKER, MISSING_TTL_SECONDS);

const clearCachedUrl = async (urlEntry) => {
    await deleteCache(keyFor(urlEntry.shortCode));
    if (urlEntry.customAlias) await deleteCache(keyFor(urlEntry.customAlias));
};

module.exports = { getCachedUrl, cacheUrl, cacheMissing, clearCachedUrl };