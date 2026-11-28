import dotenv from 'dotenv';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

// In production, SESSION_SECRET MUST be set — the fallback is intentionally weak
// and is only acceptable for local development.
if (isProd && !process.env.SESSION_SECRET) {
  console.error('[FATAL] SESSION_SECRET environment variable is required in production.');
  process.exit(1);
}

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  sessionSecret: process.env.SESSION_SECRET || 'zonic-dev-secret-change-me-in-production',
  dbPath: process.env.DB_PATH || './zonic.db',
  uploadDir: process.env.UPLOAD_DIR || '',
  maxUploadMb: parseInt(process.env.MAX_UPLOAD_SIZE_MB || '2048', 10),
  youtubeApiKey: process.env.YOUTUBE_API_KEY || '',
};
