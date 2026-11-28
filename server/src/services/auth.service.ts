import { randomUUID } from 'crypto';
import bcrypt from 'bcryptjs';
import { db } from '../db/database';
import type { User } from '../types';

function rowToUser(row: Record<string, unknown>): User {
  return {
    id: row.id as string,
    username: row.username as string,
    displayName: row.display_name as string,
    email: row.email as string,
    avatarUrl: (row.avatar_url as string) || undefined,
    bio: (row.bio as string) || undefined,
    status: (row.status as 'online' | 'away' | 'offline') || 'offline',
    isGuest: false,
    createdAt: row.created_at as string,
    lastActiveAt: row.last_active_at as string,
  };
}

export const authService = {
  async register(fullName: string, username: string, email: string, password: string): Promise<User> {
    // Validate inputs
    if (!fullName.trim() || fullName.trim().length < 2) throw new Error('Full name must be at least 2 characters');
    if (!username.match(/^[a-zA-Z0-9_]{3,30}$/)) throw new Error('Username must be 3-30 chars, letters/numbers/underscores only');
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) throw new Error('Invalid email address');
    if (password.length < 8) throw new Error('Password must be at least 8 characters');

    const existing = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email.toLowerCase(), username.toLowerCase());
    if (existing) throw new Error('Email or username already in use');

    const hash = await bcrypt.hash(password, 12);
    const id = randomUUID();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, username, display_name, email, password_hash, status, created_at, last_active_at)
      VALUES (?, ?, ?, ?, ?, 'online', ?, ?)
    `).run(id, username.toLowerCase(), fullName.trim(), email.toLowerCase(), hash, now, now);

    return rowToUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>);
  },

  async login(emailOrUsername: string, password: string): Promise<User> {
    const row = db.prepare(
      'SELECT * FROM users WHERE email = ? OR username = ?'
    ).get(emailOrUsername.toLowerCase(), emailOrUsername.toLowerCase()) as Record<string, unknown> | undefined;
    
    if (!row) throw new Error('Invalid credentials');
    
    const valid = await bcrypt.compare(password, row.password_hash as string);
    if (!valid) throw new Error('Invalid credentials');

    db.prepare('UPDATE users SET status = ?, last_active_at = ? WHERE id = ?')
      .run('online', new Date().toISOString(), row.id);

    return rowToUser({ ...row, status: 'online' });
  },

  findById(id: string): User | null {
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? rowToUser(row) : null;
  },

  async updateProfile(id: string, data: { displayName?: string; bio?: string; avatarUrl?: string }): Promise<User> {
    const updates: string[] = [];
    const values: unknown[] = [];
    
    if (data.displayName !== undefined) { updates.push('display_name = ?'); values.push(data.displayName.trim()); }
    if (data.bio !== undefined) { updates.push('bio = ?'); values.push(data.bio); }
    if (data.avatarUrl !== undefined) { updates.push('avatar_url = ?'); values.push(data.avatarUrl); }
    
    if (updates.length === 0) throw new Error('No fields to update');
    values.push(id);
    
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    return rowToUser(row);
  },

  async changePassword(id: string, oldPassword: string, newPassword: string): Promise<void> {
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(id) as { password_hash: string } | undefined;
    if (!row) throw new Error('User not found');
    const valid = await bcrypt.compare(oldPassword, row.password_hash);
    if (!valid) throw new Error('Current password is incorrect');
    if (newPassword.length < 8) throw new Error('New password must be at least 8 characters');
    const hash = await bcrypt.hash(newPassword, 12);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, id);
  },

  setOffline(id: string): void {
    db.prepare('UPDATE users SET status = ?, last_active_at = ? WHERE id = ?')
      .run('offline', new Date().toISOString(), id);
  },
};
