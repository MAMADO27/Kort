const crypto = require('crypto');

const generateRefreshToken= ()=>crypto.randomBytes(32).toString('base64url');
const hashRefreshToken =(token)=>crypto.createHash('sha256').update(token).digest('hex');
const getRefreshTime =()=>(Number(process.env.REFRESH_TOKEN_DAYS) || 7)*24 * 60 * 60 * 1000;
module.exports={generateRefreshToken,hashRefreshToken,getRefreshTime}