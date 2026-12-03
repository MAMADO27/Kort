const {db} = require('../config/data_base');

const publicFields = {
    name: true,prefix: true,createdAt: true,expiresAt: true,lastUsedAt: true,revokedAt: true
};


exports.createApiKey = async ({ name, prefix, keyHash, expiresAt = null, userId = null }) =>
    db.apiKey.create({ data: { name, prefix, keyHash, expiresAt, userId } });


exports.findByPrefix= async(prefix)=> db.apiKey.findUnique({where:{prefix}});


exports.touchLastUsed =async (id) => db.apiKey.update({ where: { id }, data: { lastUsedAt: new Date() } });

exports.revokeByPrefix=async(prefix)=>{
    const { count } = await db.apiKey.updateMany({
        where: { prefix, revokedAt: null },
        data: { revokedAt: new Date() },
    });
    return count > 0;
};

exports.listByUser=async(userId)=>db.apiKey.findMany({
    where:{userId},orderBy:{createdAt:'desc'}, take:50,select: publicFields
});

exports.countActiveByUser = async (userId) =>db.apiKey.count({
    where: {
        userId,revokedAt: null,OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
    },
});

exports.findOwnedByPrefix = async (userId, prefix) =>db.apiKey.findFirst({ 
    where: { prefix, userId }, select: { revokedAt: true }
});

exports.revokeOwnedByPrefix = async (userId, prefix) =>db.apiKey.updateMany({
    where: { prefix, userId, revokedAt: null },
    data: { revokedAt: new Date() },
});