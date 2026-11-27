import { z } from 'zod';
import { today, dayjs } from '../lib/period.js';
export const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (e) {
    next(e);
  }
};
export const money = z
  .number()
  .int('Nominal harus bilangan bulat.')
  .min(1, 'Nominal minimal Rp1.')
  .max(999999999, 'Nominal terlalu besar.');
export const nonnegative = z
  .number()
  .int('Nominal harus bilangan bulat.')
  .min(0, 'Nominal tidak boleh negatif.')
  .max(999999999);
export const name = z.string().trim().min(1, 'Wajib diisi.').max(80, 'Maksimal 80 karakter.');
export const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal tidak valid.')
  .refine(
    (v) =>
      dayjs.utc(v).format('YYYY-MM-DD') === v &&
      v <= dayjs.utc(today()).add(1, 'day').format('YYYY-MM-DD'),
    'Tanggal maksimal besok.',
  );
export const password = z
  .string()
  .min(8, 'Password minimal 8 karakter.')
  .max(72, 'Maksimal 72 karakter.')
  .regex(/[a-zA-Z]/, 'Harus mengandung huruf.')
  .regex(/[0-9]/, 'Harus mengandung angka.');
export { z };
