import { z } from 'zod';
import { ValidationError } from '../errors/AppError.js';

/**
 * Parses `data` with a Zod schema, throwing a ValidationError (HTTP 400)
 * with field-level details when the input is invalid.
 */
export function parseOrThrow<Schema extends z.ZodType>(schema: Schema, data: unknown): z.infer<Schema> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    const summary = details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join('; ');
    throw new ValidationError(summary || 'Request validation failed', details);
  }
  return result.data;
}

const uuidSchema = z.uuid();

/**
 * Reads a UUID route parameter. A malformed id can never match a record,
 * so it is reported with the resource's own "not found" error (404).
 */
export function parseIdParam(value: unknown, notFound: () => Error): string {
  const result = uuidSchema.safeParse(value);
  if (!result.success) throw notFound();
  return result.data;
}
