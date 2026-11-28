import { useState, useEffect } from 'react';
import { Tv2, Plus, Users, ArrowRight, Loader2, Hash, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { CreateRoomModal } from '../room/CreateRoomModal';
import { fetchRooms, fetchRoom, createRoomApi } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { MOCK_ME } from '../../lib/mockData';
import type { Room, RoomActivity, RoomVisibility } from '../../types';
import type { DiscoveredVideoItem } from './VideoCard';
import { PlatformBadge } from './PlatformBadge';

interface AddToRoomModalProps {
  isOpen: boolean;
  video: DiscoveredVideoItem | null;
  onClose: () => void;
}

export function AddToRoomModal({ isOpen, video, onClose }: AddToRoomModalProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = user || MOCK_ME;

  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [validatingCode, setValidatingCode] = useState(false);

  useEffect(() => {
    if (!isOpen || !video) return;
    setShowCreateModal(false);
    setRoomCodeInput('');
    setJoinError('');
    setLoading(true);
    fetchRooms()
      .then((data) => setRooms(data))
      .catch(() => setRooms([]))
      .finally(() => setLoading(false));
  }, [isOpen, video]);

  if (!video || !isOpen) return null;

  const navigateWithMedia = (roomCode: string) => {
    const params = new URLSearchParams({
      url: video.url,
      title: video.title,
      activity: 'watch-together',
    });
    onClose();
    navigate(`/room/${roomCode}?${params.toString()}`);
  };

  const handleCreateRoom = async (data: {
    name: string;
    activity: RoomActivity;
    visibility: RoomVisibility;
    maxParticipants: number;
    description?: string;
  }) => {
    const room = await createRoomApi({ ...data, host: currentUser });
    const params = new URLSearchParams({
      url: video.url,
      title: video.title,
      activity: data.activity || 'watch-together',
    });
    setShowCreateModal(false);
    onClose();
    navigate(`/room/${room.code}?${params.toString()}`);
  };

  const handleValidateAndJoin = async (rawCode: string) => {
    const trimmed = rawCode.trim().toUpperCase();
    if (!trimmed) {
      setJoinError('Please enter a room code');
      return;
    }
    const normalized = trimmed.startsWith('ZON-') ? trimmed : `ZON-${trimmed.replace(/^ZON-?/, '')}`;
    if (!/^ZON-[A-Z0-9]{4,8}$/.test(normalized)) {
      setJoinError('Invalid code format. Try: ZON-XXXX');
      return;
    }

    setJoinError('');
    setValidatingCode(true);
    try {
      const room = await fetchRoom(normalized);
      if (!room) {
        setJoinError(`Room "${normalized}" was not found or has ended.`);
        return;
      }
      if (room.isLocked) {
        setJoinError('This room is locked by the host.');
        return;
      }
      if (room.participants.length >= room.maxParticipants) {
        setJoinError('This room is currently full.');
        return;
      }
      navigateWithMedia(room.code);
    } catch {
      setJoinError('Unable to verify room. Please try again.');
    } finally {
      setValidatingCode(false);
    }
  };

  if (showCreateModal) {
    return (
      <CreateRoomModal
        isOpen={true}
        onClose={() => setShowCreateModal(false)}
        onCreateRoom={handleCreateRoom}
        initialActivity="watch-together"
        initialName={`${video.title.slice(0, 40)}${video.title.length > 40 ? '…' : ''}`}
        initialDescription={`Watching ${video.title} (${video.channel})`}
      />
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Video to a Room"
      description="Create a new Watch Together room or validate an existing room to load this video."
      size="md"
    >
      <div className="space-y-5">
        {/* Selected video preview */}
        <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0b0b0f] border border-white/[0.08]">
          <img
            src={video.thumbnail}
            alt={video.title}
            className="h-14 w-24 object-cover rounded flex-shrink-0 bg-black"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
          <div className="flex-1 min-w-0">
            <PlatformBadge platform={video.platform} className="mb-1 scale-90 origin-left" />
            <p className="text-xs font-medium text-[#f4f2ed] line-clamp-1">{video.title}</p>
            <p className="text-[11px] text-[#9e9ca8] truncate">{video.channel}</p>
          </div>
        </div>

        {/* Option 1: Create new Watch Together room */}
        <div className="p-4 rounded-lg bg-[#181821] border border-[#e8b84b]/35 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#e8b84b]">
            <Tv2 className="h-4 w-4" />
            <span>Create New Watch Together Room</span>
          </div>
          <p className="text-[11px] text-[#9e9ca8]">
            Configure room name, public/private visibility, and participant limit.
          </p>
          <Button
            variant="primary"
            size="md"
            className="w-full"
            onClick={() => setShowCreateModal(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create Room &amp; Watch Together
          </Button>
        </div>

        {/* Option 2: Join by room code */}
        <div className="space-y-2.5">
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#656370]">
            Or Load Into Existing Room
          </p>
          <div className="flex gap-2 items-start">
            <div className="flex-1">
              <Input
                placeholder="Enter room code (ZON-XXXX)"
                value={roomCodeInput}
                onChange={(e) => { setRoomCodeInput(e.target.value.toUpperCase()); setJoinError(''); }}
                error={joinError}
                leftElement={<Hash className="h-4 w-4" />}
                maxLength={12}
                onKeyDown={(e) => { if (e.key === 'Enter') handleValidateAndJoin(roomCodeInput); }}
              />
            </div>
            <Button
              variant="secondary"
              size="md"
              onClick={() => handleValidateAndJoin(roomCodeInput)}
              isLoading={validatingCode}
            >
              Join
            </Button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-4 text-[#9e9ca8] text-xs gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#e8b84b]" />
              Loading active rooms…
            </div>
          ) : rooms.length > 0 ? (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1 pt-1">
              {rooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  disabled={validatingCode || room.isLocked || room.participants.length >= room.maxParticipants}
                  onClick={() => handleValidateAndJoin(room.code)}
                  className="w-full flex items-center justify-between p-3 rounded-lg bg-[#181821] hover:bg-[#20202c] border border-white/[0.08] hover:border-white/20 transition-colors text-left cursor-pointer group disabled:opacity-50 disabled:cursor-not-allowed"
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
              No active rooms right now. Create one above!
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
