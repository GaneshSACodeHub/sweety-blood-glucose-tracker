const { validateReading } = require('../../src/validators/reading.validator');
const M = require('../../src/validators/messages');

const TODAY = '2026-10-15';
const valid = { date: '2026-10-15', slot: 'AFTER_LUNCH', value: 120 };
const check = (overrides) => validateReading({ ...valid, ...overrides }, { today: TODAY });

describe('validateReading', () => {
  it('accepts a valid reading and normalises the value to a number', () => {
    const { errors, data } = check({ value: ' 120 ' });
    expect(errors).toEqual({});
    expect(data).toEqual({ date: '2026-10-15', slot: 'AFTER_LUNCH', value: 120 });
  });

  it.each([undefined, null, '', '   '])('requires a value (%p)', (value) => {
    expect(check({ value }).errors.value).toBe(M.VALUE_REQUIRED);
  });

  it.each([39, 601, '120.5', 99.9, -100, 'abc', '1e2', true])('rejects %p as out of range / not whole', (value) => {
    expect(check({ value }).errors.value).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it.each([40, 600, '40', '600'])('accepts the boundary value %p', (value) => {
    expect(check({ value }).errors.value).toBeUndefined();
  });

  it('rejects a date in the future', () => {
    expect(check({ date: '2026-10-16' }).errors.date).toBe('Date cannot be in the future.');
  });

  it('rejects missing and impossible dates', () => {
    expect(check({ date: '' }).errors.date).toBe(M.DATE_REQUIRED);
    expect(check({ date: '2026-02-31' }).errors.date).toBe(M.DATE_INVALID);
  });

  it('rejects an unknown slot', () => {
    expect(check({ slot: 'MIDNIGHT' }).errors.slot).toBe(M.SLOT_INVALID);
    expect(check({ slot: undefined }).errors.slot).toBe(M.SLOT_REQUIRED);
  });

  it('reports every failing field at once', () => {
    const { errors, data } = validateReading({}, { today: TODAY });
    expect(data).toBeNull();
    expect(Object.keys(errors).sort()).toEqual(['date', 'slot', 'value']);
  });
});

describe('duplicate slot message', () => {
  it('matches the wording in the brief', () => {
    expect(M.DUPLICATE_SLOT('After lunch')).toBe('You already have an After lunch reading for this date.');
    expect(M.DUPLICATE_SLOT('Morning (fasting)')).toBe('You already have a Morning (fasting) reading for this date.');
  });
});
