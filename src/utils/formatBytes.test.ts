import { formatBytes } from './formatBytes';

describe('formatBytes', () => {
  it('returns "0 MB" for zero or negative input', () => {
    expect(formatBytes(0, 'en')).toBe('0 MB');
    expect(formatBytes(-100, 'en')).toBe('0 MB');
  });

  it('formats small byte counts with no unit rollover', () => {
    expect(formatBytes(500, 'en')).toBe('500 B');
  });

  it('rolls over units at the decimal (1000-based) threshold', () => {
    expect(formatBytes(1_000, 'en')).toBe('1.0 KB');
    expect(formatBytes(1_000_000, 'en')).toBe('1.0 MB');
    expect(formatBytes(1_000_000_000, 'en')).toBe('1.0 GB');
  });

  // Real regression cases from the rounding bug fixed in this project's own
  // history — `.toFixed(decimals)` rounding the *displayed* number up past
  // the next unit's threshold even though the raw value was technically
  // still under it.
  it('keeps 999 MB at 999.0 MB, not rolled over early', () => {
    expect(formatBytes(999_000_000, 'en')).toBe('999.0 MB');
  });

  it('rolls 999.95+ MB over to 1.0 GB instead of displaying "1000.0 MB"', () => {
    expect(formatBytes(999_950_000, 'en')).toBe('1.0 GB');
    expect(formatBytes(999_999_999, 'en')).toBe('1.0 GB');
  });

  it('never exceeds the largest unit (TB)', () => {
    expect(formatBytes(1_000_000_000_000_000, 'en')).toBe('1000.0 TB');
  });

  it('writes decimals with a comma in Indonesian', () => {
    expect(formatBytes(1_800_000_000, 'id')).toBe('1,8 GB');
    expect(formatBytes(999_950_000, 'id')).toBe('1,0 GB');
    expect(formatBytes(500, 'id')).toBe('500 B');
  });
});
