import { describe, expect, it } from 'vitest';
import { formatCurrency, multiplyMoney } from '../src/utils/format';
import { getErrorMessage } from '../src/utils/errors';
import {
  validateEventForm,
  validateRegistration,
  validateSeatsToAdd,
} from '../src/utils/validation';

describe('multiplyMoney', () => {
  it('avoids floating-point drift', () => {
    expect(multiplyMoney(0.1, 3)).toBe(0.3);
    expect(multiplyMoney(499.99, 3)).toBe(1499.97);
  });
});

describe('formatCurrency', () => {
  it('formats rupees and labels free tickets', () => {
    expect(formatCurrency(1500)).toBe('₹1,500.00');
    expect(formatCurrency(0)).toBe('Free');
  });
});

describe('getErrorMessage', () => {
  it('prefers the API message', () => {
    expect(getErrorMessage({ response: { data: { error: { message: 'Sold out' } } } })).toBe(
      'Sold out',
    );
  });

  it('explains network failures', () => {
    expect(getErrorMessage({ request: {} })).toMatch(/cannot reach the server/i);
  });

  it('falls back to a generic message', () => {
    expect(getErrorMessage(new Error('boom'), 'Fallback')).toBe('Fallback');
  });
});

describe('validation helpers', () => {
  it('accepts a valid registration', () => {
    expect(validateRegistration({ name: 'Asha', email: 'a@b.co', password: 'Password1' })).toEqual(
      {},
    );
  });

  it('rejects past event dates and bad prices', () => {
    const errors = validateEventForm(
      {
        code: 'OK-1',
        name: 'Event',
        venue: 'Hall',
        category: 'CONCERT',
        startsAt: '2000-01-01T10:00',
        ticketPrice: '10.555',
        availableSeats: '5',
      },
      { isNew: true },
    );
    expect(errors).toEqual({
      startsAt: 'Date must be in the future',
      ticketPrice: 'Enter a price of 0 or more (max 2 decimals)',
    });
  });

  it.each([
    ['0', false],
    ['1.5', false],
    ['-2', false],
    ['abc', false],
    ['10', true],
  ])('validateSeatsToAdd(%s) valid=%s', (value, valid) => {
    expect(validateSeatsToAdd(value) === null).toBe(valid);
  });
});
