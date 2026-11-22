const express=require('express');
const authRoutes = require('./routes/auth_route');
const analyticsRoutes =require('./routes/analytics_routes');
const urlRoutes = require('./routes/url_routes');
const userRoute = require('./routes/user_route');
const { errorHandler } = require('./errors/error_handler');
const { ApiError } = require('./errors/api_error');

const app=express();
app.set('trust proxy', 1);
app.use(authRoutes);
app.use(userRoute);
app.use(analyticsRoutes);
app.use(urlRoutes); 
app.use((req, res, next) => next(ApiError.notFound('Route not found')));
app.use(errorHandler);

module.exports = app;