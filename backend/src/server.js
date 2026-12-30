import { config } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import AttendanceSession from './models/AttendanceSession.js';
import User from './models/User.js';

async function start() {
  await connectDB(config.mongoUri);
  await Promise.all([User.syncIndexes(), AttendanceSession.syncIndexes()]); // make sure the unique indexes exist
  createApp().listen(config.port, () => console.log(`API running on http://localhost:${config.port}/api`));
}

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
