import { Server as SocketIOServer, Socket } from 'socket.io';
import { roomService } from '../services/room.service';
import { RoomParticipant, User, RoomActivity, MediaState, ChatMessage } from '../types';

function getCalculatedMediaState(state?: MediaState): MediaState | undefined {
  if (!state || !state.url) return undefined;
  if (!state.isPlaying) return state;
  const elapsedSec = (Date.now() - (state.updatedAt || Date.now())) / 1000;
  return {
    ...state,
    currentTime: Math.max(0, state.currentTime + elapsedSec),
    updatedAt: Date.now(),
  };
}

export function setupRoomSocket(io: SocketIOServer) {
  io.on('connection', (socket: Socket) => {
    let currentRoomCode: string | null = null;
    let currentUser: User | null = null;

    // ── Join Room ────────────────────────────────────────────────────────
    socket.on('room:join', (data: {
      roomCode: string;
      user: User;
      isMicOn?: boolean;
      isCameraOn?: boolean;
    }) => {
      const roomCode = data.roomCode.toUpperCase();

      // Reject joining an ended/deleted room
      if (roomService.isRoomEnded(roomCode)) {
        socket.emit('room:error', {
          code: 'ROOM_ENDED',
          message: 'This room has ended and is no longer available.',
        });
        return;
      }

      let room = roomService.getRoom(roomCode);

      // If room doesn't exist in active memory (e.g. direct invite before creation),
      // only create it if it was never ended
      if (!room) {
        room = roomService.createRoom(
          {
            name: `Room ${roomCode}`,
            visibility: 'public',
            activity: 'hangout',
            host: {
              id: data.user.id,
              username: data.user.username,
              displayName: data.user.displayName,
              avatarUrl: data.user.avatarUrl,
            },
          },
          roomCode
        );
      }

      currentRoomCode = roomCode;
      currentUser = data.user;

      const wasAlreadyInRoom = room.participants.some((p) => p.userId === data.user.id);
      const isHost = room.participants.length === 0 || room.hostId === data.user.id;
      const participant: RoomParticipant = {
        userId: data.user.id,
        socketId: socket.id,
        user: {
          id: data.user.id,
          username: data.user.username,
          displayName: data.user.displayName,
          avatarUrl: data.user.avatarUrl,
          status: 'online',
        },
        role: isHost ? 'host' : 'participant',
        isMicOn: !!data.isMicOn,
        isCameraOn: !!data.isCameraOn,
        isScreenSharing: false,
        isSpeaking: false,
        joinedAt: new Date().toISOString(),
      };

      socket.join(roomCode);
      const updatedRoom = roomService.addParticipant(roomCode, participant);

      const joinMediaState = getCalculatedMediaState(updatedRoom?.mediaState || room.mediaState);

      // Emit room state to joiner
      socket.emit('room:joined', {
        room: updatedRoom || room,
        participant,
        existingParticipants: (updatedRoom?.participants || []).filter((p) => p.socketId !== socket.id),
        chatHistory: roomService.getChatHistory(roomCode),
        mediaState: joinMediaState,
        mediaQueue: updatedRoom?.mediaQueue || room.mediaQueue || [],
      });

      // Broadcast to other room members
      socket.to(roomCode).emit('room:participant-joined', {
        participant,
        room: updatedRoom || room,
      });

      // Only emit join system message if not already in room (prevents duplicate reconnect spam)
      if (!wasAlreadyInRoom) {
        const sysMsg: ChatMessage = {
          id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          roomId: room.id,
          senderId: 'system',
          sender: { id: 'system', username: 'zonic', displayName: 'Zonic' },
          content: `${data.user.displayName} joined the room.`,
          type: 'system',
          createdAt: new Date().toISOString(),
        };
        roomService.addChatMessage(roomCode, sysMsg);
        io.to(roomCode).emit('chat:message', sysMsg);
      }
    });

    // ── Real Microphone Speaking Detection Sync ──────────────────────────
    socket.on('participant:speaking', (data: {
      roomCode: string;
      isSpeaking: boolean;
    }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode || !currentUser) return;

      roomService.updateParticipantState(roomCode, socket.id, {
        isSpeaking: data.isSpeaking,
      });

      // Broadcast speaking state to other peers
      socket.to(roomCode).emit('participant:speaking', {
        socketId: socket.id,
        userId: currentUser.id,
        isSpeaking: data.isSpeaking,
      });
    });

    // ── Participant State Update (mic, camera, screen share) ─────────────
    socket.on('participant:update', (data: {
      roomCode: string;
      isMicOn?: boolean;
      isCameraOn?: boolean;
      isScreenSharing?: boolean;
      isSpeaking?: boolean;
    }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode) return;

      const updatedRoom = roomService.updateParticipantState(roomCode, socket.id, {
        isMicOn: data.isMicOn,
        isCameraOn: data.isCameraOn,
        isScreenSharing: data.isScreenSharing,
        isSpeaking: data.isSpeaking,
      });

      io.to(roomCode).emit('participant:updated', {
        socketId: socket.id,
        userId: currentUser?.id,
        updates: data,
        participants: updatedRoom?.participants || [],
      });
    });

    // ── Chat Message ─────────────────────────────────────────────────────
    socket.on('chat:send', (data: {
      roomCode: string;
      content: string;
      user: User;
      type?: 'text' | 'reaction';
    }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode || !data.content?.trim()) return;

      const room = roomService.getRoom(roomCode);
      const message: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        roomId: room?.id || roomCode,
        senderId: data.user.id,
        sender: {
          id: data.user.id,
          username: data.user.username,
          displayName: data.user.displayName,
          avatarUrl: data.user.avatarUrl,
        },
        content: data.content.trim(),
        type: data.type || 'text',
        createdAt: new Date().toISOString(),
      };

      roomService.addChatMessage(roomCode, message);
      io.to(roomCode).emit('chat:message', message);
    });

    // ── Switch Room Activity ─────────────────────────────────────────────
    socket.on('activity:change', (data: {
      roomCode: string;
      activity: RoomActivity;
      user: User;
    }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode) return;

      const updatedRoom = roomService.updateRoomActivity(roomCode, data.activity);
      if (!updatedRoom) return;

      const sysMsg: ChatMessage = {
        id: `sys-${Date.now()}`,
        roomId: updatedRoom.id,
        senderId: 'system',
        sender: { id: 'system', username: 'zonic', displayName: 'Zonic' },
        content: `${data.user.displayName} changed activity to ${data.activity.toUpperCase()}`,
        type: 'system',
        createdAt: new Date().toISOString(),
      };
      roomService.addChatMessage(roomCode, sysMsg);

      io.to(roomCode).emit('activity:changed', {
        activity: data.activity,
        room: updatedRoom,
      });
      io.to(roomCode).emit('chat:message', sysMsg);
    });

    // ── Watch Together Media Sync ────────────────────────────────────────
    socket.on('media:sync', (data: {
      roomCode: string;
      mediaState: MediaState;
      action?: 'play' | 'pause' | 'seek' | 'change-url';
    }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode) return;

      const mediaWithTimestamp: MediaState = {
        ...data.mediaState,
        updatedAt: Date.now(),
      };

      roomService.updateMediaState(roomCode, mediaWithTimestamp);
      socket.to(roomCode).emit('media:sync', {
        mediaState: mediaWithTimestamp,
        action: data.action,
        senderSocketId: socket.id,
      });
    });

    socket.on('media:request-sync', (data: { roomCode: string }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode) return;
      const room = roomService.getRoom(roomCode);
      const calculated = getCalculatedMediaState(room?.mediaState);
      if (calculated) {
        socket.emit('media:sync', {
          mediaState: calculated,
          action: 'seek',
          senderSocketId: 'server',
        });
      }
    });

    // ── Shared Media Queue Sync ──────────────────────────────────────────
    socket.on('queue:update', (data: { roomCode: string; queue: any[] }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode || !Array.isArray(data.queue)) return;
      roomService.updateQueue(roomCode, data.queue);
      io.to(roomCode).emit('queue:updated', { queue: data.queue });
    });

    // ── Multiplayer Game Sync ────────────────────────────────────────────
    socket.on('game:action', (data: {
      roomCode: string;
      action: any;
    }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode) return;
      io.to(roomCode).emit('game:action', {
        senderSocketId: socket.id,
        action: data.action,
      });
    });

    // ── Collaborative Whiteboard Sync ────────────────────────────────────
    socket.on('draw:stroke', (data: {
      roomCode: string;
      stroke: any;
    }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode) return;
      socket.to(roomCode).emit('draw:stroke', data.stroke);
    });

    socket.on('draw:clear', (data: { roomCode: string }) => {
      const roomCode = (data.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode) return;
      socket.to(roomCode).emit('draw:clear');
    });

    // ── WebRTC Signaling ─────────────────────────────────────────────────
    socket.on('webrtc:signal', (data: {
      to: string;
      signal: any;
      type: string;
    }) => {
      io.to(data.to).emit('webrtc:signal', {
        from: socket.id,
        signal: data.signal,
        type: data.type,
      });
    });

    // ── Leave Room ───────────────────────────────────────────────────────
    socket.on('room:leave', (data?: { roomCode?: string }) => {
      const roomCode = (data?.roomCode || currentRoomCode)?.toUpperCase();
      if (!roomCode) return;

      handleLeave(socket, roomCode, currentUser, io);
      currentRoomCode = null;
    });

    // ── Disconnect ───────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      if (currentRoomCode) {
        handleLeave(socket, currentRoomCode, currentUser, io);
      } else {
        const found = roomService.findParticipantRoom(socket.id);
        if (found) {
          handleLeave(socket, found.room.code, found.participant.user as any, io);
        }
      }
    });
  });
}

function handleLeave(
  socket: Socket,
  roomCode: string,
  user: User | null,
  io: SocketIOServer
) {
  socket.leave(roomCode);
  const { room, removedParticipant } = roomService.removeParticipant(roomCode, socket.id);

  if (removedParticipant) {
    const sysMsg: ChatMessage = {
      id: `sys-${Date.now()}`,
      roomId: room?.id || roomCode,
      senderId: 'system',
      sender: { id: 'system', username: 'zonic', displayName: 'Zonic' },
      content: `${removedParticipant.user.displayName || user?.displayName || 'A participant'} left the room.`,
      type: 'system',
      createdAt: new Date().toISOString(),
    };
    roomService.addChatMessage(roomCode, sysMsg);

    socket.to(roomCode).emit('room:participant-left', {
      socketId: socket.id,
      userId: removedParticipant.userId,
      participants: room?.participants || [],
    });
    io.to(roomCode).emit('chat:message', sysMsg);
  }
}
