import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS } from '../types';
import { toSearchParams } from './events';

describe('toSearchParams', () => {
  it('omits filters that are not set', () => {
    expect(toSearchParams(EMPTY_FILTERS)).toEqual({});
  });

  it('trims text, keeps prices and turns dates into whole-day ISO bounds', () => {
    const params = toSearchParams({
      ...EMPTY_FILTERS,
      name: '  jazz ',
      venue: ' Mumbai',
      category: 'CONCERT',
      from: '2027-01-10',
      to: '2027-01-12',
      minPrice: '100',
      maxPrice: '900',
    });

    expect(params).toMatchObject({ name: 'jazz', venue: 'Mumbai', category: 'CONCERT', minPrice: '100', maxPrice: '900' });
    expect(params.from).toBe(new Date(2027, 0, 10, 0, 0).toISOString());
    expect(params.to).toBe(new Date(2027, 0, 12, 23, 59).toISOString());
  });
});
