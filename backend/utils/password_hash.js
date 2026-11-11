const argon2 = require('argon2');
const hashPassword =async (password)=>{
    // Configure the algorithm
    const options = { 
        type: argon2.argon2id, 
        memoryCost: Number(process.env.ARGON2_MEMORY_KIB) || 19456,
        timeCost: Number(process.env.ARGON2_TIME_COST) || 2, 
        parallelism: Number(process.env.ARGON2_PARALLELISM) || 1, 
        hashLength: Number(process.env.HASH_LENGTH) || 32, 
        saltLength: Number(process.env.SALT_LENGTH) || 16, 
    };
    const hash = await argon2.hash(password, options);
    return hash;
};

const verifyPassword = (hash,password)=>argon2.verify(hash,password);

module.exports={hashPassword,verifyPassword};