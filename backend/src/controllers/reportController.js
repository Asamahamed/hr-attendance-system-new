import User from '../models/User.js';
import { monthReport } from '../services/attendanceService.js';
import { notFound } from '../utils/AppError.js';
import { toCsv } from '../utils/csv.js';
import { sriLankaTime } from '../utils/time.js';

async function buildReport(employeeId, month) {
  const employee = await User.findOne({ _id: employeeId, role: 'employee' });
  if (!employee) throw notFound('Employee not found.');
  return { employee: employee.toPublic(), ...(await monthReport(employee._id, month)) };
}

export async function attendanceReport(req, res) {
  const { employeeId, month } = req.valid.query;
  res.json(await buildReport(employeeId, month));
}

export async function attendanceReportCsv(req, res) {
  const { employeeId, month } = req.valid.query;
  const r = await buildReport(employeeId, month);
  const rows = [
    ['Employee', `${r.employee.fullName} (${r.employee.employeeId})`],
    ['Month', r.month],
    [],
    ['Date', 'Session', 'Check in', 'Check out', 'Minutes', 'Day total (hours)'],
  ];
  for (const day of r.days) {
    day.sessions.forEach((s, i) => {
      rows.push([
        day.date,
        i + 1,
        sriLankaTime(new Date(s.checkIn)),
        s.checkOut ? sriLankaTime(new Date(s.checkOut)) : 'In progress',
        s.durationMinutes ?? '',
        i === day.sessions.length - 1 ? day.totalHours : '',
      ]);
    });
  }
  rows.push([], ['Days worked', r.daysWorked], ['Total hours', r.totalHours]);
  const safeName = r.employee.employeeId.replace(/[^\w-]/g, '');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="attendance-${safeName}-${r.month}.csv"`);
  res.send('\uFEFF' + toCsv(rows)); // BOM so Excel opens UTF-8 correctly
}
