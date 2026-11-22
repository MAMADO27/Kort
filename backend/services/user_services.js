const {ApiError} = require('../errors/api_error');
const {findById} = require('../modules/user_model');
const publicUserFields = (user) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
});

exports.getProfile = async (userId) => {
    const user = await findById(userId);
    if (!user) throw ApiError.unauthorized('Invalid or missing token');
    return publicUserFields(user);
};
