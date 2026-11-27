import { dayjs, today } from './period.js';
export function getSurvival(balance, spent, period, date = today()) {
  const window = Math.min(7, period.elapsedDays);
  const avgDaily = spent / window;
  if (!avgDaily) return null;
  const survivalDays = Math.max(0, Math.floor(balance / avgDaily));
  return {
    survivalDays,
    runsOutOn: dayjs.utc(date).add(survivalDays, 'day').format('YYYY-MM-DD'),
    enough: survivalDays >= period.daysToPayday,
    shortfallDays: Math.max(0, period.daysToPayday - survivalDays),
    safeDailyLimit: Math.max(0, Math.floor(balance / Math.max(period.daysToPayday, 1))),
    daysToPayday: period.daysToPayday,
    avgDaily,
    periodProgress: period.elapsedDays / period.periodDays,
  };
}
