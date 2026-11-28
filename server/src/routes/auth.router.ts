import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authService } from '../services/auth.service';
import type { Request, Response } from 'express';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20, // 20 login/register attempts per 15 minutes per IP
  message: { error: 'Too many attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

function asyncHandler(fn: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response) => {
    fn(req, res).catch((err: Error) => {
      res.status(400).json({ error: err.message || 'Request failed' });
    });
  };
}

// POST /api/auth/register
router.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const { fullName, username, email, password } = req.body;
  if (!fullName || !username || !email || !password) {
    res.status(400).json({ error: 'All fields are required' });
    return;
  }
  const user = await authService.register(fullName, username, email, password);
  req.session.userId = user.id;
  await new Promise<void>((resolve, reject) => {
    req.session.save((err) => (err ? reject(err) : resolve()));
  });
  res.status(201).json({ data: user });
}));

// POST /api/auth/login
router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const { emailOrUsername, password } = req.body;
  if (!emailOrUsername || !password) {
    res.status(400).json({ error: 'Email/username and password are required' });
    return;
  }
  const user = await authService.login(emailOrUsername, password);
  req.session.userId = user.id;
  await new Promise<void>((resolve, reject) => {
    req.session.save((err) => (err ? reject(err) : resolve()));
  });
  res.json({ data: user });
}));

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  const userId = req.session.userId;
  if (userId) authService.setOffline(userId);
  req.session.destroy(() => {
    res.clearCookie('zonic.sid');
    res.json({ message: 'Logged out' });
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  const user = authService.findById(userId);
  if (!user) {
    res.status(401).json({ error: 'Session expired' });
    return;
  }
  res.json({ data: user });
});

// PATCH /api/auth/profile
router.patch('/profile', asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  if (!userId) { res.status(401).json({ error: 'Not authenticated' }); return; }
  const { displayName, bio, avatarUrl } = req.body;
  const user = await authService.updateProfile(userId, { displayName, bio, avatarUrl });
  res.json({ data: user });
}));

// POST /api/auth/change-password
router.post('/change-password', asyncHandler(async (req, res) => {
  const userId = req.session.userId;
  if (!userId) { res.status(401).json({ error: 'Not authenticated' }); return; }
  const { oldPassword, newPassword } = req.body;
  await authService.changePassword(userId, oldPassword, newPassword);
  res.json({ message: 'Password changed successfully' });
}));

export default router;
