// Creates demo data: 1 admin, 2 employees and ~4 weeks of attendance.
// Safe to run again: it resets only these demo accounts and their attendance.
// Usage: npm run seed
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import AttendanceSession from '../src/models/AttendanceSession.js';
import Counter from '../src/models/Counter.js';
import { hashPassword } from '../src/utils/password.js';
import { sriLankaDate } from '../src/utils/time.js';

// TEST-ONLY passwords (the assignment asks for sample logins). Never use real ones here.
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@2027';
const EMPLOYEE_PASSWORD = process.env.SEED_EMPLOYEE_PASSWORD || 'Employee@2027';

const people = [
  { employeeId: 'ADM-0001', fullName: 'System Administrator', email: 'admin@hr-demo.test', role: 'admin', department: 'Management', designation: 'HR Administrator', phone: '0112345678', password: ADMIN_PASSWORD },
  { employeeId: 'EMP-0001', fullName: 'Nimal Perera', email: 'nimal@hr-demo.test', role: 'employee', department: 'Operations', designation: 'Dispatch Coordinator', phone: '0771234567', password: EMPLOYEE_PASSWORD },
  { employeeId: 'EMP-0002', fullName: 'Fathima Rizna', email: 'fathima@hr-demo.test', role: 'employee', department: 'Customer Support', designation: 'Support Executive', phone: '0759876543', password: EMPLOYEE_PASSWORD },
];

const at = (date, hh, mm) => new Date(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+05:30`);
const jitter = () => Math.floor(Math.random() * 21) - 10; // -10..+10 minutes

async function seed() {
  await connectDB(config.mongoUri);
  await Promise.all([User.syncIndexes(), AttendanceSession.syncIndexes()]);

  const users = [];
  for (const p of people) {
    const { password, ...fields } = p;
    const user = await User.findOneAndUpdate(
      { email: p.email },
      { $set: { ...fields, passwordHash: await hashPassword(password), mustChangePassword: false, isActive: true }, $inc: { tokenVersion: 1 } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
    users.push(user);
  }
  // Next new employee gets EMP-0003 or later.
  await Counter.updateOne({ _id: 'employeeId' }, { $max: { seq: 2 } }, { upsert: true });

  // Sample history: the last 28 days, Monday to Saturday, morning + afternoon sessions.
  const employees = users.filter((u) => u.role === 'employee');
  await AttendanceSession.deleteMany({ user: { $in: employees.map((u) => u._id) } });
  const today = sriLankaDate();
  const docs = [];
  for (let back = 28; back >= 1; back--) {
    const date = sriLankaDate(new Date(Date.now() - back * 86400000));
    if (date >= today) continue;
    const weekday = new Date(`${date}T12:00:00+05:30`).getUTCDay();
    if (weekday === 0) continue; // Sunday off
    for (const u of employees) {
      if (Math.random() < 0.08) continue; // an occasional leave day
      const sessions = weekday === 6
        ? [[at(date, 9, 0 + Math.abs(jitter())), at(date, 13, 0 + Math.abs(jitter()))]] // Saturday half day
        : [[at(date, 8, 30 + jitter()), at(date, 12, 30 + jitter())], [at(date, 13, 30 + jitter()), at(date, 17, 30 + jitter())]];
      for (const [checkIn, checkOut] of sessions) {
        docs.push({ user: u._id, checkIn, checkOut, workDate: date, durationMinutes: Math.round((checkOut - checkIn) / 60000) });
      }
    }
  }
  await AttendanceSession.insertMany(docs);

  console.log(`Seeded ${users.length} users and ${docs.length} attendance sessions.`);
  console.log(`Admin:    ${people[0].email} / ${ADMIN_PASSWORD}`);
  console.log(`Employee: ${people[1].email} / ${EMPLOYEE_PASSWORD}`);
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
