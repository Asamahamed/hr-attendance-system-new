import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;
// No look-alike characters (0/O, 1/l/I) so a temporary password is easy to read out.
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnpqrstuvwxyz';
const DIGITS = '23456789';
const ALL = UPPER + LOWER + DIGITS;

const pick = (chars) => chars[crypto.randomInt(chars.length)];

/** Random 10-character temporary password with at least one upper, lower and digit. */
export function generateTempPassword(length = 10) {
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS)];
  while (chars.length < length) chars.push(pick(ALL));
  for (let i = chars.length - 1; i > 0; i--) { // shuffle (Fisher-Yates)
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export const hashPassword = (plain) => bcrypt.hash(plain, SALT_ROUNDS);
export const checkPassword = (plain, hash) => bcrypt.compare(plain, hash);
