import { Request, Response } from 'express';
import type { Server as SocketIOServer } from 'socket.io';
import { roomService } from '../services/room.service';
import { authService } from '../services/auth.service';

export const getRooms = (req: Request, res: Response) => {
  const { activity, search } = req.query;
  let rooms = roomService.getPublicRooms();

  if (activity && typeof activity === 'string' && activity !== 'all') {
    rooms = rooms.filter((r) => r.activity === activity);
  }

  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    rooms = rooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q)) ||
        r.code.toLowerCase().includes(q)
    );
  }

  res.json({
    data: rooms,
    total: rooms.length,
  });
};

export const getRoomByCode = (req: Request, res: Response) => {
  const codeParam = req.params.code;
  const code = Array.isArray(codeParam) ? codeParam[0] : codeParam;
  const room = roomService.getRoom(code);

  if (!room) {
    res.status(404).json({ error: 'Room not found or has ended' });
    return;
  }

  res.json({
    data: room,
  });
};

export const createRoom = (req: Request, res: Response) => {
  const { name, description, visibility, activity, maxParticipants, tags, host } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'Room name is required' });
    return;
  }

  // Prefer the authenticated session user as authoritative host
  const sessionUserId = req.session?.userId;
  const sessionUser = sessionUserId ? authService.findById(sessionUserId) : null;
  const authoritativeHost = sessionUser
    ? {
        id: sessionUser.id,
        username: sessionUser.username,
        displayName: sessionUser.displayName,
        avatarUrl: sessionUser.avatarUrl,
      }
    : host;

  const room = roomService.createRoom({
    name,
    description,
    visibility,
    activity,
    maxParticipants,
    tags,
    host: authoritativeHost,
  });

  res.status(201).json({
    data: room,
    message: 'Room created successfully',
  });
};

export const endRoom = (req: Request, res: Response) => {
  const sessionUserId = req.session?.userId;
  if (!sessionUserId) {
    res.status(401).json({ error: 'Authentication required to end a room' });
    return;
  }

  const codeParam = req.params.code;
  const rawCode = Array.isArray(codeParam) ? codeParam[0] : codeParam;
  const roomCode = (rawCode || '').toUpperCase();

  if (roomService.isRoomEnded(roomCode)) {
    res.status(404).json({ error: 'Room has already ended' });
    return;
  }

  const room = roomService.getRoom(roomCode);
  if (!room) {
    res.status(404).json({ error: 'Room not found' });
    return;
  }

  // Strict server-side host authorization check
  if (room.hostId !== sessionUserId) {
    res.status(403).json({ error: 'Only the room host can end this room' });
    return;
  }

  roomService.endRoom(roomCode);

  const io = req.app.get('io') as SocketIOServer | undefined;
  if (io) {
    io.to(roomCode).emit('room:ended', {
      roomCode,
      endedBy: sessionUserId,
      reason: 'The host ended this room.',
    });
    io.in(roomCode).socketsLeave(roomCode);
  }

  res.json({
    message: 'Room ended successfully',
    code: roomCode,
  });
};
