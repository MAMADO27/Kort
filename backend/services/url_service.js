const { customAlphabet } = require('nanoid');
const { createUrl, findByShortCode } = require('../modules/urls_model');

const generateCode = customAlphabet(
  'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789',
  7
);

const shortenUrl = async (longUrl, customAlias) => {
  if (customAlias) {
    const existing = await findByShortCode(customAlias);
    if (existing) {
      const err = new Error('Alias already taken');
      err.statusCode = 409;
      throw err;
    }
  }

  let code = generateCode();
  while (await findByShortCode(code)) {
    code = generateCode();
  }

  return createUrl(longUrl, code, customAlias);
};

module.exports = { shortenUrl };