import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { NotFoundError, ValidationError } from '../../src/errors/AppError.js';
import { parseIdParam, parseOrThrow } from '../../src/lib/validation.js';

describe('parseOrThrow', () => {
  const schema = z.object({ age: z.number().int() });

  it('returns parsed data for valid input', () => {
    expect(parseOrThrow(schema, { age: 3 })).toEqual({ age: 3 });
  });

  it('throws a ValidationError with field details for invalid input', () => {
    try {
      parseOrThrow(schema, { age: 'x' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).details).toEqual([{ field: 'age', message: expect.any(String) }]);
    }
  });
});

describe('parseIdParam', () => {
  const notFound = () => new NotFoundError('Thing not found');

  it('accepts a UUID', () => {
    const id = '7f1c7f62-7a2b-4c39-9d7e-2f4f5f1a9b10';
    expect(parseIdParam(id, notFound)).toBe(id);
  });

  it('throws the given not-found error for anything else', () => {
    expect(() => parseIdParam('abc', notFound)).toThrow('Thing not found');
    expect(() => parseIdParam(undefined, notFound)).toThrow(NotFoundError);
  });
});
