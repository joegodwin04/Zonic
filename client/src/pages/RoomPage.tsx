import { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Mic, MicOff, Video, VideoOff, Monitor, MonitorOff, PhoneOff,
  Users, MessageSquare, Copy, Check,
  Crown, Tv2, Gamepad2, Palette, Headphones, Send,
  Volume2, VolumeX, ArrowLeft, X, Power, ListMusic, Play, Trash2, AlertTriangle
} from 'lucide-react';
import { Avatar } from '../components/ui/Avatar';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { WatchTogether } from '../components/room/WatchTogether';
import { ParticipantFilmstrip } from '../components/room/ParticipantFilmstrip';
import { ArcadeGame } from '../components/room/ArcadeGame';
import { Whiteboard } from '../components/room/Whiteboard';
import { TheatreLounge } from '../components/room/TheatreLounge';
import { getSocket } from '../lib/socket';
import { fetchRoom, endRoomApi } from '../lib/api';
import { detectMediaProvider, extractYouTubeId } from '../lib/mediaProviders';
import { webrtcManager } from '../lib/webrtc';
import { audioDetector } from '../lib/audioDetection';
import { soundManager } from '../lib/soundEffects';
import { recordRecentRoom, removeRecentRoom } from '../lib/recentHistory';
import { MOCK_ME } from '../lib/mockData';
import type { Room, ChatMessage, RoomParticipant, RoomActivity, User, MediaState, QueueItem } from '../types';
import { cn } from '../lib/cn';

interface FloatingReaction {
  id: string;
  emoji: string;
  x: number;
}

export function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const roomCode = (code || 'ZON-NEW1').toUpperCase();

  const queryVideoUrl = searchParams.get('url');
  const queryVideoTitle = searchParams.get('title') || undefined;
  const queryActivity = searchParams.get('activity') as RoomActivity | null;

  // User identity
  const [currentUser] = useState<User>(() => {
    const saved = localStorage.getItem('zonic_user');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return MOCK_ME;
  });

  // Room state — default activity is 'hangout' (Lounge) or 'watch-together' when launched with ?url=
  const [room, setRoom] = useState<Room>({
    id: `room-${roomCode}`,
    code: roomCode,
    name: `Room ${roomCode}`,
    description: 'Welcome to this Zonic virtual room!',
    visibility: 'public',
    activity: queryVideoUrl ? 'watch-together' : (queryActivity || 'hangout'),
    hostId: currentUser.id,
    host: { id: currentUser.id, username: currentUser.username, displayName: currentUser.displayName },
    participants: [],
    maxParticipants: 12,
    tags: ['Zonic', 'Room'],
    isLocked: false,
    mediaState: queryVideoUrl
      ? {
          url: queryVideoUrl,
          title: queryVideoTitle || 'Online Video',
          isPlaying: true,
          currentTime: 0,
          updatedAt: Date.now(),
        }
      : undefined,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const [participants, setParticipants] = useState<RoomParticipant[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(soundManager.isEnabled());

  // Panel visibility (closed by default on mobile/tablet so the main stage is visible)
  const [showParticipants, setShowParticipants] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [showChat, setShowChat] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Media Controls
  const [isMicOn, setIsMicOn] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [localScreenStream, setLocalScreenStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());

  // Speaking state map (userId -> isSpeaking)
  const [speakingUsers, setSpeakingUsers] = useState<Map<string, boolean>>(new Map());
  const [mediaError, setMediaError] = useState<{ kind: 'camera' | 'microphone'; message: string } | null>(null);

  // Floating reactions
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);

  // Room lifecycle & End Room state
  const [roomEndedReason, setRoomEndedReason] = useState<string | null>(null);
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [endingRoom, setEndingRoom] = useState(false);
  const [endRoomError, setEndRoomError] = useState<string | null>(null);

  // Right dock tabs & Shared Queue
  const [rightTab, setRightTab] = useState<'chat' | 'queue'>('chat');
  const [mediaQueue, setMediaQueue] = useState<QueueItem[]>([]);
  const [queueUrlInput, setQueueUrlInput] = useState('');

  const chatEndRef = useRef<HTMLDivElement>(null);
  const socket = getSocket();

  const isHost = room.hostId === currentUser.id;

  // ── Initialize Socket & WebRTC (only if room exists & is active) ────────
  useEffect(() => {
    let cancelled = false;

    // Bind browser native "Stop sharing" event from Chrome floating bar
    webrtcManager.setScreenEndedCallback(() => {
      setIsScreenSharing(false);
      setLocalScreenStream(null);
      socket.emit('participant:update', { roomCode, isScreenSharing: false });
    });

    // Verify room exists on server before joining
    fetchRoom(roomCode).then((existingRoom) => {
      if (cancelled) return;
      if (!existingRoom) {
        removeRecentRoom(roomCode);
        setRoomEndedReason('This room has ended or is no longer available.');
        return;
      }

      // Init WebRTC
      webrtcManager.init(
        socket,
        (remoteSocketId, stream) => {
          setRemoteStreams((prev) => {
            const next = new Map(prev);
            next.set(remoteSocketId, stream);
            return next;
          });
        },
        (remoteSocketId) => {
          setRemoteStreams((prev) => {
            const next = new Map(prev);
            next.delete(remoteSocketId);
            return next;
          });
        }
      );

      // Join room
      socket.emit('room:join', {
        roomCode,
        user: currentUser,
        isMicOn: false,
        isCameraOn: false,
      });
    });

    // Handle joined
    socket.on('room:joined', (data: {
      room: Room;
      participant: RoomParticipant;
      existingParticipants: RoomParticipant[];
      chatHistory: ChatMessage[];
      mediaState?: MediaState;
      mediaQueue?: QueueItem[];
    }) => {
      if (data.room) {
        const mergedRoom = queryVideoUrl
          ? {
              ...data.room,
              activity: 'watch-together' as RoomActivity,
              mediaState: {
                url: queryVideoUrl,
                title: queryVideoTitle || 'Online Video',
                isPlaying: true,
                currentTime: 0,
                updatedAt: Date.now(),
              },
            }
          : data.room;
        setRoom(mergedRoom);
        setMediaQueue(data.mediaQueue || mergedRoom.mediaQueue || []);
        recordRecentRoom({
          code: mergedRoom.code,
          name: mergedRoom.name,
          activity: mergedRoom.activity,
          hostName: mergedRoom.host?.displayName,
        });
      }
      if (queryVideoUrl) {
        socket.emit('activity:change', { roomCode, activity: 'watch-together', user: currentUser });
        socket.emit('media:sync', {
          roomCode,
          mediaState: {
            url: queryVideoUrl,
            title: queryVideoTitle || 'Online Video',
            isPlaying: true,
            currentTime: 0,
            updatedAt: Date.now(),
          },
          action: 'change-url',
        });
        setSearchParams({}, { replace: true });
      }
      setParticipants(data.existingParticipants || []);
      if (data.chatHistory) setMessages(data.chatHistory);
      soundManager.playJoin();

      // Call existing peers for WebRTC
      (data.existingParticipants || []).forEach((p) => {
        if (p.socketId) {
          webrtcManager.callPeer(p.socketId);
        }
      });
    });

    // Other participant joined
    socket.on('room:participant-joined', (data: { participant: RoomParticipant; room: Room }) => {
      setParticipants((prev) => {
        if (prev.some((p) => p.userId === data.participant.userId)) return prev;
        return [...prev, data.participant];
      });
      if (data.room) setRoom(data.room);
      soundManager.playJoin();
    });

    // Participant left
    socket.on('room:participant-left', (data: { socketId: string; userId: string; participants: RoomParticipant[] }) => {
      setParticipants((prev) => prev.filter((p) => p.userId !== data.userId && p.socketId !== data.socketId));
      webrtcManager.removePeer(data.socketId);
      setSpeakingUsers((prev) => {
        const next = new Map(prev);
        next.delete(data.userId);
        return next;
      });
      soundManager.playLeave();
    });

    // Participant updated (mic, cam, screen sharing, etc.)
    socket.on('participant:updated', (data: { socketId: string; updates: any; participants: RoomParticipant[] }) => {
      setParticipants((prev) =>
        prev.map((p) => (p.socketId === data.socketId ? { ...p, ...data.updates } : p))
      );
    });

    // Real microphone speaking status broadcast
    socket.on('participant:speaking', (data: { socketId: string; userId: string; isSpeaking: boolean }) => {
      setSpeakingUsers((prev) => {
        const next = new Map(prev);
        next.set(data.userId, data.isSpeaking);
        return next;
      });
    });

    // Room activity changed
    socket.on('activity:changed', (data: { activity: RoomActivity; room: Room }) => {
      setRoom((prev) => ({ ...prev, activity: data.activity }));
      soundManager.playScore();
    });

    // Synchronize mediaState across activities
    socket.on('media:sync', (data: { mediaState: MediaState }) => {
      setRoom((prev) => ({ ...prev, mediaState: data.mediaState }));
    });

    // Incoming chat message
    socket.on('chat:message', (msg: ChatMessage) => {
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      soundManager.playMessage();

      // Check if reaction
      if (msg.type === 'reaction') {
        spawnReaction(msg.content);
      }
    });

    // Shared queue updated
    socket.on('queue:updated', (data: { queue: QueueItem[] }) => {
      if (Array.isArray(data.queue)) {
        setMediaQueue(data.queue);
      }
    });

    // Host ended room
    socket.on('room:ended', (data: { roomCode: string; reason?: string }) => {
      removeRecentRoom(data.roomCode || roomCode);
      audioDetector.stop();
      webrtcManager.destroy();
      setRoomEndedReason(data.reason || 'The host ended this room.');
    });

    // Room join/access error
    socket.on('room:error', (data: { code?: string; message?: string }) => {
      if (data.code === 'ROOM_ENDED') {
        removeRecentRoom(roomCode);
      }
      setRoomEndedReason(data.message || 'This room is no longer available.');
    });

    return () => {
      cancelled = true;
      audioDetector.stop();
      webrtcManager.destroy();
      socket.emit('room:leave', { roomCode });
      socket.off('room:joined');
      socket.off('room:participant-joined');
      socket.off('room:participant-left');
      socket.off('participant:updated');
      socket.off('participant:speaking');
      socket.off('activity:changed');
      socket.off('media:sync');
      socket.off('chat:message');
      socket.off('queue:updated');
      socket.off('room:ended');
      socket.off('room:error');
    };
  }, [roomCode, currentUser, socket]);

  // Scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Floating emoji effect
  const spawnReaction = (emoji: string) => {
    const id = `react-${Date.now()}-${Math.random()}`;
    const x = Math.random() * 60 + 20; // 20% to 80% width
    setFloatingReactions((prev) => [...prev, { id, emoji, x }]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2500);
  };

  // ── Media Toggles (synced with actual live MediaStreamTrack state) ──────
  const handleToggleMic = async () => {
    const next = !isMicOn;
    const res = await webrtcManager.toggleMic(next);
    if (!res.ok) {
      setIsMicOn(webrtcManager.hasLiveAudioTrack());
      setMediaError({ kind: 'microphone', message: res.error || 'Could not access microphone.' });
      return;
    }

    setMediaError(null);
    setLocalStream(res.stream);
    const liveMic = webrtcManager.hasLiveAudioTrack();
    setIsMicOn(liveMic);

    if (liveMic && res.stream) {
      audioDetector.start(res.stream, (isSpeaking) => {
        setSpeakingUsers((prev) => new Map(prev).set(currentUser.id, isSpeaking));
        socket.emit('participant:speaking', { roomCode, isSpeaking });
      });
    } else {
      audioDetector.stop();
      setSpeakingUsers((prev) => new Map(prev).set(currentUser.id, false));
      socket.emit('participant:speaking', { roomCode, isSpeaking: false });
    }

    socket.emit('participant:update', { roomCode, isMicOn: liveMic });
    soundManager.playClick();
  };

  const handleToggleCamera = async () => {
    const next = !isCameraOn;
    const res = await webrtcManager.toggleCamera(next);
    if (!res.ok) {
      setIsCameraOn(webrtcManager.hasLiveVideoTrack());
      setMediaError({ kind: 'camera', message: res.error || 'Could not access camera.' });
      return;
    }

    setMediaError(null);
    setLocalStream(res.stream);
    const liveCam = webrtcManager.hasLiveVideoTrack();
    setIsCameraOn(liveCam);
    socket.emit('participant:update', { roomCode, isCameraOn: liveCam });
    soundManager.playClick();
  };

  /**
   * Screen sharing handler called directly from user click interaction.
   * Gracefully handles user cancel (NotAllowedError) without false error popups.
   */
  const handleToggleScreenShare = async () => {
    if (isScreenSharing) {
      webrtcManager.stopScreenShare();
      setIsScreenSharing(false);
      setLocalScreenStream(null);
      socket.emit('participant:update', { roomCode, isScreenSharing: false });
    } else {
      const screenStream = await webrtcManager.startScreenShare();
      if (screenStream) {
        setIsScreenSharing(true);
        setLocalScreenStream(screenStream);
        socket.emit('participant:update', { roomCode, isScreenSharing: true });
        handleSwitchActivity('hangout'); // Rendered inside Theatre screen
      }
    }
    soundManager.playClick();
  };

  const handleSwitchActivity = (newActivity: RoomActivity) => {
    setRoom((prev) => ({ ...prev, activity: newActivity }));
    socket.emit('activity:change', {
      roomCode,
      activity: newActivity,
      user: currentUser,
    });
  };

  const handleSendMessage = useCallback(() => {
    if (!chatInput.trim()) return;
    socket.emit('chat:send', {
      roomCode,
      content: chatInput.trim(),
      user: currentUser,
      type: 'text',
    });
    setChatInput('');
  }, [chatInput, currentUser, roomCode, socket]);

  const handleSendReaction = (emoji: string) => {
    socket.emit('chat:send', {
      roomCode,
      content: emoji,
      user: currentUser,
      type: 'reaction',
    });
    spawnReaction(emoji);
  };

  const handleCopyLink = async () => {
    const url = window.location.href;
    await navigator.clipboard.writeText(url);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleToggleSound = () => {
    const next = soundManager.toggle();
    setSoundEnabled(next);
  };

  const handleLeave = () => {
    audioDetector.stop();
    webrtcManager.destroy();
    socket.emit('room:leave', { roomCode });
    navigate('/');
  };

  const handleEndRoomConfirm = async () => {
    setEndRoomError(null);
    setEndingRoom(true);
    try {
      await endRoomApi(roomCode);
      removeRecentRoom(roomCode);
      audioDetector.stop();
      webrtcManager.destroy();
      setIsEndModalOpen(false);
      navigate('/');
    } catch (err) {
      setEndRoomError(err instanceof Error ? err.message : 'Failed to end room.');
    } finally {
      setEndingRoom(false);
    }
  };

  const handleAddToQueue = (url: string, title?: string, platform?: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    const parsed = detectMediaProvider(trimmed);
    const ytId = extractYouTubeId(trimmed);
    const item: QueueItem = {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: trimmed,
      title: title || parsed.platformName || 'Queued Video',
      platform: platform || parsed.platform,
      thumbnail: ytId ? `https://i.ytimg.com/vi/${ytId}/mqdefault.jpg` : undefined,
      addedBy: currentUser.displayName,
      addedAt: new Date().toISOString(),
    };
    const nextQueue = [...mediaQueue, item];
    setMediaQueue(nextQueue);
    socket.emit('queue:update', { roomCode, queue: nextQueue });
    setRightTab('queue');
    setShowChat(true);
  };

  const handlePlayQueueItem = (item: QueueItem) => {
    const nextMedia: MediaState = {
      url: item.url,
      title: item.title,
      isPlaying: true,
      currentTime: 0,
      updatedAt: Date.now(),
    };
    setRoom((prev) => ({ ...prev, activity: 'watch-together', mediaState: nextMedia }));
    socket.emit('media:sync', { roomCode, mediaState: nextMedia, action: 'change-url' });
  };

  const handleRemoveQueueItem = (id: string) => {
    const nextQueue = mediaQueue.filter((q) => q.id !== id);
    setMediaQueue(nextQueue);
    socket.emit('queue:update', { roomCode, queue: nextQueue });
  };

  if (roomEndedReason) {
    return (
      <div className="min-h-screen bg-[#0b0b0f] text-[#f4f2ed] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md rounded-xl bg-[#121218] border border-white/10 p-8 text-center space-y-5">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#e8b84b]/10 border border-[#e8b84b]/30 text-[#e8b84b]">
            <Power className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-editorial font-semibold text-[#f4f2ed]">Room Ended</h1>
            <p className="text-xs text-[#9e9ca8] leading-relaxed">{roomEndedReason}</p>
          </div>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => navigate('/')}
          >
            Return to Lobby
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0b0b0f] text-[#f4f2ed] overflow-hidden font-sans relative">
      {/* ── Top Bar (Lounge Room Header) ─────────────────────────────── */}
      <header className="flex-shrink-0 h-14 bg-[#121218] border-b border-white/[0.08] px-3 sm:px-4 flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleLeave}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181821] hover:bg-[#20202c] text-[#9e9ca8] hover:text-[#f4f2ed] border border-white/[0.08] text-xs font-medium transition-colors cursor-pointer"
            title="Leave room and return to lobby"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Lobby</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 rounded-full bg-[#30a46c] flex-shrink-0" />
            <h1 className="font-editorial font-semibold text-base text-[#f4f2ed] truncate">
              {room.name}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            title="Copy room code & invite link"
            className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0b0b0f] border border-white/[0.08] hover:border-[#e8b84b]/50 text-[11px] font-mono text-[#e8b84b] flex-shrink-0 cursor-pointer transition-colors"
          >
            <span>{room.code}</span>
          </button>

          {isHost && (
            <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#e8b84b]/15 border border-[#e8b84b]/30 text-[10px] font-mono text-[#e8b84b] flex-shrink-0">
              <Crown className="h-3 w-3" /> Host
            </span>
          )}
        </div>

        {/* Activity Switcher Center Navigation */}
        <div className="hidden sm:flex items-center gap-1 bg-[#0b0b0f] p-1 rounded-lg border border-white/[0.08] text-xs">
          <button
            type="button"
            onClick={() => handleSwitchActivity('hangout')}
            className={cn(
              'px-3 py-1 rounded-md flex items-center gap-1.5 transition-colors font-medium cursor-pointer',
              room.activity === 'hangout' || room.activity === 'screen-share'
                ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold'
                : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
            )}
          >
            <Headphones className="h-3.5 w-3.5" /> Lounge
          </button>

          <button
            type="button"
            onClick={() => handleSwitchActivity('watch-together')}
            className={cn(
              'px-3 py-1 rounded-md flex items-center gap-1.5 transition-colors font-medium cursor-pointer',
              room.activity === 'watch-together'
                ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold'
                : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
            )}
          >
            <Tv2 className="h-3.5 w-3.5" /> Watch
          </button>

          <button
            type="button"
            onClick={() => handleSwitchActivity('games')}
            className={cn(
              'px-3 py-1 rounded-md flex items-center gap-1.5 transition-colors font-medium cursor-pointer',
              room.activity === 'games'
                ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold'
                : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
            )}
          >
            <Gamepad2 className="h-3.5 w-3.5" /> Arcade
          </button>

          <button
            type="button"
            onClick={() => handleSwitchActivity('whiteboard')}
            className={cn(
              'px-3 py-1 rounded-md flex items-center gap-1.5 transition-colors font-medium cursor-pointer',
              room.activity === 'whiteboard'
                ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold'
                : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
            )}
          >
            <Palette className="h-3.5 w-3.5" /> Canvas
          </button>
        </div>

        {/* Right Header Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="h-8 px-2.5 rounded-lg bg-[#181821] hover:bg-[#20202c] border border-white/[0.08] text-xs font-medium text-[#e8b84b] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isCopied ? <Check className="h-3.5 w-3.5 text-[#30a46c]" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isCopied ? 'Copied' : 'Invite'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            title={soundEnabled ? 'Mute Sounds' : 'Enable Sounds'}
            className="h-8 w-8 rounded-lg bg-[#181821] hover:bg-[#20202c] border border-white/[0.08] flex items-center justify-center text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-[#e8b84b]" /> : <VolumeX className="h-4 w-4 text-[#656370]" />}
          </button>

          <button
            type="button"
            onClick={() => setShowParticipants((s) => !s)}
            title="Toggle Participants"
            className={cn(
              'h-8 px-2 rounded-lg flex items-center gap-1 transition-colors cursor-pointer border text-xs font-mono',
              showParticipants
                ? 'bg-[#e8b84b] text-[#0b0b0f] border-[#e8b84b] font-semibold'
                : 'bg-[#181821] text-[#9e9ca8] border-white/[0.08] hover:text-[#f4f2ed]'
            )}
          >
            <Users className="h-3.5 w-3.5" />
            <span>{participants.length + 1}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowChat((s) => !s)}
            title="Toggle Chat & Queue"
            className={cn(
              'h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer border',
              showChat
                ? 'bg-[#e8b84b] text-[#0b0b0f] border-[#e8b84b]'
                : 'bg-[#181821] text-[#9e9ca8] border-white/[0.08] hover:text-[#f4f2ed]'
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" />
          </button>

          {isHost && (
            <button
              type="button"
              onClick={() => {
                setEndRoomError(null);
                setIsEndModalOpen(true);
              }}
              title="End Room for Everyone"
              className="h-8 px-2.5 rounded-lg bg-[#e5484d]/15 hover:bg-[#e5484d] border border-[#e5484d]/40 text-xs font-medium text-[#ff8589] hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Power className="h-3.5 w-3.5" />
              <span className="hidden md:inline">End Room</span>
            </button>
          )}
        </div>
      </header>

      {/* ── Main Viewport (Left Dock + Center Stage + Right Chat) ─────── */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">

        {/* ── Left Dock: Participants Panel ──────────────────────────── */}
        {showParticipants && (
          <aside className="w-56 flex-shrink-0 flex flex-col bg-[#121218] border-r border-white/[0.08] select-none max-lg:fixed max-lg:inset-y-14 max-lg:left-0 max-lg:z-30 max-lg:shadow-2xl">
            <div className="px-3.5 py-3 border-b border-white/[0.08] flex items-center justify-between">
              <span className="text-[11px] font-mono text-[#9e9ca8] uppercase tracking-wider flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#e8b84b]" />
                In Room ({participants.length + 1})
              </span>
              <button
                type="button"
                onClick={() => setShowParticipants(false)}
                className="lg:hidden p-1 rounded-md text-[#9e9ca8] hover:text-[#f4f2ed] hover:bg-white/[0.06] cursor-pointer"
                aria-label="Close participants"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {/* Local User */}
              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-[#181821] border border-white/[0.06]">
                <Avatar
                  user={currentUser}
                  size="sm"
                  isSpeaking={!!speakingUsers.get(currentUser.id)}
                  showStatus
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-[#f4f2ed] truncate">
                    {currentUser.displayName} <span className="text-[#e8b84b]">(You)</span>
                  </p>
                  <p className="text-[10px] font-mono text-[#656370]">Host</p>
                </div>
                <div className="flex items-center gap-1">
                  {!isMicOn && <MicOff className="h-3 w-3 text-[#e5484d]" />}
                  {isCameraOn && <Video className="h-3 w-3 text-[#30a46c]" />}
                  {isScreenSharing && <Monitor className="h-3 w-3 text-[#e8b84b]" />}
                </div>
              </div>

              {/* Remote Participants */}
              {participants.map((p) => {
                const isSpeaking = !!speakingUsers.get(p.userId);
                return (
                  <div
                    key={p.userId}
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/[0.04] transition-colors"
                  >
                    <Avatar
                      user={p.user}
                      size="sm"
                      isSpeaking={isSpeaking}
                      showStatus
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#f4f2ed] truncate">
                        {p.user.displayName}
                      </p>
                      <p className="text-[10px] font-mono text-[#656370]">
                        {p.role === 'host' ? 'Host' : 'Guest'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {p.role === 'host' && <Crown className="h-3 w-3 text-[#e8b84b]" />}
                      {!p.isMicOn && <MicOff className="h-3 w-3 text-[#656370]" />}
                      {p.isCameraOn && <Video className="h-3 w-3 text-[#30a46c]" />}
                      {p.isScreenSharing && <Monitor className="h-3 w-3 text-[#e8b84b]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* ── Center Stage: Main Activity Area ───────────────────────── */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#0b0b0f] relative overflow-hidden">
          {/* Mobile Activity Switcher */}
          <div className="sm:hidden flex items-center gap-1 px-3 py-2 bg-[#121218] border-b border-white/[0.08] overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'hangout', label: 'Lounge', Icon: Headphones },
                { id: 'watch-together', label: 'Watch', Icon: Tv2 },
                { id: 'games', label: 'Arcade', Icon: Gamepad2 },
                { id: 'whiteboard', label: 'Canvas', Icon: Palette },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = id === 'hangout' ? (room.activity === 'hangout' || room.activity === 'screen-share') : room.activity === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSwitchActivity(id)}
                  className={cn(
                    'px-3 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-medium whitespace-nowrap cursor-pointer',
                    active ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold' : 'text-[#9e9ca8] bg-[#181821]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              );
            })}
          </div>

          {(room.activity === 'hangout' || room.activity === 'screen-share') && (
            <TheatreLounge
              roomCode={roomCode}
              roomName={room.name}
              participants={participants}
              currentUser={currentUser}
              localStream={localStream}
              remoteStreams={remoteStreams}
              localScreenStream={localScreenStream}
              isMicOn={isMicOn}
              isCameraOn={isCameraOn}
              isScreenSharing={isScreenSharing}
              speakingUsers={speakingUsers}
              mediaState={room.mediaState}
              onSwitchActivity={handleSwitchActivity}
              onStartScreenShare={handleToggleScreenShare}
              onStopScreenShare={handleToggleScreenShare}
            />
          )}

          {/* Camera / Mic Permission Error Banner */}
          {mediaError && (
            <div className="flex-shrink-0 px-4 py-2 bg-[#e5484d]/15 border-b border-[#e5484d]/30 flex items-center justify-between gap-3 text-xs text-[#f4f2ed] z-20">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="h-4 w-4 text-[#e5484d] flex-shrink-0" />
                <span className="truncate">{mediaError.message}</span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={mediaError.kind === 'camera' ? handleToggleCamera : handleToggleMic}
                  className="px-2.5 py-1 rounded bg-[#e8b84b] text-[#0b0b0f] font-semibold text-[11px] cursor-pointer"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setMediaError(null)}
                  className="p-1 text-[#9e9ca8] hover:text-white cursor-pointer"
                  aria-label="Dismiss media error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {room.activity === 'watch-together' && (
            <div className="flex-1 flex flex-col min-h-0">
              <ParticipantFilmstrip
                participants={participants}
                currentUser={currentUser}
                isLocalHost={isHost}
                localStream={localStream}
                remoteStreams={remoteStreams}
                isMicOn={isMicOn}
                isCameraOn={isCameraOn}
                isScreenSharing={isScreenSharing}
                speakingUsers={speakingUsers}
              />
              <div className="flex-1 min-h-0">
                <WatchTogether
                  key={room.mediaState?.url || 'empty'}
                  roomCode={roomCode}
                  initialMediaState={room.mediaState}
                  isHost={isHost}
                  participantCount={participants.length + 1}
                  onAddToQueue={handleAddToQueue}
                  onBrowseDiscover={() => navigate('/discover')}
                />
              </div>
            </div>
          )}

          {room.activity === 'games' && (
            <ArcadeGame
              roomCode={roomCode}
              currentUser={currentUser}
            />
          )}

          {room.activity === 'whiteboard' && (
            <Whiteboard
              roomCode={roomCode}
            />
          )}

          {/* Floating Emoji Layer */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
            {floatingReactions.map((r) => (
              <div
                key={r.id}
                style={{ left: `${r.x}%` }}
                className="absolute bottom-10 text-3xl animate-bounce transition-all duration-1000 transform -translate-y-48 opacity-90 select-none"
              >
                {r.emoji}
              </div>
            ))}
          </div>

          {/* ── Bottom Control Bar ───────────────────────────────────── */}
          <div className="flex-shrink-0 py-2 bg-[#121218] border-t border-white/[0.08] px-4 flex items-center justify-center gap-2 sm:gap-3 z-20">
            <button
              type="button"
              onClick={handleToggleMic}
              title={isMicOn ? 'Mute Microphone' : 'Unmute Microphone'}
              className={cn(
                'flex items-center gap-2 px-3.5 py-2 rounded-lg transition-colors text-xs font-medium cursor-pointer border',
                isMicOn
                  ? 'bg-[#30a46c]/15 text-[#5bb98c] border-[#30a46c]/30 hover:bg-[#30a46c]/25'
                  : 'bg-[#e5484d]/15 text-[#ff8589] border-[#e5484d]/30 hover:bg-[#e5484d]/25'
              )}
            >
              {isMicOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              <span className="hidden sm:inline">{isMicOn ? 'Mic On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleCamera}
              title={isCameraOn ? 'Turn Off Camera' : 'Turn On Camera'}
              className={cn(
                'flex items-center gap-2 px-3.5 py-2 rounded-lg transition-colors text-xs font-medium cursor-pointer border',
                isCameraOn
                  ? 'bg-[#30a46c]/15 text-[#5bb98c] border-[#30a46c]/30 hover:bg-[#30a46c]/25'
                  : 'bg-[#181821] text-[#9e9ca8] border-white/[0.08] hover:text-[#f4f2ed]'
              )}
            >
              {isCameraOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
              <span className="hidden sm:inline">{isCameraOn ? 'Cam On' : 'Camera'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleScreenShare}
              title={isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}
              className={cn(
                'flex items-center gap-2 px-3.5 py-2 rounded-lg transition-colors text-xs font-medium cursor-pointer border',
                isScreenSharing
                  ? 'bg-[#e8b84b] text-[#0b0b0f] border-[#e8b84b] font-semibold'
                  : 'bg-[#181821] text-[#9e9ca8] border-white/[0.08] hover:text-[#f4f2ed]'
              )}
            >
              {isScreenSharing ? <MonitorOff className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
              <span className="hidden sm:inline">{isScreenSharing ? 'Stop Share' : 'Screen'}</span>
            </button>

            <div className="h-6 w-px bg-white/[0.08] mx-1" />

            <button
              type="button"
              onClick={handleLeave}
              title="Leave Room"
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#181821] hover:bg-[#20202c] border border-white/10 text-[#f4f2ed] font-medium text-xs transition-colors cursor-pointer"
            >
              <PhoneOff className="h-4 w-4 text-[#e5484d]" />
              <span>Leave</span>
            </button>

            {isHost && (
              <button
                type="button"
                onClick={() => {
                  setEndRoomError(null);
                  setIsEndModalOpen(true);
                }}
                title="End Room for Everyone"
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#e5484d] hover:bg-[#f05a5f] text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                <Power className="h-4 w-4" />
                <span className="hidden sm:inline">End Room</span>
              </button>
            )}
          </div>
        </main>

        {/* ── Right Dock: Tabbed Chat & Shared Queue ─────────────────── */}
        {showChat && (
          <aside className="w-80 flex-shrink-0 flex flex-col bg-[#121218] border-l border-white/[0.08] max-lg:fixed max-lg:inset-y-14 max-lg:right-0 max-lg:z-30 max-lg:shadow-2xl max-sm:w-full">
            <div className="px-3 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#0b0b0f] p-0.5 rounded-lg border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setRightTab('chat')}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors',
                    rightTab === 'chat'
                      ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold'
                      : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
                  )}
                >
                  <MessageSquare className="h-3 w-3" />
                  Chat
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('queue')}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors',
                    rightTab === 'queue'
                      ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold'
                      : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
                  )}
                >
                  <ListMusic className="h-3 w-3" />
                  Queue ({mediaQueue.length})
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-[#30a46c] flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#30a46c]" /> Live
                </span>
                <button
                  type="button"
                  onClick={() => setShowChat(false)}
                  className="lg:hidden p-1 rounded-md text-[#9e9ca8] hover:text-[#f4f2ed] hover:bg-white/[0.06] cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {rightTab === 'chat' ? (
              <>
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {messages.length === 0 ? (
                    <div className="text-center py-12 text-[#656370] text-xs">
                      No messages yet. Say hello to the room.
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isOwn = msg.senderId === currentUser.id;
                      const isSystem = msg.type === 'system';

                      if (isSystem) {
                        return (
                          <div key={msg.id} className="text-center my-2">
                            <span className="px-2.5 py-0.5 rounded bg-[#181821] border border-white/[0.06] text-[10px] font-mono text-[#9e9ca8]">
                              {msg.content}
                            </span>
                          </div>
                        );
                      }

                      const timeStr = new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      return (
                        <div
                          key={msg.id}
                          className={cn('flex gap-2 text-xs', isOwn && 'flex-row-reverse')}
                        >
                          {!isOwn && <Avatar user={msg.sender} size="xs" className="mt-0.5" />}
                          <div className={cn('max-w-[78%] flex flex-col', isOwn && 'items-end')}>
                            <div className="flex items-center gap-1.5 px-1 mb-0.5">
                              {!isOwn && (
                                <span className="text-[10px] font-medium text-[#9e9ca8]">
                                  {msg.sender.displayName}
                                </span>
                              )}
                              <span className="text-[9px] font-mono text-[#656370]">{timeStr}</span>
                            </div>
                            <div
                              className={cn(
                                'px-3 py-2 rounded-lg leading-relaxed break-words',
                                isOwn
                                  ? 'bg-[#e8b84b] text-[#0b0b0f] font-medium'
                                  : 'bg-[#181821] text-[#f4f2ed] border border-white/[0.08]'
                              )}
                            >
                              {msg.content}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Emoji Reactions Bar */}
                <div className="px-3 py-1.5 bg-[#0b0b0f] border-t border-white/[0.08] flex items-center justify-around">
                  {['❤️', '🔥', '👏', '😂', '🚀', '🍿', '🎮'].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleSendReaction(emoji)}
                      className="hover:scale-125 transition-transform text-sm p-1 cursor-pointer"
                      title={`React ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                {/* Chat Input */}
                <div className="p-3 bg-[#121218] border-t border-white/[0.08]">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      placeholder="Send message to room..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      maxLength={400}
                      className="flex-1 bg-[#0b0b0f] border border-white/10 focus:border-[#e8b84b]/70 focus:ring-1 focus:ring-[#e8b84b]/70 rounded-lg px-3 py-2 text-xs text-[#f4f2ed] placeholder-[#656370] focus:outline-none transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim()}
                      className="h-8 w-8 rounded-lg bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </>
            ) : (
              /* ── Shared Media Queue Panel ────────────────────────────── */
              <div className="flex-1 flex flex-col min-h-0">
                <div className="p-3 border-b border-white/[0.08]">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!queueUrlInput.trim()) return;
                      handleAddToQueue(queueUrlInput);
                      setQueueUrlInput('');
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      placeholder="Paste URL to add to queue…"
                      value={queueUrlInput}
                      onChange={(e) => setQueueUrlInput(e.target.value)}
                      className="flex-1 bg-[#0b0b0f] border border-white/10 focus:border-[#e8b84b]/70 rounded-lg px-3 py-1.5 text-xs text-[#f4f2ed] placeholder-[#656370] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!queueUrlInput.trim()}
                      className="px-2.5 py-1.5 rounded-lg bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Add
                    </button>
                  </form>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {mediaQueue.length === 0 ? (
                    <div className="text-center py-12 px-4 space-y-2">
                      <ListMusic className="h-7 w-7 text-[#656370] mx-auto" />
                      <p className="text-xs font-medium text-[#f4f2ed]">Queue is empty</p>
                      <p className="text-[11px] text-[#656370]">
                        Add YouTube, Vimeo, Twitch, or MP4 links above to build a shared playlist.
                      </p>
                    </div>
                  ) : (
                    mediaQueue.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2.5 p-2 rounded-lg bg-[#181821] border border-white/[0.08] group"
                      >
                        <div className="h-10 w-16 rounded bg-[#0b0b0f] overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {item.thumbnail ? (
                            <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <Tv2 className="h-4 w-4 text-[#656370]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-[#f4f2ed] truncate">{item.title}</p>
                          <p className="text-[10px] font-mono text-[#656370] truncate">
                            {item.platform.toUpperCase()} · {item.addedBy}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePlayQueueItem(item)}
                            title="Play now"
                            className="p-1.5 rounded bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] cursor-pointer"
                          >
                            <Play className="h-3 w-3 fill-current" />
                          </button>
                          {(isHost || item.addedBy === currentUser.displayName) && (
                            <button
                              type="button"
                              onClick={() => handleRemoveQueueItem(item.id)}
                              title="Remove from queue"
                              className="p-1.5 rounded text-[#656370] hover:text-[#e5484d] hover:bg-white/[0.05] cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* ── Host-Only End Room Confirmation Modal ──────────────────────── */}
      <Modal
        isOpen={isEndModalOpen}
        onClose={() => !endingRoom && setIsEndModalOpen(false)}
        title="End Room for Everyone?"
        description="This action cannot be undone."
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-[#e5484d]/10 border border-[#e5484d]/30 text-xs text-[#f4f2ed]">
            <AlertTriangle className="h-4 w-4 text-[#e5484d] flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Ending <strong className="text-[#e8b84b]">{room.name}</strong> will immediately disconnect all participants, close playback, and prevent anyone from rejoining this code.
            </p>
          </div>

          {endRoomError && (
            <p className="text-xs text-[#e5484d]">{endRoomError}</p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <Button
              variant="secondary"
              size="md"
              className="flex-1"
              disabled={endingRoom}
              onClick={() => setIsEndModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="md"
              className="flex-1"
              isLoading={endingRoom}
              onClick={handleEndRoomConfirm}
              leftIcon={<Power className="h-3.5 w-3.5" />}
            >
              End Room
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
