const { z } = require('zod');
const MAX_EMAIL_LENGTH = 254;
const MAX_NAME_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emailSchema = z.string({ error: 'email is required' }).trim().toLowerCase()
    .max(MAX_EMAIL_LENGTH, {
        error: 'email is not valid'}).regex(EMAIL_REGEX, {error: 'email is not valid'});



const nameSchema = z.string({ error: 'name is required' })
    .trim().min(1,{error: 'name is required' }).max(MAX_NAME_LENGTH, {
        error: `name must be at most ${MAX_NAME_LENGTH} characters`
    });


// Register Password Validation
const passwordSchema = z.string({
    error: `password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`
    }).min(MIN_PASSWORD_LENGTH, {
        error: `password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`
    }).max(MAX_PASSWORD_LENGTH, {
        error: `password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`
});


const loginPasswordSchema = z.string({
    error: 'password is required'
    }).min(1,{error: 'password is required'}).max(MAX_PASSWORD_LENGTH, {error: 'password is required'});

const registerSchema = z.object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
});

const loginSchema = z.object({
    email: emailSchema,
    password: loginPasswordSchema,
});

module.exports = {registerSchema,loginSchema};