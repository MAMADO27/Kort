const { customAlphabet } = require('nanoid');

const generateCode = customAlphabet(
  'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789',
  7
);

module.exports = { generateCode };
