import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'Number of tickets must be a number' })
    .int('Number of tickets must be a whole number')
    .min(1, 'You must book at least 1 ticket'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
