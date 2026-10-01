const { db } = require('../config/data_base');
exports.createUrl = async(longUrl,shortCode,customAlias=null)=>{
    return db.url.create({
        data:{longUrl,shortCode,customAlias},
    });
};

exports.findByShortCode = async(code)=>{
    return db.url.findFirst ({where: { OR: [{ shortCode: code }, { customAlias: code }] },})
};

exports.updateUrl= async(shortCode)  =>{
    return db.url.update({
        where: { shortCode },
        data: { isActive: false },
    });
}

exports.deleteUrl = async (shortCode) =>{
    return db.url.delete({
        where: {shortCode}
    });
}