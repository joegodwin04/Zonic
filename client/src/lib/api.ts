import type { Room, CreateRoomDto, User } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function fetchRooms(activity?: string, search?: string): Promise<Room[]> {
  try {
    const params = new URLSearchParams();
    if (activity && activity !== 'all') params.append('activity', activity);
    if (search) params.append('search', search);

    const res = await fetch(`${API_BASE}/api/rooms?${params.toString()}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to fetch rooms');
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.warn('[API] fetchRooms error, falling back to empty list:', err);
    return [];
  }
}

export async function fetchRoom(code: string): Promise<Room | null> {
  try {
    const res = await fetch(`${API_BASE}/api/rooms/${code}`, {
      credentials: 'include',
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data || null;
  } catch (err) {
    console.warn(`[API] fetchRoom ${code} error:`, err);
    return null;
  }
}

export async function createRoomApi(data: CreateRoomDto): Promise<Room> {
  const res = await fetch(`${API_BASE}/api/rooms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error((json as { error?: string }).error || 'Failed to create room');
  }

  const json = await res.json();
  return json.data;
}

export async function endRoomApi(code: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/rooms/${encodeURIComponent(code)}/end`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error((json as { error?: string }).error || 'Failed to end room');
  }
}

export async function getMeApi(): Promise<User | null> {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    method: 'GET',
    credentials: 'include',
  });

  if (res.status === 401) {
    return null;
  }

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error((json as { error?: string }).error || 'Failed to fetch session');
  }

  const json = await res.json();
  return json.data || null;
}

export async function loginApi(emailOrUsername: string, password: string): Promise<User> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ emailOrUsername, password }),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((json as { error?: string }).error || 'Login failed');
  }

  return json.data;
}

export async function registerApi(fullName: string, username: string, email: string, password: string): Promise<User> {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ fullName, username, email, password }),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((json as { error?: string }).error || 'Registration failed');
  }

  return json.data;
}

export async function logoutApi(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error((json as { error?: string }).error || 'Failed to log out');
  }
}

export async function updateProfileApi(data: { displayName?: string; bio?: string; avatarUrl?: string }): Promise<User> {
  const res = await fetch(`${API_BASE}/api/auth/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((json as { error?: string }).error || 'Failed to update profile');
  }

  return json.data;
}

export async function changePasswordApi(oldPassword: string, newPassword: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ oldPassword, newPassword }),
  });

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error((json as { error?: string }).error || 'Failed to change password');
  }
}

export interface DiscoverVideosResponse {
  data: Array<{
    id: string;
    platform: 'youtube' | 'twitch' | 'vimeo' | 'dailymotion' | 'archive';
    title: string;
    channel: string;
    thumbnail: string;
    url: string;
    duration: string;
    views?: string;
    category: string;
    isLive?: boolean;
    embeddable: boolean;
  }>;
  mode: 'live' | 'demo';
  youtubeConfigured: boolean;
}

export async function discoverVideosApi(params?: {
  q?: string;
  platform?: string;
  category?: string;
}): Promise<DiscoverVideosResponse> {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  if (params?.platform && params.platform !== 'all') sp.set('platform', params.platform);
  if (params?.category && params.category !== 'All') sp.set('category', params.category);

  const res = await fetch(`${API_BASE}/api/discover/videos?${sp.toString()}`, {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Failed to fetch streaming discovery');
  }
  return res.json();
}

