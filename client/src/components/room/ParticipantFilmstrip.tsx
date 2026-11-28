import { useState } from 'react';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { ParticipantVideoTile } from './ParticipantVideoTile';
import type { RoomParticipant, User } from '../../types';

interface ParticipantFilmstripProps {
  participants: RoomParticipant[];
  currentUser: User;
  isLocalHost: boolean;
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  isMicOn: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  speakingUsers: Map<string, boolean>;
}

const PAGE_SIZE = 4;

export function ParticipantFilmstrip({
  participants,
  currentUser,
  isLocalHost,
  localStream,
  remoteStreams,
  isMicOn,
  isCameraOn,
  isScreenSharing,
  speakingUsers,
}: ParticipantFilmstripProps) {
  const [page, setPage] = useState(0);

  const allEntries = [
    {
      id: currentUser.id,
      user: currentUser,
      stream: localStream,
      isLocal: true,
      isHost: isLocalHost,
      isMicOn,
      isCameraOn,
      isScreenSharing,
      isSpeaking: !!speakingUsers.get(currentUser.id),
    },
    ...participants.map((p) => ({
      id: p.userId,
      user: p.user,
      stream: p.socketId ? remoteStreams.get(p.socketId) || null : null,
      isLocal: false,
      isHost: p.role === 'host',
      isMicOn: p.isMicOn,
      isCameraOn: p.isCameraOn,
      isScreenSharing: p.isScreenSharing,
      isSpeaking: !!speakingUsers.get(p.userId),
    })),
  ];

  const totalPages = Math.max(1, Math.ceil(allEntries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = allEntries.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <div className="flex-shrink-0 px-3 py-2 bg-[#121218] border-b border-white/[0.08] flex items-center gap-2 overflow-hidden">
      <div className="hidden sm:flex items-center gap-1.5 pr-2 border-r border-white/[0.08] text-[11px] font-mono text-[#656370] flex-shrink-0">
        <Users className="h-3.5 w-3.5 text-[#e8b84b]" />
        <span>{allEntries.length}</span>
      </div>

      {totalPages > 1 && (
        <button
          type="button"
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={safePage === 0}
          aria-label="Previous participants"
          className="p-1 rounded bg-[#181821] border border-white/[0.08] text-[#9e9ca8] hover:text-[#f4f2ed] disabled:opacity-30 cursor-pointer flex-shrink-0"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      )}

      <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {visible.map((entry) => (
          <ParticipantVideoTile
            key={entry.id}
            user={entry.user}
            stream={entry.stream}
            isLocal={entry.isLocal}
            isHost={entry.isHost}
            isMicOn={entry.isMicOn}
            isCameraOn={entry.isCameraOn}
            isScreenSharing={entry.isScreenSharing}
            isSpeaking={entry.isSpeaking}
            compact
            className="w-32 sm:w-36 md:w-40 flex-shrink-0"
          />
        ))}
      </div>

      {totalPages > 1 && (
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={safePage >= totalPages - 1}
          aria-label="Next participants"
          className="p-1 rounded bg-[#181821] border border-white/[0.08] text-[#9e9ca8] hover:text-[#f4f2ed] disabled:opacity-30 cursor-pointer flex-shrink-0"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
