import { jest } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app.js';
import AttendanceSession from '../src/models/AttendanceSession.js';
import { startDb, stopDb, clearDb, makeUser, loginAs } from './setup.js';

const app = createApp();
let admin;

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  admin = await makeUser({ role: 'admin', email: 'admin@test.dev', fullName: 'Admin' });
});

describe('Authentication', () => {
  test('login sets an httpOnly cookie and never returns the password hash', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'ADMIN@test.dev', password: 'Passw0rd!' });
    expect(res.status).toBe(200);
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toContain('Max-Age=604800');
    const payload = JSON.parse(Buffer.from(cookie.split('.')[1], 'base64url').toString());
    expect(payload.exp - payload.iat).toBe(604800);
    expect(res.headers['set-cookie'][0]).toMatch(/hr_token=.*HttpOnly/i);
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.role).toBe('admin');
  });

  test('wrong password and unknown email give the same message', async () => {
    const a = await request(app).post('/api/auth/login').send({ email: 'admin@test.dev', password: 'nope' });
    const b = await request(app).post('/api/auth/login').send({ email: 'ghost@test.dev', password: 'nope' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error.message).toBe(b.body.error.message);
  });

  test('invalid input is rejected by the server', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  test('protected routes need a login', async () => {
    expect((await request(app).get('/api/employees')).status).toBe(401);
    expect((await request(app).post('/api/attendance/check-in')).status).toBe(401);
  });

  test('logout clears the cookie', async () => {
    const agent = await loginAs(app, 'admin@test.dev');
    await agent.post('/api/auth/logout').expect(200);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});

describe('Admin creates an employee with a temporary password', () => {
  test('full first-login flow', async () => {
    const adminAgent = await loginAs(app, 'admin@test.dev');
    const created = await adminAgent.post('/api/employees').send({
      fullName: 'Kamal Silva', email: 'kamal@test.dev', phone: '0771234567', department: 'Operations', designation: 'Driver Coordinator',
    });
    expect(created.status).toBe(201);
    expect(created.body.employee.employeeId).toMatch(/^EMP-\d{4}$/);
    expect(created.body.employee.mustChangePassword).toBe(true);
    const temp = created.body.tempPassword;
    expect(temp).toHaveLength(10);

    // Logs in with the temporary password: everything except change-password is blocked.
    const emp = await loginAs(app, 'kamal@test.dev', temp);
    const blocked = await emp.post('/api/attendance/check-in');
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('PASSWORD_CHANGE_REQUIRED');

    // Weak / same password refused.
    expect((await emp.post('/api/auth/change-password').send({ currentPassword: temp, newPassword: 'short' })).status).toBe(400);
    expect((await emp.post('/api/auth/change-password').send({ currentPassword: 'wrong', newPassword: 'NewPass123' })).status).toBe(400);

    const changed = await emp.post('/api/auth/change-password').send({ currentPassword: temp, newPassword: 'NewPass123' });
    expect(changed.status).toBe(200);
    expect(changed.body.user.mustChangePassword).toBe(false);
    expect((await emp.post('/api/attendance/check-in')).status).toBe(201);
  });

  test('duplicate email gives a clear 409', async () => {
    const adminAgent = await loginAs(app, 'admin@test.dev');
    await adminAgent.post('/api/employees').send({ fullName: 'A', email: 'dup@test.dev' }).expect(201);
    const res = await adminAgent.post('/api/employees').send({ fullName: 'B', email: 'dup@test.dev' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already exists/);
  });

  test('unknown fields (like role) are rejected', async () => {
    const adminAgent = await loginAs(app, 'admin@test.dev');
    const res = await adminAgent.post('/api/employees').send({ fullName: 'X', email: 'x@test.dev', role: 'admin' });
    expect(res.status).toBe(400);
  });
});

describe('Employee management', () => {
  test('search by name, edit, deactivate blocks login', async () => {
    const adminAgent = await loginAs(app, 'admin@test.dev');
    await makeUser({ fullName: 'Nimal Perera', email: 'nimal@test.dev' });
    await makeUser({ fullName: 'Fathima Rizna', email: 'fathima@test.dev' });

    const found = await adminAgent.get('/api/employees').query({ search: 'nim' });
    expect(found.body.items.map((e) => e.fullName)).toEqual(['Nimal Perera']);
    // Regex characters are treated as plain text.
    expect((await adminAgent.get('/api/employees').query({ search: '.*' })).body.items).toHaveLength(0);

    const id = found.body.items[0].id;
    const edited = await adminAgent.patch(`/api/employees/${id}`).send({ designation: 'Team Lead' });
    expect(edited.body.employee.designation).toBe('Team Lead');

    const empAgent = await loginAs(app, 'nimal@test.dev');
    await empAgent.post('/api/attendance/check-in').expect(201);
    await adminAgent.patch(`/api/employees/${id}/status`).send({ isActive: false }).expect(200);

    // Old session no longer works, new login refused, open session was closed.
    expect((await empAgent.get('/api/attendance/today')).status).toBe(401);
    const relog = await request(app).post('/api/auth/login').send({ email: 'nimal@test.dev', password: 'Passw0rd!' });
    expect(relog.status).toBe(403);
    expect(relog.body.error.code).toBe('ACCOUNT_DEACTIVATED');
    expect(await AttendanceSession.countDocuments({ checkOut: null })).toBe(0);

    const inactive = await adminAgent.get('/api/employees').query({ status: 'inactive' });
    expect(inactive.body.items).toHaveLength(1);
  });

  test('bad ids give 400, missing ids give 404', async () => {
    const adminAgent = await loginAs(app, 'admin@test.dev');
    expect((await adminAgent.get('/api/employees/123')).status).toBe(400);
    expect((await adminAgent.get('/api/employees/64b000000000000000000000')).status).toBe(404);
  });

  test('admin cannot manage another admin through employee routes', async () => {
    const adminAgent = await loginAs(app, 'admin@test.dev');
    expect((await adminAgent.get(`/api/employees/${admin._id}`)).status).toBe(404);
  });
});

describe('Role permissions', () => {
  test('employee cannot use admin routes; admin cannot check in', async () => {
    await makeUser({ email: 'e@test.dev' });
    const empAgent = await loginAs(app, 'e@test.dev');
    expect((await empAgent.get('/api/employees')).status).toBe(403);
    expect((await empAgent.get('/api/reports/attendance').query({ employeeId: admin._id.toString(), month: '2027-01' })).status).toBe(403);
    const adminAgent = await loginAs(app, 'admin@test.dev');
    expect((await adminAgent.post('/api/attendance/check-in')).status).toBe(403);
  });
});

describe('Attendance', () => {
  let agent;
  beforeEach(async () => {
    await makeUser({ email: 'w@test.dev' });
    agent = await loginAs(app, 'w@test.dev');
  });

  test('cannot check out without checking in', async () => {
    const res = await agent.post('/api/attendance/check-out');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOT_CHECKED_IN');
  });

  test('cannot check in twice', async () => {
    await agent.post('/api/attendance/check-in').expect(201);
    const res = await agent.post('/api/attendance/check-in');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CHECKED_IN');
  });

  test('two check-ins at the same moment create only one open session', async () => {
    const results = await Promise.all([1, 2, 3, 4].map(() => agent.post('/api/attendance/check-in')));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(await AttendanceSession.countDocuments({ checkOut: null })).toBe(1);
  });

  test('multiple sessions in one day are listed with a day total', async () => {
    await agent.post('/api/attendance/check-in').expect(201);
    await agent.post('/api/attendance/check-out').expect(200);
    await agent.post('/api/attendance/check-in').expect(201);
    const t = await agent.get('/api/attendance/today');
    expect(t.body.status).toBe('checked_in');
    expect(t.body.sessions).toHaveLength(2);
    await agent.post('/api/attendance/check-out').expect(200);
    const t2 = await agent.get('/api/attendance/today');
    expect(t2.body.status).toBe('checked_out');
    expect(t2.body.sessions.every((s) => s.checkOut && s.durationMinutes >= 0)).toBe(true);
  });

  test('the client cannot send its own time', async () => {
    const fake = '2000-01-01T00:00:00Z';
    const res = await agent.post('/api/attendance/check-in').send({ checkIn: fake });
    expect(new Date(res.body.session.checkIn).getFullYear()).not.toBe(2000);
  });
});

describe('Monthly report', () => {
  test('day totals and month total; employees only see their own history', async () => {
    const nimal = await makeUser({ email: 'n@test.dev', fullName: 'Nimal' });
    const other = await makeUser({ email: 'o@test.dev', fullName: 'Other' });
    const s = (user, date, from, to) => {
      const checkIn = new Date(`${date}T${from}:00+05:30`);
      const checkOut = new Date(`${date}T${to}:00+05:30`);
      return { user: user._id, workDate: date, checkIn, checkOut, durationMinutes: (checkOut - checkIn) / 60000 };
    };
    await AttendanceSession.insertMany([
      s(nimal, '2027-01-04', '08:30', '12:30'), // 240
      s(nimal, '2027-01-04', '13:30', '17:00'), // 210 -> day 450 = 7.5 h
      s(nimal, '2027-01-05', '09:00', '15:00'), // 360 = 6 h
      s(nimal, '2026-12-31', '09:00', '10:00'), // other month: not counted
      s(other, '2027-01-04', '08:00', '16:00'),
    ]);

    const adminAgent = await loginAs(app, 'admin@test.dev');
    const r = await adminAgent.get('/api/reports/attendance').query({ employeeId: nimal._id.toString(), month: '2027-01' });
    expect(r.status).toBe(200);
    expect(r.body.days.map((d) => [d.date, d.sessions.length, d.totalHours])).toEqual([['2027-01-04', 2, 7.5], ['2027-01-05', 1, 6]]);
    expect(r.body.totalHours).toBe(13.5);
    expect(r.body.daysWorked).toBe(2);

    const csv = await adminAgent.get('/api/reports/attendance.csv').query({ employeeId: nimal._id.toString(), month: '2027-01' });
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text).toMatch(/Total hours,13.5/);

    expect((await adminAgent.get('/api/reports/attendance').query({ employeeId: nimal._id.toString(), month: '2027-13' })).status).toBe(400);

    const nimalAgent = await loginAs(app, 'n@test.dev');
    const h = await nimalAgent.get('/api/attendance/history').query({ month: '2027-01' });
    expect(h.body.totalHours).toBe(13.5); // own data only, "Other" not included
  });
});

jest.setTimeout(60000);
