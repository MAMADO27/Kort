const express = require('express');
const { connectDb } = require('./config/data_base');
const { validateShortUrl } = require('./middleware/url_validator');
const { createShortUrl } = require('./controllers/url_controller');
const { redirectToOriginalUrl } = require('./controllers/url_controller');
const { getUrlAnalytics } = require('./controllers/analytics_controller');
const { connectRedis } = require('./config/redis_client');
const { rateLimiter } = require('./middleware/rate_limiter');

const app = express();
app.use(express.json());

app.post('/api/shorten',rateLimiter ,validateShortUrl, createShortUrl);
app.get('/:shortCode', redirectToOriginalUrl);
app.get('/api/analytics/:code', getUrlAnalytics);

app.use((err, req, res, next) => {
  res.status(err.statusCode || 500).json({ error: err.message });
});

connectDb().then(() => {
  app.listen(process.env.PORT || 3000, () => {
    console.log(`Server running on port ${process.env.PORT || 3000}`);
  });
});
connectRedis().then(() => {
  console.log('Connected to Redis');
});