const express=require('express');
const authRoutes = require('./routes/auth_route');
const analyticsRoutes =require('./routes/analytics_routes');
const urlRoutes = require('./routes/url_routes');
const userRoute = require('./routes/user_route');
const apiKeyRoutes = require('./routes/api_key_routes');
const { errorHandler } = require('./errors/error_handler');
const { ApiError } = require('./errors/api_error');
const { noStore } = require('./middleware/no_store');
const helmet = require('helmet');


const app=express();
app.use(helmet());
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);
app.use(['/api/auth', '/api/urls', '/api/analytics', '/api/keys'], noStore);
app.use(['/api/auth', '/api/urls', '/api/analytics'], noStore);
app.use(authRoutes);
app.use(userRoute);
app.use(analyticsRoutes);
app.use(urlRoutes); 
app.use(apiKeyRoutes);
app.use((req, res, next) => next(ApiError.notFound('Route not found')));
app.use(errorHandler);

module.exports = app;