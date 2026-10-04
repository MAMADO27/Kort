const { db } = require('../config/data_base');
exports.createClick = async({urlId, ip, country, city, device, browser, os, referrer})=>{
    return db.click.create({
        data:{urlId, ip, country, city, device, browser, os, referrer},
    });
};
