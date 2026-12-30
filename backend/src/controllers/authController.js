import User from '../models/User.js';
import { COOKIE_NAME, cookieOptions, signToken } from '../middleware/auth.js';
import { forbidden, unauthorized, badRequest } from '../utils/AppError.js';
import { checkPassword, hashPassword } from '../utils/password.js';

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for "no such email" and "wrong password", so nobody can guess which emails exist.
  if (!user || !(await checkPassword(password, user.passwordHash))) throw unauthorized('Invalid email or password.');
  if (!user.isActive) throw forbidden('This account is deactivated. Please contact your administrator.', 'ACCOUNT_DEACTIVATED');
  res.cookie(COOKIE_NAME, signToken(user), cookieOptions());
  res.json({ user: user.toPublic() });
}

export function logout(req, res) {
  const { maxAge, ...opts } = cookieOptions(); // eslint-disable-line no-unused-vars
  res.clearCookie(COOKIE_NAME, opts);
  res.json({ message: 'Logged out.' });
}

export function me(req, res) {
  res.json({ user: req.user.toPublic() });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.valid.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await checkPassword(currentPassword, user.passwordHash))) throw badRequest('Current password is wrong.', [{ field: 'currentPassword', message: 'Current password is wrong.' }]);
  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  user.tokenVersion += 1; // old tokens stop working...
  await user.save();
  res.cookie(COOKIE_NAME, signToken(user), cookieOptions()); // ...and this device gets a fresh one
  res.json({ message: 'Password changed.', user: user.toPublic() });
}
