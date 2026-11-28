import { Room, RoomParticipant, CreateRoomDto, RoomActivity, MediaState, ChatMessage, QueueItem } from '../types';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = 'ZON-';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

class RoomService {
  private rooms: Map<string, Room> = new Map();
  private chatHistory: Map<string, ChatMessage[]> = new Map();
  private endedRooms: Set<string> = new Set();

  constructor() {
    this.seedDefaultRooms();
  }

  private seedDefaultRooms() {
    const defaultRooms: Room[] = [
      {
        id: 'room-1',
        code: 'ZON-AX7K',
        name: 'Late Night Vibes 🌙',
        description: 'Chilling in the cyber theatre with good company. All are welcome!',
        visibility: 'public',
        activity: 'hangout',
        hostId: 'host-1',
        host: { id: 'host-1', username: 'stargazer', displayName: 'Stargazer' },
        participants: [],
        maxParticipants: 12,
        tags: ['Theatre', 'Chill', 'Lo-Fi', 'Vibes'],
        isLocked: false,
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'room-2',
        code: 'ZON-MQ9P',
        name: 'Cyber Cinema: Watch Party 🍿',
        description: 'Synchronized cinema room. Bring popcorn and watch together!',
        visibility: 'public',
        activity: 'hangout',
        hostId: 'host-2',
        host: { id: 'host-2', username: 'neonpulse', displayName: 'NeonPulse' },
        participants: [],
        maxParticipants: 16,
        tags: ['Cinema', 'Sci-Fi', 'Movies'],
        isLocked: false,
        createdAt: new Date(Date.now() - 7200000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'room-3',
        code: 'ZON-RB2F',
        name: 'Retro Arcade: Neon Pong Duel 🕹️',
        description: 'Live interactive 2-player and multi-viewer arcade match! High score challenges.',
        visibility: 'public',
        activity: 'games',
        hostId: 'host-3',
        host: { id: 'host-3', username: 'retroking', displayName: 'RetroKing' },
        participants: [],
        maxParticipants: 8,
        tags: ['Arcade', 'Retro', 'Gaming', 'Pong'],
        isLocked: false,
        createdAt: new Date(Date.now() - 1800000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'room-4',
        code: 'ZON-TY4W',
        name: 'Creative Canvas: Live Doodling 🎨',
        description: 'Multiplayer synchronized whiteboard. Sketch, diagram, play pictionary!',
        visibility: 'public',
        activity: 'whiteboard',
        hostId: 'host-4',
        host: { id: 'host-4', username: 'pixelartisan', displayName: 'PixelArtisan' },
        participants: [],
        maxParticipants: 10,
        tags: ['Drawing', 'Art', 'Creative', 'Whiteboard'],
        isLocked: false,
        createdAt: new Date(Date.now() - 5400000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'room-5',
        code: 'ZON-DK6S',
        name: 'The Cyber Lounge ☕',
        description: 'Casual voice, video and screen share lounge. Drop in anytime!',
        visibility: 'public',
        activity: 'hangout',
        hostId: 'host-5',
        host: { id: 'host-5', username: 'cyberhost', displayName: 'CyberHost' },
        participants: [],
        maxParticipants: 8,
        tags: ['Lounge', 'Hangout', 'Voice', 'Video'],
        isLocked: false,
        createdAt: new Date(Date.now() - 900000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    defaultRooms.forEach((r) => {
      this.rooms.set(r.code, r);
      this.chatHistory.set(r.code, [
        {
          id: `msg-seed-${r.code}-1`,
          roomId: r.id,
          senderId: r.host.id,
          sender: r.host,
          content: `Welcome to ${r.name}! Enjoy your stay in Zonic.`,
          type: 'text',
          createdAt: new Date(Date.now() - 600000).toISOString(),
        },
      ]);
    });
  }

  public getAllRooms(): Room[] {
    return Array.from(this.rooms.values());
  }

  public getPublicRooms(): Room[] {
    return Array.from(this.rooms.values()).filter((r) => r.visibility === 'public');
  }

  public getRoom(code: string): Room | undefined {
    const normalized = code.toUpperCase();
    if (this.endedRooms.has(normalized)) return undefined;
    return this.rooms.get(normalized);
  }

  public isRoomEnded(code: string): boolean {
    return this.endedRooms.has(code.toUpperCase());
  }

  public endRoom(code: string): Room | null {
    const normalized = code.toUpperCase();
    const room = this.rooms.get(normalized) || null;
    this.endedRooms.add(normalized);
    this.rooms.delete(normalized);
    this.chatHistory.delete(normalized);
    return room;
  }

  public createRoom(dto: CreateRoomDto, customCode?: string): Room {
    let code = customCode ? customCode.toUpperCase() : generateRoomCode();
    while (!customCode && (this.rooms.has(code) || this.endedRooms.has(code))) {
      code = generateRoomCode();
    }

    const host = dto.host || {
      id: `user-${Date.now()}`,
      username: 'host',
      displayName: 'Room Host',
    };

    // Default room activity is 'hangout' (Lounge)
    const initialActivity = dto.activity || 'hangout';

    const newRoom: Room = {
      id: `room-${Date.now()}`,
      code,
      name: dto.name.trim(),
      description: dto.description?.trim() || '',
      visibility: dto.visibility || 'public',
      activity: initialActivity,
      hostId: host.id,
      host,
      participants: [],
      maxParticipants: dto.maxParticipants || 10,
      tags: dto.tags || ['Zonic'],
      isLocked: false,
      mediaState: undefined, // No automatic hardcoded media or autoplay
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.rooms.set(code, newRoom);
    this.chatHistory.set(code, [
      {
        id: `msg-init-${code}`,
        roomId: newRoom.id,
        senderId: 'system',
        sender: { id: 'system', username: 'zonic', displayName: 'Zonic Bot' },
        content: `Room "${newRoom.name}" was created. Invite code: ${code}`,
        type: 'system',
        createdAt: new Date().toISOString(),
      },
    ]);

    return newRoom;
  }

  public addParticipant(code: string, participant: RoomParticipant): Room | null {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return null;

    // Remove existing if present
    const existingIndex = room.participants.findIndex(
      (p) => p.userId === participant.userId || p.socketId === participant.socketId
    );
    if (existingIndex !== -1) {
      room.participants[existingIndex] = participant;
    } else {
      room.participants.push(participant);
    }

    room.updatedAt = new Date().toISOString();
    return room;
  }

  public removeParticipant(code: string, socketId: string): { room: Room | null; removedParticipant: RoomParticipant | null } {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return { room: null, removedParticipant: null };

    const index = room.participants.findIndex((p) => p.socketId === socketId);
    if (index === -1) return { room, removedParticipant: null };

    const [removedParticipant] = room.participants.splice(index, 1);
    room.updatedAt = new Date().toISOString();
    return { room, removedParticipant };
  }

  public findParticipantRoom(socketId: string): { room: Room; participant: RoomParticipant } | null {
    for (const room of this.rooms.values()) {
      const participant = room.participants.find((p) => p.socketId === socketId);
      if (participant) {
        return { room, participant };
      }
    }
    return null;
  }

  public updateParticipantState(
    code: string,
    socketId: string,
    updates: Partial<Pick<RoomParticipant, 'isMicOn' | 'isCameraOn' | 'isScreenSharing' | 'isSpeaking' | 'role'>>
  ): Room | null {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return null;

    const participant = room.participants.find((p) => p.socketId === socketId);
    if (participant) {
      Object.assign(participant, updates);
      room.updatedAt = new Date().toISOString();
    }
    return room;
  }

  public updateRoomActivity(code: string, activity: RoomActivity): Room | null {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return null;

    room.activity = activity;
    room.updatedAt = new Date().toISOString();
    return room;
  }

  public updateMediaState(code: string, mediaState: MediaState): Room | null {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return null;

    room.mediaState = mediaState;
    room.updatedAt = new Date().toISOString();
    return room;
  }

  public updateQueue(code: string, queue: QueueItem[]): Room | null {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return null;

    room.mediaQueue = queue;
    room.updatedAt = new Date().toISOString();
    return room;
  }

  public addChatMessage(code: string, message: ChatMessage): ChatMessage {
    const history = this.chatHistory.get(code.toUpperCase()) || [];
    history.push(message);
    if (history.length > 200) {
      history.shift();
    }
    this.chatHistory.set(code.toUpperCase(), history);
    return message;
  }

  public getChatHistory(code: string): ChatMessage[] {
    return this.chatHistory.get(code.toUpperCase()) || [];
  }
}

export const roomService = new RoomService();
