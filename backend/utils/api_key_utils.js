const crypto = require('crypto');

const REGEX_KEY =/^bk_([a-f0-9]{12})_([a-f0-9]{64})$/;
const generateApiKey =()=>{
    const prefix  = crypto.randomBytes(6).toString('hex');
    const secret  = crypto.randomBytes(32).toString('hex');
    return {
        key :`bk_${prefix}_${secret}`, prefix 
    };
};

const parseApiKey =(key)=>{
    const match = REGEX_KEY.exec(key);
    return match ? { prefix: match[1] } : null;
};

const hashApiKey =(key)=>{
    if (!process.env.API_KEY_PEPPER) throw new Error('API_KEY_PEPPER is not set');
    return crypto.createHmac('sha256', process.env.API_KEY_PEPPER).update(key).digest('hex');
};

const hashIsMatch =(x,y)=>{
    const bufX = Buffer.from(x, 'hex');
    const bufY = Buffer.from(y, 'hex');
    if (bufX.length !== bufY.length) return false;
    return crypto.timingSafeEqual(bufX, bufY);
};

module.exports ={generateApiKey,parseApiKey,hashApiKey,hashIsMatch};