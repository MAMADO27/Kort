const { db } = require('../config/data_base');
exports.createUrl = async({longUrl,shortCode,customAlias,userId})=>{
    return db.url.create({
        data:{longUrl,shortCode,customAlias,userId},
    });
};

exports.findByShortCode = async(code)=>{
    if (typeof code !== 'string' || !code) return null;
    return db.url.findFirst({
        where: { OR: [{ shortCode: code }, { customAlias: code }] },
    });
};

exports.updateUrl= async(shortCode,change)  =>{
    return db.url.update({
        where: { shortCode },
        data: change,
        include: {
      _count: { select: { clicks: true },}
    },
    });
};

exports.deleteUrl = async (shortCode) =>{
    return db.url.delete({
        where: {shortCode}
    });
};

exports.createBulkUrl= async(rows)=>{
    return db.url.createManyAndReturn({
        data:rows ,skipDuplicates:true,
    });
};

exports.findByUserId = async(userId,{limit,cursorId})=>{ return db.url.findMany({
    where: { userId, ...(cursorId ? { id: { lt: cursorId } } : {}) },
    orderBy: { id: 'desc' },
    take: limit + 1,
    include: { _count: { select: { clicks: true } } },
})};
