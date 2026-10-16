const express = require('express');
const { getUrlAnalytics } = require('../controllers/analytics_controller');
const router = express.Router();

router.get('/api/analytics/:code', getUrlAnalytics);
module.exports= router;