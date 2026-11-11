const {getRefreshTime}=require('./refresh_token');
const COOKIE_NAME = 'refresh_token';

const baseOption =()=>({
    httpOnly:true,
    secure:process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
    sameSite: process.env.COOKIE_SAMESITE || 'lax',
    path:'/api/auth'
});

const setRefreshCookie =(res,token)=>res.cookie(COOKIE_NAME, token, { ...baseOption(), maxAge:getRefreshTime () });

const clearRefreshCookie = (res) => res.clearCookie(COOKIE_NAME, baseOption());

const readRefreshCookie = (req) => req.cookies?.[COOKIE_NAME];

module.exports={ setRefreshCookie, clearRefreshCookie, readRefreshCookie };