import type { Room } from '../types';

export interface RecentRoomEntry {
  code: string;
  name: string;
  activity: Room['activity'];
  visitedAt: string;
  hostName?: string;
}

export interface RecentMediaEntry {
  url: string;
  title: string;
  platform: string;
  roomCode: string;
  watchedAt: string;
}

const ROOMS_KEY = 'zonic_recent_rooms';
const MEDIA_KEY = 'zonic_recent_media';

export function getRecentRooms(): RecentRoomEntry[] {
  try {
    const raw = localStorage.getItem(ROOMS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function recordRecentRoom(room: Pick<Room, 'code' | 'name' | 'activity'> & { hostName?: string }) {
  try {
    const list = getRecentRooms().filter((r) => r.code !== room.code);
    const updated: RecentRoomEntry[] = [
      {
        code: room.code,
        name: room.name,
        activity: room.activity,
        hostName: room.hostName,
        visitedAt: new Date().toISOString(),
      },
      ...list,
    ].slice(0, 12);
    localStorage.setItem(ROOMS_KEY, JSON.stringify(updated));
  } catch {}
}

export function clearRecentRooms() {
  try {
    localStorage.removeItem(ROOMS_KEY);
  } catch {}
}

export function removeRecentRoom(code: string) {
  try {
    const target = code.toUpperCase();
    const list = getRecentRooms().filter((r) => r.code.toUpperCase() !== target);
    localStorage.setItem(ROOMS_KEY, JSON.stringify(list));

    // Also remove from My Rooms cache if present
    const myRaw = localStorage.getItem('zonic_my_rooms');
    if (myRaw) {
      const myRooms = JSON.parse(myRaw);
      if (Array.isArray(myRooms)) {
        localStorage.setItem(
          'zonic_my_rooms',
          JSON.stringify(myRooms.filter((r: { code?: string }) => (r.code || '').toUpperCase() !== target))
        );
      }
    }
  } catch {}
}

export function getRecentMedia(): RecentMediaEntry[] {
  try {
    const raw = localStorage.getItem(MEDIA_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function recordRecentMedia(entry: Omit<RecentMediaEntry, 'watchedAt'>) {
  try {
    if (!entry.url) return;
    const list = getRecentMedia().filter((m) => m.url !== entry.url);
    const updated: RecentMediaEntry[] = [
      { ...entry, watchedAt: new Date().toISOString() },
      ...list,
    ].slice(0, 12);
    localStorage.setItem(MEDIA_KEY, JSON.stringify(updated));
  } catch {}
}

export function clearRecentMedia() {
  try {
    localStorage.removeItem(MEDIA_KEY);
  } catch {}
}
