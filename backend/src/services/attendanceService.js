import AttendanceSession from '../models/AttendanceSession.js';
import { conflict } from '../utils/AppError.js';
import { minutesBetween, monthBounds, sriLankaDate, toHours } from '../utils/time.js';

const openSessionOf = (userId) => AttendanceSession.findOne({ user: userId, checkOut: null });

/** Starts a session. Refused if the user is already checked in. */
export async function checkIn(userId, now = new Date()) {
  if (await openSessionOf(userId)) throw conflict('ALREADY_CHECKED_IN', 'You are already checked in. Please check out first.');
  try {
    return await AttendanceSession.create({ user: userId, checkIn: now, workDate: sriLankaDate(now) });
  } catch (err) {
    // Two requests at the same moment: the unique index lets only one through.
    if (err?.code === 11000) throw conflict('ALREADY_CHECKED_IN', 'You are already checked in. Please check out first.');
    throw err;
  }
}

/** Ends the open session in one atomic database update. Refused if there is no open session. */
export async function checkOut(userId, now = new Date()) {
  const session = await AttendanceSession.findOneAndUpdate(
    { user: userId, checkOut: null },
    [{ $set: { checkOut: now, durationMinutes: { $max: [0, { $round: [{ $divide: [{ $subtract: [now, '$checkIn'] }, 60000] }, 0] }] } } }],
    { returnDocument: 'after', updatePipeline: true },
  );
  if (!session) throw conflict('NOT_CHECKED_IN', 'You are not checked in, so you cannot check out.');
  return session;
}

/** Today's sessions (Sri Lanka date), the open session if any, and today's total. */
export async function today(userId, now = new Date()) {
  const date = sriLankaDate(now);
  const [sessions, open] = await Promise.all([
    AttendanceSession.find({ user: userId, workDate: date }).sort({ checkIn: 1 }),
    openSessionOf(userId),
  ]);
  const completedMinutes = sessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  const runningMinutes = open ? minutesBetween(open.checkIn, now) : 0;
  return {
    date,
    status: open ? 'checked_in' : 'checked_out',
    openSession: open ? open.toPublic() : null,
    sessions: sessions.map((s) => s.toPublic()),
    completedMinutes,
    totalMinutes: completedMinutes + runningMinutes,
    serverTime: now,
  };
}

/** Month report for one user: each day with its sessions and total, plus the month total.
 *  Only finished sessions count towards hours. An open session is shown as "in progress". */
export async function monthReport(userId, month) {
  const { from, to, daysInMonth } = monthBounds(month);
  const sessions = await AttendanceSession.find({ user: userId, workDate: { $gte: from, $lte: to } }).sort({ checkIn: 1 });

  const byDay = new Map();
  for (const s of sessions) {
    if (!byDay.has(s.workDate)) byDay.set(s.workDate, []);
    byDay.get(s.workDate).push(s);
  }
  const days = [...byDay.entries()].map(([date, list]) => {
    const totalMinutes = list.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
    return { date, sessions: list.map((s) => s.toPublic()), totalMinutes, totalHours: toHours(totalMinutes), inProgress: list.some((s) => !s.checkOut) };
  });
  const totalMinutes = days.reduce((sum, d) => sum + d.totalMinutes, 0);
  return {
    month,
    daysInMonth,
    daysWorked: days.length,
    sessionCount: sessions.length,
    days,
    totalMinutes,
    totalHours: toHours(totalMinutes),
  };
}
