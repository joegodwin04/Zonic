// JoinRoomModal — validate room code via API and optionally load discovered media
import { useState, useEffect } from 'react';
import { Hash, Users, ArrowRight, Loader2, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { fetchRoom, fetchRooms } from '../../lib/api';
import { PlatformBadge, type SupportedPlatform } from '../discovery/PlatformBadge';
import type { Room } from '../../types';
import type { DiscoveredVideoItem } from '../discovery/VideoCard';

interface JoinRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoin?: (code: string) => void;
  video?: DiscoveredVideoItem | null;
}

export function JoinRoomModal({ isOpen, onClose, onJoin, video }: JoinRoomModalProps) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCode('');
    setError('');
    setIsLoading(false);
    setLoadingRooms(true);
    fetchRooms()
      .then((data) => setRooms(data || []))
      .catch(() => setRooms([]))
      .finally(() => setLoadingRooms(false));
  }, [isOpen]);

  const handleClose = () => {
    setCode('');
    setError('');
    setIsLoading(false);
    onClose();
  };

  const navigateToRoom = (roomCode: string) => {
    if (video) {
      const params = new URLSearchParams({
        url: video.url,
        title: video.title,
        activity: 'watch-together',
      });
      handleClose();
      navigate(`/room/${roomCode}?${params.toString()}`);
      return;
    }
    if (onJoin) {
      onJoin(roomCode);
      handleClose();
      return;
    }
    handleClose();
    navigate(`/room/${roomCode}`);
  };

  const validateAndJoin = async (rawCode: string) => {
    const trimmed = rawCode.trim().toUpperCase();
    if (!trimmed) {
      setError('Please enter a room code');
      return;
    }
    const normalized = trimmed.startsWith('ZON-') ? trimmed : `ZON-${trimmed.replace(/^ZON-?/, '')}`;
    if (!/^ZON-[A-Z0-9]{4,8}$/.test(normalized)) {
      setError('Invalid code format. Try: ZON-XXXX');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      const room = await fetchRoom(normalized);
      if (!room) {
        setError(`Room "${normalized}" was not found or has ended.`);
        return;
      }
      if (room.isLocked) {
        setError('This room is locked by the host.');
        return;
      }
      if (room.participants.length >= room.maxParticipants) {
        setError('This room is currently full.');
        return;
      }
      navigateToRoom(room.code);
    } catch {
      setError('Unable to verify room. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={video ? 'Join Existing Room' : 'Join a Room'}
      description={
        video
          ? 'Enter a room code or pick an active room to watch this video together.'
          : 'Enter the room code shared by your friend.'
      }
      size="md"
    >
      <div className="space-y-4">
        {video && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0b0b0f] border border-white/[0.08]">
            <img
              src={video.thumbnail}
              alt={video.title}
              className="h-12 w-20 object-cover rounded flex-shrink-0 bg-black"
              onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
            />
            <div className="flex-1 min-w-0">
              <PlatformBadge platform={video.platform as SupportedPlatform} className="mb-1 scale-90 origin-left" />
              <p className="text-xs font-medium text-[#f4f2ed] line-clamp-1">{video.title}</p>
              <p className="text-[11px] text-[#9e9ca8] truncate">{video.channel}</p>
            </div>
          </div>
        )}

        <Input
          label="Room Code"
          placeholder="ZON-XXXX"
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
          error={error}
          leftElement={<Hash className="h-4 w-4" />}
          maxLength={12}
          onKeyDown={(e) => { if (e.key === 'Enter') validateAndJoin(code); }}
        />

        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => validateAndJoin(code)}
          isLoading={isLoading}
        >
          {video ? 'Validate & Load Into Room' : 'Join Room'}
        </Button>

        {/* Accessible active rooms */}
        <div className="pt-3 border-t border-white/[0.08]">
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#656370] mb-2">
            Active Public Rooms
          </p>
          {loadingRooms ? (
            <div className="flex items-center justify-center py-4 text-[#9e9ca8] text-xs gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#e8b84b]" />
              Loading rooms…
            </div>
          ) : rooms.length > 0 ? (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {rooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  disabled={isLoading || room.isLocked || room.participants.length >= room.maxParticipants}
                  onClick={() => validateAndJoin(room.code)}
                  className="w-full flex items-center justify-between p-2.5 rounded-lg bg-[#181821] hover:bg-[#20202c] border border-white/[0.08] hover:border-white/20 transition-colors text-left cursor-pointer group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#f4f2ed] truncate flex items-center gap-1.5">
                      {room.isLocked && <Lock className="h-3 w-3 text-[#e8b84b] flex-shrink-0" />}
                      <span className="truncate">{room.name}</span>
                    </p>
                    <p className="text-[11px] font-mono text-[#656370] flex items-center gap-2 mt-0.5">
                      <span className="text-[#e8b84b]">{room.code}</span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" /> {room.participants.length}/{room.maxParticipants}
                      </span>
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#656370] group-hover:text-[#e8b84b] flex-shrink-0" />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#656370] py-3 text-center bg-[#181821] rounded-lg border border-white/[0.06]">
              No active public rooms right now.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
