const { getReportRange, isValidDateString, todayIn, addDays } = require('../../src/utils/dates');

describe('getReportRange', () => {
  // The three examples from the brief (selected date 15 Oct 2026)
  it('daily covers only the selected date', () => {
    expect(getReportRange('daily', '2026-10-15')).toEqual({ from: '2026-10-15', to: '2026-10-15' });
  });

  it('month-to-date runs from the 1st to the selected date', () => {
    expect(getReportRange('month-to-date', '2026-10-15')).toEqual({ from: '2026-10-01', to: '2026-10-15' });
  });

  it('monthly covers the whole previous month', () => {
    expect(getReportRange('monthly', '2026-10-15')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  it('monthly in January rolls back to December of the previous year', () => {
    expect(getReportRange('monthly', '2027-01-10')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('monthly handles February in leap and non-leap years', () => {
    expect(getReportRange('monthly', '2028-03-05').to).toBe('2028-02-29');
    expect(getReportRange('monthly', '2027-03-05').to).toBe('2027-02-28');
  });

  it('rejects unknown report types and invalid dates', () => {
    expect(() => getReportRange('weekly', '2026-10-15')).toThrow('Unknown report type');
    expect(() => getReportRange('daily', '2026-02-30')).toThrow('Invalid date');
  });
});

describe('isValidDateString', () => {
  it.each(['2026-10-15', '2028-02-29'])('accepts %s', (d) => expect(isValidDateString(d)).toBe(true));
  it.each(['2026-02-30', '2027-02-29', '15-10-2026', '2026-1-5', '', null, 20261015])(
    'rejects %p', (d) => expect(isValidDateString(d)).toBe(false),
  );
});

describe('todayIn / addDays', () => {
  it('uses the configured time zone to decide what "today" is', () => {
    const instant = new Date('2026-10-15T20:00:00Z'); // already 16 Oct in India
    expect(todayIn('Asia/Kolkata', instant)).toBe('2026-10-16');
    expect(todayIn('UTC', instant)).toBe('2026-10-15');
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});
