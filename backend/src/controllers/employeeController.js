import User from '../models/User.js';
import AttendanceSession from '../models/AttendanceSession.js';
import { nextSequence } from '../models/Counter.js';
import { notFound } from '../utils/AppError.js';
import { generateTempPassword, hashPassword } from '../utils/password.js';
import { sriLankaDate } from '../utils/time.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Admins manage employees only (never other admins) through these routes.
async function findEmployee(id) {
  const user = await User.findOne({ _id: id, role: 'employee' });
  if (!user) throw notFound('Employee not found.');
  return user;
}

export async function listEmployees(req, res) {
  const { search, status, page, limit } = req.valid.query;
  const filter = { role: 'employee' };
  if (search) filter.fullName = { $regex: escapeRegex(search), $options: 'i' };
  if (status !== 'all') filter.isActive = status === 'active';

  const [items, total] = await Promise.all([
    User.find(filter).sort({ fullName: 1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ items: items.map((u) => u.toPublic()), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function createEmployee(req, res) {
  const tempPassword = generateTempPassword();
  const seq = await nextSequence('employeeId');
  const user = await User.create({
    ...req.valid.body,
    employeeId: `EMP-${String(seq).padStart(4, '0')}`,
    role: 'employee',
    passwordHash: await hashPassword(tempPassword),
    mustChangePassword: true,
  });
  // The temporary password is shown ONCE to the admin. Only its hash is stored.
  res.status(201).json({ employee: user.toPublic(), tempPassword });
}

export async function getEmployee(req, res) {
  const user = await findEmployee(req.valid.params.id);
  const open = await AttendanceSession.findOne({ user: user._id, checkOut: null });
  res.json({ employee: user.toPublic(), checkedIn: Boolean(open) });
}

export async function updateEmployee(req, res) {
  const user = await findEmployee(req.valid.params.id);
  Object.assign(user, req.valid.body);
  await user.save();
  res.json({ employee: user.toPublic() });
}

export async function setStatus(req, res) {
  const user = await findEmployee(req.valid.params.id);
  const { isActive } = req.valid.body;
  if (user.isActive !== isActive) {
    user.isActive = isActive;
    if (!isActive) {
      user.tokenVersion += 1; // logs the employee out everywhere
      // Close a session left open, so the record stays clean.
      const now = new Date();
      const open = await AttendanceSession.findOne({ user: user._id, checkOut: null });
      if (open) {
        open.checkOut = now;
        open.durationMinutes = Math.max(0, Math.round((now - open.checkIn) / 60000));
        await open.save();
      }
    }
    await user.save();
  }
  res.json({ employee: user.toPublic() });
}

export async function resetPassword(req, res) {
  const user = await findEmployee(req.valid.params.id);
  const tempPassword = generateTempPassword();
  user.passwordHash = await hashPassword(tempPassword);
  user.mustChangePassword = true;
  user.tokenVersion += 1;
  await user.save();
  res.json({ employee: user.toPublic(), tempPassword });
}

export async function dashboardSummary(req, res) {
  const today = sriLankaDate();
  const [total, active, checkedInNow, todaySessions] = await Promise.all([
    User.countDocuments({ role: 'employee' }),
    User.countDocuments({ role: 'employee', isActive: true }),
    AttendanceSession.countDocuments({ checkOut: null }),
    AttendanceSession.distinct('user', { workDate: today }),
  ]);
  // Who is working right now (open sessions), newest first.
  const open = await AttendanceSession.find({ checkOut: null }).sort({ checkIn: -1 }).limit(8).populate('user', 'fullName employeeId designation');
  const workingNow = open.filter((s) => s.user).map((s) => ({ id: s.user._id.toString(), fullName: s.user.fullName, employeeId: s.user.employeeId, designation: s.user.designation, since: s.checkIn }));
  res.json({ date: today, totalEmployees: total, activeEmployees: active, inactiveEmployees: total - active, checkedInNow, presentToday: todaySessions.length, workingNow });
}
