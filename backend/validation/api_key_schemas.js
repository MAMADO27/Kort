const { z } = require('zod');

const createKeySchema = z.object({
  name: z
    .string({ message: 'name is required' })
    .trim()
    .min(1, { message: 'name is required' })
    .max(60, { message: 'name must be at most 60 characters' }),
  expiresInDays: z
    .number({ message: 'expiresInDays must be a number' })
    .int({ message: 'expiresInDays must be a whole number' })
    .min(1, { message: 'expiresInDays must be between 1 and 365' })
    .max(365, { message: 'expiresInDays must be between 1 and 365' }),
});

const prefixParamSchema = z.object({
  prefix: z.string().regex(/^[a-f0-9]{12}$/, { message: 'prefix is not valid' }),
});

module.exports = { createKeySchema, prefixParamSchema };