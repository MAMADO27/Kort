const express = require('express');
const smallJson = express.json({ limit: '100kb' });
const  bigJson = express.json({ limit: '2mb' });
module.exports = { smallJson,bigJson };