const { ApiError } = require('../errors/api_error');

const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
        return next(ApiError.badReq(result.error.issues[0].message));
    }
    req.body = result.data;

    next();
};

module.exports = validate;