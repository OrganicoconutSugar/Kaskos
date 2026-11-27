import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/id';
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);
dayjs.locale('id');
export const today = () => dayjs().tz('Asia/Jakarta').format('YYYY-MM-DD');
export const money = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
    .format(n || 0)
    .replace(/\s/g, '');
export const compact = (n) =>
  Math.abs(n) >= 1e6
    ? `${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt`
    : Math.abs(n) >= 1000
      ? `${Math.round(n / 1000)}rb`
      : n;
export const dateLabel = (d) =>
  d.slice(0, 10) === today()
    ? 'Hari ini'
    : d.slice(0, 10) === dayjs.utc(today()).subtract(1, 'day').format('YYYY-MM-DD')
      ? 'Kemarin'
      : dayjs.utc(d).format('ddd, D MMM');
export const moods = {
  SAVING: { emoji: '😎', label: 'Hemat' },
  SAFE: { emoji: '🙂', label: 'Aman' },
  WARN: { emoji: '😬', label: 'Waspada' },
  CRITICAL: { emoji: '😰', label: 'Kritis' },
  BROKE: { emoji: '🤬', label: 'Jebol' },
  NONE: { emoji: '–', label: 'Belum ada data' },
};
export { dayjs };
