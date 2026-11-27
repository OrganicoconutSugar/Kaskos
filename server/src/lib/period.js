import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';
import 'dayjs/locale/id.js';
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('id');
export const today = () => dayjs().tz('Asia/Jakarta').format('YYYY-MM-DD');
export const dateOnly = (value) => dayjs.utc(value).format('YYYY-MM-DD');
export const dbDate = (value) => new Date(`${value}T00:00:00.000Z`);
export function getPeriod(payday, date = today()) {
  const now = dayjs.utc(date).startOf('day');
  let start = now.date(payday);
  if (now.date() < payday) start = start.subtract(1, 'month');
  const next = start.add(1, 'month');
  const end = next.subtract(1, 'day');
  return {
    start: start.format('YYYY-MM-DD'),
    end: end.format('YYYY-MM-DD'),
    periodDays: next.diff(start, 'day'),
    elapsedDays: now.diff(start, 'day') + 1,
    daysToPayday: next.diff(now, 'day'),
  };
}
export { dayjs };
