const { findByShortCode } = require('../modules/urls_model');
const { generateCode } = require('../utils/code_generator');

const createUniqueCode = async () => {
    let code = generateCode();
    while (await findByShortCode(code)) {
        code = generateCode();
    }
    return code;
};

module.exports = { createUniqueCode };