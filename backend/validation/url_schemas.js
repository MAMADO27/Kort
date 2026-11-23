const { z } = require('zod');

const listQuerySchema = z.object({
    limit: z.coerce
        .number({ message: 'limit must be a number' })
        .int({ message: 'limit must be a whole number' })
        .min(1, { message: 'limit must be between 1 and 100' })
        .max(100, { message: 'limit must be between 1 and 100' })
        .default(20),cursor: z.string().min(1).max(30, { message: 'cursor is not valid' }).optional(),
});

module.exports = { listQuerySchema };