const MAX_INT4 = 2147483647;
const encodeCursor = (id) => {
    if (!Number.isSafeInteger(id) || id <= 0 || id > MAX_INT4) {
        throw new TypeError('Invalid cursor ID');
    }
    return Buffer.from(String(id)).toString('base64url');
};

const decodeCursor = (cursor) => {
    if (typeof cursor !== 'string' || cursor.length > 14) {
        return null;
    }

    if (!/^[A-Za-z0-9_-]+$/.test(cursor)) {
        return null;
    }
    const text = Buffer.from(cursor, 'base64url').toString('utf8');
    if (!/^\d{1,10}$/.test(text)) {
        return null;
    }
    const id = Number(text);
    if (!Number.isSafeInteger(id) || id <= 0 || id > MAX_INT4) {
       return null;
    }
    if (Buffer.from(text).toString('base64url') !== cursor) {
        return null;
    }
    return id;
};

module.exports = { encodeCursor, decodeCursor };