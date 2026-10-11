/*
1. اخد البريفكس من الكوماند لاين 
2.انادي البريفكس ريفوك
3.يطبع النتيجه
4. نعمل ديس كونكت
*/ 
require('dotenv/config');
const {db} = require('../config/data_base');
const {revokeByPrefix} = require('../modules/api_key_model');

const main = async()=>{
    const prefix = process.argv[2];
    if(!prefix){
        console.error('Usage: node -r tsx/cjs scripts/revoke_api_key.js "<prefix>"');
        process.exit(1);
    }
    const revoked = await revokeByPrefix(prefix);
    if(revoked){
        console.log(`API key with prefix "${prefix}" has been revoked.`);
    }else{
        console.log(`No active API key found with prefix "${prefix}".`);
    }
    const code = revoked ? 0 : 1;
    await db.$disconnect();
    process.exit(0);


};
main().catch((err)=>{
    console.error(err);
    process.exit(1);
});