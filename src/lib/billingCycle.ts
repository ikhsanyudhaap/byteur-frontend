import { formatDate } from '@/lib/historyDb';

// 1-28 only (not up to 31) — every month has at least 28 days, so a cycle
// start built from this range never needs end-of-month clamping (no Feb 30
// problem). Same range Android's own system data-usage cycle picker uses.
export const CYCLE_START_DAY_MIN = 1;
export const CYCLE_START_DAY_MAX = 28;

// The billing cycle currently in effect for `now`: this month's
// `cycleStartDay` if that date has already passed, otherwise last month's.
export function currentCycleStart(cycleStartDay: number, now: Date): string {
  const clampedDay = Math.min(Math.max(cycleStartDay, CYCLE_START_DAY_MIN), CYCLE_START_DAY_MAX);
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), clampedDay);
  const cycleStart =
    now.getTime() >= thisMonthStart.getTime()
      ? thisMonthStart
      : new Date(now.getFullYear(), now.getMonth() - 1, clampedDay);
  return formatDate(cycleStart);
}
