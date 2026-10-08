const asyncHandler = require("express-async-handler");
const {isPrivateOrReservedIP} = require('../utils/ip_utils');
const {resolveHostname} = require('../utils/dns_utils');

const MAX_URL_LENGTH =Number( process.env.MAX_URL_LENGTH || 2048);
const ALLOWED_PROTOCOLS = new Set (["http:","https:"]);

function createValidationError(message){
    const error = new Error(message);
    error.statusCode = 400;
    return error;
}

function isValidUrlFormat(val){
    try{
        const parsedUrl = new URL(val);
        return{valid:true,parsedUrl};
    }catch{
        return{valid:false ,parsedUrl:null};
    }
}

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

const validateShortUrl = asyncHandler(async (req, res, next) => {
    const { url, customAlias } = req.body;
    if(typeof url !=="string"||!url.trim()){
       throw createValidationError("URL is required and must be a non-empty string"); 
    }
    const normalizedUrl = url.trim();
    if(normalizedUrl.length>MAX_URL_LENGTH){
        throw createValidationError(`URL exceeds maximum length of ${MAX_URL_LENGTH} characters`);
    }
    const {valid,parsedUrl} = isValidUrlFormat(normalizedUrl);
    if(!valid){
        throw createValidationError("Invalid URL format");
    }
    if(!ALLOWED_PROTOCOLS.has(parsedUrl.protocol)){
        throw createValidationError("URL must use the right protocols");
    }
    if (parsedUrl.username || parsedUrl.password) {
        throw createValidationError("URL must not contain username or password");
    }
    if(!parsedUrl.hostname){
        throw createValidationError("URL must contain a valid hostname");
    }
    const isSafe = await isSafeTarget(parsedUrl);
    if(!isSafe){
        throw createValidationError("This URL target is not allowed");
    }
    if( customAlias !== undefined){
        if(typeof customAlias !=="string"||!customAlias.trim()){
            throw createValidationError("customAlias must be a non-empty string");
        }
        if(!/^[a-zA-Z0-9_-]{3,30}$/.test(customAlias)){
            throw createValidationError("customAlias must be 3-30 alphanumeric characters");
        }
    }
    next();
});

module.exports = { validateShortUrl };