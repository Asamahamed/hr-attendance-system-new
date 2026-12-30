// Reads settings from environment variables (.env in development).
// Secrets never live in the code: see .env.example for the names.
import 'dotenv/config';

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
};

const nodeEnv = process.env.NODE_ENV || 'development';

export const config = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 4000,
  mongoUri: nodeEnv === 'test' ? process.env.MONGODB_URI || '' : required('MONGODB_URI'),
  jwtSecret: nodeEnv === 'test' ? 'test-secret-only-for-jest' : required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  // Comma-separated list of frontend URLs allowed by CORS.
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000').split(',').map((s) => s.trim()).filter(Boolean),
  // Login attempts per IP in 15 minutes (brute-force protection).
  loginRateLimit: Number(process.env.LOGIN_RATE_LIMIT) || (nodeEnv === 'test' ? 1000 : 10),
};
