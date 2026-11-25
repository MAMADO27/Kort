const {isPrivateOrReservedIP} = require('../utils/ip_utils');
const {resolveHostname} = require('../utils/dns_utils');
const {ApiError}=require('../errors/api_error');

const MAX_URL_LENGTH = Number(process.env.MAX_URL_LENGTH) || 2048;
const ALLOWED_PROTOCOLS = new Set(['http', 'https']);
const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,30}$/;
const MAX_BULK_URLS = Number(process.env.MAX_BULK_URLS) || 500;

const parseUrl = (value) => {
    try {
        return new URL(value);
    } catch {
        return null;
    }
};

async function isSafeTarget(parsedUrl) {
    const hostname =parsedUrl.hostname.toLowerCase().replace(/\.$/, "");
    if( hostname === "localhost" || hostname.endsWith(".localhost")){
        return false ;
    }
    if (isPrivateOrReservedIP(hostname)) {
        return false;
    }
    const resolvedIps = await resolveHostname(hostname);
    if (resolvedIps.length === 0) {
        return false;
    }
    return resolvedIps.every((ip) => !isPrivateOrReservedIP(ip));
}

const checkUrl = async (value) => {
    if (typeof value !== 'string' || !value.trim()) {
        throw ApiError.badReq('URL is required and must be a non-empty string');
    }
    const normalized = value.trim();

    if (normalized.length > MAX_URL_LENGTH) {
        throw ApiError.badReq(`URL exceeds maximum length of ${MAX_URL_LENGTH} characters`);
    }
    const parsed = parseUrl(normalized);
    if (!parsed) throw ApiError.badReq('Invalid URL format');

    if (!ALLOWED_PROTOCOLS.has(parsed.protocol.replace(':', ''))) {
        throw ApiError.badReq('URL must use the right protocols');
    }
    if (parsed.username || parsed.password) {
        throw ApiError.badReq('URL must not contain username or password');
    }
    if (!parsed.hostname) {
       throw ApiError.badReq('URL must contain a valid hostname');
    }
    if (!(await isSafeTarget(parsed))) {
        throw ApiError.badReq('This URL target is not allowed');
    }

    return normalized;
};

const checkAlias = (alias) => {
    if (alias === undefined) return;
    if (typeof alias !== 'string' || !alias.trim()) {
        throw ApiError.badReq('customAlias must be a non-empty string');
    }
    if (!ALIAS_REGEX.test(alias)) {
        throw ApiError.badReq('customAlias must be 3-30 alphanumeric characters');
    }
};

const validateBulkUrl =(urls)=>{
    if (!Array.isArray(urls) || urls.length === 0) {
        throw ApiError.badReq('urls must be a non-empty array');
    }
    if (urls.length > MAX_BULK_URLS) {
        throw ApiError.badReq(`urls must contain at most ${MAX_BULK_URLS} items`);
    }
};

module.exports = { checkUrl, checkAlias,validateBulkUrl, ALIAS_REGEX};