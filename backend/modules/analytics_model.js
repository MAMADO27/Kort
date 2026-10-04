const { db } = require('../config/data_base');
exports.getAnalyticsByUrlId = async(urlId) => {
    const [ totalClicks, clicksByDay, country, device,browser] = await Promise.all([
        db.click.count({where:{urlId}}),
        db.$queryRaw`
        SELECT DATE("created_at") AS "date", COUNT(*)::int AS "count"
        FROM "clicks"
        WHERE "url_id" = ${urlId}
        GROUP BY DATE("created_at")
        ORDER BY DATE DESC
        LIMIT 30`,
        db.click.groupBy({ by: ['country'], where: { urlId }, _count: true }),
        db.click.groupBy({ by: ['device'], where: { urlId }, _count: true }),
        db.click.groupBy({ by: ['browser'], where: { urlId }, _count: true }),
    ]);
    return{totalClicks, clicksByDay, country, device,browser};
    
};