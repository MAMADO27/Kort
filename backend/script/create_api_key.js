require('dotenv/config');
const {createApiKey} = require('../modules/api_key_model');
const {db} = require('../config/data_base');
const {generateApiKey,hashApiKey} = require('../utils/api_key_utils');

const main = async()=>{
    const name = process.argv[2];
    const days =process.argv[3] ? Number(process.argv[3]) : null;
    if(!name || (days !== null &&(!Number.isFinite(days) || days <= 0))){
        console.error('Usage: node -r tsx/cjs scripts/create_api_key.js "<label>" [expiresInDays]');
        process.exit(1);
    }
    const expiresAt = days ? new Date(Date.now() + days * 24 * 60 * 60 * 1000) : null;
    const { key, prefix } = generateApiKey();
    await createApiKey({ name, prefix, keyHash: hashApiKey(key), expiresAt });
    console.log(`Prefix (safe to log): ${prefix}`);
    console.log(`API key (shown once, save it now):\n${key}`);
    await db.$disconnect();
    process.exit(0);
};

main().catch((err)=>{
    console.error(err);
    process.exit(1);
});