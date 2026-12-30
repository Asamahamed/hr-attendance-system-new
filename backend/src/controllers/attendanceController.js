import * as attendance from '../services/attendanceService.js';
import { currentMonth } from '../utils/time.js';

// Every action uses req.user._id from the login cookie, never an id from the request,
// so an employee can only ever see and change their own attendance.
export async function checkIn(req, res) {
  const session = await attendance.checkIn(req.user._id);
  res.status(201).json({ message: 'Checked in.', session: session.toPublic() });
}

export async function checkOut(req, res) {
  const session = await attendance.checkOut(req.user._id);
  res.json({ message: 'Checked out.', session: session.toPublic() });
}

export async function today(req, res) {
  res.json(await attendance.today(req.user._id));
}

export async function history(req, res) {
  res.json(await attendance.monthReport(req.user._id, req.valid.query.month || currentMonth()));
}
