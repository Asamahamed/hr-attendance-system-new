import express from 'express';
import { createApp } from './src/app.js';
import { config } from './src/config/env.js';
import { connectDB } from './src/config/db.js';

// Share one connection across requests handled by this Vercel instance.
const app = express();
let connection;
app.use(async (req, res, next) => {
  try {
    connection ??= connectDB(config.mongoUri);
    await connection;
  } catch {
    connection = undefined;
    return res.status(503).json({ message: 'Database unavailable' });
  }
  next();
});
app.use(createApp());
export default app;
