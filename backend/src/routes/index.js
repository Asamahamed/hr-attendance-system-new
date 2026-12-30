import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config/env.js';
import { requireAuth, requirePasswordChanged, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as s from '../validators/schemas.js';
import * as auth from '../controllers/authController.js';
import * as emp from '../controllers/employeeController.js';
import * as att from '../controllers/attendanceController.js';
import * as rep from '../controllers/reportController.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.loginRateLimit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true, // only failed logins count, so real users are never locked out
  message: { error: { code: 'TOO_MANY_ATTEMPTS', message: 'Too many login attempts. Please wait 15 minutes and try again.' } },
});

router.get('/health', (req, res) => res.json({ ok: true }));

// --- Auth ---
router.post('/auth/login', loginLimiter, validate(s.loginSchema), auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', requireAuth, auth.me);
router.post('/auth/change-password', requireAuth, validate(s.changePasswordSchema), auth.changePassword);

// Everything below needs a login AND a changed (non-temporary) password.
router.use(requireAuth, requirePasswordChanged);

// --- Admin: employees, reports, dashboard ---
const admin = requireRole('admin');
router.get('/employees', admin, validate(s.listEmployeesQuery, 'query'), emp.listEmployees);
router.post('/employees', admin, validate(s.createEmployeeSchema), emp.createEmployee);
router.get('/employees/:id', admin, validate(s.idParams, 'params'), emp.getEmployee);
router.patch('/employees/:id', admin, validate(s.idParams, 'params'), validate(s.updateEmployeeSchema), emp.updateEmployee);
router.patch('/employees/:id/status', admin, validate(s.idParams, 'params'), validate(s.statusSchema), emp.setStatus);
router.post('/employees/:id/reset-password', admin, validate(s.idParams, 'params'), emp.resetPassword);
router.get('/reports/attendance', admin, validate(s.reportQuery, 'query'), rep.attendanceReport);
router.get('/reports/attendance.csv', admin, validate(s.reportQuery, 'query'), rep.attendanceReportCsv);
router.get('/dashboard/summary', admin, emp.dashboardSummary);

// --- Employee: own attendance only ---
const employee = requireRole('employee');
router.post('/attendance/check-in', employee, att.checkIn);
router.post('/attendance/check-out', employee, att.checkOut);
router.get('/attendance/today', employee, att.today);
router.get('/attendance/history', employee, validate(s.historyQuery, 'query'), att.history);

export default router;
