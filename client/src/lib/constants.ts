export const APP_NAME = 'Zonic';
export const APP_TAGLINE = 'Connect. Play. Hang Out.';
export const APP_VERSION = '0.1.0';
export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';
export const DEFAULT_ROOM_MAX_PARTICIPANTS = 8;
export const ROOM_CODE_REGEX = /^ZON-[A-Z0-9]{4}$/;

export const ACTIVITY_LABELS: Record<string, string> = {
  hangout: 'Hang Out',
  'watch-together': 'Watch Together',
  'screen-share': 'Screen Share',
  games: 'Games',
  music: 'Music',
};

export const ACTIVITY_ICONS: Record<string, string> = {
  hangout: 'Users',
  'watch-together': 'Tv2',
  'screen-share': 'Monitor',
  games: 'Gamepad2',
  music: 'Music2',
};

export const MOCK_TAGS = [
  'Gaming', 'Movies', 'Music', 'Chill', 'Study',
  'Sports', 'Anime', 'Tech', 'Art', 'Comedy',
];
