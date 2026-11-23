import { currentCycleStart } from './billingCycle';

describe('currentCycleStart', () => {
  it('returns this month\'s cycle-start date when it has already passed', () => {
    // cycle starts on the 1st; "now" is well past it
    expect(currentCycleStart(1, new Date(2026, 10, 22))).toBe('2026-11-01');
  });

  it('returns last month\'s cycle-start date when this month\'s hasn\'t happened yet', () => {
    // cycle starts on the 15th; "now" is the 10th, before this month's cycle day
    expect(currentCycleStart(15, new Date(2026, 10, 10))).toBe('2026-10-15');
  });

  it('treats "now" exactly on the cycle-start date as already in that cycle', () => {
    // same day, midnight — the >= comparison, not >
    expect(currentCycleStart(1, new Date(2026, 10, 1, 0, 0, 0))).toBe('2026-11-01');
  });

  it('clamps an out-of-range cycle-start day instead of producing an invalid date', () => {
    // day 31 clamps to 28; Nov 22 hasn't reached this month's 28th yet, so
    // the active cycle is still the one that started Oct 28
    expect(currentCycleStart(31, new Date(2026, 10, 22))).toBe('2026-10-28');
    expect(currentCycleStart(0, new Date(2026, 10, 22))).toBe('2026-11-01');
  });

  it('crosses a year boundary correctly (December -> January)', () => {
    // cycle starts on the 15th; "now" is Jan 5th, before this month's cycle day
    // — the previous cycle started Dec 15 of the prior year
    expect(currentCycleStart(15, new Date(2027, 0, 5))).toBe('2026-12-15');
  });
});
