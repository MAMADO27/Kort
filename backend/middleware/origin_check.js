const { ApiError } = require('../errors/api_error');

const allowOrigin =()=>(process.env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean);

const checkOrigin = (req, res, next) => {
    const origin = req.get('origin');
    if (origin && !allowOrigin().includes(origin)) {
        return next(ApiError.forbidden('Origin not allowed'));
    }
    next();
};

module.exports = { checkOrigin };