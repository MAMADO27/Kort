const { ApiError } = require('./api_error');
const notFoundHandler = (req, res, next) => next(ApiError.notFound('Route not found'));
const errorHandler = (err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid JSON body' });
    }
    const status = err.statusCode || 500;
    if (status >= 500) console.error(`${req.method} ${req.path} -> ${err.name}: ${err.message}`);
    res.status(status).json({ error: status >= 500 ? 'Internal Server Error' : err.message });
};
module.exports={notFoundHandler,errorHandler};