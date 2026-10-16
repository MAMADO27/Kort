const express = require('express');
const smallJson = express.json({ limit: '100kb' });

module.exports = { smallJson };