const asyncHandler =require('express-async-handler');
const {getProfile}=require('../services/user_services');

const getMe = asyncHandler(async (req, res) => {
    res.status(200).json(await getProfile(req.user.id));
});

module.exports = { getMe };