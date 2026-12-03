const {createBulkUrl}=require('../modules/urls_model');
const { ApiError } = require('../errors/api_error');
const {generateCode}=require('../utils/code_generator');
const { checkUrl } = require('../validation/url_validation');
const BATCH_SIZE = 20;

const checkAll = async(urls)=>{
    const checked = new Array(urls.length);
    for (let i = 0; i < urls.length; i += BATCH_SIZE) {
        const batch = urls.slice(i, i + BATCH_SIZE);
        await Promise.all(batch.map(async (raw, offset) => {
            const index = i + offset;
            try {
                checked[index] = { index, url: await checkUrl(raw) };
            }catch (err) {
                if (!(err instanceof ApiError)) throw err;
                checked[index] = { index, error: err.message };
            }
        }));
    }
    return checked;
};

const pickCodes = (items) => {
    const used = new Set();
    return items.map((item) => {
        let code;
        do{
            code = generateCode();
        }while (used.has(code));
        used.add(code);
        return { ...item, code };
    });
};

const insertAll = async (items, userId) => {
    const withCodes = pickCodes(items);
    const rows = await createBulkUrl(withCodes.map(({ url, code }) => ({longUrl: url,shortCode: code,...(userId ? { userId } : {}),
    })));
    const inserted = new Set(rows.map((row) => row.shortCode));
    const created = new Map();
    withCodes.forEach(({ index, code }) => {
        if (inserted.has(code)) created.set(index, code);
    });
    return created;
};

const bulkShorten = async (urls, userId) => {
    const checked = await checkAll(urls);
    const valid = checked.filter((item) => !item.error);
    const created = valid.length > 0 ? await insertAll(valid.map((item) => ({ index: item.index, url: item.url })), userId): new Map();
    
    return checked.map((item) => {
        if (item.error) return { index: item.index, status: 'failed', error: item.error };
        const code = created.get(item.index);
        if (!code) {
            return {
                index: item.index,
                status: 'failed',
                error: 'Short code collision, please retry this URL',
            };
        }
        return { index: item.index, status: 'created', code };
    });
};

module.exports = { bulkShorten };