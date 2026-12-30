import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import User from '../models/User.js';
import { forbidden, unauthorized } from '../utils/AppError.js';

export const COOKIE_NAME = 'hr_token';

export const cookieOptions = () => ({
  httpOnly: true, // JavaScript in the browser cannot read it (protects against XSS)
  secure: config.isProduction, // HTTPS only in production
  sameSite: 'lax', // not sent on cross-site POSTs (protects against CSRF)
  path: '/',
  maxAge: 8 * 60 * 60 * 1000, // 8 hours, same as the JWT
});

export const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role, tv: user.tokenVersion }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

/** Checks the login cookie and loads the user. Every request re-checks the database,
 *  so a deactivated user or an old token (after a password change) is refused at once. */
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw unauthorized();
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw unauthorized('Your session has expired. Please log in again.');
  }
  const user = await User.findById(payload.sub);
  if (!user || payload.tv !== user.tokenVersion) throw unauthorized('Your session has expired. Please log in again.');
  if (!user.isActive) throw forbidden('This account is deactivated. Please contact your administrator.', 'ACCOUNT_DEACTIVATED');
  req.user = user;
  next();
}

/** A user with a temporary password may only change it (and log out). */
export function requirePasswordChanged(req, res, next) {
  if (req.user.mustChangePassword) {
    throw forbidden('Please change your temporary password first.', 'PASSWORD_CHANGE_REQUIRED');
  }
  next();
}

/** Allows only the given roles, e.g. requireRole('admin'). */
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw forbidden();
  next();
};
