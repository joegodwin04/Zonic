import { useEffect, useRef } from 'react';
import { Mic, MicOff, Video, VideoOff, Crown, Monitor } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { cn } from '../../lib/cn';

interface TileUser {
  id: string;
  displayName: string;
  avatarUrl?: string;
  status?: 'online' | 'away' | 'offline';
}

interface ParticipantVideoTileProps {
  user: TileUser;
  stream?: MediaStream | null;
  isLocal?: boolean;
  isHost?: boolean;
  isMicOn: boolean;
  isCameraOn: boolean;
  isScreenSharing?: boolean;
  isSpeaking?: boolean;
  compact?: boolean;
  className?: string;
}

export function ParticipantVideoTile({
  user,
  stream,
  isLocal = false,
  isHost = false,
  isMicOn,
  isCameraOn,
  isScreenSharing = false,
  isSpeaking = false,
  compact = false,
  className,
}: ParticipantVideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  const hasLiveVideo =
    !!stream &&
    isCameraOn &&
    stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (stream && isCameraOn) {
      if (el.srcObject !== stream) {
        el.srcObject = stream;
      }
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [stream, isCameraOn, hasLiveVideo]);

  // Also bind audio-only remote stream so remote mic audio plays even when camera is off
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = audioRef.current;
    if (!el || isLocal) return;
    if (stream && !hasLiveVideo) {
      if (el.srcObject !== stream) el.srcObject = stream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [stream, hasLiveVideo, isLocal]);

  return (
    <div
      data-participant-tile="true"
      className={cn(
        'relative aspect-video rounded-lg bg-[#121218] border overflow-hidden flex items-center justify-center select-none transition-colors',
        isSpeaking ? 'border-[#e8b84b]' : 'border-white/[0.08]',
        className
      )}
    >
      {hasLiveVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={cn(
            'w-full h-full object-cover',
            isLocal && '-scale-x-100'
          )}
        />
      ) : (
        <>
          {!isLocal && stream && <audio ref={audioRef} autoPlay playsInline className="hidden" />}
          <div className="flex flex-col items-center justify-center gap-1.5 p-2">
            <Avatar
              user={user}
              size={compact ? 'md' : 'xl'}
              showStatus
              isSpeaking={isSpeaking}
            />
          </div>
        </>
      )}

      {/* Top-left Host / Screen Share indicator */}
      {(isHost || isScreenSharing) && (
        <div className="absolute top-2 left-2 flex items-center gap-1 pointer-events-none">
          {isHost && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 border border-white/10 text-[10px] font-mono text-[#e8b84b]">
              <Crown className="h-2.5 w-2.5" />
              {!compact && <span>Host</span>}
            </span>
          )}
          {isScreenSharing && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 border border-white/10 text-[10px] font-mono text-[#30a46c]">
              <Monitor className="h-2.5 w-2.5" />
            </span>
          )}
        </div>
      )}

      {/* Bottom Name + Mic/Cam Status Overlay */}
      <div className="absolute inset-x-0 bottom-0 px-2 py-1.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between gap-1.5 pointer-events-none">
        <span className="text-[11px] font-medium text-[#f4f2ed] truncate">
          {user.displayName}
          {isLocal ? ' (You)' : ''}
        </span>

        <div className="flex items-center gap-1 flex-shrink-0">
          <span
            className={cn(
              'p-1 rounded',
              isMicOn ? 'bg-[#30a46c]/80 text-white' : 'bg-[#e5484d]/80 text-white'
            )}
            title={isMicOn ? 'Mic on' : 'Muted'}
          >
            {isMicOn ? <Mic className="h-2.5 w-2.5" /> : <MicOff className="h-2.5 w-2.5" />}
          </span>
          <span
            className={cn(
              'p-1 rounded',
              isCameraOn ? 'bg-[#30a46c]/80 text-white' : 'bg-black/60 text-[#9e9ca8]'
            )}
            title={isCameraOn ? 'Camera on' : 'Camera off'}
          >
            {isCameraOn ? <Video className="h-2.5 w-2.5" /> : <VideoOff className="h-2.5 w-2.5" />}
          </span>
        </div>
      </div>
    </div>
  );
}
