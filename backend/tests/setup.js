// Starts a throw-away in-memory MongoDB for the tests (no Atlas needed).
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import User from '../src/models/User.js';
import AttendanceSession from '../src/models/AttendanceSession.js';
import { hashPassword } from '../src/utils/password.js';

let mongo;

export async function startDb() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.syncIndexes(), AttendanceSession.syncIndexes()]);
}

export async function stopDb() {
  await mongoose.disconnect();
  await mongo?.stop();
}

export async function clearDb() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

export async function makeUser(overrides = {}) {
  const { password = 'Passw0rd!', ...rest } = overrides;
  return User.create({
    employeeId: `T-${Math.random().toString(36).slice(2, 8)}`,
    fullName: 'Test User',
    email: `${Math.random().toString(36).slice(2, 8)}@test.dev`,
    role: 'employee',
    mustChangePassword: false,
    passwordHash: await hashPassword(password),
    ...rest,
  });
}

/** Logs in and returns a supertest agent that keeps the cookie. */
export async function loginAs(app, email, password = 'Passw0rd!') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}
