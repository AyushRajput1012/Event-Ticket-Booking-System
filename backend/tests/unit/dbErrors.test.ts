import { describe, expect, it } from 'vitest';
import { isUniqueViolation } from '../../src/lib/dbErrors.js';

describe('isUniqueViolation', () => {
  it('recognises a raw PostgreSQL unique violation', () => {
    expect(isUniqueViolation({ code: '23505' })).toBe(true);
  });

  it('recognises one wrapped by the ORM', () => {
    expect(isUniqueViolation(new Error('wrapped', { cause: { code: '23505' } }))).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isUniqueViolation({ code: '23503' })).toBe(false);
    expect(isUniqueViolation(new Error('boom'))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
