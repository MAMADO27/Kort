const {db} = require('../config/data_base');

exports.createApiKey = async({ name, prefix, keyHash, expiresAt =null })=>
    db.apiKey.create({
        data:{name,prefix, keyHash, expiresAt}
    })


exports.findByPrefix= async(prefix)=> db.apiKey.findUnique({where:{prefix}});


exports.touchLastUsed =async (id) => db.apiKey.update({ where: { id }, data: { lastUsedAt: new Date() } });

exports.revokeByPrefix=async(prefix)=>{
    const { count } = await db.apiKey.updateMany({
        where: { prefix, revokedAt: null },
        data: { revokedAt: new Date() },
    });
    return count > 0;
};
