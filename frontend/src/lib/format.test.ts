import { describe, expect, it } from 'vitest';
import { formatCurrency, fromDateTimeLocal, toDateTimeLocal } from './format';

describe('format helpers', () => {
  it('formats rupee amounts', () => {
    expect(formatCurrency(1500)).toBe('₹1,500.00');
    expect(formatCurrency(0)).toBe('₹0.00');
  });

  it('round-trips a date through the <input type="datetime-local"> format', () => {
    const iso = new Date(2027, 0, 15, 19, 30).toISOString();
    const local = toDateTimeLocal(iso);
    expect(local).toBe('2027-01-15T19:30');
    expect(fromDateTimeLocal(local)).toBe(iso);
  });
});
