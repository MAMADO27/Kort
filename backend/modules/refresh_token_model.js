const { db } = require('../config/data_base');

exports.createRefreshToken= async({userId,familyId,tokenHash,expiresAt})=>
    db.refreshToken.create({data:{userId,familyId,tokenHash,expiresAt}});

exports.findRefreshToken = async(tokenHash)=>db.refreshToken.findUnique({ where:{ tokenHash }});

exports.rotateRefreshToken = async (oldHash, newTokenData) => {
    return db.$transaction(async (tx) => {
        const now = new Date();
        const { count } = await tx.refreshToken.updateMany({
            where: {
                tokenHash: oldHash,revokedAt: null,expiresAt: { gt: now },
            },data:{revokedAt: now,},
        });
        if (count !== 1) return null;
        return tx.refreshToken.create({
            data: newTokenData,
        });
    });
};

exports.revokeRefreshToken= async(tokenHash)=>db.refreshToken.updateMany({ where:{ tokenHash, revokedAt: null }, data:{ revokedAt: new Date() }});

exports.revokeFamily  = async(familyId)=>db.refreshToken.updateMany({
    where: { familyId, revokedAt: null },
    data: { revokedAt: new Date() },
});

exports.revokeAllForUser=async(userId)=>db.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() }
});