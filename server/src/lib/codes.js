import { randomInt } from 'node:crypto';
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const inviteCode = () =>
  Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
