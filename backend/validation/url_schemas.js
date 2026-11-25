const { z } = require('zod');
const { ALIAS_REGEX } = require('./url_validation');

const aliasMessage = 'customAlias must be 3-30 alphanumeric characters';

const listQuerySchema = z.object({
    limit: z.coerce
        .number({ message: 'limit must be a number' })
        .int({ message: 'limit must be a whole number' })
        .min(1, { message: 'limit must be between 1 and 100' })
        .max(100, { message: 'limit must be between 1 and 100' })
        .default(20),cursor: z.string().min(1).max(30, { message: 'cursor is not valid' }).optional(),
});

const updateUrlSchema = z
    .object({
        isActive: z.boolean({ message: 'isActive must be true or false' }).optional(),
        customAlias: z.string({ message: aliasMessage }).regex(ALIAS_REGEX, { message: aliasMessage })
            .nullable().optional(),
    })
    .refine((data) => data.isActive !== undefined || data.customAlias !== undefined, {message: 'Nothing to update'     
});

const codeParamSchema = z.object({
    code: z.string().min(1, { message: 'code is required' }).max(64, {message: 'code is not valid' }),
});

module.exports = { listQuerySchema, updateUrlSchema,codeParamSchema};