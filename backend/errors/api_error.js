class ApiError extends Error{
    constructor(statusCode,message){
        super(message);
        this.name='ApiError';
        this.statusCode=statusCode;
    }
    static badReq(message){
        return new ApiError(400,message);
    }
    static unauthorized(message){
        return new ApiError(401,message);
    }
    static notFound(message){
        return new ApiError(404,message);
    }
    static conflict(message){
        return new ApiError(409,message);
    }
    static gone(message) {
        return new ApiError(410, message);
    }
    static tooManyRequests(message) {
        return new ApiError(429, message);
    }
    static urlsNotValid(message){
        return new ApiError(400,message);
    }
    static forbidden(message) {
        return new ApiError(403, message);
    }
    static isUsableToken(message) {
        return new ApiError(400, message);
    }
    static unprocessable(message) {
        return new ApiError(422, message);
    }

}
module.exports={ApiError};