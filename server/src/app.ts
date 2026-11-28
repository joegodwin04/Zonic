import express, { Application } from 'express';
import cors from 'cors';
import path from 'path';
import session from 'express-session';
import helmet from 'helmet';
import { config } from './config/env';
import apiRouter from './routes';
import { notFoundHandler, errorHandler } from './middlewares/error.middleware';
import { db } from './db/database';

// Simple SQLite session store (no extra package needed)
class ZonicSessionStore extends session.Store {
  get(sid: string, callback: (err: unknown, session?: session.SessionData | null) => void): void {
    try {
      const row = db.prepare('SELECT sess, expired_at FROM sessions WHERE sid = ?').get(sid) as { sess: string; expired_at: number } | undefined;
      if (!row) { callback(null, null); return; }
      if (row.expired_at < Date.now()) {
        db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
        callback(null, null);
        return;
      }
      callback(null, JSON.parse(row.sess));
    } catch (e) { callback(e); }
  }

  set(sid: string, sessionData: session.SessionData, callback?: (err?: unknown) => void): void {
    try {
      const expires = sessionData.cookie?.expires
        ? new Date(sessionData.cookie.expires).getTime()
        : Date.now() + 7 * 24 * 60 * 60 * 1000;
      db.prepare(`
        INSERT INTO sessions (sid, sess, expired_at) VALUES (?, ?, ?)
        ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired_at = excluded.expired_at
      `).run(sid, JSON.stringify(sessionData), expires);
      callback?.();
    } catch (e) { callback?.(e); }
  }

  destroy(sid: string, callback?: (err?: unknown) => void): void {
    try {
      db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
      callback?.();
    } catch (e) { callback?.(e); }
  }
}

const app: Application = express();

// Security headers (permissive for dev)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

// CORS — only permit the configured origin in production
app.use(cors({
  origin: (origin, callback) => {
    // Server-to-server requests (no Origin header) are allowed
    if (!origin) return callback(null, true);
    // Always allow localhost for development
    if (
      origin === 'http://localhost:5173' ||
      origin === 'http://127.0.0.1:5173' ||
      origin.startsWith('http://localhost:') ||
      origin.startsWith('http://127.0.0.1:')
    ) {
      return callback(null, true);
    }
    // In production, only allow the explicitly configured CORS_ORIGIN
    if (config.isProd) {
      if (origin === config.corsOrigin) return callback(null, true);
      return callback(new Error(`CORS: origin ${origin} not allowed`));
    }
    // Development: allow any origin
    return callback(null, true);
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session
app.use(session({
  name: 'zonic.sid',
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  store: new ZonicSessionStore(),
  cookie: {
    httpOnly: true,
    sameSite: config.isProd ? 'strict' : 'lax',
    secure: config.isProd, // requires HTTPS in production
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
}));

// Serve uploaded media statically
const uploadsPath = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsPath, {
  acceptRanges: true,
  setHeaders: (res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
  },
}));

// Routes
app.use('/api', apiRouter);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
