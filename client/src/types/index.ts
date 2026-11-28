// ─── Core Domain Types ───────────────────────────────────────────────────────

export interface User {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  bio?: string;
  status: 'online' | 'away' | 'offline';
  isGuest: boolean;
  createdAt: string;
  lastActiveAt?: string;
}

export type RoomVisibility = 'public' | 'private';

export type RoomActivity =
  | 'hangout'
  | 'watch-together'
  | 'screen-share'
  | 'games'
  | 'whiteboard'
  | 'music';

export interface MediaState {
  url: string;
  title?: string;
  isPlaying: boolean;
  currentTime: number;
  updatedAt: number;
}

export interface RoomParticipant {
  userId: string;
  socketId?: string;
  user: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl' | 'status'>;
  role: 'host' | 'moderator' | 'participant';
  isMicOn: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  isSpeaking?: boolean;
  joinedAt: string;
}

export interface QueueItem {
  id: string;
  url: string;
  title: string;
  platform: string;
  thumbnail?: string;
  addedBy: string;
  addedAt: string;
}

export interface Room {
  id: string;
  code: string; // short join code e.g. "ZON-XK7Q"
  name: string;
  description?: string;
  visibility: RoomVisibility;
  activity: RoomActivity;
  hostId: string;
  host: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
  participants: RoomParticipant[];
  maxParticipants: number;
  tags: string[];
  thumbnailUrl?: string;
  isLocked: boolean;
  mediaState?: MediaState;
  mediaQueue?: QueueItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  sender: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
  content: string;
  type: 'text' | 'system' | 'reaction';
  createdAt: string;
}

export interface CreateRoomDto {
  name: string;
  description?: string;
  visibility?: RoomVisibility;
  activity?: RoomActivity;
  maxParticipants?: number;
  tags?: string[];
  host?: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
}

export interface ApiResponse<T> {
  data: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}
