/**
 * VideoPreviewModal
 * =================
 * Shows a video's details when a user clicks a card or Watch Now on Discover/Home.
 * Does NOT create a room or navigate automatically.
 *
 * Actions:
 *   A) Create Room & Watch Together  → opens existing CreateRoomModal
 *   B) Join Existing Room            → opens JoinRoomModal (with API validation)
 *   C) Watch Alone                   → opens WatchAloneModal (embeddable) or
 *                                      links externally (non-embeddable)
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play, Users, ExternalLink, Radio, Clock, Eye, X, Tv2, LogIn,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { PlatformBadge } from './PlatformBadge';
import { CreateRoomModal } from '../room/CreateRoomModal';
import { JoinRoomModal } from '../room/JoinRoomModal';
import { WatchAloneModal } from './WatchAloneModal';
import { createRoomApi } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { MOCK_ME } from '../../lib/mockData';
import type { RoomActivity, RoomVisibility } from '../../types';
import type { DiscoveredVideoItem } from './VideoCard';

interface VideoPreviewModalProps {
  isOpen: boolean;
  video: DiscoveredVideoItem | null;
  onClose: () => void;
}

export function VideoPreviewModal({ isOpen, video, onClose }: VideoPreviewModalProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = user || MOCK_ME;

  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [showWatchAlone, setShowWatchAlone] = useState(false);

  if (!video || !isOpen) return null;

  const isLive = video.isLive;
  const isEmbeddable = video.embeddable;

  const handleClose = () => {
    setShowCreateRoom(false);
    setShowJoinRoom(false);
    setShowWatchAlone(false);
    onClose();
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
    handleClose();
    navigate(`/room/${room.code}?${params.toString()}`);
  };

  if (showCreateRoom) {
    return (
      <CreateRoomModal
        isOpen={true}
        onClose={() => setShowCreateRoom(false)}
        onCreateRoom={handleCreateRoom}
        initialActivity="watch-together"
        initialName={`${video.title.slice(0, 40)}${video.title.length > 40 ? '…' : ''}`}
        initialDescription={`Watching ${video.title} (${video.channel})`}
      />
    );
  }

  if (showJoinRoom) {
    return (
      <JoinRoomModal
        isOpen={true}
        video={video}
        onClose={() => setShowJoinRoom(false)}
      />
    );
  }

  if (showWatchAlone) {
    return (
      <WatchAloneModal
        isOpen={true}
        video={video}
        onClose={() => setShowWatchAlone(false)}
      />
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="xl">
      {/* Thumbnail hero */}
      <div className="relative -mx-6 -mt-6 mb-0 rounded-t-xl overflow-hidden">
        <div className="relative h-52 sm:h-64 bg-[#0b0b0f]">
          <img
            src={video.thumbnail}
            alt={video.title}
            className="w-full h-full object-cover opacity-85"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-[#121218]/30 to-transparent" />

          <div className="absolute top-4 left-4">
            <PlatformBadge platform={video.platform} />
          </div>

          {isLive ? (
            <div className="absolute top-4 right-14 flex items-center gap-1 px-2 py-0.5 rounded bg-[#e5484d] text-white text-[10px] font-mono font-semibold uppercase tracking-wider">
              <Radio className="h-3 w-3 animate-pulse" />
              LIVE
            </div>
          ) : (
            <div className="absolute top-4 right-14 flex items-center gap-1 px-2 py-0.5 rounded bg-black/80 text-[#f4f2ed] text-[11px] font-mono">
              <Clock className="h-3 w-3 text-[#9e9ca8]" />
              {video.duration}
            </div>
          )}

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close preview"
            className="absolute top-4 right-4 p-1.5 rounded-lg bg-black/70 hover:bg-black text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="pt-4 space-y-5">
        <div>
          <span className="inline-block text-[10px] font-mono uppercase tracking-widest text-[#e8b84b] mb-1">
            {video.category}
          </span>
          <h2 className="text-xl font-editorial font-semibold text-[#f4f2ed] leading-snug">
            {video.title}
          </h2>
          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
            <span className="text-sm text-[#9e9ca8]">{video.channel}</span>
            {video.views && (
              <span className="flex items-center gap-1 text-xs font-mono text-[#656370]">
                <Eye className="h-3.5 w-3.5" />
                {video.views}
              </span>
            )}
          </div>
          {video.description && (
            <p className="text-xs text-[#9e9ca8] mt-2.5 leading-relaxed line-clamp-3">
              {video.description}
            </p>
          )}
        </div>

        {!isEmbeddable && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#e8b84b]/10 border border-[#e8b84b]/30 text-xs text-[#f4f2ed]">
            <ExternalLink className="h-4 w-4 flex-shrink-0 mt-0.5 text-[#e8b84b]" />
            <span>
              <strong>External only</strong> — This content cannot be embedded directly due to platform restrictions. You can still share the link in a Watch Together room or open it on the platform.
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowCreateRoom(true)}
            className="w-full flex items-center gap-4 p-3.5 rounded-lg bg-[#181821] border border-[#e8b84b]/40 hover:border-[#e8b84b] hover:bg-[#20202c] transition-colors group cursor-pointer text-left"
          >
            <div className="h-9 w-9 rounded-lg bg-[#e8b84b]/15 flex items-center justify-center flex-shrink-0">
              <Tv2 className="h-4 w-4 text-[#e8b84b]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#e8b84b]">Create Room &amp; Watch Together</p>
              <p className="text-[11px] text-[#9e9ca8] mt-0.5">Configure a new synchronized room and invite friends</p>
            </div>
            <Play className="h-4 w-4 text-[#e8b84b]/70 group-hover:text-[#e8b84b] flex-shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setShowJoinRoom(true)}
            className="w-full flex items-center gap-4 p-3.5 rounded-lg bg-[#181821] border border-white/[0.08] hover:border-white/20 hover:bg-[#20202c] transition-colors group cursor-pointer text-left"
          >
            <div className="h-9 w-9 rounded-lg bg-white/[0.05] flex items-center justify-center flex-shrink-0">
              <Users className="h-4 w-4 text-[#f4f2ed]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#f4f2ed]">Join Existing Room</p>
              <p className="text-[11px] text-[#9e9ca8] mt-0.5">Enter a room code or pick an active room</p>
            </div>
            <LogIn className="h-4 w-4 text-[#656370] group-hover:text-[#f4f2ed] flex-shrink-0" />
          </button>

          {isEmbeddable ? (
            <button
              type="button"
              onClick={() => setShowWatchAlone(true)}
              className="w-full flex items-center gap-4 p-3.5 rounded-lg bg-[#181821] border border-white/[0.08] hover:border-white/20 hover:bg-[#20202c] transition-colors group cursor-pointer text-left"
            >
              <div className="h-9 w-9 rounded-lg bg-white/[0.05] flex items-center justify-center flex-shrink-0">
                <Play className="h-4 w-4 text-[#f4f2ed]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#f4f2ed]">Watch Alone</p>
                <p className="text-[11px] text-[#9e9ca8] mt-0.5">Preview this video without creating a room</p>
              </div>
            </button>
          ) : (
            <a
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center gap-4 p-3.5 rounded-lg bg-[#181821] border border-white/[0.08] hover:border-white/20 hover:bg-[#20202c] transition-colors group cursor-pointer text-left no-underline"
            >
              <div className="h-9 w-9 rounded-lg bg-white/[0.05] flex items-center justify-center flex-shrink-0">
                <ExternalLink className="h-4 w-4 text-[#f4f2ed]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#f4f2ed]">Open on Platform</p>
                <p className="text-[11px] text-[#9e9ca8] mt-0.5">View this content on its original platform</p>
              </div>
              <ExternalLink className="h-4 w-4 text-[#656370] group-hover:text-[#f4f2ed] flex-shrink-0" />
            </a>
          )}
        </div>
      </div>
    </Modal>
  );
}
