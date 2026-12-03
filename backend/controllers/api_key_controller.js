const asyncHandler = require('express-async-handler');
const { createUserKey, listUserKeys, revokeUserKey } = require('../services/api_key_service');

const createKey = asyncHandler(async (req, res) => {
    res.status(201).json(await createUserKey(req.user.id, req.body));
});

const listKeys = asyncHandler(async (req, res) => {
    res.status(200).json({ items: await listUserKeys(req.user.id) });
});

const revokeKey = asyncHandler(async (req, res) => {
    await revokeUserKey(req.user.id, req.valid.params.prefix);
    res.status(204).end();
});

module.exports = { createKey, listKeys, revokeKey };