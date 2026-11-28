import { useState, useRef, useEffect } from 'react';
import {
  Monitor, MonitorOff, Maximize2, Minimize2, Gamepad2, Volume2, Crown,
  Mic, MicOff, Sparkles, Film, Eye, EyeOff, Radio
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { extractYouTubeId } from './WatchTogether';
import type { RoomParticipant, User, RoomActivity, MediaState } from '../../types';
import { cn } from '../../lib/cn';

interface TheatreLoungeProps {
  roomCode: string;
  roomName: string;
  participants: RoomParticipant[];
  currentUser: User;
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  localScreenStream: MediaStream | null;
  isMicOn: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  speakingUsers: Map<string, boolean>;
  mediaState?: MediaState;
  onSwitchActivity: (activity: RoomActivity) => void;
  onStartScreenShare: () => void;
  onStopScreenShare: () => void;
}

export function TheatreLounge({
  roomCode,
  roomName,
  participants,
  currentUser,
  localStream,
  remoteStreams,
  localScreenStream,
  isMicOn,
  isCameraOn,
  isScreenSharing,
  speakingUsers,
  mediaState,
  onSwitchActivity,
  onStartScreenShare,
  onStopScreenShare,
}: TheatreLoungeProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMiniPreview, setShowMiniPreview] = useState(false);

  const cinemaScreenRef = useRef<HTMLDivElement>(null);
  const remoteScreenVideoRef = useRef<HTMLVideoElement>(null);
  const localMiniPreviewRef = useRef<HTMLVideoElement>(null);
  const localCamRef = useRef<HTMLVideoElement>(null);

  // Identify remote screen sharer (if any)
  const remoteScreenSharer = participants.find((p) => p.isScreenSharing);

  // Stream for remote screen sharing
  const remoteScreenStream = remoteScreenSharer?.socketId
    ? remoteStreams.get(remoteScreenSharer.socketId)
    : null;

  // Bind remote screen share video
  useEffect(() => {
    if (remoteScreenVideoRef.current && remoteScreenStream) {
      remoteScreenVideoRef.current.srcObject = remoteScreenStream;
      remoteScreenVideoRef.current.play().catch(() => {});
    }
  }, [remoteScreenStream, remoteScreenSharer]);

  // Bind local mini preview if toggled
  useEffect(() => {
    if (localMiniPreviewRef.current && localScreenStream && showMiniPreview) {
      localMiniPreviewRef.current.srcObject = localScreenStream;
      localMiniPreviewRef.current.play().catch(() => {});
    }
  }, [localScreenStream, showMiniPreview]);

  // Bind local webcam for sofa tile
  useEffect(() => {
    if (localCamRef.current && localStream && isCameraOn) {
      localCamRef.current.srcObject = localStream;
    }
  }, [localStream, isCameraOn]);

  const toggleFullscreen = () => {
    if (!cinemaScreenRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    } else {
      cinemaScreenRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Is anyone currently speaking?
  const isAnySpeaking = Array.from(speakingUsers.values()).some((s) => s);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#100326] relative overflow-hidden select-none">
      {/* ── Atmospheric Theatre Lighting & Wall Diffusers ───────────── */}
      <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-[#250359]/60 via-[#1b033d]/30 to-transparent pointer-events-none" />
      <div className="absolute top-2 left-1/4 w-48 h-32 bg-violet-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-2 right-1/4 w-48 h-32 bg-cyan-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[repeating-linear-gradient(90deg,#fff,#fff_4px,transparent_4px,transparent_32px)]" />

      {/* ── Main Cinema Viewing Arena ─────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-between p-4 md:p-6 min-h-0 relative z-10">

        {/* ── Cinema Screen Container with Tower Speakers ──────────────── */}
        <div className="w-full flex-1 max-w-5xl flex items-center justify-center gap-3 md:gap-5 min-h-0 my-auto">

          {/* Left Tower Speaker */}
          <div className="hidden sm:flex flex-col items-center justify-between w-10 md:w-12 h-64 md:h-80 rounded-2xl bg-gradient-to-b from-[#1b0538] via-[#14032a] to-[#0b0b0f] border border-white/[0.08] p-2 shadow-2xl relative overflow-hidden flex-shrink-0">
            <div className="w-6 h-6 rounded-full bg-[#0a0117] border-2 border-white/[0.08] flex items-center justify-center">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-400/80 animate-pulse" />
            </div>

            <div className="w-8 h-8 rounded-full bg-[#0d011f] border border-violet-600/50 flex items-center justify-center relative">
              <div
                className={cn(
                  'w-5 h-5 rounded-full bg-[#e8b84b]/40 transition-transform duration-100',
                  isAnySpeaking ? 'scale-125 bg-[#e8b84b] shadow-[0_0_12px_#e8b84b]' : 'scale-90'
                )}
              />
            </div>

            <div className="w-9 h-9 rounded-full bg-[#090014] border-2 border-white/[0.08] flex items-center justify-center">
              <div
                className={cn(
                  'w-6 h-6 rounded-full bg-violet-600/40 transition-all duration-150',
                  isAnySpeaking ? 'scale-115 bg-violet-500 shadow-[0_0_15px_#a855f7]' : 'scale-95'
                )}
              />
            </div>

            {/* Dynamic VU Meter */}
            <div className="w-full h-14 bg-black/60 rounded-lg p-1 flex items-end justify-center gap-0.5">
              {[0.4, 0.7, 1.0, 0.8, 0.5].map((factor, i) => (
                <div
                  key={i}
                  style={{
                    height: isAnySpeaking ? `${Math.min(100, factor * 90 + Math.random() * 20)}%` : '15%',
                  }}
                  className={cn(
                    'w-1 rounded-sm transition-all duration-100',
                    i > 2 ? 'bg-[#e8b84b]' : 'bg-cyan-400'
                  )}
                />
              ))}
            </div>
          </div>

          {/* Central Cinema Screen */}
          <div
            ref={cinemaScreenRef}
            className={cn(
              'flex-1 h-full max-h-[500px] rounded-3xl bg-black border-4 border-white/[0.08] flex flex-col overflow-hidden relative group transition-all duration-300',
              (isScreenSharing || remoteScreenSharer)
                ? 'shadow-[0_0_60px_rgba(0,240,255,0.25)] border-cyan-500/80'
                : 'shadow-[0_0_50px_rgba(112,0,255,0.35)]'
            )}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent pointer-events-none z-20" />

            {/* ── CASE 1: LOCAL USER IS SHARING SCREEN (NO INFINITE MIRROR) ── */}
            {isScreenSharing ? (
              <div className="w-full h-full relative flex flex-col items-center justify-center p-6 bg-gradient-to-b from-[#0b021c] via-[#120329] to-[#080114] text-center overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,240,255,0.08),transparent_70%)] pointer-events-none" />

                {/* Top status bar */}
                <div className="absolute top-0 inset-x-0 px-4 py-2.5 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between z-20">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
                    </span>
                    <span className="text-xs font-bold font-display text-cyan-300 uppercase tracking-wider">
                      You are presenting to room
                    </span>
                  </div>

                  <button
                    onClick={() => setShowMiniPreview(!showMiniPreview)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-violet-900 border border-white/[0.08] text-xs text-[#9e9ca8] hover:text-white transition-all cursor-pointer"
                  >
                    {showMiniPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span>{showMiniPreview ? 'Hide Mini Preview' : 'Show Mini Preview'}</span>
                  </button>
                </div>

                {/* Main Presenter Console */}
                <div className="relative z-10 flex flex-col items-center max-w-lg space-y-4">
                  <div className="relative">
                    <div className="w-20 h-20 rounded-3xl bg-cyan-950/40 border-2 border-cyan-500/50 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                      <Radio className="h-10 w-10 text-cyan-400 animate-pulse" />
                    </div>
                    <span className="absolute -top-1 -right-1 px-2 py-0.5 rounded-full bg-cyan-400 text-black font-display font-black text-[9px] uppercase tracking-wider">
                      ON AIR
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl md:text-2xl font-black text-white font-display tracking-wide">
                      SCREEN SHARING ACTIVE
                    </h3>
                    <p className="text-xs md:text-sm text-slate-300 mt-1.5 font-sans leading-relaxed">
                      Your display stream is broadcasting live to all room participants.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#1b053d]/80 border border-white/[0.08] text-left max-w-md">
                    <p className="text-[11px] text-[#9e9ca8] font-sans leading-relaxed">
                      💡 <strong>Infinite Mirror Prevention:</strong> Sharing your entire desktop while viewing the room displays this presenter console to avoid recursive self-capture. To show slides or apps while viewing the room, choose an Application Window or Chrome Tab in the browser picker.
                    </p>
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      onClick={onStopScreenShare}
                      className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-display font-bold text-xs flex items-center gap-2 shadow-lg shadow-rose-600/30 transition-all cursor-pointer hover:scale-105"
                    >
                      <MonitorOff className="h-4 w-4" />
                      Stop Sharing Screen
                    </button>
                  </div>
                </div>

                {/* Optional Mini Preview (Muted to prevent any audio feedback) */}
                {showMiniPreview && localScreenStream && (
                  <div className="absolute bottom-3 right-3 w-48 md:w-56 aspect-video rounded-xl bg-black border-2 border-cyan-500/60 overflow-hidden shadow-2xl z-30">
                    <div className="absolute top-1 left-2 text-[9px] font-display font-bold text-cyan-300 bg-black/60 px-1.5 py-0.5 rounded">
                      Local Preview (Muted)
                    </div>
                    <video
                      ref={localMiniPreviewRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
              </div>
            ) : remoteScreenSharer && remoteScreenStream ? (
              /* ── CASE 2: REMOTE PARTICIPANT IS SHARING SCREEN ───────── */
              <div className="w-full h-full relative flex flex-col bg-black">
                <div className="absolute top-0 inset-x-0 px-4 py-2 bg-gradient-to-b from-black/90 via-black/60 to-transparent flex items-center justify-between z-20">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-cyan-500 text-black font-display font-black text-[10px] tracking-wider uppercase animate-pulse">
                      LIVE SCREEN
                    </span>
                    <span className="text-xs font-bold text-white font-display truncate">
                      {remoteScreenSharer.user.displayName} is sharing
                    </span>
                  </div>

                  <button
                    onClick={toggleFullscreen}
                    className="p-1.5 rounded-lg bg-black/60 hover:bg-black/90 text-white transition-colors cursor-pointer"
                    title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                  >
                    {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </button>
                </div>

                <video
                  ref={remoteScreenVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              </div>
            ) : mediaState && mediaState.url ? (
              /* ── CASE 3: ACTIVE SYNCHRONIZED MEDIA VIEW ─────────────── */
              <div className="w-full h-full relative flex flex-col bg-black">
                <div className="absolute top-0 inset-x-0 px-4 py-2 bg-gradient-to-b from-black/90 via-black/60 to-transparent flex items-center justify-between z-20">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#e8b84b] text-[#0b0b0f] font-display font-black text-[10px] tracking-wider uppercase">
                      CINEMA MODE
                    </span>
                    <span className="text-xs font-bold text-white font-display truncate max-w-sm">
                      {mediaState.title || 'Now Playing'}
                    </span>
                  </div>
                  <button
                    onClick={() => onSwitchActivity('watch-together')}
                    className="px-3 py-1 rounded-lg bg-violet-900/80 hover:bg-violet-800 text-xs text-[#e8b84b] font-display font-bold transition-all cursor-pointer"
                  >
                    Full Controls
                  </button>
                </div>
                {extractYouTubeId(mediaState.url) ? (
                  <iframe
                    title="Theatre Cinema YouTube"
                    src={`https://www.youtube.com/embed/${extractYouTubeId(mediaState.url)}?autoplay=1&enablejsapi=1`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={mediaState.url}
                    autoPlay
                    controls
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            ) : (
              /* ── CASE 4: AMBIENT THEATRE STANDBY MARQUEE ────────────── */
              <div className="w-full h-full relative flex flex-col items-center justify-center p-6 bg-gradient-to-b from-[#180436] via-[#0d011f] to-black overflow-hidden">
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0)_50%,rgba(0,0,0,0.35)_50%)] bg-[length:100%_4px] pointer-events-none opacity-40" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-violet-700/20 rounded-full blur-3xl pointer-events-none" />

                <div className="relative flex flex-col items-center text-center max-w-lg z-10 space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] shadow-lg shadow-violet-900/40">
                    <Sparkles className="h-3.5 w-3.5 text-[#e8b84b] animate-spin" />
                    <span className="text-[11px] font-display font-bold uppercase tracking-widest text-[#e8b84b]">
                      ZONIC VIRTUAL THEATRE
                    </span>
                  </div>

                  <h2 className="text-2xl md:text-3xl font-black text-white font-display tracking-wide drop-shadow-md">
                    {roomName}
                  </h2>

                  <p className="text-xs md:text-sm text-violet-200/90 font-sans leading-relaxed">
                    Kick back on the couch with your friends. Pick media to stream in sync, broadcast your screen, or play arcade games.
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      onClick={() => onSwitchActivity('watch-together')}
                      className="px-4 py-2.5 rounded-xl bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] font-display font-bold text-xs flex items-center gap-2 shadow-lg shadow-[#e8b84b]/25 transition-all hover:scale-105 cursor-pointer"
                    >
                      <Film className="h-4 w-4" />
                      Turn On Cinema Screen
                    </button>

                    <button
                      onClick={onStartScreenShare}
                      className="px-4 py-2.5 rounded-xl bg-[#280857] hover:bg-[#360b73] text-cyan-300 border border-cyan-500/40 font-display font-bold text-xs flex items-center gap-2 shadow-md transition-all hover:scale-105 cursor-pointer"
                    >
                      <Monitor className="h-4 w-4 text-cyan-400" />
                      Share Screen to Theatre
                    </button>

                    <button
                      onClick={() => onSwitchActivity('games')}
                      className="px-4 py-2.5 rounded-xl bg-[#23064d] hover:bg-[#32086e] text-purple-200 border border-white/[0.08] font-display font-bold text-xs flex items-center gap-2 transition-all hover:scale-105 cursor-pointer"
                    >
                      <Gamepad2 className="h-4 w-4 text-[#e8b84b]" />
                      Retro Pong Duel
                    </button>
                  </div>
                </div>

                <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-[11px] text-[#9e9ca8]/80 font-display">
                  <span>ROOM CODE: <strong className="text-white">{roomCode}</strong></span>
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="h-3 w-3 text-emerald-400" /> Stereo Dolby Ambience
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right Tower Speaker */}
          <div className="hidden sm:flex flex-col items-center justify-between w-10 md:w-12 h-64 md:h-80 rounded-2xl bg-gradient-to-b from-[#1b0538] via-[#14032a] to-[#0b0b0f] border border-white/[0.08] p-2 shadow-2xl relative overflow-hidden flex-shrink-0">
            <div className="w-6 h-6 rounded-full bg-[#0a0117] border-2 border-white/[0.08] flex items-center justify-center">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-400/80 animate-pulse" />
            </div>

            <div className="w-8 h-8 rounded-full bg-[#0d011f] border border-violet-600/50 flex items-center justify-center relative">
              <div
                className={cn(
                  'w-5 h-5 rounded-full bg-[#e8b84b]/40 transition-transform duration-100',
                  isAnySpeaking ? 'scale-125 bg-[#e8b84b] shadow-[0_0_12px_#e8b84b]' : 'scale-90'
                )}
              />
            </div>

            <div className="w-9 h-9 rounded-full bg-[#090014] border-2 border-white/[0.08] flex items-center justify-center">
              <div
                className={cn(
                  'w-6 h-6 rounded-full bg-violet-600/40 transition-all duration-150',
                  isAnySpeaking ? 'scale-115 bg-violet-500 shadow-[0_0_15px_#a855f7]' : 'scale-95'
                )}
              />
            </div>

            <div className="w-full h-14 bg-black/60 rounded-lg p-1 flex items-end justify-center gap-0.5">
              {[0.5, 0.9, 0.7, 1.0, 0.4].map((factor, i) => (
                <div
                  key={i}
                  style={{
                    height: isAnySpeaking ? `${Math.min(100, factor * 85 + Math.random() * 25)}%` : '15%',
                  }}
                  className={cn(
                    'w-1 rounded-sm transition-all duration-100',
                    i > 2 ? 'bg-[#e8b84b]' : 'bg-cyan-400'
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Floor Light Reflection beneath Screen */}
        <div className="w-3/4 max-w-3xl h-3 bg-gradient-to-r from-transparent via-[#e8b84b]/20 to-transparent blur-md -my-1" />

        {/* ── COMFORTABLE VELVET THEATRE SOFA WITH SEATED PARTICIPANTS ── */}
        <div className="w-full max-w-4xl flex-shrink-0 pt-2 pb-1 relative">
          <div className="relative rounded-3xl bg-gradient-to-b from-[#2e045c] via-[#1d033b] to-[#14022b] border-2 border-white/[0.08] shadow-2xl p-3 md:p-4">
            <div className="absolute top-0 inset-x-6 h-0.5 bg-gradient-to-r from-violet-500/40 via-[#e8b84b]/40 to-violet-500/40 rounded-full" />

            <div className="flex items-center justify-center gap-4 md:gap-6 overflow-x-auto py-2 no-scrollbar">
              {/* Local User Seat (Always Muted locally to prevent echo!) */}
              <div className="flex flex-col items-center flex-shrink-0 group">
                <div className="relative">
                  {isCameraOn && localStream ? (
                    <div
                      className={cn(
                        'w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-black border-2 overflow-hidden shadow-xl transition-all duration-200',
                        speakingUsers.get(currentUser.id)
                          ? 'border-[#e8b84b] ring-4 ring-[#e8b84b] shadow-[0_0_24px_rgba(250,236,58,0.9)] animate-pulse'
                          : 'border-violet-600/70'
                      )}
                    >
                      <video
                        ref={localCamRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover -scale-x-100"
                      />
                    </div>
                  ) : (
                    <Avatar
                      user={currentUser}
                      size="xl"
                      isSpeaking={!!speakingUsers.get(currentUser.id)}
                      showStatus
                    />
                  )}

                  <span
                    className={cn(
                      'absolute -bottom-1.5 -right-1.5 p-1 rounded-full text-white text-[10px] shadow-md transition-colors',
                      isMicOn ? 'bg-emerald-600' : 'bg-rose-600'
                    )}
                  >
                    {isMicOn ? <Mic className="h-3 w-3" /> : <MicOff className="h-3 w-3" />}
                  </span>
                </div>

                <div className="mt-2 flex flex-col items-center">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#2a0759] border border-white/[0.08] text-xs font-display font-bold text-white flex items-center gap-1 shadow-sm">
                    <span>{currentUser.displayName}</span>
                    <span className="text-[#e8b84b] text-[10px]">(You)</span>
                  </span>
                </div>
              </div>

              {/* Remote Participants */}
              {participants.map((p) => {
                const stream = p.socketId ? remoteStreams.get(p.socketId) : null;
                const isSpeaking = !!speakingUsers.get(p.userId);
                // If this participant is screen sharing, the screen sharing video already plays their audio,
                // so mute the camera tile to avoid duplicate audio playback echo!
                const shouldMuteTile = p.isScreenSharing;

                return (
                  <div key={p.userId} className="flex flex-col items-center flex-shrink-0 group">
                    <div className="relative">
                      {p.isCameraOn && stream ? (
                        <div
                          className={cn(
                            'w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-black border-2 overflow-hidden shadow-xl transition-all duration-200',
                            isSpeaking
                              ? 'border-[#e8b84b] ring-4 ring-[#e8b84b] shadow-[0_0_24px_rgba(250,236,58,0.9)] animate-pulse'
                              : 'border-violet-600/70'
                          )}
                        >
                          <RemoteCamTile stream={stream} muted={shouldMuteTile} />
                        </div>
                      ) : (
                        <Avatar
                          user={p.user}
                          size="xl"
                          isSpeaking={isSpeaking}
                          showStatus
                        />
                      )}

                      <span
                        className={cn(
                          'absolute -bottom-1.5 -right-1.5 p-1 rounded-full text-white text-[10px] shadow-md transition-colors',
                          p.isMicOn ? 'bg-emerald-600' : 'bg-rose-600'
                        )}
                      >
                        {p.isMicOn ? <Mic className="h-3 w-3" /> : <MicOff className="h-3 w-3" />}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-col items-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#200547] border border-white/[0.08] text-xs font-display font-bold text-slate-200 flex items-center gap-1 shadow-sm truncate max-w-[110px]">
                        {p.role === 'host' && <Crown className="h-3 w-3 text-[#e8b84b]" />}
                        <span className="truncate">{p.user.displayName}</span>
                      </span>
                    </div>
                  </div>
                );
              })}

              {participants.length < 5 && (
                <div className="flex flex-col items-center flex-shrink-0 opacity-40 hover:opacity-80 transition-opacity">
                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl border-2 border-dashed border-violet-600/60 flex items-center justify-center bg-white/[0.04]">
                    <span className="text-2xl text-[#9e9ca8]">🛋️</span>
                  </div>
                  <span className="text-[11px] font-display text-[#9e9ca8] mt-2 font-medium">
                    Empty Seat
                  </span>
                </div>
              )}
            </div>

            <div className="absolute -left-3 top-2 bottom-2 w-4 rounded-l-2xl bg-gradient-to-r from-[#200342] to-[#2c0557] border-l-2 border-white/[0.08]" />
            <div className="absolute -right-3 top-2 bottom-2 w-4 rounded-r-2xl bg-gradient-to-l from-[#200342] to-[#2c0557] border-r-2 border-white/[0.08]" />
          </div>
        </div>

      </div>
    </div>
  );
}

function RemoteCamTile({ stream, muted = false }: { stream: MediaStream; muted?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={muted}
      className="w-full h-full object-cover"
    />
  );
}
