const asyncHandler =require('express-async-handler');
const {login,register,refresh,logout,logoutAll}= require('../services/auth_services');
const {setRefreshCookie, clearRefreshCookie, readRefreshCookie}=require('../utils/refresh_cookie');

const sendSession=(res,status,{ user, accessToken, refreshToken })=>{
    setRefreshCookie(res, refreshToken);
    res.status(status).json(user ? { user, accessToken } : { accessToken });
}
const registerUser = asyncHandler(async (req, res) => {
    sendSession(res, 201, await register(req.body));
});

const loginUser = asyncHandler(async (req, res) => {
    sendSession(res, 200, await login(req.body));
});

const refreshSession = asyncHandler(async (req, res) => {
    try {
        sendSession(res, 200, await refresh(readRefreshCookie(req)));
    }catch (err) {
        if (err.statusCode === 401) clearRefreshCookie(res);
        throw err;
    }
});

const logoutUser = asyncHandler(async (req, res) => {
    await logout(readRefreshCookie(req), req.user);
    clearRefreshCookie(res);
    res.status(204).end();
});

const logoutAllUser = asyncHandler(async (req, res) => {
    await logoutAll(req.user.id);
    clearRefreshCookie(res);
    res.status(204).end();
});

module.exports = { registerUser, loginUser, refreshSession, logoutUser,logoutAllUser };